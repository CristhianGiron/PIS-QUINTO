#!/usr/bin/env python3
# @institucion   Universidad Nacional de Loja
# @carrera       Pedagogía de las Ciencias Experimentales - Informática
# @asignatura    Programación Web
# @docente       Johnny H. Sánchez L.
# @proyecto      Sistema de Gestión de Prácticas (SGP)
# @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
# @file          verificar_demostracion.py
# @fecha         2026-12-06 22:13:04
# @nota          Automatiza las tareas de verificar_demostracion del proyecto.

"""Read-only checks of the demo dataset in MySQL, including weekly detail and links.
Uses a private MySQL defaults file; never reads or reports passwords or auth tokens.
"""
import argparse
import json
import re
import subprocess
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo


def verify(defaults, database):
    if not re.fullmatch(r'[A-Za-z0-9_]+', database):
        raise ValueError('Nombre de base no admitido')
    if not defaults.is_file() or defaults.stat().st_mode & 0o077:
        raise ValueError('Se requiere un archivo de conexión privado, con permisos 0600')
    def sql(query):
        result=subprocess.run(['mysql','--defaults-file='+str(defaults.resolve()),'--batch','--raw','--skip-column-names',database,'-e',query],capture_output=True,text=True,check=True)
        return [line.split('\t') for line in result.stdout.splitlines()]
    scope="a.username LIKE 'demo2026.%' AND e.account_id=a.id"
    enrollments=sql("SELECT e.id,a.username,e.status,IF(e.archived,1,0) FROM enrollments e JOIN accounts a ON a.id=e.account_id WHERE "+scope+" ORDER BY e.id")
    checks=[]
    def check(label, actual, expected):
        checks.append(dict(check=label,actual=actual,expected=expected,passed=actual==expected))
    check('Prácticas de demostración',len(enrollments),12)
    per_enrollment=[]
    for eid,username,status,archived in enrollments:
        details={}
        for label,table,child,fk,expected in [
          ('L1','practice_reports','practice_report_activity_weeks','report_id',8),
          ('L2 actividades','activity_plans','activity_plan_activity_weeks','plan_id',8),
          ('L2 cronograma','activity_plans','activity_plan_schedule_weeks','plan_id',8),
          ('L3','final_reports','final_report_activity_weeks','report_id',8),
          ('L4','activity_evaluations','activity_evaluation_aspects','evaluation_id',8),
          ('L5','practice_follow_up_reports','practice_follow_up_sessions','report_id',8),
          ('L6','completed_activity_records','completed_activity_record_entries','record_id',24),
          ('Asistencias','practice_schedules','practice_attendances','schedule_id',24),
          ('Períodos','practice_schedules','practice_schedule_periods','schedule_id',3),
        ]:
            row=sql(f'SELECT COUNT(DISTINCT p.id),COUNT(c.id) FROM {table} p LEFT JOIN {child} c ON c.{fk}=p.id WHERE p.enrollment_id={int(eid)}')[0]
            check(username+' / '+label+' documento',int(row[0]),1)
            check(username+' / '+label+' detalle',int(row[1]),expected)
            details[label]=int(row[1])
        for label,table,expected in [('Formularios','student_practice_forms',3),('Planificaciones','didactic_plans',2),('Evidencias','practice_photos',3)]:
            count=int(sql(f'SELECT COUNT(*) FROM {table} WHERE enrollment_id={int(eid)}')[0][0]);check(username+' / '+label,count,expected);details[label]=count
        days=sql(f'SELECT COUNT(DISTINCT c.activity_date),SUM(c.total_minutes),MIN(CHAR_LENGTH(c.developed_activities)),SUM(c.evidence_link LIKE \'%example.test%\') FROM completed_activity_records p JOIN completed_activity_record_entries c ON c.record_id=p.id WHERE p.enrollment_id={int(eid)}')[0]
        check(username+' / fechas distintas L6',int(days[0]),24)
        check(username+' / minutos L6',int(days[1]),2880)
        check(username+' / enlaces de evidencia consultables',int(days[3]),0)
        check(username+' / párrafos en L6',int(days[2])>=400,True)
        week_count=int(sql(f'SELECT COUNT(*) FROM didactic_plan_weeks w JOIN didactic_plans p ON p.id=w.plan_id WHERE p.enrollment_id={int(eid)}')[0][0]);check(username+' / semanas de planificaciones',week_count,16);details['Semanas de planificaciones']=week_count
        per_enrollment.append(dict(enrollmentId=int(eid),username=username,status=status,archived=archived=='1',details=details))
    # Compare totals only within demo-owned practices, leaving any other data out.
    totals={}
    for table in ['practice_reports','activity_plans','final_reports','activity_evaluations','practice_follow_up_reports','completed_activity_records','didactic_plans','practice_schedules','practice_photos','student_practice_forms','practice_incidents','practice_deadlines']:
        totals[table]=int(sql(f'SELECT COUNT(*) FROM {table} p JOIN enrollments e ON e.id=p.enrollment_id JOIN accounts a ON a.id=e.account_id WHERE '+scope)[0][0])
    role_counts=dict(sql("SELECT r.name,COUNT(*) FROM accounts a JOIN account_roles ar ON ar.account_id=a.id JOIN roles r ON r.id=ar.role_id WHERE a.username LIKE 'demo2026.%' OR a.username='admin' GROUP BY r.name"))
    for role,expected in [('ROLE_ADMIN',1),('ROLE_DIRECTOR_PRACTICAS',1),('ROLE_DIRECTORA_INSTITUCION',1),('ROLE_TUTOR_PRACTICAS',1),('ROLE_TUTOR_INSTITUCIONAL',2),('ROLE_ESTUDIANTE',12)]:check('Usuarios '+role,int(role_counts.get(role,0)),expected)
    totals['accounts']=sum(map(int,role_counts.values()))
    subjects=int(sql("SELECT COUNT(*) FROM subjects WHERE code LIKE 'DEMO2026-%'")[0][0]);check('Asignaturas de demostración',subjects,4);totals['subjects']=subjects
    for table,column,minimum in [('practice_reports','presentation',1200),('practice_reports','methodology',1200),('activity_plans','mission',400),('activity_plans','vision',400),('activity_plans','presentation',1200),('final_reports','antecedents',1200)]:
        value=int(sql(f'SELECT MIN(CHAR_LENGTH(p.{column})) FROM {table} p JOIN enrollments e ON e.id=p.enrollment_id JOIN accounts a ON a.id=e.account_id WHERE '+scope)[0][0]);check('Texto desarrollado '+table+'.'+column,value>=minimum,True)
    incidents=dict(sql('SELECT p.status,COUNT(*) FROM practice_incidents p JOIN enrollments e ON e.id=p.enrollment_id JOIN accounts a ON a.id=e.account_id WHERE '+scope+' GROUP BY p.status'))
    for state in ['OPEN','ASSIGNED','UNDER_REVIEW','RESOLVED']:check('Incidencia '+state,int(incidents.get(state,0)),1)
    for table in ['practice_reports','final_reports','completed_activity_records']:
        states=dict(sql(f'SELECT p.status,COUNT(*) FROM {table} p JOIN enrollments e ON e.id=p.enrollment_id JOIN accounts a ON a.id=e.account_id WHERE '+scope+' GROUP BY p.status'))
        for state,expected in [('DRAFT',2),('SUBMITTED',4),('NEEDS_CORRECTION',2),('APPROVED',4)]:check(table+' en '+state,int(states.get(state,0)),expected)
    stages=sql("SELECT p.status,COUNT(*) FROM activity_plans p JOIN enrollments e ON e.id=p.enrollment_id JOIN accounts a ON a.id=e.account_id WHERE "+scope+" GROUP BY p.status")
    for stage,count in [('DRAFT',2),('SUBMITTED',4),('NEEDS_CORRECTION',2),('APPROVED',4)]:check('Planes en '+stage,dict(stages).get(stage,'0'),str(count))
    forms=sql("SELECT p.status,COUNT(*) FROM student_practice_forms p JOIN enrollments e ON e.id=p.enrollment_id JOIN accounts a ON a.id=e.account_id WHERE "+scope+" GROUP BY p.status")
    for stage,count in [('DRAFT',3),('SENT',3),('ANSWERED',30)]:check('Formularios en '+stage,dict(forms).get(stage,'0'),str(count))
    check('Prácticas concluidas',sum(e['status']=='COMPLETED' for e in per_enrollment),2)
    check('Prácticas archivadas',sum(e['archived'] for e in per_enrollment),1)
    totals.update({key:sum(e['details'][label] for e in per_enrollment) for key,label in [('activityWeeks','L2 actividades'),('scheduledWeeks','L2 cronograma'),('reportWeeks','L1'),('finalReportWeeks','L3'),('didacticPlanWeeks','Semanas de planificaciones'),('dailyEntries','L6'),('attendances','Asistencias'),('followUpSessions','L5')]})
    return dict(verifiedAt=datetime.now(ZoneInfo('America/Guayaquil')).isoformat(),database=database,totals=totals,enrollments=per_enrollment,checks=checks,passed=all(c['passed'] for c in checks))

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--defaults-file',type=Path,required=True)
    parser.add_argument('--database',default='_2627_PC01')
    parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args()
    result=verify(args.defaults_file,args.database)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(dict(passed=result['passed'],checks=len(result['checks']),totals=result['totals'],failures=[c for c in result['checks'] if not c['passed']]),ensure_ascii=False,indent=2))
    raise SystemExit(0 if result['passed'] else 1)
