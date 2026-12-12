package com.example.personalized_rag.document.controller;

import com.example.personalized_rag.document.dto.DocumentIndexingResponse;
import com.example.personalized_rag.document.service.DocumentIndexingService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/documents")
public class DocumentIndexingController {

    private final DocumentIndexingService indexingService;

    public DocumentIndexingController(
            DocumentIndexingService indexingService
    ) {
        this.indexingService = indexingService;
    }

    @PostMapping("/{id}/index")
    public ResponseEntity<DocumentIndexingResponse> indexDocument(
            @PathVariable UUID id,
            @AuthenticationPrincipal Jwt jwt
    ) {

        UUID userId = UUID.fromString(
                jwt.getClaimAsString("userId")
        );

        return ResponseEntity.ok(
                indexingService.indexDocument(id, userId)
        );
    }
}