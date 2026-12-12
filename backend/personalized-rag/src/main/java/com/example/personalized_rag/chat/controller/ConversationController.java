package com.example.personalized_rag.chat.controller;

import com.example.personalized_rag.chat.dto.CreateConversationRequest;
import com.example.personalized_rag.chat.dto.ConversationResponse;
import com.example.personalized_rag.chat.dto.UpdateConversationRequest;
import com.example.personalized_rag.chat.service.RagChatService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/conversations")
public class ConversationController {

    private final RagChatService ragChatService;

    public ConversationController(RagChatService ragChatService) {
        this.ragChatService = ragChatService;
    }

    @PostMapping
    public ResponseEntity<ConversationResponse> createConversation(
            @Valid @RequestBody CreateConversationRequest request,
            @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = UUID.fromString(
                jwt.getClaimAsString("userId")
        );

        var conversation = ragChatService.createConversation(
                userId,
                request.title()
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ConversationResponse.from(conversation));
    }

    @GetMapping
    public ResponseEntity<List<ConversationResponse>> getConversations(
            @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = UUID.fromString(
                jwt.getClaimAsString("userId")
        );

        List<ConversationResponse> conversations =
                ragChatService.getConversations(userId)
                        .stream()
                        .map(ConversationResponse::from)
                        .toList();

        return ResponseEntity.ok(conversations);
    }

    @DeleteMapping("/{conversationId}")
    public ResponseEntity<Void> deleteConversation(
            @PathVariable UUID conversationId,
            @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = UUID.fromString(jwt.getClaimAsString("userId"));

        ragChatService.deleteConversation(conversationId, userId);

        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{conversationId}")
    public ResponseEntity<ConversationResponse> updateConversation(
            @PathVariable UUID conversationId,
            @Valid @RequestBody UpdateConversationRequest request,
            @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = UUID.fromString(
                jwt.getClaimAsString("userId")
        );
        ConversationResponse response = ragChatService.updateConversation(
                conversationId,
                userId,
                request
        );

        return ResponseEntity.ok(response);
    }
}
