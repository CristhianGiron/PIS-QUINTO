CREATE TABLE person_academic_titles (
    person_id BIGINT NOT NULL,
    title_order INT NOT NULL,
    academic_title VARCHAR(160) NOT NULL,
    PRIMARY KEY (person_id, title_order),
    CONSTRAINT fk_person_academic_titles_person
        FOREIGN KEY (person_id) REFERENCES persons (id) ON DELETE CASCADE
);
