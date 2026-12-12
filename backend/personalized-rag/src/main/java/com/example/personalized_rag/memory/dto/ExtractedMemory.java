package com.example.personalized_rag.memory.dto;

import com.example.personalized_rag.memory.entity.MemoryCategory;

public record ExtractedMemory(
        String content,
        MemoryCategory category,
        Integer importance
) {}
