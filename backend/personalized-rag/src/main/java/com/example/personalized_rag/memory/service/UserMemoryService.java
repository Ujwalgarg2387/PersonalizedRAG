package com.example.personalized_rag.memory.service;

import com.example.personalized_rag.memory.dto.CreateMemoryRequest;
import com.example.personalized_rag.memory.dto.MemoryResponse;
import com.example.personalized_rag.memory.dto.UpdateMemoryRequest;
import com.example.personalized_rag.memory.dto.UpdateMemoryStatusRequest;
import com.example.personalized_rag.memory.entity.MemorySource;
import com.example.personalized_rag.memory.entity.UserMemory;
import com.example.personalized_rag.memory.repository.UserMemoryRepository;
import com.example.personalized_rag.user.entity.User;
import com.example.personalized_rag.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

//This service is used to extract and save important memories from user's input
// manually when user can create his own memory by himself if he wants, but we
// modified it to do automatically from backend

@Service
@RequiredArgsConstructor
@Transactional
public class UserMemoryService {

    private final UserMemoryRepository userMemoryRepository;
    private final UserRepository userRepository;

    public MemoryResponse createMemory(
            UUID userId,
            CreateMemoryRequest request
    ) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));

        UserMemory memory = new UserMemory();

        memory.setUser(user);
        memory.setContent(request.content().trim());
        memory.setCategory(request.category());
        memory.setSourceType(MemorySource.MANUAL);
        memory.setImportance(request.importance());
        memory.setActive(true);

        UserMemory savedMemory = userMemoryRepository.save(memory);

        return MemoryResponse.from(savedMemory);
    }

    @Transactional(readOnly = true)
    public List<MemoryResponse> getAllMemories(UUID userId) {

        return userMemoryRepository
                .findAllByUser_IdOrderByUpdatedAtDesc(userId)
                .stream()
                .map(MemoryResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MemoryResponse> getActiveMemories(UUID userId) {

        return userMemoryRepository
                .findAllByUser_IdAndActiveTrueOrderByUpdatedAtDesc(userId)
                .stream()
                .map(MemoryResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public MemoryResponse getMemory(
            UUID memoryId,
            UUID userId
    ) {
        UserMemory memory = getOwnedMemory(memoryId, userId);

        return MemoryResponse.from(memory);
    }

    public MemoryResponse updateMemory(
            UUID memoryId,
            UUID userId,
            UpdateMemoryRequest request
    ) {
        UserMemory memory = getOwnedMemory(memoryId, userId);

        memory.setContent(request.content().trim());
        memory.setCategory(request.category());
        memory.setImportance(request.importance());

        UserMemory updatedMemory = userMemoryRepository.save(memory);

        return MemoryResponse.from(updatedMemory);
    }

    public MemoryResponse updateMemoryStatus(
            UUID memoryId,
            UUID userId,
            UpdateMemoryStatusRequest request
    ) {
        UserMemory memory = getOwnedMemory(memoryId, userId);

        memory.setActive(request.active());

        UserMemory updatedMemory = userMemoryRepository.save(memory);

        return MemoryResponse.from(updatedMemory);
    }

    public void deleteMemory(UUID memoryId, UUID userId) {

        UserMemory memory = getOwnedMemory(memoryId, userId);

        userMemoryRepository.delete(memory);
    }

    private UserMemory getOwnedMemory(
            UUID memoryId,
            UUID userId
    ) {
        return userMemoryRepository
                .findByIdAndUser_Id(memoryId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Memory not found"
                ));
    }
}
