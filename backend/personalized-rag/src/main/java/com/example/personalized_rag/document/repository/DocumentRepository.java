package com.example.personalized_rag.document.repository;
import com.example.personalized_rag.document.entity.Document;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DocumentRepository
        extends JpaRepository<Document, UUID> {

    List<Document> findAllByUser_IdOrderByCreatedAtDesc(UUID userId);

    Optional<Document> findByIdAndUser_Id(UUID id, UUID userId);

    long countByUser_Id(UUID userId);
}