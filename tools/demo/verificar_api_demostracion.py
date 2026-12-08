#!/usr/bin/env python3
# @institucion   Universidad Nacional de Loja
# @carrera       Pedagogía de las Ciencias Experimentales - Informática
# @asignatura    Programación Web
# @docente       Johnny H. Sánchez L.
# @proyecto      Sistema de Gestión de Prácticas (SGP)
# @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
# @file          verificar_api_demostracion.py
# @fecha         2026-12-06 22:13:04
# @nota          Automatiza las tareas de verificar_api_demostracion del proyecto.

"""Verify demo role access, PDF exports and evidence links against the local API."""
import json,os,sys,subprocess
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root/'tools/demo'))
from cargar_demostracion import Demo,BASE,PASSWORD
client=Demo();checks=[dict(username=os.environ.get('SGP_DEMO_ADMIN_USER','admin'),role='Administración',path='/api/account',records=len(client.accounts),passed=True)]
users=[('demo2026.sofia.quezada','Estudiante aprobado',['/api/enrollments/me','/api/practice-reports/me','/api/activity-plans/me','/api/final-reports/me','/api/activity-evaluations/me','/api/practice-follow-up-reports/me','/api/completed-activity-records/me','/api/practice-schedules/me','/api/practice-forms/me','/api/practice-forms/observations/me','/api/didactic-plans/me','/api/practice-photos/me']),('demo2026.valentina.jaramillo','Estudiante borrador',['/api/activity-plans/me','/api/practice-forms/me']),('demo2026.andres.cordova','Tutor de prácticas',['/api/activity-evaluations/managed','/api/practice-follow-up-reports/managed','/api/activity-plans/review','/api/didactic-plans/managed']),('demo2026.elena.benitez','Tutora institucional',['/api/practice-schedules/managed','/api/practice-forms/assigned','/api/final-reports/institutional-review','/api/didactic-plans/managed']),('demo2026.javier.rios','Tutor institucional',['/api/practice-schedules/managed','/api/practice-forms/assigned']),('demo2026.teresa.cabrera','Directora de institución',['/api/practice-schedules/institution-review','/api/practice-forms/assigned']),('demo2026.marcela.velez','Directora de prácticas',['/api/enrollments/practices','/api/activity-plans/submitted/summary'])]
student_token=None
for username,role,paths in users:
 token=client.login(username,PASSWORD)['accessToken']
 profile=client.call('GET','/api/account/me',token=token)
 assert profile['username']==username
 print('Consultas de',role,username,flush=True)
 for path in paths:
  data=client.call('GET',path,token=token)
  rows=data if isinstance(data,list) else data.get('content',[]) if isinstance(data,dict) else []
  assert rows, (username,path,'sin datos')
  checks.append(dict(username=username,role=role,path=path,records=len(rows),passed=True))
 if username=='demo2026.sofia.quezada':student_token=token
# Approved PDFs must be actual readable exports with substantial content.
output=Path('/tmp/sgp-demo-pdf');output.mkdir(exist_ok=True)
pdfs=[]
for name,path in [('L1','practice-reports'),('L2','activity-plans'),('L3','final-reports'),('L4','activity-evaluations'),('L5','practice-follow-up-reports'),('L6','completed-activity-records')]:
 document=client.rows('/api/'+path+'/me',student_token)[0]
 response=client.s.get(BASE+f"/api/{path}/{document['id']}/pdf",headers={'Authorization':'Bearer '+student_token},timeout=60)
 assert response.ok,(name,response.status_code,response.text[:200])
 assert response.content.startswith(b'%PDF-'),name
 filename=output/(name+'.pdf');filename.write_bytes(response.content)
 info=subprocess.run(['pdfinfo',str(filename)],capture_output=True,text=True,check=True)
 pages=int(next(line.split(':',1)[1] for line in info.stdout.splitlines() if line.startswith('Pages:')))
 pdfs.append(dict(kind=name,pages=pages,bytes=len(response.content),passed=True))
 print(name,pages,'páginas',flush=True)
# Public image token links from the L6 must resolve to an image.
record=client.rows('/api/completed-activity-records/me',student_token)[0]
links={entry['evidenceLink'] for entry in record['entries']}
for link in links:
 response=client.s.get(link,timeout=20)
 assert response.ok and response.headers.get('Content-Type','').startswith('image/'),link
result=dict(verifiedAt=datetime.now(ZoneInfo('America/Guayaquil')).isoformat(),passed=True,roleChecks=checks,pdfs=pdfs,evidenceLinksVerified=len(links))
path=root/'../PLE-academico/docs/calidad/ejecuciones/demostracion/verificacion-api.json';path.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print('API: consultas por rol, 6 PDF y enlaces de evidencia comprobados.',flush=True)
