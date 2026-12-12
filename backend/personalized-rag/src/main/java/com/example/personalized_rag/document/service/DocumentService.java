package com.example.personalized_rag.document.service;

import com.example.personalized_rag.document.dto.DocumentResponse;
import com.example.personalized_rag.document.entity.Document;
import com.example.personalized_rag.document.entity.DocumentStatus;
import com.example.personalized_rag.document.repository.DocumentRepository;
import com.example.personalized_rag.user.entity.User;
import com.example.personalized_rag.user.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.*;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final Path storageLocation;

    private static final Set<String> ALLOWED_EXTENSIONS =
            Set.of(".pdf", ".docx", ".txt");

    public DocumentService(
            DocumentRepository documentRepository,
            UserRepository userRepository,
            @Value("${app.storage.location}") String storageLocation
    ) {
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
        this.storageLocation = Paths.get(storageLocation)
                .toAbsolutePath()
                .normalize();

        try {
            Files.createDirectories(this.storageLocation);
        } catch (IOException exception) {
            throw new IllegalStateException(
                    "Could not initialize document storage", exception
            );
        }
    }

    @Transactional
    public DocumentResponse upload(UUID userId, MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Please select a file"
            );
        }

        if (file.getSize() > 20L * 1024 * 1024) {
            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    "File size must not exceed 20 MB"
            );
        }

        String originalFilename = file.getOriginalFilename();

        if (originalFilename == null || originalFilename.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid filename"
            );
        }

        String safeFilename = Paths.get(originalFilename)
                .getFileName()
                .toString();

        String extension = getExtension(safeFilename);

        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only PDF, DOCX and TXT files are supported"
            );
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"
                ));

        String storedFilename = UUID.randomUUID() + extension;
        Path destination = storageLocation.resolve(storedFilename)
                .normalize();

        if (!destination.startsWith(storageLocation)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid file path"
            );
        }

        try {
            Files.copy(file.getInputStream(), destination);

            Document document = new Document();
            document.setUser(user);
            document.setOriginalFilename(safeFilename);
            document.setContentType(file.getContentType());
            document.setFileSize(file.getSize());
            document.setStoragePath(destination.toString());
            document.setStatus(DocumentStatus.UPLOADED);

            try {
                Document saved = documentRepository.save(document);
                return DocumentResponse.from(saved);
            } catch (RuntimeException exception) {
                Files.deleteIfExists(destination);
                throw exception;
            }

        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Could not store uploaded file"
            );
        }
    }

    @Transactional(readOnly = true)
    public List<DocumentResponse> getAllDocuments(UUID userId) {
        return documentRepository
                .findAllByUser_IdOrderByCreatedAtDesc(userId)
                .stream()
                .map(DocumentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public DocumentResponse getDocument(UUID documentId, UUID userId) {

        Document document = documentRepository
                .findByIdAndUser_Id(documentId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Document not found"
                ));

        return DocumentResponse.from(document);
    }

    @Transactional
    public void deleteDocument(UUID documentId, UUID userId) {

        Document document = documentRepository
                .findByIdAndUser_Id(documentId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Document not found"
                ));

        try {
            Files.deleteIfExists(Paths.get(document.getStoragePath()));
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Could not delete document file"
            );
        }

        documentRepository.delete(document);
    }

    private String getExtension(String filename) {
        int index = filename.lastIndexOf('.');
        return index >= 0
                ? filename.substring(index).toLowerCase()
                : "";
    }
}
