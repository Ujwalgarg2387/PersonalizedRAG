package com.example.personalized_rag.memory.dto;

import jakarta.validation.constraints.NotNull;

public record UpdateMemoryStatusRequest(

        @NotNull(message = "Active status is required")
        Boolean active

) {}
