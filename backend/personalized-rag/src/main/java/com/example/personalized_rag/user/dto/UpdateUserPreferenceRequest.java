package com.example.personalized_rag.user.dto;

import com.example.personalized_rag.user.entity.ResponseStyle;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateUserPreferenceRequest(

        @NotBlank(message = "Preferred language is required")
        @Size(max = 50, message = "Language cannot exceed 50 characters")
        String preferredLanguage,

        @NotNull(message = "Response style is required")
        ResponseStyle responseStyle,

        @Size(max = 5000, message = "Custom instructions cannot exceed 5000 characters")
        String customInstructions

) {}
