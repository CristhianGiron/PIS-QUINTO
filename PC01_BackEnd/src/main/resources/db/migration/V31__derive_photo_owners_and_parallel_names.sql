-- V30 already verified every old photo owner and cached parallel name.
-- Drop only redundant operational references, preserving blobs, tokens and history.
SET @sgp_photo_drop_fks = (
    SELECT GROUP_CONCAT(DISTINCT CONCAT('DROP FOREIGN KEY `',CONSTRAINT_NAME,'`') SEPARATOR ', ')
    FROM information_schema.KEY_COLUMN_USAGE
    WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='practice_photos'
      AND COLUMN_NAME IN ('student_id','course_id') AND REFERENCED_TABLE_NAME IS NOT NULL
);
SET @sgp_photo_ddl = IF(@sgp_photo_drop_fks IS NULL, 'SELECT 1', CONCAT('ALTER TABLE practice_photos ',@sgp_photo_drop_fks));
PREPARE sgp_photo_statement FROM @sgp_photo_ddl;
EXECUTE sgp_photo_statement;
DEALLOCATE PREPARE sgp_photo_statement;
ALTER TABLE practice_photos DROP COLUMN student_id, DROP COLUMN course_id;
ALTER TABLE grade_parallels DROP COLUMN name;
