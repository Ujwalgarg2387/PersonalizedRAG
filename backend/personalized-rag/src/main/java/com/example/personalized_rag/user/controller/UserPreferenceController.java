package com.example.personalized_rag.user.controller;

import com.example.personalized_rag.user.dto.UpdateUserPreferenceRequest;
import com.example.personalized_rag.user.dto.UserPreferenceResponse;
import com.example.personalized_rag.user.service.UserPreferenceService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/users/preferences")
@RequiredArgsConstructor
public class UserPreferenceController {

    private final UserPreferenceService preferenceService;

    @GetMapping
    public ResponseEntity<UserPreferenceResponse> getPreferences(
            @AuthenticationPrincipal Jwt jwt
    ) {

        UUID userId = UUID.fromString(jwt.getClaimAsString("userId"));

        return ResponseEntity.ok(
                preferenceService.getPreferences(userId)
        );
    }

    @PutMapping
    public ResponseEntity<UserPreferenceResponse> updatePreferences(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody UpdateUserPreferenceRequest request
    ) {

        UUID userId = UUID.fromString(jwt.getClaimAsString("userId"));

        return ResponseEntity.ok(
                preferenceService.updatePreferences(userId, request)
        );
    }
}
