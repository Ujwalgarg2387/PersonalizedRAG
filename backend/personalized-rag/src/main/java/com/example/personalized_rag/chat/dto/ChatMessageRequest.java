package com.example.personalized_rag.chat.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChatMessageRequest(
        @NotBlank(message = "Message cannot be empty")
        @Size(max = 10000, message = "Message is too long")
        String message
) {
}
