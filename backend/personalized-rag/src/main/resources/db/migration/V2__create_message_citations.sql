
CREATE TABLE message_citations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    message_id UUID NOT NULL
        REFERENCES messages(id) ON DELETE CASCADE,

    document_id UUID NOT NULL,
    filename VARCHAR(500) NOT NULL,
    page_number INTEGER,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_citation_page
        CHECK (page_number IS NULL OR page_number > 0)
);

CREATE INDEX idx_message_citations_message_id
    ON message_citations(message_id);

CREATE INDEX idx_message_citations_document_id
    ON message_citations(document_id);
