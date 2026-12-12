package com.example.personalized_rag.document.dto;

public record ExtractedPage(
        int pageNumber,
        String content
) {
}