DROP TABLE IF EXISTS student_practice_observation_interpretations;

ALTER TABLE student_practice_forms
    DROP COLUMN overall_interpretation;

ALTER TABLE student_practice_form_questions
    DROP COLUMN student_interpretation;
