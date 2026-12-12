package com.example.personalized_rag.document.dto;

import java.util.List;
import java.util.UUID;

public record DocumentExtractionResponse(
        UUID documentId,
        String filename,
        int totalPages,
        int totalCharacters,
        List<String> pagePreviews
) {
}