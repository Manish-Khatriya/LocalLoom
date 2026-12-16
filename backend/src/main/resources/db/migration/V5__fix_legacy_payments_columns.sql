-- ==========================================================
-- LocalService Marketplace - V5 Fix Legacy payments Columns
-- Safely drops leftover NOT NULL columns from an older schema
-- (e.g. order_id, payment_id, signature, user_id, method) on
-- payments if present. Compatible with MySQL 8 and TiDB.
-- ==========================================================

SET @c1 := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'payments' AND column_name = 'order_id');
SET @s1 := IF(@c1 > 0, 'ALTER TABLE payments DROP COLUMN order_id', 'SELECT 1');
PREPARE st1 FROM @s1; EXECUTE st1; DEALLOCATE PREPARE st1;

SET @c2 := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'payments' AND column_name = 'payment_id');
SET @s2 := IF(@c2 > 0, 'ALTER TABLE payments DROP COLUMN payment_id', 'SELECT 1');
PREPARE st2 FROM @s2; EXECUTE st2; DEALLOCATE PREPARE st2;

SET @c3 := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'payments' AND column_name = 'signature');
SET @s3 := IF(@c3 > 0, 'ALTER TABLE payments DROP COLUMN signature', 'SELECT 1');
PREPARE st3 FROM @s3; EXECUTE st3; DEALLOCATE PREPARE st3;

SET @c4 := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'payments' AND column_name = 'user_id');
SET @s4 := IF(@c4 > 0, 'ALTER TABLE payments DROP COLUMN user_id', 'SELECT 1');
PREPARE st4 FROM @s4; EXECUTE st4; DEALLOCATE PREPARE st4;

SET @c5 := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'payments' AND column_name = 'method');
SET @s5 := IF(@c5 > 0, 'ALTER TABLE payments DROP COLUMN method', 'SELECT 1');
PREPARE st5 FROM @s5; EXECUTE st5; DEALLOCATE PREPARE st5;
