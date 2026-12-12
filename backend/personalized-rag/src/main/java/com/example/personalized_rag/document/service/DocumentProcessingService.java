package com.example.personalized_rag.document.service;

import com.example.personalized_rag.document.dto.ExtractedPage;
import com.example.personalized_rag.document.dto.DocumentExtractionResponse;
import com.example.personalized_rag.document.entity.Document;
import com.example.personalized_rag.document.repository.DocumentRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

@Service
public class DocumentProcessingService {

    private final DocumentRepository documentRepository;
    private final DocumentTextExtractor textExtractor;

    public DocumentProcessingService(
            DocumentRepository documentRepository,
            DocumentTextExtractor textExtractor
    ) {
        this.documentRepository = documentRepository;
        this.textExtractor = textExtractor;
    }

    @Transactional(readOnly = true)
    public DocumentExtractionResponse extractDocument(
            UUID documentId,
            UUID userId
    ) {

        Document document = documentRepository
                .findByIdAndUser_Id(documentId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Document not found"
                ));

        try {

            Path filePath = Path.of(document.getStoragePath());

            List<ExtractedPage> pages =
                    textExtractor.extract(filePath);

            int totalCharacters = pages.stream()
                    .mapToInt(page -> page.content().length())
                    .sum();

            List<String> previews = pages.stream()
                    .map(page -> {
                        String content = page.content();

                        if (content.length() > 500) {
                            return "Page " + page.pageNumber()
                                    + ": "
                                    + content.substring(0, 500)
                                    + "...";
                        }

                        return "Page " + page.pageNumber()
                                + ": " + content;
                    })
                    .toList();

            return new DocumentExtractionResponse(
                    document.getId(),
                    document.getOriginalFilename(),
                    pages.size(),
                    totalCharacters,
                    previews
            );

        } catch (Exception exception) {

            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "Could not extract document text: "
                            + exception.getMessage(),
                    exception
            );
        }
    }
}