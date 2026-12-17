ALTER TABLE practice_offerings
    ADD COLUMN cover_image_id BIGINT NULL,
    ADD CONSTRAINT uk_practice_offering_cover_image UNIQUE (cover_image_id),
    ADD CONSTRAINT fk_practice_offering_cover_image FOREIGN KEY (cover_image_id) REFERENCES entity_images(id);
