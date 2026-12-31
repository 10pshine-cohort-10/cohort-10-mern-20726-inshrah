LOCK TABLE categories IN SHARE ROW EXCLUSIVE MODE;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM categories
        GROUP BY user_id, lower(btrim(name))
        HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Cannot roll back 0002_category_whitespace_uniqueness: category names conflict under the previous case-insensitive uniqueness rule.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM categories
        WHERE char_length(btrim(name)) NOT BETWEEN 1 AND 100
    ) THEN
        RAISE EXCEPTION
            'Cannot roll back 0002_category_whitespace_uniqueness: a category name violates the previous 1-100 character check.';
    END IF;
END;
$$;

ALTER TABLE categories
    ADD CONSTRAINT categories_name_check
    CHECK (char_length(btrim(name)) BETWEEN 1 AND 100);

CREATE UNIQUE INDEX categories_user_name_ci_key
    ON categories(user_id, lower(btrim(name)));

DROP INDEX IF EXISTS categories_user_name_ws_ci_key;

ALTER TABLE categories
    DROP CONSTRAINT categories_name_whitespace_check;
