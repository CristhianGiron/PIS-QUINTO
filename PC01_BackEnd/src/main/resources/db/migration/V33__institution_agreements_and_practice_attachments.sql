ALTER TABLE institutions
    ADD COLUMN agreement_document LONGBLOB NULL,
    ADD COLUMN agreement_document_filename VARCHAR(255) NULL,
    ADD COLUMN agreement_document_size BIGINT NULL;

CREATE TABLE practice_attachments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    enrollment_id BIGINT NOT NULL,
    uploaded_by BIGINT NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    description LONGTEXT NULL,
    file_size BIGINT NOT NULL,
    data LONGBLOB NOT NULL,
    uploaded_at DATETIME NOT NULL,
    deleted BIT NOT NULL DEFAULT 0,
    created_at DATETIME NULL,
    updated_at DATETIME NULL,
    deleted_at DATETIME NULL,
    PRIMARY KEY (id),
    KEY idx_practice_attachment_enrollment (enrollment_id, deleted, uploaded_at),
    CONSTRAINT fk_practice_attachment_enrollment FOREIGN KEY (enrollment_id) REFERENCES enrollments(id),
    CONSTRAINT fk_practice_attachment_uploader FOREIGN KEY (uploaded_by) REFERENCES accounts(id)
) ENGINE=InnoDB;
