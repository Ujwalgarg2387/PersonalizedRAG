ALTER TABLE documents ADD COLUMN content_hash VARCHAR(64);

CREATE INDEX idx_documents_user_content_hash
    ON documents(user_id, content_hash);