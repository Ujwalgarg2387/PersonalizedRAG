package com.example.personalized_rag.document.service;

import com.example.personalized_rag.document.dto.ExtractedPage;
import com.example.personalized_rag.document.dto.DocumentIndexingResponse;
import com.example.personalized_rag.document.entity.Document;
import com.example.personalized_rag.document.entity.DocumentStatus;
import com.example.personalized_rag.document.repository.DocumentRepository;

import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.VectorStore;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.file.Path;
import java.util.*;

@Service
public class DocumentIndexingService {

    private final DocumentRepository documentRepository;
    private final DocumentTextExtractor textExtractor;
    private final VectorStore vectorStore;
    private static final org.slf4j.Logger log =
            org.slf4j.LoggerFactory.getLogger(DocumentIndexingService.class);

    private final TokenTextSplitter textSplitter =
            TokenTextSplitter.builder()
                    .withChunkSize(800)
                    .withMinChunkSizeChars(350)
                    .withMinChunkLengthToEmbed(50)
                    .withMaxNumChunks(10000)
                    .withKeepSeparator(true)
                    .build();

    public DocumentIndexingService(
            DocumentRepository documentRepository,
            DocumentTextExtractor textExtractor,
            VectorStore vectorStore
    ) {
        this.documentRepository = documentRepository;
        this.textExtractor = textExtractor;
        this.vectorStore = vectorStore;
    }

    public DocumentIndexingResponse indexDocument(
            UUID documentId,
            UUID userId
    ) {

        Document document = documentRepository
                .findByIdAndUser_Id(documentId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Document not found"
                ));

        if (document.getStatus() == DocumentStatus.COMPLETED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Document has already been indexed"
            );
        }

        if (document.getStatus() == DocumentStatus.PROCESSING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Document is already being processed"
            );
        }

        document.setStatus(DocumentStatus.PROCESSING);
        document.setErrorMessage(null);
        documentRepository.save(document);

        try {

            // Step 1: Extract text from the uploaded file.
            List<ExtractedPage> pages = textExtractor.extract(
                    Path.of(document.getStoragePath())
            );

            // Step 2: Convert extracted pages into AI documents.
            List<org.springframework.ai.document.Document> pageDocuments = new ArrayList<>();

            for (ExtractedPage page : pages) {

                if (page.content() == null ||
                        page.content().isBlank()) {
                    continue;
                }

                Map<String, Object> metadata = new HashMap<>();

                metadata.put("user_id", userId.toString());
                metadata.put("document_id", documentId.toString());
                metadata.put(
                        "source_filename",
                        document.getOriginalFilename()
                );
                metadata.put("page_number", page.pageNumber());

                org.springframework.ai.document.Document aiDocument = new org.springframework.ai.document.Document(
                        page.content(),
                        metadata
                );

                pageDocuments.add(aiDocument);
            }

            if (pageDocuments.isEmpty()) {
                throw new IllegalStateException(
                        "No readable text found in document"
                );
            }

            // Step 3: Split pages into smaller chunks.
            List<org.springframework.ai.document.Document> chunks = new ArrayList<>();

            for (org.springframework.ai.document.Document pageDocument : pageDocuments) {

                List<org.springframework.ai.document.Document> pageChunks =
                        textSplitter.apply(
                                List.of(pageDocument)
                        );

                chunks.addAll(pageChunks);
            }

            if (chunks.isEmpty()) {
                throw new IllegalStateException(
                        "No valid text chunks generated"
                );
            }

            // Step 4: Add chunk indexes to metadata.
            List<org.springframework.ai.document.Document> indexedChunks = new ArrayList<>();

            for (int i = 0; i < chunks.size(); i++) {

                org.springframework.ai.document.Document chunk = chunks.get(i);

                Map<String, Object> metadata =
                        new HashMap<>(chunk.getMetadata());

                metadata.put("chunk_index", i);

                indexedChunks.add(
                        new org.springframework.ai.document.Document(
                                chunk.getText(),
                                metadata
                        )
                );
            }

            log.info("Total chunks to embed: {}", indexedChunks.size());

            // Step 5: Generate embeddings and store in pgvector.
            vectorStore.add(indexedChunks);

            // Step 6: Mark processing as completed.
            document.setStatus(DocumentStatus.COMPLETED);
            document.setErrorMessage(null);

            documentRepository.save(document);

            return new DocumentIndexingResponse(
                    document.getId(),
                    document.getOriginalFilename(),
                    "COMPLETED",
                    pages.size(),
                    indexedChunks.size(),
                    "Document successfully indexed"
            );

        } catch (Exception exception) {
            // Remove any chunks stored before the failure so a retry has no duplicates.
            try {
                vectorStore.delete("document_id == '" + documentId + "'");
            } catch (Exception cleanupException) {
                log.warn("Could not clean partial vectors for document {}: {}",
                        documentId, cleanupException.getMessage());
            }

            document.setStatus(DocumentStatus.FAILED);
            document.setErrorMessage(
                    exception.getMessage() != null
                            ? exception.getMessage()
                            : "Document indexing failed"
            );

            documentRepository.save(document);

            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "Document indexing failed: "
                            + exception.getMessage(),
                    exception
            );
        }
    }
}