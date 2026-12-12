package com.example.personalized_rag.memory.repository;

import com.example.personalized_rag.memory.entity.MemoryCategory;
import com.example.personalized_rag.memory.entity.UserMemory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserMemoryRepository
        extends JpaRepository<UserMemory, UUID> {

    List<UserMemory> findAllByUser_IdAndActiveTrueOrderByUpdatedAtDesc(
            UUID userId
    );

    List<UserMemory> findAllByUser_IdOrderByUpdatedAtDesc(
            UUID userId
    );

    Optional<UserMemory> findByIdAndUser_Id(
            UUID memoryId,
            UUID userId
    );

    long countByUser_IdAndActiveTrue(UUID userId);

    List<UserMemory> findAllByUser_IdAndCategoryAndActiveTrue(
            UUID userId,
            MemoryCategory category
    );

    boolean existsByUser_IdAndContentIgnoreCaseAndActiveTrue(
            UUID userId,
            String content
    );

    List<UserMemory> findTop50ByUser_IdAndActiveTrueOrderByImportanceDescUpdatedAtDesc(
            UUID userId
    );

}
