package com.example.personalized_rag.chat.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ChatMessageResponse(
        UUID conversationId,
        UUID messageId,
        String answer,
        List<ChatCitation> citations,
        Instant createdAt
) {
}
