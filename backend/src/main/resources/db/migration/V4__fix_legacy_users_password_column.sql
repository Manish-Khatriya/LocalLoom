-- ==========================================================
-- LocalService Marketplace - V4 Fix Legacy users.password Column
-- Drops leftover NOT NULL `password` column if present in an
-- existing cloud database (compatible with MySQL 8 and TiDB).
-- ==========================================================

SET @has_legacy_password := (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'users'
      AND column_name = 'password'
);

SET @ddl := IF(
    @has_legacy_password > 0,
    'ALTER TABLE users DROP COLUMN password',
    'SELECT 1'
);

PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
