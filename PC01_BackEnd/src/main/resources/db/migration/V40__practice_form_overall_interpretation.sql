SET @sgp_overall_interpretation_exists = (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'student_practice_forms'
      AND column_name = 'overall_interpretation'
);

SET @sgp_overall_interpretation_ddl = IF(
    @sgp_overall_interpretation_exists = 0,
    'ALTER TABLE student_practice_forms ADD COLUMN overall_interpretation LONGTEXT NULL',
    'SELECT 1'
);

PREPARE sgp_overall_interpretation_stmt FROM @sgp_overall_interpretation_ddl;
EXECUTE sgp_overall_interpretation_stmt;
DEALLOCATE PREPARE sgp_overall_interpretation_stmt;

SET SESSION group_concat_max_len = 16777216;

UPDATE student_practice_forms form
JOIN (
    SELECT question.form_id,
           GROUP_CONCAT(NULLIF(TRIM(question.student_interpretation), '')
                        ORDER BY question.question_order SEPARATOR '\n\n') AS interpretation
    FROM student_practice_form_questions question
    WHERE NULLIF(TRIM(question.student_interpretation), '') IS NOT NULL
    GROUP BY question.form_id
) previous_interpretations ON previous_interpretations.form_id = form.id
SET form.overall_interpretation = previous_interpretations.interpretation
WHERE form.form_kind = 'OBSERVATION';
