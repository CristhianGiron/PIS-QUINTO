#!/usr/bin/env python3
# @institucion   Universidad Nacional de Loja
# @carrera       Pedagogía de las Ciencias Experimentales - Informática
# @asignatura    Programación Web
# @docente       Johnny H. Sánchez L.
# @proyecto      Sistema de Gestión de Prácticas (SGP)
# @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
# @file          audit-normalization.py
# @fecha         2026-12-06 22:13:04
# @nota          Comprueba el comportamiento de el módulo audit-normalization mediante pruebas de regresión.

"""Read-only integrity audit. Emits counts, never student data or credentials."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess

PROJECT = Path(__file__).resolve().parents[2]
CHECKS = {
    'institution_location_mismatch': '''SELECT COUNT(*) FROM institutions i
        LEFT JOIN parishes p ON p.id=i.parish_id
        LEFT JOIN cantons c ON c.id=COALESCE(p.canton_id,i.canton_id)
        WHERE (i.canton_id IS NOT NULL AND p.canton_id IS NOT NULL AND i.canton_id<>p.canton_id)
        OR (i.province_id IS NOT NULL AND c.province_id IS NOT NULL AND i.province_id<>c.province_id)''',
    'duplicate_question_answers': '''SELECT COUNT(*) FROM (SELECT response_id,question_id
        FROM student_practice_form_answers GROUP BY response_id,question_id HAVING COUNT(*)>1) duplicates''',
    'answers_from_other_form': '''SELECT COUNT(*) FROM student_practice_form_answers a
        JOIN student_practice_form_questions q ON q.id=a.question_id
        JOIN student_practice_form_responses r ON r.id=a.response_id WHERE q.form_id<>r.form_id''',
    'subjects_mixed_scope': '''SELECT COUNT(*) FROM subjects
        WHERE (academic_cycle_id IS NOT NULL OR course_id IS NOT NULL)
        AND (grade_id IS NOT NULL OR grade_parallel_id IS NOT NULL)''',
    'subject_wrong_grade': '''SELECT COUNT(*) FROM subjects s JOIN grade_parallels p ON p.id=s.grade_parallel_id
        WHERE s.grade_id IS NOT NULL AND s.grade_id<>p.grade_id''',
    'subject_wrong_cycle': '''SELECT COUNT(*) FROM subjects s JOIN courses c ON c.id=s.course_id
        WHERE s.academic_cycle_id IS NOT NULL AND c.academic_cycle_id IS NOT NULL
        AND s.academic_cycle_id<>c.academic_cycle_id''',
    'enrollment_wrong_course': '''SELECT COUNT(*) FROM enrollments e JOIN practice_offerings p ON p.id=e.practice_id
        WHERE e.course_id<>p.course_id''',
    'enrollment_wrong_group': '''SELECT COUNT(*) FROM enrollments e JOIN course_groups g ON g.id=e.course_group_id
        WHERE e.course_id<>g.course_id''',
    'enrollment_missing_practice': 'SELECT COUNT(*) FROM enrollments WHERE practice_id IS NULL',
    'inactive_membership_reserves_cycle': 'SELECT COUNT(*) FROM course_student_memberships WHERE active=0 AND active_cycle_id IS NOT NULL',
}

# These checks distinguish valid current rows from schema-level guarantees.
CHECKS.update({
    'enrollment_missing_required_reference': "SELECT COUNT(*) FROM enrollments WHERE account_id IS NULL OR course_id IS NULL OR practice_id IS NULL OR status IS NULL",
    'duplicate_cycle_names_per_career': "SELECT COUNT(*) FROM (SELECT career_id,name FROM academic_cycles GROUP BY career_id,name HAVING COUNT(*)>1) d",
    'duplicate_grade_codes': "SELECT COUNT(*) FROM (SELECT code FROM grades WHERE code IS NOT NULL AND TRIM(code)<>'' GROUP BY code HAVING COUNT(*)>1) d",
    'stale_grade_parallel_names': "SELECT COUNT(*) FROM grade_parallels p JOIN grades g ON g.id=p.grade_id WHERE NOT (p.name <=> CONCAT(g.name,' ',p.letter))",
    'course_legacy_subject_wrong_cycle': "SELECT COUNT(*) FROM courses c JOIN subjects s ON s.id=c.subject_id WHERE c.academic_cycle_id IS NOT NULL AND s.academic_cycle_id IS NOT NULL AND c.academic_cycle_id<>s.academic_cycle_id",
    'course_legacy_subject_wrong_owner': "SELECT COUNT(*) FROM courses c JOIN subjects s ON s.id=c.subject_id WHERE s.course_id IS NOT NULL AND s.course_id<>c.id",
    'account_cycle_career_mismatch': "SELECT COUNT(*) FROM accounts a JOIN academic_cycles c ON c.id=a.academic_cycle_id WHERE a.career_id IS NOT NULL AND a.career_id<>c.career_id",
    'account_parallel_grade_mismatch': "SELECT COUNT(*) FROM accounts a JOIN grade_parallels p ON p.id=a.grade_parallel_id WHERE a.grade_id IS NOT NULL AND a.grade_id<>p.grade_id",
    'account_grade_institution_mismatch': "SELECT COUNT(*) FROM accounts a JOIN grades g ON g.id=a.grade_id WHERE a.institution_id IS NOT NULL AND a.institution_id<>g.institution_id",
    'account_parallel_institution_mismatch': "SELECT COUNT(*) FROM accounts a JOIN grade_parallels p ON p.id=a.grade_parallel_id JOIN grades g ON g.id=p.grade_id WHERE a.institution_id IS NOT NULL AND a.institution_id<>g.institution_id",
    'active_membership_missing_cycle': "SELECT COUNT(*) FROM course_student_memberships WHERE active=1 AND active_cycle_id IS NULL",
    'active_membership_wrong_cycle': "SELECT COUNT(*) FROM course_student_memberships m JOIN courses c ON c.id=m.course_id LEFT JOIN subjects s ON s.id=c.subject_id WHERE m.active=1 AND NOT (m.active_cycle_id <=> COALESCE(c.academic_cycle_id,s.academic_cycle_id))",
    'answer_option_outside_question': "SELECT COUNT(*) FROM student_practice_form_answer_options o JOIN student_practice_form_answers a ON a.id=o.answer_id WHERE NOT EXISTS (SELECT 1 FROM student_practice_form_options q WHERE q.question_id=a.question_id AND q.label=o.selected_option)",
    'duplicate_option_labels_per_question': "SELECT COUNT(*) FROM (SELECT question_id,label FROM student_practice_form_options GROUP BY question_id,label HAVING COUNT(*)>1) d",
    'duplicate_question_positions': "SELECT COUNT(*) FROM (SELECT form_id,question_order FROM student_practice_form_questions GROUP BY form_id,question_order HAVING COUNT(*)>1) d",
    'duplicate_option_positions': "SELECT COUNT(*) FROM (SELECT question_id,option_order FROM student_practice_form_options GROUP BY question_id,option_order HAVING COUNT(*)>1) d",
    'duplicate_attendance_period_dates': "SELECT COUNT(*) FROM (SELECT schedule_id,schedule_period_id,attendance_date FROM practice_attendances WHERE schedule_period_id IS NOT NULL GROUP BY schedule_id,schedule_period_id,attendance_date HAVING COUNT(*)>1) d",
})
for _table in ('activity_plans', 'practice_reports', 'final_reports', 'activity_evaluations',
               'practice_follow_up_reports', 'completed_activity_records', 'practice_photos',
               'practice_schedules', 'didactic_plans'):
    CHECKS[_table + '_enrollment_scope_mismatch'] = f"""SELECT COUNT(*) FROM {_table} d
        JOIN enrollments e ON e.id=d.enrollment_id
        WHERE NOT (d.student_id <=> e.account_id) OR NOT (d.course_id <=> e.course_id)"""


CHECKS['student_form_enrollment_student_mismatch'] = "SELECT COUNT(*) FROM student_practice_forms f JOIN enrollments e ON e.id=f.enrollment_id WHERE NOT (f.student_id <=> e.account_id)"

CHECKS['version_unknown_document_kind'] = "SELECT COUNT(*) FROM practice_document_versions WHERE document_kind NOT IN ('L1','L2','L3','L4','L5','L6')"

DOCUMENT_TABLES = {
    'L1': 'practice_reports', 'L2': 'activity_plans', 'L3': 'final_reports',
    'L4': 'activity_evaluations', 'L5': 'practice_follow_up_reports',
    'L6': 'completed_activity_records',
}
for _kind, _table in DOCUMENT_TABLES.items():
    CHECKS['version_' + _kind + '_missing_document'] = f"""SELECT COUNT(*)
        FROM practice_document_versions v LEFT JOIN {_table} d ON d.id=v.document_id
        WHERE v.document_kind='{_kind}' AND d.id IS NULL"""
    CHECKS['version_' + _kind + '_enrollment_mismatch'] = f"""SELECT COUNT(*)
        FROM practice_document_versions v JOIN {_table} d ON d.id=v.document_id
        WHERE v.document_kind='{_kind}' AND v.enrollment_id<>d.enrollment_id"""
for _kind, _table in {'ACTIVITY_PLAN': 'activity_plans', 'PRACTICE_REPORT': 'practice_reports',
                      'FINAL_REPORT': 'final_reports', 'COMPLETED_ACTIVITY_RECORD': 'completed_activity_records'}.items():
    CHECKS['feedback_' + _kind.lower() + '_missing_document'] = f"""SELECT COUNT(*)
        FROM feedback_comments f LEFT JOIN {_table} d ON d.id=f.document_id
        WHERE f.document_type='{_kind}' AND d.id IS NULL"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    source = (PROJECT / 'PC01_BackEnd/src/main/resources/application.properties').read_text()
    def setting(key):
        value = re.search(r'^' + re.escape(key) + r'=(.+)$', source, re.M)[1]
        match = re.fullmatch(r'\$\{([^:}]+):([^}]+)\}', value)
        return os.environ.get(match[1], match[2]) if match else value
    match = re.match(r'jdbc:mysql://([^/:]+)(?::(\d+))?/([^?]+)', setting('spring.datasource.url'))
    if not match:
        raise SystemExit('La auditoría requiere una URL MySQL.')
    command = ['mysql', '--no-defaults', '--protocol=TCP', '--batch', '--skip-column-names',
               '--host=' + match[1], '--port=' + (match[2] or '3306'),
               '--user=' + setting('spring.datasource.username'), match[3]]
    environment = dict(os.environ, MYSQL_PWD=setting('spring.datasource.password'))
    def query(sql):
        result = subprocess.run(command + ['-e', 'START TRANSACTION READ ONLY; ' + sql + '; ROLLBACK;'],
                                env=environment, capture_output=True, text=True, timeout=30)
        if result.returncode:
            # MySQL errors do not include row contents or command-line passwords.
            raise SystemExit('No se pudo consultar MySQL: ' + result.stderr.strip())
        return result.stdout.strip()
    checks = dict(CHECKS)
    if not int(query("SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='practice_photos' AND column_name='student_id'")):
        checks.pop('practice_photos_enrollment_scope_mismatch')
        checks['photo_enrollment_missing'] = 'SELECT COUNT(*) FROM practice_photos p LEFT JOIN enrollments e ON e.id=p.enrollment_id WHERE e.id IS NULL'
    if not int(query("SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='grade_parallels' AND column_name='name'")):
        checks.pop('stale_grade_parallel_names')
        checks['parallel_grade_missing'] = 'SELECT COUNT(*) FROM grade_parallels p LEFT JOIN grades g ON g.id=p.grade_id WHERE g.id IS NULL'
    report = {'mode': 'read-only', 'engine': query('SELECT VERSION()'),
              'tables': int(query('SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE()')),
              'migration': query('SELECT version FROM flyway_schema_history WHERE success=1 ORDER BY installed_rank DESC LIMIT 1'),
              'checks': {name: int(query(sql)) for name, sql in checks.items()}}
    expected_constraints = {
        'uk_cycle_career_name', 'uk_grade_code', 'fk_subject_course_cycle',
        'fk_account_parallel_grade', 'fk_account_grade_institution', 'fk_account_cycle_career',
        'ck_membership_cycle_slot', 'fk_membership_course_cycle',
        'fk_answer_response_form', 'fk_answer_question_form',
        'ck_version_document_kind', 'ck_feedback_document_type',
        *('fk_version_l' + str(n) + '_enrollment' for n in range(1, 7)),
        *('fk_feedback_document_' + str(n) for n in range(1, 5)),
    }
    present = set(query('SELECT constraint_name FROM information_schema.table_constraints WHERE table_schema=DATABASE()').splitlines())
    report['schema_guarantees'] = {'missing_v32_constraints': sorted(expected_constraints - present)}
    report['inconsistent_groups'] = sum(report['checks'].values())
    if args.output:
        args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(report, ensure_ascii=False, indent=2))

if __name__ == '__main__':
    main()
