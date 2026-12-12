package com.example.personalized_rag.memory.dto;

import java.util.List;

public record MemoryExtractionResult(
        List<ExtractedMemory> memories
) {}
