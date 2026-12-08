-- Keep historical document snapshots and all application records intact.
-- Validate the whole upgrade BEFORE permanent DDL (MySQL DDL is not transactional).
-- A conflicting dataset must be reconciled explicitly; never select or delete a winner.
DROP TEMPORARY TABLE IF EXISTS sgp_normalization_guard;
CREATE TEMPORARY TABLE sgp_normalization_guard (
    valid_data TINYINT NOT NULL,
    CONSTRAINT ck_normalization_requires_consistent_data CHECK (valid_data = 1)
);
INSERT INTO sgp_normalization_guard (valid_data)
SELECT CASE WHEN
    EXISTS (SELECT 1 FROM student_practice_form_answers GROUP BY response_id,question_id HAVING COUNT(*) > 1)
    OR EXISTS (SELECT 1 FROM student_practice_form_answers a
        JOIN student_practice_form_questions q ON q.id=a.question_id
        JOIN student_practice_form_responses r ON r.id=a.response_id WHERE q.form_id<>r.form_id)
    OR EXISTS (SELECT 1 FROM subjects WHERE (academic_cycle_id IS NOT NULL OR course_id IS NOT NULL)
        AND (grade_id IS NOT NULL OR grade_parallel_id IS NOT NULL))
    OR EXISTS (SELECT 1 FROM subjects s JOIN grade_parallels p ON p.id=s.grade_parallel_id
        WHERE s.grade_id IS NOT NULL AND s.grade_id<>p.grade_id)
    OR EXISTS (SELECT 1 FROM enrollments e JOIN practice_offerings p ON p.id=e.practice_id
        WHERE e.course_id IS NOT NULL AND e.course_id<>p.course_id)
    OR EXISTS (SELECT 1 FROM enrollments e JOIN course_groups g ON g.id=e.course_group_id
        WHERE e.course_id IS NOT NULL AND e.course_id<>g.course_id)
    OR EXISTS (SELECT 1 FROM institutions i JOIN parishes p ON p.id=i.parish_id
        WHERE i.canton_id IS NOT NULL AND i.canton_id<>p.canton_id)
    OR EXISTS (SELECT 1 FROM institutions i JOIN cantons c ON c.id=i.canton_id
        WHERE i.province_id IS NOT NULL AND i.province_id<>c.province_id)
    OR EXISTS (SELECT 1 FROM course_student_memberships WHERE active=0 AND active_cycle_id IS NOT NULL)
THEN 0 ELSE 1 END;
DROP TEMPORARY TABLE sgp_normalization_guard;

ALTER TABLE student_practice_form_answers ADD CONSTRAINT uk_form_answer_response_question UNIQUE(response_id,question_id);
ALTER TABLE subjects ADD CONSTRAINT ck_subject_exclusive_scope CHECK (
    NOT ((academic_cycle_id IS NOT NULL OR course_id IS NOT NULL)
        AND (grade_id IS NOT NULL OR grade_parallel_id IS NOT NULL))
);
ALTER TABLE course_student_memberships ADD CONSTRAINT ck_membership_inactive_cycle CHECK (active=1 OR active_cycle_id IS NULL);

-- Explicit unique referenced keys are required by MySQL 8.4; do not rely on
-- deprecated foreign keys referencing only a prefix of a nonunique index.
ALTER TABLE grade_parallels ADD CONSTRAINT uk_parallel_id_grade UNIQUE(id,grade_id);
ALTER TABLE subjects ADD CONSTRAINT fk_subject_parallel_grade FOREIGN KEY(grade_parallel_id,grade_id) REFERENCES grade_parallels(id,grade_id);
ALTER TABLE practice_offerings ADD CONSTRAINT uk_offering_id_course UNIQUE(id,course_id);
ALTER TABLE course_groups ADD CONSTRAINT uk_group_id_course UNIQUE(id,course_id);
ALTER TABLE enrollments ADD CONSTRAINT fk_enrollment_practice_course FOREIGN KEY(practice_id,course_id) REFERENCES practice_offerings(id,course_id);
ALTER TABLE enrollments ADD CONSTRAINT fk_enrollment_group_course FOREIGN KEY(course_group_id,course_id) REFERENCES course_groups(id,course_id);
ALTER TABLE cantons ADD CONSTRAINT uk_canton_id_province UNIQUE(id,province_id);
ALTER TABLE parishes ADD CONSTRAINT uk_parish_id_canton UNIQUE(id,canton_id);
ALTER TABLE institutions ADD CONSTRAINT fk_institution_parish_canton FOREIGN KEY(parish_id,canton_id) REFERENCES parishes(id,canton_id);
ALTER TABLE institutions ADD CONSTRAINT fk_institution_canton_province FOREIGN KEY(canton_id,province_id) REFERENCES cantons(id,province_id);
