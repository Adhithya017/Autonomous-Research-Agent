package com.research.agent.controller;

import com.research.agent.model.AgentStep;
import com.research.agent.model.Citation;
import com.research.agent.model.Report;
import com.research.agent.model.ResearchSession;
import com.research.agent.repository.AgentStepRepository;
import com.research.agent.repository.CitationRepository;
import com.research.agent.repository.ReportRepository;
import com.research.agent.repository.ResearchSessionRepository;
import com.research.agent.service.AgentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/research")
@RequiredArgsConstructor
@Slf4j
public class ResearchController {

    private final AgentService agentService;
    private final ResearchSessionRepository sessionRepository;
    private final AgentStepRepository agentStepRepository;
    private final ReportRepository reportRepository;
    private final CitationRepository citationRepository;

    /**
     * POST /api/research/start
     * Accepts { "topic": "..." }, creates a session, starts async agent, returns sessionId
     */
    @PostMapping("/start")
    public ResponseEntity<Map<String, Object>> startResearch(@Valid @RequestBody StartResearchRequest request) {
        log.info("Starting research for topic: {}", request.getTopic());

        // Create new session
        ResearchSession session = ResearchSession.builder()
                .topic(request.getTopic())
                .status(ResearchSession.SessionStatus.PENDING)
                .build();
        ResearchSession savedSession = sessionRepository.save(session);

        // Start background research
        agentService.runResearchAgent(savedSession.getId(), request.getTopic());

        Map<String, Object> response = new HashMap<>();
        response.put("sessionId", savedSession.getId());
        response.put("topic", savedSession.getTopic());
        response.put("status", savedSession.getStatus());
        response.put("message", "Research started successfully");

        return ResponseEntity.ok(response);
    }

    /**
     * GET /api/research/{id}/status
     * Returns session status + all agent steps logged so far
     */
    @GetMapping("/{id}/status")
    public ResponseEntity<Map<String, Object>> getStatus(@PathVariable Long id) {
        ResearchSession session = sessionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Session not found: " + id));

        List<AgentStep> steps = agentStepRepository.findBySessionIdOrderByCreatedTimestampAsc(id);

        List<Map<String, Object>> stepDtos = steps.stream().map(step -> {
            Map<String, Object> dto = new HashMap<>();
            dto.put("id", step.getId());
            dto.put("stepType", step.getStepType());
            dto.put("content", step.getContent());
            dto.put("timestamp", step.getCreatedTimestamp());
            return dto;
        }).collect(Collectors.toList());

        Map<String, Object> response = new HashMap<>();
        response.put("sessionId", session.getId());
        response.put("topic", session.getTopic());
        response.put("status", session.getStatus());
        response.put("createdAt", session.getCreatedAt());
        response.put("updatedAt", session.getUpdatedAt());
        response.put("steps", stepDtos);

        return ResponseEntity.ok(response);
    }

    /**
     * GET /api/research/{id}/report
     * Returns the final markdown report + all citations
     */
    @GetMapping("/{id}/report")
    public ResponseEntity<Map<String, Object>> getReport(@PathVariable Long id) {
        ResearchSession session = sessionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Session not found: " + id));

        if (session.getStatus() != ResearchSession.SessionStatus.DONE) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("error", "Report not ready yet. Current status: " + session.getStatus());
            errorResponse.put("status", session.getStatus());
            return ResponseEntity.badRequest().body(errorResponse);
        }

        Report report = reportRepository.findBySessionId(id)
                .orElseThrow(() -> new RuntimeException("Report not found for session: " + id));

        List<Citation> citations = citationRepository.findByReportId(report.getId());

        List<Map<String, Object>> citationDtos = citations.stream().map(citation -> {
            Map<String, Object> dto = new HashMap<>();
            dto.put("id", citation.getId());
            dto.put("url", citation.getUrl());
            dto.put("title", citation.getTitle());
            dto.put("relevanceScore", citation.getRelevanceScore());
            return dto;
        }).collect(Collectors.toList());

        Map<String, Object> response = new HashMap<>();
        response.put("sessionId", session.getId());
        response.put("topic", session.getTopic());
        response.put("reportId", report.getId());
        response.put("markdownContent", report.getMarkdownContent());
        response.put("createdAt", report.getCreatedAt());
        response.put("citations", citationDtos);

        return ResponseEntity.ok(response);
    }

    /**
     * GET /api/research/{id}/stream
     * SSE endpoint that streams live agent step updates to the React frontend
     */
    @GetMapping(value = "/{id}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamResearch(@PathVariable Long id) {
        log.info("SSE connection established for session: {}", id);
        SseEmitter emitter = agentService.createEmitter(id);

        // Send any existing steps that were logged before the frontend connected
        List<AgentStep> existingSteps = agentStepRepository.findBySessionIdOrderByCreatedTimestampAsc(id);
        ResearchSession session = sessionRepository.findById(id).orElse(null);

        try {
            for (AgentStep step : existingSteps) {
                String eventData = String.format("{\"stepType\":\"%s\",\"content\":\"%s\",\"timestamp\":\"%s\"}",
                        step.getStepType(),
                        escapeJson(step.getContent()),
                        step.getCreatedTimestamp() != null ? step.getCreatedTimestamp().toString() : "");
                emitter.send(SseEmitter.event().name("agent-step").data(eventData));
            }

            // If session is already done or failed, send completion event and close
            if (session != null && (session.getStatus() == ResearchSession.SessionStatus.DONE
                    || session.getStatus() == ResearchSession.SessionStatus.FAILED)) {
                String statusEvent = String.format("{\"status\":\"%s\"}", session.getStatus());
                emitter.send(SseEmitter.event().name("status-update").data(statusEvent));
                emitter.complete();
            }
        } catch (Exception e) {
            log.error("Error sending initial steps to SSE client: {}", e.getMessage());
            emitter.completeWithError(e);
        }

        return emitter;
    }

    private String escapeJson(String text) {
        if (text == null) return "";
        return text.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }

    @Data
    public static class StartResearchRequest {
        @NotBlank(message = "Topic cannot be blank")
        private String topic;
    }
}
