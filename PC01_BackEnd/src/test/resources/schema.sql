CREATE TABLE IF NOT EXISTS institution_agreement_documents (
    institution_id BIGINT NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    file_size BIGINT NOT NULL,
    data BLOB NOT NULL,
    PRIMARY KEY (institution_id)
);
