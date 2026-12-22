CREATE TABLE student_practice_form_pdfs (
    form_id BIGINT NOT NULL PRIMARY KEY,
    data LONGBLOB NOT NULL,
    CONSTRAINT fk_student_practice_form_pdf_form
        FOREIGN KEY (form_id) REFERENCES student_practice_forms(id)
);

INSERT INTO student_practice_form_pdfs (form_id, data)
SELECT id, completed_pdf_data
FROM student_practice_forms
WHERE completed_pdf_data IS NOT NULL;

ALTER TABLE student_practice_forms DROP COLUMN completed_pdf_data;
