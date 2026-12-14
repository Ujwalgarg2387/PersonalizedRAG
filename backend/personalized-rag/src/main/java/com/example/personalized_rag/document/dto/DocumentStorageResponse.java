package com.example.personalized_rag.document.dto;

import java.util.List;
import java.util.Map;
import java.util.UUID;

public record DocumentStorageResponse(
        long totalStorageUsed,
        int totalFiles,
        Map<String, FileTypeStorage> storageByType,
        List<DocumentFileSize> files
) {

    public record FileTypeStorage(
            int fileCount,
            long totalSize
    ) {}

    public record DocumentFileSize(
            UUID id,
            String filename,
            String fileType,
            Long fileSize
    ) {}
}
