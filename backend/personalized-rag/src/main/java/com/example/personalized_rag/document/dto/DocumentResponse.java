package com.example.personalized_rag.document.dto;

import com.example.personalized_rag.document.entity.Document;
import com.example.personalized_rag.document.entity.DocumentStatus;

import java.time.Instant;
import java.util.UUID;

public record DocumentResponse(
        UUID id,
        String originalFilename,
        String contentType,
        Long fileSize,
        DocumentStatus status,
        String errorMessage,
        Instant createdAt
) {
    public static DocumentResponse from(Document document) {
        return new DocumentResponse(
                document.getId(),
                document.getOriginalFilename(),
                document.getContentType(),
                document.getFileSize(),
                document.getStatus(),
                document.getErrorMessage(),
                document.getCreatedAt()
        );
    }
}