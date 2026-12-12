package com.example.personalized_rag.document.dto;

import java.util.UUID;

public record DocumentIndexingResponse(
        UUID documentId,
        String filename,
        String status,
        int totalPages,
        int totalChunks,
        String message
) {
}
