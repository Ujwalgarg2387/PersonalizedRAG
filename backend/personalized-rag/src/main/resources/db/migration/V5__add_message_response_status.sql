ALTER TABLE messages
ADD COLUMN response_status VARCHAR(20);

-- Existing user messages already belong to completed chat turns.
--UPDATE messages
--SET response_status = 'COMPLETED'
--WHERE role = 'USER';

-- Only USER messages can have a response status.
ALTER TABLE messages
ADD CONSTRAINT chk_message_response_status
CHECK (
    (
        role = 'USER'
        AND response_status IN ('PENDING', 'COMPLETED', 'FAILED')
    )
    OR
    (
        role <> 'USER'
        AND response_status IS NULL
    )
);
