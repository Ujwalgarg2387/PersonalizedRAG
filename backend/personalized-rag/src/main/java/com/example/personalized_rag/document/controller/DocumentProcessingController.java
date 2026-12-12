package com.example.personalized_rag.document.controller;

import com.example.personalized_rag.document.dto.DocumentExtractionResponse;
import com.example.personalized_rag.document.service.DocumentProcessingService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/documents")
public class DocumentProcessingController {

    private final DocumentProcessingService processingService;

    public DocumentProcessingController(
            DocumentProcessingService processingService
    ) {
        this.processingService = processingService;
    }

    @PostMapping("/{id}/extract")
    public ResponseEntity<DocumentExtractionResponse> extractDocument(
            @PathVariable UUID id,
            @AuthenticationPrincipal Jwt jwt
    ) {

        UUID userId = UUID.fromString(
                jwt.getClaimAsString("userId")
        );

        return ResponseEntity.ok(
                processingService.extractDocument(id, userId)
        );
    }
}