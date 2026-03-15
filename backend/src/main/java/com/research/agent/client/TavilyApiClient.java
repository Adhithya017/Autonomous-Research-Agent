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
public class TavilyApiClient {

    private final WebClient webClient;

    @Value("${tavily.api.key}")
    private String apiKey;

    public TavilyApiClient(WebClient.Builder webClientBuilder) {
        this.webClient = webClientBuilder
                .baseUrl("https://api.tavily.com")
                .build();
    }

    public List<SearchResultDto> search(String query) {
        try {
            Map<String, Object> requestBody = Map.of(
                    "api_key", apiKey,
                    "query", query,
                    "search_depth", "advanced",
                    "max_results", 5,
                    "include_answer", false,
                    "include_raw_content", false
            );

            TavilyResponse response = webClient.post()
                    .uri("/search")
                    .header("Content-Type", "application/json")
                    .bodyValue(requestBody)
                    .retrieve()
                    .onStatus(status -> status.is4xxClientError() || status.is5xxServerError(),
                            clientResponse -> clientResponse.bodyToMono(String.class)
                                    .flatMap(errorBody -> {
                                        log.error("Tavily API error {}: {}", clientResponse.statusCode(), errorBody);
                                        return Mono.error(new RuntimeException("Tavily API error: " + clientResponse.statusCode() + " - " + errorBody));
                                    }))
                    .bodyToMono(TavilyResponse.class)
                    .block();

            if (response != null && response.getResults() != null) {
                return response.getResults();
            }
            return List.of();
        } catch (Exception e) {
            log.error("Error calling Tavily API: {}", e.getMessage());
            throw new RuntimeException("Failed to search web: " + e.getMessage(), e);
        }
    }

    @Data
    public static class TavilyResponse {
        private String query;
        private List<SearchResultDto> results;
        private String answer;
    }

    @Data
    public static class SearchResultDto {
        private String url;
        private String title;
        private String content;
        private Double score;

        @JsonProperty("raw_content")
        private String rawContent;
    }
}
