ALTER TABLE student_practice_forms
    ADD COLUMN completed_pdf_filename VARCHAR(255) NULL,
    ADD COLUMN completed_pdf_size BIGINT NULL,
    ADD COLUMN completed_pdf_data LONGBLOB NULL,
    ADD COLUMN completed_pdf_uploaded_by BIGINT NULL,
    ADD COLUMN completed_pdf_uploaded_at DATETIME(6) NULL,
    ADD CONSTRAINT fk_student_practice_form_completed_pdf_user
        FOREIGN KEY (completed_pdf_uploaded_by) REFERENCES accounts(id);
