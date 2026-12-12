package com.example.personalized_rag.chat.dto;

import jakarta.validation.constraints.Size;

public record CreateConversationRequest(
        @Size(max = 150)
        String title
) {
}