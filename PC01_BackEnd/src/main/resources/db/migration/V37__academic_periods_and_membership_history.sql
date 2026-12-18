CREATE TABLE academic_periods (
    id BIGINT NOT NULL AUTO_INCREMENT,
    institution_id BIGINT NOT NULL,
    code VARCHAR(40) NOT NULL,
    name VARCHAR(120) NOT NULL,
    start_date DATE NULL,
    end_date DATE NULL,
    active BIT NOT NULL DEFAULT b'0',
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_academic_period_institution_code UNIQUE (institution_id, code),
    CONSTRAINT fk_academic_period_institution FOREIGN KEY (institution_id) REFERENCES institutions(id)
);

ALTER TABLE courses ADD COLUMN academic_period_id BIGINT NULL;
ALTER TABLE courses ADD INDEX ix_courses_academic_period (academic_period_id);
ALTER TABLE courses ADD CONSTRAINT fk_courses_academic_period FOREIGN KEY (academic_period_id) REFERENCES academic_periods(id);

ALTER TABLE course_student_memberships ADD COLUMN active_period_id BIGINT NULL;
ALTER TABLE course_student_memberships ADD INDEX ix_membership_active_period (active_period_id);
ALTER TABLE course_student_memberships ADD UNIQUE KEY uk_student_active_period (student_id, active_period_id);
ALTER TABLE course_student_memberships ADD CONSTRAINT fk_membership_active_period FOREIGN KEY (active_period_id) REFERENCES academic_periods(id);
