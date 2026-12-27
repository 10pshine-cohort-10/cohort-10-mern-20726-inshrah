DROP INDEX IF EXISTS idx_notes_user_trash;
DROP INDEX IF EXISTS idx_notes_user_archived;
DROP INDEX IF EXISTS idx_notes_user_pinned;
DROP INDEX IF EXISTS idx_notes_user_favourite;
DROP INDEX IF EXISTS idx_notes_user_category;
DROP INDEX IF EXISTS idx_notes_category_id;

ALTER TABLE notes
    DROP CONSTRAINT IF EXISTS notes_category_owner_fkey;

ALTER TABLE users
    DROP CONSTRAINT IF EXISTS users_token_version_check;

ALTER TABLE users
    DROP COLUMN IF EXISTS token_version;

ALTER TABLE notes
    DROP COLUMN IF EXISTS deleted_at,
    DROP COLUMN IF EXISTS is_archived,
    DROP COLUMN IF EXISTS is_pinned,
    DROP COLUMN IF EXISTS is_favourite,
    DROP COLUMN IF EXISTS category_id;

DROP INDEX IF EXISTS categories_user_name_ci_key;
DROP INDEX IF EXISTS idx_categories_user_id;

DROP TABLE IF EXISTS categories;
