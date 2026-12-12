package com.example.personalized_rag.user.dto;


import com.example.personalized_rag.user.entity.ResponseStyle;
import com.example.personalized_rag.user.entity.UserPreference;

import java.time.Instant;
import java.util.UUID;

public record UserPreferenceResponse(
        UUID id,
        String preferredLanguage,
        ResponseStyle responseStyle,
        String customInstructions,
        Instant createdAt,
        Instant updatedAt
) {

    public static UserPreferenceResponse from(UserPreference preference) {
        return new UserPreferenceResponse(
                preference.getId(),
                preference.getPreferredLanguage(),
                preference.getResponseStyle(),
                preference.getCustomInstructions(),
                preference.getCreatedAt(),
                preference.getUpdatedAt()
        );
    }
}
