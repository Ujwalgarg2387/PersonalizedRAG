
CREATE TABLE user_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL UNIQUE,

    preferred_language VARCHAR(50) NOT NULL DEFAULT 'English',

    response_style VARCHAR(30) NOT NULL DEFAULT 'DETAILED',

    custom_instructions TEXT,

    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_user_preferences_user
        FOREIGN KEY (user_id)
        REFERENCES app_users(id)
        ON DELETE CASCADE,

    CONSTRAINT chk_response_style
        CHECK (
            response_style IN (
                'CONCISE',
                'DETAILED',
                'TECHNICAL',
                'SIMPLE'
            )
        )
);

CREATE INDEX idx_user_preferences_user_id
    ON user_preferences(user_id);
