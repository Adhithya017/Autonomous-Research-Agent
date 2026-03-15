package com.research.agent.service;

import com.research.agent.client.GrokApiClient;
import com.research.agent.client.TavilyApiClient;
import com.research.agent.model.*;
import com.research.agent.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
@Slf4j
@RequiredArgsConstructor
public class AgentService {

    private final GrokApiClient grokApiClient;
    private final TavilyApiClient tavilyApiClient;
    private final ResearchSessionRepository sessionRepository;
    private final SearchResultRepository searchResultRepository;
    private final AgentStepRepository agentStepRepository;
    private final ReportRepository reportRepository;
    private final CitationRepository citationRepository;

    // Stores active SSE emitters by sessionId
    private final Map<Long, SseEmitter> emitters = new ConcurrentHashMap<>();

    public SseEmitter createEmitter(Long sessionId) {
        SseEmitter emitter = new SseEmitter(Long.MAX_VALUE);
        emitters.put(sessionId, emitter);
        emitter.onCompletion(() -> emitters.remove(sessionId));
        emitter.onTimeout(() -> emitters.remove(sessionId));
        emitter.onError(e -> emitters.remove(sessionId));
        return emitter;
    }

    private void sendSseEvent(Long sessionId, String stepType, String content) {
        SseEmitter emitter = emitters.get(sessionId);
        if (emitter != null) {
            try {
                String timestamp = LocalDateTime.now().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
                String eventData = String.format("{\"stepType\":\"%s\",\"content\":%s,\"timestamp\":\"%s\"}",
                        stepType,
                        toJsonString(content),
                        timestamp);
                emitter.send(SseEmitter.event()
                        .name("agent-step")
                        .data(eventData));
            } catch (IOException e) {
                log.error("Error sending SSE event for session {}: {}", sessionId, e.getMessage());
                emitters.remove(sessionId);
            }
        }
    }

    private String toJsonString(String text) {
        if (text == null)
            return "\"\"";
        return "\"" + text.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t") + "\"";
    }

    private void sendCompletionEvent(Long sessionId, String status) {
        SseEmitter emitter = emitters.get(sessionId);
        if (emitter != null) {
            try {
                String eventData = String.format("{\"status\":\"%s\"}", status);
                emitter.send(SseEmitter.event()
                        .name("status-update")
                        .data(eventData));
                emitter.complete();
            } catch (IOException e) {
                log.error("Error sending completion SSE event: {}", e.getMessage());
            } finally {
                emitters.remove(sessionId);
            }
        }
    }

    @Transactional
    public AgentStep saveAgentStep(Long sessionId, String stepType, String content) {
        AgentStep step = AgentStep.builder()
                .sessionId(sessionId)
                .stepType(stepType)
                .content(content)
                .build();
        AgentStep saved = agentStepRepository.save(step);
        sendSseEvent(sessionId, stepType, content);
        return saved;
    }

    @Async("researchTaskExecutor")
    public void runResearchAgent(Long sessionId, String topic) {
        try {
            // Update status to RUNNING
            ResearchSession session = sessionRepository.findById(sessionId)
                    .orElseThrow(() -> new RuntimeException("Session not found: " + sessionId));
            session.setStatus(ResearchSession.SessionStatus.RUNNING);
            sessionRepository.save(session);

            saveAgentStep(sessionId, "START", "🚀 Research agent started for topic: " + topic);

            // Step 1: Search the web
            saveAgentStep(sessionId, "SEARCH", "🔍 Searching the web for relevant articles...");
            List<TavilyApiClient.SearchResultDto> searchResults = searchWeb(sessionId, topic);

            if (searchResults.isEmpty()) {
                throw new RuntimeException("No search results found for topic: " + topic);
            }

            saveAgentStep(sessionId, "SEARCH_DONE",
                    "✅ Found " + searchResults.size() + " articles. Beginning analysis...");

            // Step 2: Analyze each article
            StringBuilder allContent = new StringBuilder();
            for (int i = 0; i < searchResults.size(); i++) {
                TavilyApiClient.SearchResultDto result = searchResults.get(i);
                String analysisMsg = String.format("📖 Analyzing article %d/%d: %s",
                        i + 1, searchResults.size(), result.getTitle() != null ? result.getTitle() : result.getUrl());
                saveAgentStep(sessionId, "ANALYZE", analysisMsg);

                String analysis = analyzeArticle(result);
                allContent.append("Source: ").append(result.getUrl()).append("\n");
                allContent.append("Title: ").append(result.getTitle()).append("\n");
                allContent.append("Analysis: ").append(analysis).append("\n\n---\n\n");
            }

            saveAgentStep(sessionId, "ANALYZE_DONE", "✅ All articles analyzed. Generating comprehensive report...");

            // Step 3: Generate full report
            saveAgentStep(sessionId, "REPORT", "📝 Synthesizing findings and writing research report...");
            String reportMarkdown = generateReport(sessionId, topic, allContent.toString(), searchResults);

            saveAgentStep(sessionId, "REPORT_DONE", "✅ Research report generated successfully!");

            // Update session to DONE
            session.setStatus(ResearchSession.SessionStatus.DONE);
            sessionRepository.save(session);

            saveAgentStep(sessionId, "COMPLETE",
                    "🎉 Research complete! Click 'View Report' to read the full analysis.");
            sendCompletionEvent(sessionId, "DONE");

        } catch (Exception e) {
            log.error("Research agent failed for session {}: {}", sessionId, e.getMessage(), e);
            try {
                saveAgentStep(sessionId, "ERROR", "❌ Research failed: " + e.getMessage());
                ResearchSession session = sessionRepository.findById(sessionId).orElse(null);
                if (session != null) {
                    session.setStatus(ResearchSession.SessionStatus.FAILED);
                    sessionRepository.save(session);
                }
                sendCompletionEvent(sessionId, "FAILED");
            } catch (Exception ex) {
                log.error("Error updating failed session state: {}", ex.getMessage());
            }
        }
    }

    private List<TavilyApiClient.SearchResultDto> searchWeb(Long sessionId, String topic) {
        List<TavilyApiClient.SearchResultDto> results = tavilyApiClient.search(topic);

        for (TavilyApiClient.SearchResultDto result : results) {
            SearchResult searchResult = SearchResult.builder()
                    .sessionId(sessionId)
                    .url(result.getUrl())
                    .title(result.getTitle())
                    .snippet(result.getContent() != null
                            ? result.getContent().substring(0, Math.min(result.getContent().length(), 2000))
                            : "")
                    .build();
            searchResultRepository.save(searchResult);
        }

        return results;
    }

    private String analyzeArticle(TavilyApiClient.SearchResultDto result) {
        String content = result.getContent() != null ? result.getContent() : "";
        if (content.length() > 3000) {
            content = content.substring(0, 3000);
        }

        String prompt = String.format(
                "Analyze this article and provide a brief 2-3 sentence summary of its key points:\n\n" +
                        "Title: %s\nURL: %s\nContent: %s",
                result.getTitle(), result.getUrl(), content);

        return grokApiClient.sendMessage(prompt);
    }

    @Transactional
    private String generateReport(Long sessionId, String topic, String allContent,
            List<TavilyApiClient.SearchResultDto> searchResults) {
        String prompt = String.format(
                "You are a research analyst. Based on these articles:\n\n%s\n\n" +
                        "Write a detailed professional research report on: %s\n\n" +
                        "Include the following sections:\n" +
                        "# %s\n\n" +
                        "## Executive Summary\n" +
                        "[2-3 paragraph overview of the research topic and key takeaways]\n\n" +
                        "## Key Findings\n" +
                        "[Bullet-pointed list of the most important findings from the research]\n\n" +
                        "## Detailed Analysis\n" +
                        "[In-depth analysis of the topic based on the articles, organized by theme]\n\n" +
                        "## Conclusion\n" +
                        "[Summary of insights, implications, and recommended next steps]\n\n" +
                        "## Sources\n" +
                        "[List all sources cited by URL]\n\n" +
                        "Make the report comprehensive, professional, and well-structured using markdown formatting.",
                allContent, topic, topic);

        String markdownContent = grokApiClient.sendMessage(prompt);

        // Save report to DB
        Report report = Report.builder()
                .sessionId(sessionId)
                .markdownContent(markdownContent)
                .build();
        Report savedReport = reportRepository.save(report);

        // Save citations
        for (TavilyApiClient.SearchResultDto result : searchResults) {
            Citation citation = Citation.builder()
                    .reportId(savedReport.getId())
                    .url(result.getUrl())
                    .title(result.getTitle())
                    .relevanceScore(result.getScore() != null ? result.getScore() : 0.0)
                    .build();
            citationRepository.save(citation);
        }

        return markdownContent;
    }
}
