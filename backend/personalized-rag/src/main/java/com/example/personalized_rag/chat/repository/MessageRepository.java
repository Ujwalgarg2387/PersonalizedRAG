package com.example.personalized_rag.chat.repository;
import com.example.personalized_rag.chat.entity.Message;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface MessageRepository
        extends JpaRepository<Message, UUID> {

    List<Message> findAllByConversation_IdOrderByCreatedAtAsc(
            UUID conversationId
    );
    List<Message> findTop10ByConversation_IdOrderByCreatedAtDesc(UUID conversationId);
    void deleteAllByConversation_Id(UUID conversationId);

    @Query("""
    SELECT DISTINCT m
    FROM Message m
    LEFT JOIN FETCH m.citations
    JOIN m.conversation c
    WHERE c.id = :conversationId
      AND c.user.id = :userId
    ORDER BY m.createdAt ASC
    """)
    List<Message> findAllByConversationAndUser(
            @Param("conversationId") UUID conversationId,
            @Param("userId") UUID userId
    );
}