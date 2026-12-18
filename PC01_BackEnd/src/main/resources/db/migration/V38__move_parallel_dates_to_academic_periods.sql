-- Preserve legacy parallel dates by moving each distinct institution/date range
-- to an inactive historical academic period before removing the duplicate fields.
INSERT IGNORE INTO academic_periods
    (institution_id, code, name, start_date, end_date, active, created_at)
SELECT DISTINCT
    i.id,
    CONCAT('LEGACY-', COALESCE(DATE_FORMAT(c.start_date, '%Y%m%d'), 'NO-START'), '-',
           COALESCE(DATE_FORMAT(c.end_date, '%Y%m%d'), 'NO-END')),
    CONCAT('Periodo heredado (', COALESCE(DATE_FORMAT(c.start_date, '%Y-%m-%d'), 'sin inicio'),
           ' a ', COALESCE(DATE_FORMAT(c.end_date, '%Y-%m-%d'), 'sin fin'), ')'),
    DATE(c.start_date),
    DATE(c.end_date),
    b'0',
    CURRENT_TIMESTAMP(6)
FROM courses c
LEFT JOIN subjects s ON s.id = c.subject_id
JOIN academic_cycles ac ON ac.id = COALESCE(c.academic_cycle_id, s.academic_cycle_id)
JOIN careers ca ON ca.id = ac.career_id
JOIN faculties f ON f.id = ca.faculty_id
JOIN institutions i ON i.id = f.institution_id
WHERE c.academic_period_id IS NULL
  AND (c.start_date IS NOT NULL OR c.end_date IS NOT NULL);

UPDATE courses c
JOIN subjects s ON s.id = c.subject_id
JOIN academic_cycles ac ON ac.id = COALESCE(c.academic_cycle_id, s.academic_cycle_id)
JOIN careers ca ON ca.id = ac.career_id
JOIN faculties f ON f.id = ca.faculty_id
JOIN academic_periods p
  ON p.institution_id = f.institution_id
 AND p.code = CONCAT('LEGACY-', COALESCE(DATE_FORMAT(c.start_date, '%Y%m%d'), 'NO-START'), '-',
                     COALESCE(DATE_FORMAT(c.end_date, '%Y%m%d'), 'NO-END'))
SET c.academic_period_id = p.id
WHERE c.academic_period_id IS NULL
  AND (c.start_date IS NOT NULL OR c.end_date IS NOT NULL);

ALTER TABLE courses
    DROP COLUMN start_date,
    DROP COLUMN end_date;
