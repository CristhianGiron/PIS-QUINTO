CREATE TABLE institution_agreement_documents (
    institution_id BIGINT NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    file_size BIGINT NOT NULL,
    data LONGBLOB NOT NULL,
    PRIMARY KEY (institution_id),
    CONSTRAINT fk_agreement_document_institution FOREIGN KEY (institution_id) REFERENCES institutions(id)
) ENGINE=InnoDB;

INSERT INTO institution_agreement_documents (institution_id, original_filename, file_size, data)
SELECT id,
       COALESCE(agreement_document_filename, 'convenio.pdf'),
       COALESCE(agreement_document_size, OCTET_LENGTH(agreement_document)),
       agreement_document
FROM institutions
WHERE agreement_document IS NOT NULL;

ALTER TABLE institutions
    DROP COLUMN agreement_document,
    DROP COLUMN agreement_document_filename,
    DROP COLUMN agreement_document_size;
