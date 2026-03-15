package com.research.agent.repository;

import com.research.agent.model.ResearchSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ResearchSessionRepository extends JpaRepository<ResearchSession, Long> {
}
