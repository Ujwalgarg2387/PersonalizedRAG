package com.example.personalized_rag.document.service;

import com.example.personalized_rag.document.dto.DocumentResponse;
import com.example.personalized_rag.document.entity.Document;
import com.example.personalized_rag.document.entity.DocumentStatus;
import com.example.personalized_rag.document.repository.DocumentRepository;
import com.example.personalized_rag.user.entity.User;
import com.example.personalized_rag.user.repository.UserRepository;
import com.example.personalized_rag.document.dto.DocumentStorageResponse;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.io.InputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.ai.vectorstore.VectorStore;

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
    private final VectorStore vectorStore;

    private static final Set<String> ALLOWED_EXTENSIONS =
            Set.of(".pdf", ".docx", ".txt");

    public DocumentService(
            DocumentRepository documentRepository,
            UserRepository userRepository,
            VectorStore vectorStore,
            @Value("${app.storage.location}") String storageLocation
    ) {
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
        this.vectorStore = vectorStore;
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

        String contentHash = sha256(file);

        Optional<Document> existing =
                documentRepository.findByUser_IdAndContentHash(userId, contentHash);

        if (existing.isPresent()) {
            return DocumentResponse.from(existing.get());
        }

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
            document.setContentHash(contentHash);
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

    private String sha256(MultipartFile file) {
        try (InputStream in = file.getInputStream()) {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] buffer = new byte[8192];
            int read;
            while ((read = in.read(buffer)) != -1) {
                digest.update(buffer, 0, read);
            }
            return HexFormat.of().formatHex(digest.digest());
        } catch (IOException | NoSuchAlgorithmException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "Could not read uploaded file"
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
    public DocumentStorageResponse getStorageUsage(UUID userId) {

        List<Document> documents =
                documentRepository.findAllByUser_IdOrderByCreatedAtDesc(userId);

        Map<String, Long> sizeByType = new LinkedHashMap<>();
        Map<String, Integer> countByType = new LinkedHashMap<>();

        sizeByType.put("PDF", 0L);
        sizeByType.put("DOCX", 0L);
        sizeByType.put("TXT", 0L);

        countByType.put("PDF", 0);
        countByType.put("DOCX", 0);
        countByType.put("TXT", 0);

        List<DocumentStorageResponse.DocumentFileSize> files =
                new ArrayList<>();

        long totalStorageUsed = 0L;

        for (Document document : documents) {

            String filename = document.getOriginalFilename();
            String extension = getExtension(filename);

            String fileType = switch (extension) {
                case ".pdf" -> "PDF";
                case ".docx" -> "DOCX";
                case ".txt" -> "TXT";
                default -> null;
            };

            // Ignore unsupported file types, if any legacy records exist.
            if (fileType == null) {
                continue;
            }

            Long fileSize = document.getFileSize();

            sizeByType.merge(fileType, fileSize, Long::sum);
            countByType.merge(fileType, 1, Integer::sum);

            totalStorageUsed += fileSize;

            files.add(
                    new DocumentStorageResponse.DocumentFileSize(
                            document.getId(),
                            filename,
                            fileType,
                            fileSize
                    )
            );
        }

        Map<String, DocumentStorageResponse.FileTypeStorage> storageByType =
                new LinkedHashMap<>();

        for (String type : List.of("PDF", "DOCX", "TXT")) {
            storageByType.put(
                    type,
                    new DocumentStorageResponse.FileTypeStorage(
                            countByType.get(type),
                            sizeByType.get(type)
                    )
            );
        }

        return new DocumentStorageResponse(
                totalStorageUsed,
                files.size(),
                storageByType,
                files
        );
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


    @Transactional(readOnly = true)
    public ResponseEntity<Resource> downloadDocument(UUID documentId, UUID userId) {
        return getDocumentFile(documentId, userId, false);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Resource> previewDocument(UUID documentId, UUID userId) {
        return getDocumentFile(documentId, userId, true);
    }

    private ResponseEntity<Resource> getDocumentFile(
            UUID documentId,
            UUID userId,
            boolean preview
    ) {
        Document document = documentRepository
                .findByIdAndUser_Id(documentId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Document not found"
                ));

        String filename = document.getOriginalFilename();
        String extension = getExtension(filename);

        MediaType mediaType = switch (extension) {
            case ".pdf" -> MediaType.APPLICATION_PDF;
            case ".txt" -> MediaType.TEXT_PLAIN;
            case ".docx" -> MediaType.parseMediaType(
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            );
            default -> MediaType.APPLICATION_OCTET_STREAM;
        };

        if (preview && !extension.equals(".pdf") && !extension.equals(".txt")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Preview is available only for PDF and TXT files"
            );
        }

        Path filePath = Paths.get(document.getStoragePath())
                .toAbsolutePath()
                .normalize();

        // Ensure the requested file belongs to the configured storage directory.
        if (!filePath.startsWith(storageLocation)) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Invalid document storage path"
            );
        }

        if (!Files.isRegularFile(filePath)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Document file not found"
            );
        }

        try {
            Resource resource = new FileSystemResource(filePath);

            ContentDisposition disposition = preview
                    ? ContentDisposition.inline()
                    .filename(filename, StandardCharsets.UTF_8)
                    .build()
                    : ContentDisposition.attachment()
                    .filename(filename, StandardCharsets.UTF_8)
                    .build();

            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .contentLength(Files.size(filePath))
                    .header(
                            HttpHeaders.CONTENT_DISPOSITION,
                            disposition.toString()
                    )
                    .body(resource);

        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Could not read document file"
            );
        }
    }


    @Transactional
    public void deleteDocument(UUID documentId, UUID userId) {

        Document document = documentRepository
                .findByIdAndUser_Id(documentId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Document not found"
                ));

        try {
            vectorStore.delete("document_id == '" + documentId + "'");
        } catch (Exception exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Could not delete document embeddings"
            );
        }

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
