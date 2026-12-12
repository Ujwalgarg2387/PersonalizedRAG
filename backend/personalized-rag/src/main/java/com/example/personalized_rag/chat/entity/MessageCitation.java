package com.example.personalized_rag.chat.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "message_citations")
public class MessageCitation {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "message_id", nullable = false)
    private Message message;

    @Column(name = "document_id", nullable = false)
    private UUID documentId;

    @Column(nullable = false, length = 500)
    private String filename;

    @Column(name = "page_number")
    private Integer pageNumber;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public MessageCitation() {
    }

    public MessageCitation(
            UUID documentId,
            String filename,
            Integer pageNumber
    ) {
        this.documentId = documentId;
        this.filename = filename;
        this.pageNumber = pageNumber;
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }

    public UUID getId() {
        return id;
    }

    public Message getMessage() {
        return message;
    }

    public void setMessage(Message message) {
        this.message = message;
    }

    public UUID getDocumentId() {
        return documentId;
    }

    public String getFilename() {
        return filename;
    }

    public Integer getPageNumber() {
        return pageNumber;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
