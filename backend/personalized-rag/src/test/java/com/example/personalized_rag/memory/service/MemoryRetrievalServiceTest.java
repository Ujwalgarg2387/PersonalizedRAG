package com.example.personalized_rag.memory.service;

import com.example.personalized_rag.memory.entity.UserMemory;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.List;
import java.util.UUID;

@SpringBootTest
class MemoryRetrievalServiceTest {

    @Autowired
    private MemoryRetrievalService memoryRetrievalService;

    // Replace this with the UUID of a user who already has saved memories.
    private final UUID userId =
            UUID.fromString("a27e1f5a-3b85-4014-96a7-25f87919d383");

    @Test
    void testMemoryRetrievalForDifferentQuestions() {

        testQuestion("Explain Spring Boot dependency injection");

        testQuestion("How should I prepare for Java backend interviews?");

        testQuestion("What is the capital of France?");

        testQuestion("Explain React hooks.");
    }

    private void testQuestion(String question) {

        System.out.println("\n========================================");
        System.out.println("QUESTION: " + question);
        System.out.println("========================================");

        List<UserMemory> memories =
                memoryRetrievalService.retrieveRelevantMemories(
                        userId,
                        question
                );

        if (memories.isEmpty()) {
            System.out.println("No relevant memories found.");
            return;
        }

        memories.forEach(memory ->
                System.out.println(
                        memory.getId()
                                + " | "
                                + memory.getCategory()
                                + " | "
                                + memory.getContent()
                )
        );
    }
}