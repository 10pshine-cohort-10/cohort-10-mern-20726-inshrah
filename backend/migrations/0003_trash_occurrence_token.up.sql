ALTER TABLE notes
    ADD COLUMN trash_token uuid;

UPDATE notes
SET trash_token = md5(random()::text || clock_timestamp()::text || id::text)::uuid
WHERE deleted_at IS NOT NULL;

ALTER TABLE notes
    ADD CONSTRAINT notes_trash_token_state_check
        CHECK ((deleted_at IS NULL) = (trash_token IS NULL));

CREATE UNIQUE INDEX idx_notes_trash_token
    ON notes(trash_token)
    WHERE trash_token IS NOT NULL;
