package com.example.personalized_rag.chat.repository;
import com.example.personalized_rag.chat.entity.Conversation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ConversationRepository
        extends JpaRepository<Conversation, UUID> {

    List<Conversation> findAllByUser_IdOrderByUpdatedAtDesc(UUID userId);

    Optional<Conversation> findByIdAndUser_Id(UUID id, UUID userId);

    boolean existsByIdAndUser_Id(UUID id, UUID userId);

    @Modifying
    @Query(value = """
    DELETE FROM conversations
    WHERE id = :conversationId
      AND user_id = :userId
    """, nativeQuery = true)
    int deleteByIdAndUserId(
            @Param("conversationId") UUID conversationId,
            @Param("userId") UUID userId
    );
}