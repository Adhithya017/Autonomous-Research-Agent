package com.research.agent;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class AutonomousResearchAgentApplication {
    public static void main(String[] args) {
        SpringApplication.run(AutonomousResearchAgentApplication.class, args);
    }
}
