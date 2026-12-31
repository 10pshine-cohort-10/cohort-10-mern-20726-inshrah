DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM notes WHERE deleted_at IS NOT NULL) THEN
        RAISE EXCEPTION
            'Cannot roll back trash occurrence tokens while trashed notes exist; restore or permanently delete them first.';
    END IF;
END;
$$;

DROP INDEX IF EXISTS idx_notes_trash_token;

ALTER TABLE notes
    DROP CONSTRAINT IF EXISTS notes_trash_token_state_check;

ALTER TABLE notes
    DROP COLUMN IF EXISTS trash_token;
