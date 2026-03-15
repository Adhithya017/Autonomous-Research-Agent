package com.research.agent.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;
import java.time.LocalDateTime;

@Entity
@Table(name = "agent_steps")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AgentStep {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "session_id", nullable = false)
    private Long sessionId;

    @Column(name = "step_type", length = 50)
    private String stepType;

    @Column(columnDefinition = "MEDIUMTEXT")
    private String content;

    @Column(name = "created_timestamp")
    private LocalDateTime createdTimestamp;

    @PrePersist
    public void prePersist() {
        createdTimestamp = LocalDateTime.now();
    }
}
