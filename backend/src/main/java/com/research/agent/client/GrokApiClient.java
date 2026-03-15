package com.research.agent.client;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;

@Component
@Slf4j
public class GrokApiClient {

    private final WebClient webClient;

    @Value("${groq.api.key}")
    private String apiKey;

    public GrokApiClient(WebClient.Builder webClientBuilder) {
        this.webClient = webClientBuilder
                .baseUrl("https://api.groq.com/openai")
                .build();
    }

    public String sendMessage(String prompt) {
        try {
            Map<String, Object> requestBody = Map.of(
                    "model", "llama-3.3-70b-versatile",
                    "max_tokens", 4096,
                    "messages", List.of(
                            Map.of("role", "user", "content", prompt)));

            GrokResponse response = webClient.post()
                    .uri("/v1/chat/completions")
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .bodyValue(requestBody)
                    .retrieve()
                    .onStatus(status -> status.is4xxClientError() || status.is5xxServerError(),
                            clientResponse -> clientResponse.bodyToMono(String.class)
                                    .flatMap(errorBody -> {
                                        log.error("Grok API error {}: {}", clientResponse.statusCode(), errorBody);
                                        return Mono.error(new RuntimeException(
                                                "Grok API error: " + clientResponse.statusCode() + " - " + errorBody));
                                    }))
                    .bodyToMono(GrokResponse.class)
                    .block();

            if (response != null && response.getChoices() != null && !response.getChoices().isEmpty()) {
                return response.getChoices().get(0).getMessage().getContent();
            }
            throw new RuntimeException("Empty response from Grok API");
        } catch (Exception e) {
            log.error("Error calling Grok API: {}", e.getMessage());
            throw new RuntimeException("Failed to get response from Grok API: " + e.getMessage(), e);
        }
    }

    // ── Response DTOs (OpenAI-compatible format) ──────────────────────────────

    @Data
    public static class GrokResponse {
        private String id;
        private String object;
        private Long created;
        private String model;
        private List<Choice> choices;
        private UsageInfo usage;
    }

    @Data
    public static class Choice {
        private int index;
        private Message message;

        @JsonProperty("finish_reason")
        private String finishReason;
    }

    @Data
    public static class Message {
        private String role;
        private String content;
    }

    @Data
    public static class UsageInfo {
        @JsonProperty("prompt_tokens")
        private int promptTokens;

        @JsonProperty("completion_tokens")
        private int completionTokens;

        @JsonProperty("total_tokens")
        private int totalTokens;
    }
}
