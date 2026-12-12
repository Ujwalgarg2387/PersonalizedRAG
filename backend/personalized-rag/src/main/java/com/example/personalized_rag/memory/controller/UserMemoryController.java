package com.example.personalized_rag.memory.controller;

import com.example.personalized_rag.memory.dto.CreateMemoryRequest;
import com.example.personalized_rag.memory.dto.MemoryResponse;
import com.example.personalized_rag.memory.dto.UpdateMemoryRequest;
import com.example.personalized_rag.memory.dto.UpdateMemoryStatusRequest;
import com.example.personalized_rag.memory.service.UserMemoryService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/users/memories")
@RequiredArgsConstructor
public class UserMemoryController {

    private final UserMemoryService userMemoryService;

    @PostMapping
    public ResponseEntity<MemoryResponse> createMemory(
            @Valid @RequestBody CreateMemoryRequest request,
            @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = UUID.fromString(jwt.getClaimAsString("userId"));

        MemoryResponse response =
                userMemoryService.createMemory(userId, request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<MemoryResponse>> getAllMemories(
            @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = UUID.fromString(jwt.getClaimAsString("userId"));

        return ResponseEntity.ok(
                userMemoryService.getAllMemories(userId)
        );
    }

    @GetMapping("/active")
    public ResponseEntity<List<MemoryResponse>> getActiveMemories(
            @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = UUID.fromString(jwt.getClaimAsString("userId"));

        return ResponseEntity.ok(
                userMemoryService.getActiveMemories(userId)
        );
    }

    @GetMapping("/{memoryId}")
    public ResponseEntity<MemoryResponse> getMemory(
            @PathVariable UUID memoryId,
            @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = UUID.fromString(jwt.getClaimAsString("userId"));

        return ResponseEntity.ok(
                userMemoryService.getMemory(memoryId, userId)
        );
    }

    @PutMapping("/{memoryId}")
    public ResponseEntity<MemoryResponse> updateMemory(
            @PathVariable UUID memoryId,
            @Valid @RequestBody UpdateMemoryRequest request,
            @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = UUID.fromString(jwt.getClaimAsString("userId"));

        return ResponseEntity.ok(
                userMemoryService.updateMemory(
                        memoryId,
                        userId,
                        request
                )
        );
    }

    @PatchMapping("/{memoryId}/status")
    public ResponseEntity<MemoryResponse> updateMemoryStatus(
            @PathVariable UUID memoryId,
            @Valid @RequestBody UpdateMemoryStatusRequest request,
            @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = UUID.fromString(jwt.getClaimAsString("userId"));

        return ResponseEntity.ok(
                userMemoryService.updateMemoryStatus(
                        memoryId,
                        userId,
                        request
                )
        );
    }

    @DeleteMapping("/{memoryId}")
    public ResponseEntity<Void> deleteMemory(
            @PathVariable UUID memoryId,
            @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = UUID.fromString(jwt.getClaimAsString("userId"));

        userMemoryService.deleteMemory(memoryId, userId);

        return ResponseEntity.noContent().build();
    }
}
