-- Refuse conflicting installations before ANY permanent DDL or data backfill.
-- No record is deleted or selected as a duplicate winner. Keep V1-V29 unchanged.
CREATE TEMPORARY TABLE sgp_v30_guard (
    valid_data TINYINT NOT NULL,
    CONSTRAINT ck_v30_reconcile_conflicts_before_upgrade CHECK (valid_data = 1)
);
INSERT INTO sgp_v30_guard SELECT CASE WHEN
    EXISTS (SELECT 1 FROM academic_cycles WHERE career_id IS NOT NULL GROUP BY career_id,name HAVING COUNT(*)>1)
    OR EXISTS (SELECT 1 FROM grades WHERE code IS NOT NULL GROUP BY code HAVING COUNT(*)>1)
    OR EXISTS (SELECT 1 FROM enrollments WHERE account_id IS NULL OR course_id IS NULL OR practice_id IS NULL OR status IS NULL)
    OR EXISTS (SELECT 1 FROM subjects s JOIN courses c ON c.id=s.course_id LEFT JOIN subjects legacy ON legacy.id=c.subject_id WHERE s.academic_cycle_id IS NOT NULL AND NOT (s.academic_cycle_id <=> COALESCE(c.academic_cycle_id,legacy.academic_cycle_id)))
    OR EXISTS (SELECT 1 FROM accounts a JOIN grade_parallels p ON p.id=a.grade_parallel_id WHERE a.grade_id IS NOT NULL AND NOT(a.grade_id <=> p.grade_id))
    OR EXISTS (SELECT 1 FROM accounts a JOIN grades g ON g.id=a.grade_id WHERE a.institution_id IS NOT NULL AND NOT(a.institution_id <=> g.institution_id))
    OR EXISTS (SELECT 1 FROM accounts a JOIN academic_cycles c ON c.id=a.academic_cycle_id WHERE a.career_id IS NOT NULL AND NOT(a.career_id <=> c.career_id))
    OR EXISTS (SELECT 1 FROM course_student_memberships m JOIN courses c ON c.id=m.course_id LEFT JOIN subjects s ON s.id=c.subject_id WHERE (m.active=1 AND (m.active_cycle_id IS NULL OR NOT(m.active_cycle_id <=> COALESCE(c.academic_cycle_id,s.academic_cycle_id)))) OR (m.active=0 AND m.active_cycle_id IS NOT NULL))
    OR EXISTS (SELECT 1 FROM student_practice_form_answers a JOIN student_practice_form_questions q ON q.id=a.question_id JOIN student_practice_form_responses r ON r.id=a.response_id WHERE q.form_id<>r.form_id)
    OR EXISTS (SELECT 1 FROM practice_photos p JOIN enrollments e ON e.id=p.enrollment_id WHERE NOT(p.student_id <=> e.account_id) OR NOT(p.course_id <=> e.course_id))
    OR EXISTS (SELECT 1 FROM grade_parallels p JOIN grades g ON g.id=p.grade_id WHERE NOT(p.name <=> CONCAT(g.name,' ',p.letter)))
    OR EXISTS (SELECT 1 FROM practice_document_versions WHERE document_kind NOT IN ('L1','L2','L3','L4','L5','L6'))
    OR EXISTS (SELECT 1 FROM feedback_comments WHERE document_type NOT IN ('PRACTICE_REPORT','ACTIVITY_PLAN','FINAL_REPORT','COMPLETED_ACTIVITY_RECORD'))
    OR EXISTS (SELECT 1 FROM practice_document_versions v LEFT JOIN practice_reports d ON d.id=v.document_id WHERE v.document_kind='L1' AND (d.id IS NULL OR NOT(v.enrollment_id <=> d.enrollment_id)))
    OR EXISTS (SELECT 1 FROM practice_document_versions v LEFT JOIN activity_plans d ON d.id=v.document_id WHERE v.document_kind='L2' AND (d.id IS NULL OR NOT(v.enrollment_id <=> d.enrollment_id)))
    OR EXISTS (SELECT 1 FROM practice_document_versions v LEFT JOIN final_reports d ON d.id=v.document_id WHERE v.document_kind='L3' AND (d.id IS NULL OR NOT(v.enrollment_id <=> d.enrollment_id)))
    OR EXISTS (SELECT 1 FROM practice_document_versions v LEFT JOIN activity_evaluations d ON d.id=v.document_id WHERE v.document_kind='L4' AND (d.id IS NULL OR NOT(v.enrollment_id <=> d.enrollment_id)))
    OR EXISTS (SELECT 1 FROM practice_document_versions v LEFT JOIN practice_follow_up_reports d ON d.id=v.document_id WHERE v.document_kind='L5' AND (d.id IS NULL OR NOT(v.enrollment_id <=> d.enrollment_id)))
    OR EXISTS (SELECT 1 FROM practice_document_versions v LEFT JOIN completed_activity_records d ON d.id=v.document_id WHERE v.document_kind='L6' AND (d.id IS NULL OR NOT(v.enrollment_id <=> d.enrollment_id)))
    OR EXISTS (SELECT 1 FROM feedback_comments f LEFT JOIN practice_reports d ON d.id=f.document_id WHERE f.document_type='PRACTICE_REPORT' AND d.id IS NULL)
    OR EXISTS (SELECT 1 FROM feedback_comments f LEFT JOIN activity_plans d ON d.id=f.document_id WHERE f.document_type='ACTIVITY_PLAN' AND d.id IS NULL)
    OR EXISTS (SELECT 1 FROM feedback_comments f LEFT JOIN final_reports d ON d.id=f.document_id WHERE f.document_type='FINAL_REPORT' AND d.id IS NULL)
    OR EXISTS (SELECT 1 FROM feedback_comments f LEFT JOIN completed_activity_records d ON d.id=f.document_id WHERE f.document_type='COMPLETED_ACTIVITY_RECORD' AND d.id IS NULL)
THEN 0 ELSE 1 END;
DROP TEMPORARY TABLE sgp_v30_guard;

ALTER TABLE academic_cycles ADD CONSTRAINT uk_cycle_career_name UNIQUE(career_id,name);
ALTER TABLE grades ADD CONSTRAINT uk_grade_code UNIQUE(code);
ALTER TABLE enrollments
    MODIFY account_id BIGINT NOT NULL,
    MODIFY course_id BIGINT NOT NULL,
    MODIFY practice_id BIGINT NOT NULL,
    MODIFY status ENUM('PENDING','APPROVED','REJECTED','COMPLETED','SUSPENDED','WITHDRAWN') NOT NULL;

-- Promote the legacy effective cycle to the canonical direct reference, preserving its value.
UPDATE courses c JOIN subjects s ON s.id=c.subject_id
SET c.academic_cycle_id=s.academic_cycle_id
WHERE c.academic_cycle_id IS NULL AND s.academic_cycle_id IS NOT NULL;
ALTER TABLE courses ADD CONSTRAINT uk_course_id_cycle UNIQUE(id,academic_cycle_id);
ALTER TABLE subjects ADD CONSTRAINT fk_subject_course_cycle
    FOREIGN KEY(course_id,academic_cycle_id) REFERENCES courses(id,academic_cycle_id);
ALTER TABLE academic_cycles ADD CONSTRAINT uk_cycle_id_career UNIQUE(id,career_id);
ALTER TABLE grades ADD CONSTRAINT uk_grade_id_institution UNIQUE(id,institution_id);
ALTER TABLE accounts
    ADD CONSTRAINT fk_account_parallel_grade FOREIGN KEY(grade_parallel_id,grade_id) REFERENCES grade_parallels(id,grade_id),
    ADD CONSTRAINT fk_account_grade_institution FOREIGN KEY(grade_id,institution_id) REFERENCES grades(id,institution_id),
    ADD CONSTRAINT fk_account_cycle_career FOREIGN KEY(academic_cycle_id,career_id) REFERENCES academic_cycles(id,career_id);

-- Keep the unique active-cycle slot, including both sides of its nullability rule.
ALTER TABLE course_student_memberships
    ADD CONSTRAINT ck_membership_cycle_slot CHECK ((active=1 AND active_cycle_id IS NOT NULL) OR (active=0 AND active_cycle_id IS NULL)),
    ADD CONSTRAINT fk_membership_course_cycle FOREIGN KEY(course_id,active_cycle_id) REFERENCES courses(id,academic_cycle_id);

-- Two composite keys make the response/question/form correspondence permanent.
ALTER TABLE student_practice_form_responses ADD CONSTRAINT uk_form_response_id_form UNIQUE(id,form_id);
ALTER TABLE student_practice_form_questions ADD CONSTRAINT uk_form_question_id_form UNIQUE(id,form_id);
ALTER TABLE student_practice_form_answers ADD COLUMN form_id BIGINT NULL;
UPDATE student_practice_form_answers a JOIN student_practice_form_responses r ON r.id=a.response_id SET a.form_id=r.form_id;
ALTER TABLE student_practice_form_answers
    MODIFY form_id BIGINT NOT NULL,
    ADD CONSTRAINT fk_answer_response_form FOREIGN KEY(response_id,form_id) REFERENCES student_practice_form_responses(id,form_id),
    ADD CONSTRAINT fk_answer_question_form FOREIGN KEY(question_id,form_id) REFERENCES student_practice_form_questions(id,form_id);
