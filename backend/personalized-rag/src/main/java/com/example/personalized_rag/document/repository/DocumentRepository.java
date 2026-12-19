package com.example.personalized_rag.document.repository;
import com.example.personalized_rag.document.entity.Document;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DocumentRepository
        extends JpaRepository<Document, UUID> {

    List<Document> findAllByUser_IdOrderByCreatedAtDesc(UUID userId);

    Optional<Document> findByIdAndUser_Id(UUID id, UUID userId);

    long countByUser_Id(UUID userId);

    Optional<Document> findByUser_IdAndContentHash(UUID userId, String contentHash);

    @Query("""
        select d.originalFilename from Document d
        where d.user.id = :userId
          and d.status = com.example.personalized_rag.document.entity.DocumentStatus.COMPLETED
        order by d.createdAt desc
        """)
    List<String> findCompletedFilenames(@Param("userId") UUID userId);
}