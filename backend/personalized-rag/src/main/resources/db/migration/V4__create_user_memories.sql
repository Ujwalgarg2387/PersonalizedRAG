
CREATE TABLE user_memories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL,

    content TEXT NOT NULL,

    category VARCHAR(30) NOT NULL,

    source_type VARCHAR(20) NOT NULL DEFAULT 'CONVERSATION',

    source_conversation_id UUID,

    source_message_id UUID,

    importance SMALLINT NOT NULL DEFAULT 3,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_user_memories_user
        FOREIGN KEY (user_id)
        REFERENCES app_users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_user_memories_conversation
        FOREIGN KEY (source_conversation_id)
        REFERENCES conversations(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_user_memories_message
        FOREIGN KEY (source_message_id)
        REFERENCES messages(id)
        ON DELETE SET NULL,

    CONSTRAINT chk_user_memories_category
        CHECK (
            category IN (
                'PROFILE',
                'PREFERENCE',
                'PROJECT',
                'GOAL',
                'OTHER'
            )
        ),

    CONSTRAINT chk_user_memories_source
        CHECK (
            source_type IN (
                'CONVERSATION',
                'MANUAL'
            )
        ),

    CONSTRAINT chk_user_memories_importance
        CHECK (importance BETWEEN 1 AND 5),

    CONSTRAINT chk_user_memories_content
        CHECK (LENGTH(TRIM(content)) > 0)
);

CREATE INDEX idx_user_memories_user_active
    ON user_memories(user_id, is_active);

CREATE INDEX idx_user_memories_user_category
    ON user_memories(user_id, category);

CREATE INDEX idx_user_memories_created_at
    ON user_memories(user_id, created_at DESC);
