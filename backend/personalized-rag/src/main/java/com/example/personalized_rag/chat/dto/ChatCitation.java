package com.example.personalized_rag.chat.dto;

import java.util.UUID;

public record ChatCitation(
        UUID documentId,
        String filename,
        Integer pageNumber
) {
}
