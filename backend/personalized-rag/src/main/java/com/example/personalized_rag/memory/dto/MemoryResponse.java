package com.example.personalized_rag.memory.dto;

import com.example.personalized_rag.memory.entity.UserMemory;

import java.time.Instant;
import java.util.UUID;

public record MemoryResponse(
        UUID id,
        String content,
        String category,
        String sourceType,
        UUID sourceConversationId,
        UUID sourceMessageId,
        Short importance,
        boolean active,
        Instant createdAt,
        Instant updatedAt
) {
    public static MemoryResponse from(UserMemory memory) {
        return new MemoryResponse(
                memory.getId(),
                memory.getContent(),
                memory.getCategory().name(),
                memory.getSourceType().name(),
                memory.getSourceConversationId(),
                memory.getSourceMessageId(),
                memory.getImportance(),
                memory.isActive(),
                memory.getCreatedAt(),
                memory.getUpdatedAt()
        );
    }
}

