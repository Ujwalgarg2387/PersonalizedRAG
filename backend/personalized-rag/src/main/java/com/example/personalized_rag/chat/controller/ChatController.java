package com.example.personalized_rag.chat.controller;

import com.example.personalized_rag.chat.dto.ChatMessageRequest;
import com.example.personalized_rag.chat.dto.ChatMessageResponse;
import com.example.personalized_rag.chat.dto.ConversationMessageResponse;
import com.example.personalized_rag.chat.service.RagChatService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/conversations")
public class ChatController {

    private final RagChatService ragChatService;

    public ChatController(RagChatService ragChatService) {
        this.ragChatService = ragChatService;
    }

    @PostMapping("/{conversationId}/messages")
    public ResponseEntity<ChatMessageResponse> sendMessage(
            @PathVariable UUID conversationId,
            @Valid @RequestBody ChatMessageRequest request,
            @AuthenticationPrincipal Jwt jwt
    ) {

        UUID userId = UUID.fromString(
                jwt.getClaimAsString("userId")
        );

        ChatMessageResponse response =
                ragChatService.askQuestion(
                        conversationId,
                        userId,
                        request.message()
                );

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{conversationId}/messages")
    public ResponseEntity<List<ConversationMessageResponse>> getMessages(
            @PathVariable UUID conversationId,
            @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = UUID.fromString(jwt.getClaimAsString("userId"));

        return ResponseEntity.ok(
                ragChatService.getMessages(conversationId, userId)
        );
    }
}