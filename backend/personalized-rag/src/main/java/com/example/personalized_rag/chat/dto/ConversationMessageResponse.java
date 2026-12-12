package com.example.personalized_rag.chat.dto;

import com.example.personalized_rag.chat.entity.Message;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ConversationMessageResponse(
        UUID id,
        String role,
        String content,
        Instant createdAt,
        List<ChatCitation> citations
) {
    public static ConversationMessageResponse from(Message message) {

        List<ChatCitation> citations = message.getCitations()
                .stream()
                .map(citation -> new ChatCitation(
                        citation.getDocumentId(),
                        citation.getFilename(),
                        citation.getPageNumber()
                ))
                .toList();

        return new ConversationMessageResponse(
                message.getId(),
                message.getRole().name(),
                message.getContent(),
                message.getCreatedAt(),
                citations
        );
    }
}
