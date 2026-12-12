package com.example.personalized_rag.user.service;

import com.example.personalized_rag.user.dto.UpdateUserPreferenceRequest;
import com.example.personalized_rag.user.dto.UserPreferenceResponse;
import com.example.personalized_rag.user.entity.ResponseStyle;
import com.example.personalized_rag.user.entity.User;
import com.example.personalized_rag.user.entity.UserPreference;
import com.example.personalized_rag.user.repository.UserPreferenceRepository;
import com.example.personalized_rag.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserPreferenceService {

    private final UserPreferenceRepository preferenceRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public UserPreferenceResponse getPreferences(UUID userId) {

        UserPreference preference = preferenceRepository
                .findByUser_Id(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User preferences not found"
                        )
                );

        return UserPreferenceResponse.from(preference);
    }

    @Transactional
    public UserPreferenceResponse updatePreferences(
            UUID userId,
            UpdateUserPreferenceRequest request
    ) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found")
                );

        UserPreference preference = preferenceRepository
                .findByUser_Id(userId)
                .orElseGet(() ->
                        UserPreference.builder()
                                .user(user)
                                .preferredLanguage("English")
                                .responseStyle(ResponseStyle.DETAILED)
                                .build()
                );

        preference.setPreferredLanguage(
                request.preferredLanguage().trim()
        );

        preference.setResponseStyle(request.responseStyle());

        preference.setCustomInstructions(
                request.customInstructions() == null
                        ? null
                        : request.customInstructions().trim()
        );

        UserPreference saved =
                preferenceRepository.save(preference);

        return UserPreferenceResponse.from(saved);
    }
}
