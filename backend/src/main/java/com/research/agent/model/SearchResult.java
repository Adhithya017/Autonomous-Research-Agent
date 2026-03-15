package com.research.agent.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;
import java.time.LocalDateTime;

@Entity
@Table(name = "search_results")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SearchResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "session_id", nullable = false)
    private Long sessionId;

    @Column(columnDefinition = "TEXT")
    private String url;

    @Column(length = 500)
    private String title;

    @Column(columnDefinition = "MEDIUMTEXT")
    private String snippet;

    @Column(name = "fetched_at")
    private LocalDateTime fetchedAt;

    @PrePersist
    public void prePersist() {
        fetchedAt = LocalDateTime.now();
    }
}
