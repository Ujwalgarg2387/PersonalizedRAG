package com.example.personalized_rag.memory.dto;

import com.example.personalized_rag.memory.entity.MemoryCategory;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateMemoryRequest(

        @NotBlank(message = "Memory content is required")
        @Size(max = 5000, message = "Memory content cannot exceed 5000 characters")
        String content,

        @NotNull(message = "Memory category is required")
        MemoryCategory category,

        @NotNull(message = "Importance is required")
        @Min(1)
        @Max(5)
        Short importance

) {}

