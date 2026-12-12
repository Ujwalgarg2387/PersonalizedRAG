
package com.example.personalized_rag.chat.service;

import com.example.personalized_rag.chat.dto.ChatCitation;
import com.example.personalized_rag.chat.entity.Conversation;
import com.example.personalized_rag.chat.entity.Message;
import com.example.personalized_rag.chat.entity.MessageCitation;
import com.example.personalized_rag.chat.entity.MessageResponseStatus;
import com.example.personalized_rag.chat.entity.MessageRole;
import com.example.personalized_rag.chat.repository.ConversationRepository;
import com.example.personalized_rag.chat.repository.MessageRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class ChatMessagePersistenceService {

    private final MessageRepository messageRepository;
    private final ConversationRepository conversationRepository;

    public ChatMessagePersistenceService(
            MessageRepository messageRepository,
            ConversationRepository conversationRepository
    ) {
        this.messageRepository = messageRepository;
        this.conversationRepository = conversationRepository;
    }

    /**
     * Saves the user's question before answer generation begins.
     */
    @Transactional
    public Message saveUserMessage(
            UUID conversationId,
            String question
    ) {
        Conversation conversation = conversationRepository
                .findById(conversationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Conversation not found"
                ));

        Message userMessage = new Message();
        userMessage.setConversation(conversation);
        userMessage.setRole(MessageRole.USER);
        userMessage.setContent(question);
        userMessage.setResponseStatus(MessageResponseStatus.PENDING);

        return messageRepository.save(userMessage);
    }

    /**
     * Saves the assistant's answer and citations and marks the
     * corresponding user message as COMPLETED atomically.
     */
    @Transactional
    public Message completeResponse(
            UUID conversationId,
            UUID userMessageId,
            String answer,
            List<ChatCitation> citations
    ) {
        Conversation conversation = conversationRepository
                .findById(conversationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Conversation not found"
                ));

        Message userMessage = messageRepository
                .findById(userMessageId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User message not found"
                ));

        if (!userMessage.getConversation().getId().equals(conversationId)
                || userMessage.getRole() != MessageRole.USER) {
            throw new IllegalStateException(
                    "Invalid user message for this conversation"
            );
        }

        if (userMessage.getResponseStatus()
                != MessageResponseStatus.PENDING) {
            throw new IllegalStateException(
                    "User message is not pending"
            );
        }

        Message assistantMessage = new Message();
        assistantMessage.setConversation(conversation);
        assistantMessage.setRole(MessageRole.ASSISTANT);
        assistantMessage.setContent(answer);

        if (citations != null) {
            for (ChatCitation citation : citations) {
                assistantMessage.addCitation(
                        new MessageCitation(
                                citation.documentId(),
                                citation.filename(),
                                citation.pageNumber()
                        )
                );
            }
        }

        Message savedAssistantMessage =
                messageRepository.save(assistantMessage);

        userMessage.setResponseStatus(
                MessageResponseStatus.COMPLETED
        );

        messageRepository.save(userMessage);

        conversation.setUpdatedAt(Instant.now());
        conversationRepository.save(conversation);

        return savedAssistantMessage;
    }

    /**
     * Marks the user's question as FAILED without deleting it.
     * REQUIRES_NEW ensures this update gets its own transaction.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void markResponseFailed(UUID userMessageId) {

        Message userMessage = messageRepository
                .findById(userMessageId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User message not found"
                ));

        if (userMessage.getRole() != MessageRole.USER) {
            throw new IllegalStateException(
                    "Only user messages can have a response status"
            );
        }

        if (userMessage.getResponseStatus()
                == MessageResponseStatus.PENDING) {

            userMessage.setResponseStatus(
                    MessageResponseStatus.FAILED
            );

            messageRepository.save(userMessage);
        }
    }
}
