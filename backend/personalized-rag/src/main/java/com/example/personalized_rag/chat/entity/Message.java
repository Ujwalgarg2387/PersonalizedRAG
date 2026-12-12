package com.example.personalized_rag.chat.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;
import jakarta.persistence.CascadeType;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "messages",
        indexes = {
                @Index(name = "idx_messages_conversation_id",
                        columnList = "conversation_id"),
                @Index(name = "idx_messages_created_at",
                        columnList = "conversation_id, created_at")
        })
@Getter
@Setter
@NoArgsConstructor()
public class Message {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "conversation_id", nullable = false)
    private Conversation conversation;

    @OneToMany(
            mappedBy = "message",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    @OrderBy("createdAt ASC")
    private List<MessageCitation> citations = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MessageRole role;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Enumerated(EnumType.STRING)
    @Column(name = "response_status", length = 20)
    private MessageResponseStatus responseStatus;


    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public Message(Conversation conversation,
                   MessageRole role,
                   String content) {
        this.conversation = conversation;
        this.role = role;
        this.content = content;
        if (role == MessageRole.USER) {
            this.responseStatus = MessageResponseStatus.PENDING;
        }
    }

    @PrePersist
    protected void onCreate() {
        createdAt = Instant.now();
    }

    public void addCitation(MessageCitation citation) {
        citations.add(citation);
        citation.setMessage(this);
    }
}
