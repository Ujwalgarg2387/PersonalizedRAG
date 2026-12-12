
package com.example.personalized_rag.memory.service;

import com.example.personalized_rag.memory.dto.ExtractedMemory;
import com.example.personalized_rag.memory.entity.MemorySource;
import com.example.personalized_rag.memory.entity.UserMemory;
import com.example.personalized_rag.memory.repository.UserMemoryRepository;
import com.example.personalized_rag.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class MemoryPersistenceService {

    private final UserMemoryRepository userMemoryRepository;
    private final UserRepository userRepository;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public int saveMemories(
            UUID userId,
            UUID conversationId,
            UUID messageId,
            List<ExtractedMemory> memories
    ) {

        // Obtain a JPA reference inside this transaction.
        var user = userRepository.getReferenceById(userId);

        int savedCount = 0;

        for (ExtractedMemory extracted : memories) {

            if (extracted == null
                    || extracted.content() == null
                    || extracted.category() == null
                    || extracted.importance() == null) {
                continue;
            }

            String content = extracted.content().trim();

            if (content.isBlank()
                    || content.length() > 5000
                    || extracted.importance() < 3
                    || extracted.importance() > 5) {
                continue;
            }

            boolean alreadyExists =
                    userMemoryRepository
                            .existsByUser_IdAndContentIgnoreCaseAndActiveTrue(
                                    userId,
                                    content
                            );

            if (alreadyExists) {
                continue;
            }

            UserMemory memory = new UserMemory();

            memory.setUser(user);
            memory.setContent(content);
            memory.setCategory(extracted.category());
            memory.setSourceType(MemorySource.CONVERSATION);
            memory.setSourceConversationId(conversationId);
            memory.setSourceMessageId(messageId);
            memory.setImportance(extracted.importance().shortValue());
            memory.setActive(true);

            userMemoryRepository.save(memory);

            savedCount++;
        }

        return savedCount;
    }
}
