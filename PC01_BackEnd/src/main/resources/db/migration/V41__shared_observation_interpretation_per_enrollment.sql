CREATE TABLE student_practice_observation_interpretations (
    enrollment_id BIGINT NOT NULL,
    interpretation LONGTEXT NULL,
    PRIMARY KEY (enrollment_id),
    CONSTRAINT fk_observation_interpretation_enrollment
        FOREIGN KEY (enrollment_id) REFERENCES enrollments (id)
);

SET SESSION group_concat_max_len = 16777216;

INSERT INTO student_practice_observation_interpretations (enrollment_id, interpretation)
SELECT form.enrollment_id,
       GROUP_CONCAT(
           DISTINCT NULLIF(TRIM(form.overall_interpretation), '')
           ORDER BY NULLIF(TRIM(form.overall_interpretation), '')
           SEPARATOR '\n\n'
       )
FROM student_practice_forms form
WHERE form.form_kind = 'OBSERVATION'
  AND NULLIF(TRIM(form.overall_interpretation), '') IS NOT NULL
  AND form.deleted = b'0'
GROUP BY form.enrollment_id;
