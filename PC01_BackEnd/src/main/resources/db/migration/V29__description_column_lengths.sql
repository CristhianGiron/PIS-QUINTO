-- Match request validation without changing the already applied V28 migration.
-- Widening retains existing descriptions and does not update application records.
ALTER TABLE subjects MODIFY COLUMN description VARCHAR(800);
ALTER TABLE faculties MODIFY COLUMN description VARCHAR(500);
ALTER TABLE careers MODIFY COLUMN description VARCHAR(500);
