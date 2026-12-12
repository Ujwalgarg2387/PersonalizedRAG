package com.example.personalized_rag.chat.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateConversationRequest(
        @NotBlank(message = "Conversation title cannot be empty")
        @Size(max = 200, message = "Title cannot exceed 200 characters")
        String title
) {
}