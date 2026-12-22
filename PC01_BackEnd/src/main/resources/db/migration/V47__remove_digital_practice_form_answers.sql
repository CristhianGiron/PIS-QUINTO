DROP TABLE IF EXISTS student_practice_form_answer_options;
DROP TABLE IF EXISTS student_practice_form_answers;
DROP TABLE IF EXISTS student_practice_form_responses;

ALTER TABLE student_practice_forms
    MODIFY COLUMN status ENUM('ANSWERED', 'DRAFT', 'SENT', 'PDF_RECEIVED') NOT NULL;

UPDATE student_practice_forms
SET status = 'SENT'
WHERE status = 'ANSWERED' AND completed_pdf_filename IS NULL;

UPDATE student_practice_forms
SET status = 'PDF_RECEIVED'
WHERE status = 'ANSWERED';

ALTER TABLE student_practice_forms
    MODIFY COLUMN status ENUM('DRAFT', 'SENT', 'PDF_RECEIVED') NOT NULL;

ALTER TABLE student_practice_forms
    DROP COLUMN answered_at;
