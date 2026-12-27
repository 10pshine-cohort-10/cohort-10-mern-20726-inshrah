CREATE TABLE categories (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id integer NOT NULL,
    name varchar(100) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT categories_user_id_fkey
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT categories_name_check
        CHECK (char_length(btrim(name)) BETWEEN 1 AND 100),

    CONSTRAINT categories_id_user_id_key
        UNIQUE (id, user_id)
);

CREATE INDEX idx_categories_user_id
    ON categories(user_id);

CREATE UNIQUE INDEX categories_user_name_ci_key
    ON categories(user_id, lower(btrim(name)));

ALTER TABLE notes
    ADD COLUMN category_id integer;

ALTER TABLE notes
    ADD COLUMN is_favourite boolean NOT NULL DEFAULT false;

ALTER TABLE notes
    ADD COLUMN is_pinned boolean NOT NULL DEFAULT false;

ALTER TABLE notes
    ADD COLUMN is_archived boolean NOT NULL DEFAULT false;

ALTER TABLE notes
    ADD COLUMN deleted_at timestamptz;

ALTER TABLE users
    ADD COLUMN token_version integer NOT NULL DEFAULT 0;

ALTER TABLE users
    ADD CONSTRAINT users_token_version_check
        CHECK (token_version >= 0);

ALTER TABLE notes
    ADD CONSTRAINT notes_category_owner_fkey
        FOREIGN KEY (category_id, user_id)
        REFERENCES categories(id, user_id)
        ON DELETE SET NULL (category_id);

CREATE INDEX idx_notes_category_id
    ON notes(category_id);

CREATE INDEX idx_notes_user_category
    ON notes(user_id, category_id)
    WHERE deleted_at IS NULL;

CREATE INDEX idx_notes_user_favourite
    ON notes(user_id, updated_at DESC)
    WHERE is_favourite = true
      AND deleted_at IS NULL;

CREATE INDEX idx_notes_user_pinned
    ON notes(user_id, updated_at DESC)
    WHERE is_pinned = true
      AND deleted_at IS NULL;

CREATE INDEX idx_notes_user_archived
    ON notes(user_id, updated_at DESC)
    WHERE is_archived = true
      AND deleted_at IS NULL;

CREATE INDEX idx_notes_user_trash
    ON notes(user_id, deleted_at DESC)
    WHERE deleted_at IS NOT NULL;
