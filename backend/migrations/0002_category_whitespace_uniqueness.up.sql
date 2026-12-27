LOCK TABLE categories IN SHARE ROW EXCLUSIVE MODE;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM categories
        GROUP BY
            user_id,
            lower(regexp_replace(
                name,
                '^[[:space:]]+|[[:space:]]+$',
                '',
                'g'
            ))
        HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Cannot apply 0002_category_whitespace_uniqueness: category names collide after case-insensitive whitespace normalization.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM categories
        WHERE char_length(regexp_replace(
            name,
            '^[[:space:]]+|[[:space:]]+$',
            '',
            'g'
        )) NOT BETWEEN 1 AND 100
    ) THEN
        RAISE EXCEPTION
            'Cannot apply 0002_category_whitespace_uniqueness: a category name is empty after whitespace normalization.';
    END IF;
END;
$$;

ALTER TABLE categories
    ADD CONSTRAINT categories_name_whitespace_check
    CHECK (
        char_length(regexp_replace(
            name,
            '^[[:space:]]+|[[:space:]]+$',
            '',
            'g'
        )) BETWEEN 1 AND 100
    );

CREATE UNIQUE INDEX categories_user_name_ws_ci_key
    ON categories(
        user_id,
        lower(regexp_replace(
            name,
            '^[[:space:]]+|[[:space:]]+$',
            '',
            'g'
        ))
    );

DROP INDEX IF EXISTS categories_user_name_ci_key;

ALTER TABLE categories
    DROP CONSTRAINT categories_name_check;
