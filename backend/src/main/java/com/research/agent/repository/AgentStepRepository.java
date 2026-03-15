package com.research.agent.repository;

import com.research.agent.model.AgentStep;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface AgentStepRepository extends JpaRepository<AgentStep, Long> {
    List<AgentStep> findBySessionIdOrderByCreatedTimestampAsc(Long sessionId);
}
