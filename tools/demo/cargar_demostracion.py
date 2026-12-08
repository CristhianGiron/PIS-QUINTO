#!/usr/bin/env python3
# @institucion   Universidad Nacional de Loja
# @carrera       Pedagogía de las Ciencias Experimentales - Informática
# @asignatura    Programación Web
# @docente       Johnny H. Sánchez L.
# @proyecto      Sistema de Gestión de Prácticas (SGP)
# @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
# @file          cargar_demostracion.py
# @fecha         2026-11-09 11:08:16
# @nota          Carga datos ficticios de demostración mediante la API local.

"""Add local demo accounts and genuine workflow records through authorized APIs.
Requires requests; reads administrator credentials from environment, never prints tokens.
Only creates demo-owned records; reruns reuse them without resetting existing accounts.
"""
import json
import os
import time
from pathlib import Path
from urllib.parse import urlparse
import requests
from contenido_demostracion import MISSION, VISION, VALUES, paragraphs, objectives, conclusions, weeks, entries, sessions, didactic, START, TOPICS, letterhead, evidence_image
from datetime import timedelta

BASE = os.environ.get('SGP_DEMO_URL', 'http://localhost:8080').rstrip('/')
PASSWORD = os.environ.get('SGP_DEMO_PASSWORD', 'DemoPracticas2026!')
INITIAL = 'InicioDemo2026!'
PREFIX = 'demo2026.'
STUDENTS = [
 ('valentina.jaramillo', 'Valentina Isabel', 'Jaramillo Cueva'),
 ('mateo.ortega', 'Mateo Andrés', 'Ortega Salazar'),
 ('camila.espinosa', 'Camila Alejandra', 'Espinosa Rojas'),
 ('nicolas.pineda', 'Nicolás Sebastián', 'Pineda Torres'),
 ('daniela.villavicencio', 'Daniela Belén', 'Villavicencio Ruiz'),
 ('sebastian.maldonado', 'Sebastián David', 'Maldonado Vélez'),
 ('isabela.samaniego', 'Isabela Fernanda', 'Samaniego León'),
 ('emilio.aguirre', 'Emilio Alejandro', 'Aguirre Castillo'),
 ('sofia.quezada', 'Sofía Gabriela', 'Quezada Moreno'),
 ('gabriel.romero', 'Gabriel Esteban', 'Romero Pardo'),
 ('antonella.carrion', 'Antonella María', 'Carrión Delgado'),
 ('david.alvarado', 'David Francisco', 'Alvarado Zambrano'),
]

class Demo:
    def __init__(self):
        if urlparse(BASE).hostname not in ('localhost', '127.0.0.1', '::1'):
            raise RuntimeError('La carga de demostración solo admite una API local.')
        self.s = requests.Session()
        self.admin = self.login(os.environ.get('SGP_DEMO_ADMIN_USER', 'admin'), os.environ['SGP_DEMO_ADMIN_PASSWORD'])['accessToken']
        self.accounts = {r['username']: r for r in self.rows('/api/account')}
        self.created = []

    def call(self, method, path, body=None, token=None):
        for attempt in range(20):
            response = self.s.request(method, BASE + path, json=body, headers={'Authorization': 'Bearer ' + (token or self.admin)}, timeout=30)
            if response.status_code != 429: break
            wait = min(30, max(5, int(response.headers.get('Retry-After', '15'))))
            print(f'Esperando {wait}s para respetar el límite de operaciones local.', flush=True)
            time.sleep(wait)
        response.encoding = 'utf-8'
        if not response.ok:
            # Do not include headers or credential payloads in diagnostics.
            try:
                problem = response.json()
                message = problem.get('message', response.reason) + ' ' + str(problem.get('fieldErrors', ''))
            except ValueError: message = response.reason
            raise RuntimeError(f'{method} {path}: HTTP {response.status_code}: {message}')
        if not response.content: return None
        try: return response.json()
        except ValueError: return response.text

    def login(self, username, password):
        for attempt in range(10):
            response = self.s.post(BASE + '/api/auth/login', json={'username': username, 'password': password}, timeout=30)
            if response.status_code != 429: break
            wait = min(30, max(10, int(response.headers.get('Retry-After', '15'))))
            print(f'Esperando {wait}s para respetar el límite de autenticación local.', flush=True)
            time.sleep(wait)
        if not response.ok: raise RuntimeError(f'No se pudo autenticar {username}: HTTP {response.status_code}')
        return response.json()

    def rows(self, path, token=None):
        result, page = [], 0
        while True:
            data = self.call('GET', path + ('&' if '?' in path else '?') + f'page={page}&size=100', token=token)
            if isinstance(data, list): return data
            result.extend(data.get('content', []))
            page += 1
            if page >= data.get('totalPages', 1): return result

    def ensure(self, path, key, value, payload):
        found = next((r for r in self.rows(path) if r.get(key) == value), None)
        if found and payload.get('name') and found.get('name') != payload['name']:
            raise RuntimeError('El código reservado ya pertenece a otro registro: ' + str(value))
        return found or self.call('POST', path, payload)

    def user(self, slug, names, surnames, role, index, **relations):
        username = PREFIX + slug
        existing = self.accounts.get(username)
        if existing:
            if role not in existing.get('roles', []) or existing.get('names') != names or existing.get('lastNames') != surnames:
                raise RuntimeError('El usuario reservado ya pertenece a otro registro: ' + username)
        else:
            digits = '110' + f'{index:06d}'
            check = sum((int(n) * (2 if i % 2 == 0 else 1)) // 10 + (int(n) * (2 if i % 2 == 0 else 1)) % 10 for i, n in enumerate(digits))
            cedula = digits + str((10 - check % 10) % 10)
            account_id = self.call('POST', '/api/admin/accounts', dict(username=username, password=PASSWORD if role == 'ROLE_ESTUDIANTE' else INITIAL, names=names, lastNames=surnames, cedula=cedula, institutionalEmail=slug+'@demo.example.test', address='Loja — datos ficticios de demostración', role=role, **relations))
            existing = dict(id=account_id, username=username, names=names, lastNames=surnames, roles=[role])
            self.accounts[username] = existing
            self.created.append(username)
        try:
            if username in self.created and role != 'ROLE_ESTUDIANTE': raise RuntimeError('Cuenta nueva con contraseña inicial')
            auth = self.login(username, PASSWORD)
        except RuntimeError:
            auth = self.login(username, INITIAL)
            self.call('PATCH', '/api/account/me/password', dict(currentPassword=INITIAL, newPassword=PASSWORD, confirmPassword=PASSWORD), auth['accessToken'])
            auth = self.login(username, PASSWORD)
        response=self.s.put(BASE+'/api/account/me',headers={'Authorization':'Bearer '+auth['accessToken']},files={'data':('perfil.json',json.dumps(dict(phone='099'+f'{index:07d}',address='Sector El Valle, Loja — domicilio ficticio de demostración')),'application/json')},timeout=30)
        if not response.ok:raise RuntimeError('Perfil de demostración: '+str(response.status_code))
        return dict(**existing, token=auth['accessToken'])

    def multipart(self, method, path, payload, token):
        response=self.s.request(method, BASE+path, headers={'Authorization':'Bearer '+token}, files={'data':('datos.json',json.dumps(payload,ensure_ascii=False),'application/json'),'image':('membrete-demostracion.png',letterhead(),'image/png')},timeout=30)
        if not response.ok:raise RuntimeError(f'{method} {path}: HTTP {response.status_code}: {response.text[:500]}')
        return response.json()

    def evidence(self, enrollment_id, student):
        existing=self.rows('/api/practice-photos/me',student['token']);result=[]
        for number,label in enumerate(['Diagnóstico de habilidades digitales','Revisión de documentos accesibles','Rúbrica de valoración del portafolio']):
            description=label+' — evidencia didáctica simulada, sin fotografías ni datos de menores.'
            found=next((r for r in existing if r.get('enrollmentId')==enrollment_id and r.get('description')==description),None)
            if not found:
                response=self.s.post(BASE+'/api/practice-photos',headers={'Authorization':'Bearer '+student['token']},data=dict(enrollmentId=enrollment_id,description=description,practiceDate=['2026-09-07','2026-10-02','2026-10-30'][number]),files={'file':('evidencia-simulada-'+str(number+1)+'.png',evidence_image(student['names']+' '+student['lastNames'],number),'image/png')},timeout=30)
                if not response.ok:raise RuntimeError('Carga de evidencia: '+str(response.status_code)+' '+response.text[:300])
                found=response.json()
            result.append(found)
        return result

    def document(self, path, payload, token, enrollment_id):
        found = next((r for r in self.rows(path+'/me', token) if r.get('enrollmentId') == enrollment_id), None)
        if found:
            if found.get('status') in ('DRAFT', 'NEEDS_CORRECTION'):
                return self.call('PUT', path+'/'+str(found['id']), payload, token)
            return found
        return self.call('POST', path, payload, token)

    def reviewed_document(self, path, document, student, tutor, director, stage):
        if stage in ('Borrador',) or document['status'] == 'APPROVED': return document
        if document['status'] in ('DRAFT','NEEDS_CORRECTION'):
            document=self.call('PATCH',f"{path}/{document['id']}/submit",token=student['token'])
        if stage=='Con observaciones' and document['status']=='SUBMITTED':
            feedback = dict(approved=False)
            if path.endswith('completed-activity-records'):
                feedback['generalInfoFeedback']='Ampliar la descripción de los apoyos individuales y vincular cada evidencia con la actividad registrada. La secuencia temporal es clara; falta precisar cómo se comprobó la comprensión del grupo y qué ajustes se acordaron con la tutoría.'
            else:
                feedback['presentationFeedback']='El contexto y los objetivos están bien organizados. Precise los criterios de inclusión, describa las dificultades observadas y explique cómo los productos semanales permiten contrastar los avances con el diagnóstico. Incluya un ejemplo concreto del ajuste realizado con el tutor.'
            return self.call('PATCH',f"{path}/{document['id']}/review",feedback,tutor['token'])
        if stage in ('Aprobado','Concluida','Archivada','Pendiente de dirección'):
            if not document.get('practiceTutorApproved'):
                document=self.call('PATCH',f"{path}/{document['id']}/review",dict(approved=True),tutor['token'])
            if stage!='Pendiente de dirección' and document['status']=='SUBMITTED':
                document=self.call('PATCH',f"{path}/{document['id']}/review",dict(approved=True),director['token'])
        return document

    def forms(self, enrollment, student, mentor, school_director, index):
        eid, token = enrollment['id'], student['token']
        output=[]
        for observation,receiver,label in [(False,mentor,'Entrevista al tutor institucional'),(False,school_director,'Entrevista a la dirección institucional'),(True,student,'Ficha de observación de aula')]:
            listing='/api/practice-forms/observations/me' if observation else '/api/practice-forms/me'
            title=f'{label} — seguimiento de ocho semanas'
            form=next((f for f in self.rows(listing,token) if f.get('enrollmentId')==eid and f['title']==title),None)
            if not form:
                questions=[dict(type='OPEN_TEXT',prompt='¿Qué cambios observa en la participación y en la autonomía del grupo durante la intervención?',required=True),dict(type='OPEN_TEXT',prompt='¿Qué dificultades persisten y qué apoyos propone para la continuidad del proceso?',required=True),dict(type='SCALE',prompt='Valore la correspondencia entre planificación, actividades y evaluación.',required=True,scaleMin=1,scaleMax=5),dict(type='SINGLE_CHOICE',prompt='¿Qué estrategia favoreció más la participación?',required=True,options=[dict(label=x) for x in ['Trabajo cooperativo con roles','Guías visuales por pasos','Revisión entre pares']]),dict(type='MULTIPLE_CHOICE',prompt='Seleccione los apoyos utilizados durante las sesiones.',required=True,options=[dict(label=x) for x in ['Material sin conexión','Tiempo adicional','Demostración guiada']]),dict(type='YES_NO',prompt='¿Se revisaron los acuerdos de mejora con el tutor responsable?',required=True)]
                form=self.call('POST','/api/practice-forms'+('/observations' if observation else ''),dict(enrollmentId=eid,targetRole='STUDENT_SELF' if observation else 'INSTITUTIONAL_TUTOR' if receiver==mentor else 'INSTITUTION_DIRECTOR',title=title,description=paragraphs(student['names'],'reflection'),draft=True,questions=questions),token)
            if form['status']=='DRAFT' and index!=0:form=self.call('POST',f"/api/practice-forms/{form['id']}/send",token=token)
            if form['status']=='SENT' and index not in (0,1):
                answers=[]
                for q in form['questions']:
                    a=dict(questionId=q['id']);kind=q['type']
                    if kind=='OPEN_TEXT':a['textAnswer']=paragraphs(student['names'],'reflection' if len(answers)==0 else 'methodology')
                    elif kind=='SCALE':a['numberAnswer']=4 if index%3 else 5
                    elif kind=='YES_NO':a['booleanAnswer']=True
                    else:a['selectedOptions']=[v['label'] for v in q['options'][:2 if kind=='MULTIPLE_CHOICE' else 1]]
                    answers.append(a)
                form=self.call('POST',f"/api/practice-forms/{form['id']}/responses",dict(draft=False,answers=answers),receiver['token'])
            if form['status']=='ANSWERED':
                for q in form['questions']:
                    if not q.get('studentInterpretation'):
                        self.call('PATCH',f"/api/practice-forms/{form['id']}/questions/{q['id']}/interpretation",dict(interpretation='La respuesta se relaciona con las evidencias recogidas durante las ocho semanas de intervención. La comparación entre los primeros productos y las versiones revisadas muestra mayor autonomía y una distribución más equilibrada del trabajo.\n\nEl resultado orienta a mantener las guías visuales y a reforzar la argumentación de decisiones. Se propone revisar este indicador en una nueva sesión, incorporando la autoevaluación del grupo y los acuerdos registrados con el docente.'),token)
            output.append(dict(id=form['id'],title=title,status=form['status']))
        return output

    def run(self):
        defaults=self.call('GET','/api/public/institutional-defaults')
        university,career=defaults['universityId'],defaults['careerId']
        cycle=self.ensure('/api/academic-cycles','name','Séptimo ciclo — Prácticas 2026',dict(name='Séptimo ciclo — Prácticas 2026',level=7,careerId=career))['id']
        provinces=self.rows('/api/locations/provinces');province=next(r for r in provinces if r['name'].lower()=='loja')
        canton=next(r for r in self.rows(f"/api/locations/provinces/{province['id']}/cantons") if r['name'].lower()=='loja')
        parishes=self.rows(f"/api/locations/cantons/{canton['id']}/parishes");parish=next((r for r in parishes if 'valle' in r['name'].lower()),parishes[0])
        school=self.ensure('/api/institutions','code','11H09926',dict(code='11H09926',name='Unidad Educativa Mirador de Loja — Demostración',type='COLEGIO',support='PUBLICO',address='Sector El Mirador, parroquia El Valle, Loja — dirección ficticia',email='secretaria@demo.example.test',agreementActive=True,acceptsInterns=True,provinceId=province['id'],cantonId=canton['id'],parishId=parish['id'],regime='SIERRA',modality='PRESENCIAL',teacherCount=32,studentCount=680,mission=MISSION,vision=VISION,institutionalValues=VALUES,educationLevels=['BGU']))
        self.call('PATCH',f"/api/institutions/{school['id']}",dict(phone='072000000',website='https://mirador.demo.example.test'))
        grade=self.ensure('/api/grades','code','DEMO2026-BGU',dict(name='Primero de Bachillerato — Demo',code='DEMO2026-BGU',level=1,institutionId=school['id'],active=True))
        parallels=[]
        for letter in ['A','B']:
            existing=next((r for r in self.rows('/api/grade-parallels') if r.get('gradeId')==grade['id'] and r.get('letter')==letter),None)
            parallels.append(existing or self.call('POST','/api/grade-parallels',dict(gradeId=grade['id'],letter=letter,active=True)))
        director=self.user('marcela.velez','Marcela Patricia','Vélez Samaniego','ROLE_DIRECTOR_PRACTICAS',101,careerId=career)
        school_director=self.user('teresa.cabrera','Teresa Elizabeth','Cabrera Ríos','ROLE_DIRECTORA_INSTITUCION',102,institutionId=school['id'],gradeId=grade['id'])
        tutor=self.user('andres.cordova','Andrés Mauricio','Córdova Molina','ROLE_TUTOR_PRACTICAS',110,institutionId=university)
        mentors=[];courses=[];groups=[];practices=[]
        for i,(slug,names,surnames) in enumerate([('elena.benitez','Elena Rocío','Benítez Palacios'),('javier.rios','Javier Eduardo','Ríos Valdivieso')]):
            mentor=self.user(slug,names,surnames,'ROLE_TUTOR_INSTITUCIONAL',120+i,institutionId=school['id'],gradeParallelId=parallels[i]['id']);mentors.append(mentor)
            course=self.ensure('/api/courses','name',f'Informática — Demo 2026 — Paralelo {chr(65+i)}',dict(name=f'Informática — Demo 2026 — Paralelo {chr(65+i)}',description=paragraphs('El grupo de practicantes','presentation').split('\n\n')[0],capacity=20,academicCycleId=cycle,startDate='2026-09-07T08:00:00',endDate='2026-12-18T12:00:00'))
            if not course.get('practiceTutor'):self.call('PATCH',f"/api/courses/{course['id']}/practice-tutor/{tutor['id']}")
            if not course.get('institutionalTutor'):self.call('PATCH',f"/api/courses/{course['id']}/institutional-tutor/{mentor['id']}")
            self.call('PATCH',f"/api/courses/{course['id']}/practice-profile",dict(curricularOrganizationUnit='Unidad de formación profesional',integrativeKnowledgeProject='Recursos digitales accesibles para el aprendizaje colaborativo en bachillerato',practiceType='DOCENTE',**objectives()),tutor['token'])
            self.ensure('/api/subjects','code',f'DEMO2026-DIDACTICA-{i}',dict(name=f'Didáctica de la informática — Paralelo {chr(65+i)}',code=f'DEMO2026-DIDACTICA-{i}',description='Asignatura universitaria que articula diagnóstico, diseño de secuencias accesibles, intervención pedagógica y evaluación de evidencias. El trabajo de ocho semanas integra observación, planificación, acompañamiento y reflexión sobre la práctica.',credits=4,hours=96,academicCycleId=cycle,courseId=course['id'],active=True))
            self.ensure('/api/subjects','code',f'DEMO2026-INFORMATICA-{i}',dict(name=f'Informática aplicada y ciudadanía digital — {chr(65+i)}',code=f'DEMO2026-INFORMATICA-{i}',description='Producción de documentos accesibles, análisis de datos, pensamiento computacional y uso responsable de información. Se desarrollan proyectos cooperativos con criterios de evaluación, apoyos visuales y materiales sin conexión.',hours=80,gradeId=grade['id'],gradeParallelId=parallels[i]['id'],active=True))
            group=next((r for r in self.rows(f"/api/courses/{course['id']}/groups",tutor['token']) if r['name']=='Grupo de intervención educativa'),None)
            group=group or self.call('POST',f"/api/courses/{course['id']}/groups",dict(name='Grupo de intervención educativa',description='Acompañamiento pedagógico de ocho semanas con diagnóstico, intervención y evaluación formativa.',capacity=20,institutionalTutorId=mentor['id']),tutor['token'])
            practice=next((r for r in self.rows(f"/api/courses/{course['id']}/practice-offerings",director['token']) if r['name']=='Práctica docente — Demo 2026'),None)
            practice=practice or self.call('POST',f"/api/courses/{course['id']}/practice-offerings",dict(name='Práctica docente — Demo 2026',capacity=20,startDate='2026-09-07T08:00:00',endDate='2026-12-18T12:00:00'),director['token'])
            courses.append(course);groups.append(group);practices.append(practice)
        report=[]
        stages=['Borrador','Borrador','Enviado','Enviado','Con observaciones','Con observaciones','Pendiente de dirección','Pendiente de dirección','Aprobado','Aprobado','Concluida','Archivada']
        for i,(slug,names,surnames) in enumerate(STUDENTS):
            stage=stages[i];idx=i%2;mentor=mentors[idx];full_name=names+' '+surnames
            print('Preparando',PREFIX+slug,stage,flush=True)
            student=self.user(slug,names,surnames,'ROLE_ESTUDIANTE',200+i,academicCycleId=cycle)
            token=student['token']
            enrollment=next((r for r in self.rows('/api/enrollments/me',token) if r.get('practiceId')==practices[idx]['id'] or r.get('courseId')==courses[idx]['id']),None)
            if not enrollment:
                self.call('PUT',f"/api/courses/{courses[idx]['id']}/students/{student['id']}",token=director['token'])
                enrollment=self.call('POST',f"/api/practice-offerings/{practices[idx]['id']}/students",dict(studentId=student['id'],groupId=groups[idx]['id']),tutor['token'])
            eid=enrollment['id']
            if enrollment['status']=='PENDING':enrollment=self.call('PATCH',f'/api/enrollments/{eid}/approve',token=director['token'])
            if enrollment['status']!='APPROVED':
                report.append(dict(username=student['username'],name=full_name,role='ROLE_ESTUDIANTE',stage=stage,enrollmentId=eid,status=enrollment['status'],archived=enrollment.get('archived',False)))
                print(student['username'],'práctica conservada',enrollment['status'],flush=True);continue
            if not enrollment.get('groupId'):enrollment=self.call('PATCH',f"/api/enrollments/{eid}/group/{groups[idx]['id']}",token=tutor['token'])
            base=dict(enrollmentId=eid,educationalInstitutionId=school['id'],studentPhone='099'+f'{200+i:07d}',educationalInstitutionPhone='072000000')
            plan_body=dict(base,**objectives(),curricularOrganizationUnit='Unidad de formación profesional',subjectDenomination='Didáctica de la informática',integrativeKnowledgeProject='Diseño y evaluación de recursos digitales accesibles para el aprendizaje colaborativo en bachillerato. El proyecto articula diagnóstico de necesidades, intervención en aula y sistematización de evidencias para proponer mejoras verificables.',practiceType='Prácticas preprofesionales docentes',teacherCount=32,studentCount=680,mission=MISSION,vision=VISION,institutionalValues=VALUES,presentation=paragraphs(full_name,'presentation'),activityWeeks=weeks(full_name,i),scheduleWeeks=weeks(full_name,i,'scheduledActivities'),legalResources='Convenio de cooperación interinstitucional, orientaciones académicas de prácticas y acuerdos de protección de datos. Se revisaron con el tutor las responsabilidades, el horario y el tratamiento de evidencias, sin incorporar datos identificativos de menores en los documentos de prueba.',humanResources='Estudiante practicante, tutor universitario, tutor institucional, dirección receptora y equipo docente. Se establecieron reuniones semanales para revisar avances, distribuir apoyos y acordar ajustes sin alterar la responsabilidad del docente titular.',technologicalResources='Laboratorio con computadores compartidos, proyector, procesador de textos, hoja de cálculo y materiales sin conexión. Las guías incluyen instrucciones accesibles, ejemplos resueltos y versiones impresas para contingencias de conectividad.',physicalResources='Aula de bachillerato, laboratorio de informática y espacio de tutoría. Se verificó la distribución de puestos, la visibilidad de la proyección y la disponibilidad de apoyos impresos para facilitar el acompañamiento del grupo.')
            plan=self.document('/api/activity-plans',plan_body,token,eid)
            practice_report=self.document('/api/practice-reports',dict(base,**objectives(),**conclusions(),presentation=paragraphs(full_name,'presentation'),methodology=paragraphs(full_name,'methodology'),activityWeeks=weeks(full_name,i)),token,eid)
            photos=self.evidence(eid,student)
            entry_rows=entries(full_name,i)
            for n,entry in enumerate(entry_rows):
                photo=photos[min(2,n//9)]
                url=photo.get('publicContentUrl') or photo['contentUrl']
                entry['evidenceLink']=BASE+url if url.startswith('/') else url
            record=self.document('/api/completed-activity-records',dict(base,practiceType='DOCENTE',academicPeriod='Septiembre–diciembre de 2026',developmentMode='PRESENCIAL',entries=entry_rows,totalMinutes=2880,deliveryDate='2026-10-30'),token,eid)
            final=self.document('/api/final-reports',dict(base,antecedents=paragraphs(full_name,'antecedents'),objective=objectives()['generalObjective'],activityWeeks=weeks(full_name,i)),token,eid)
            for path,body in [('/api/activity-evaluations',dict(base,practiceType='DOCENTE',academicPeriod='Septiembre–diciembre de 2026',developmentMode='PRESENCIAL',hoursCompleted=48,activitiesCompletionPercentage=100 if i>=8 else 85+i,evaluationDate='2026-10-30',aspects=[dict(aspectType='GENERAL' if n<4 else 'ESPECIFICO',item=text,level='ALTO' if (n+i)%4 else 'MEDIO') for n,text in enumerate(['Cumple el horario y prepara los recursos acordados antes de la sesión.','Mantiene una comunicación respetuosa con docentes, estudiantes y equipo de tutoría.','Registra evidencias y protege la información personal del alumnado.','Reflexiona sobre las dificultades y aplica los acuerdos de mejora.','Diseña instrucciones graduales y adapta los apoyos a distintos ritmos de aprendizaje.','Integra evaluación formativa y explicita los criterios antes del trabajo.','Promueve el uso responsable de fuentes y la revisión de procedimientos.','Organiza actividades cooperativas con participación y responsabilidades equilibradas.'])])),('/api/practice-follow-up-reports',dict(base,practiceType='DOCENTE',academicPeriod='Septiembre–diciembre de 2026',developmentMode='PRESENCIAL',sessions=sessions(full_name),totalMinutes=960,deliveryDate='2026-10-30'))]:
                found=next((r for r in self.rows(path+'/managed',tutor['token']) if r.get('enrollmentId')==eid),None)
                if not found:self.call('POST',path,body,tutor['token'])
            schedule=next((r for r in self.rows('/api/practice-schedules/managed',mentor['token']) if r.get('enrollmentId')==eid),None)
            schedule=schedule or self.call('POST','/api/practice-schedules',dict(enrollmentId=eid,startDate='2026-09-07',endDate='2026-12-18',observations=paragraphs(full_name,'methodology').split('\n\n')[0]+' Se trabajará lunes, miércoles y viernes con seguimiento del portafolio.',periods=[dict(dayOfWeek=day,startTime='08:00',endTime='10:00',place='Laboratorio de informática — Primero BGU '+chr(65+idx),notes='Acompañamiento pedagógico, evaluación formativa y revisión del portafolio semanal.') for day in ['MONDAY','WEDNESDAY','FRIDAY']]),mentor['token'])
            existing_dates={r['attendanceDate'] for r in schedule.get('attendances',[])}
            for entry in entries(full_name,i):
                if entry['activityDate'] not in existing_dates:
                    self.call('POST',f"/api/practice-schedules/{schedule['id']}/attendances",dict(attendanceDate=entry['activityDate'],status='PRESENT',startTime='08:00',endTime='10:00',totalMinutes=120,observations=entry['developedActivities']),mentor['token'])
            plans=self.rows('/api/didactic-plans/me',token)
            student_plan=next((r for r in plans if r.get('enrollmentId')==eid and r.get('title','').startswith('Secuencia de informática inclusiva')),None)
            student_plan=student_plan or self.call('POST','/api/didactic-plans',dict(didactic(full_name,i),enrollmentId=eid,draft=True),token)
            if i>=2 and student_plan['status'] in ('DRAFT','NEEDS_CORRECTION'):
                student_plan=self.call('PATCH',f"/api/didactic-plans/{student_plan['id']}/submit",token=token)
                self.call('PATCH',f"/api/didactic-plans/{student_plan['id']}/recommendations",dict(recommendations='La secuencia presenta coherencia entre objetivos, actividades y criterios. Mantenga la rotación de roles y reserve un cierre para que cada pareja explique su procedimiento.\n\nEn la próxima revisión incorpore una comparación entre el producto inicial y el corregido, y registre qué apoyo fue necesario en cada caso. Evite valorar únicamente la velocidad de ejecución; priorice comprensión, colaboración y capacidad de corregir errores.'),tutor['token'])
            managed=self.rows('/api/didactic-plans/managed',mentor['token'])
            institutional_plan=next((r for r in managed if r.get('enrollmentId')==eid and r.get('title','').startswith('Orientación institucional')),None)
            institutional_plan=institutional_plan or self.call('POST','/api/didactic-plans',dict(didactic(mentor['names']+' '+mentor['lastNames'],i),enrollmentId=eid,title='Orientación institucional — '+names.split()[0],draft=True),mentor['token'])
            if i>=2 and institutional_plan['status']=='DRAFT':institutional_plan=self.call('PATCH',f"/api/didactic-plans/{institutional_plan['id']}/submit",token=mentor['token'])
            if i in (4,5) and institutional_plan['status']=='SUBMITTED':self.call('PATCH',f"/api/didactic-plans/{institutional_plan['id']}/return",dict(reason='Precisar los apoyos individuales y explicitar cómo se recogerán las evidencias de aprendizaje durante cada semana. La secuencia propuesta es pertinente; se solicita vincular los indicadores con los productos del portafolio antes de reenviar.'),tutor['token'])
            forms=self.forms(enrollment,student,mentor,school_director,i)
            for kind,stage_name,due in [('L2','SUBMISSION','2026-11-27T18:00:00'),('L1','PRACTICE_REVIEW','2026-12-04T18:00:00'),('L6','DIRECTOR_REVIEW','2026-12-11T18:00:00')]:
                self.call('PUT',f'/api/enrollments/{eid}/deadlines',dict(kind=kind,stage=stage_name,dueAt=due,reminderHours=48,reason='Fecha acordada en la reunión de tutoría para revisar el expediente, contrastar los registros semanales y atender las observaciones pendientes. El estudiante dispone de los criterios y del canal de consulta antes de la entrega.'),director['token'])
            if i in (2,4,6,8):
                incident_title='Revisión de conectividad y continuidad del taller'
                incident=next((r for r in self.rows(f'/api/enrollments/{eid}/incidents',token) if r['title']==incident_title),None)
                incident=incident or self.call('POST',f'/api/enrollments/{eid}/incidents',dict(type='OTHER',title=incident_title,description='Durante el taller se registraron interrupciones de conectividad que dificultaron la consulta de fuentes. Se utilizaron materiales sin conexión y se reorganizaron los turnos para mantener la participación.\n\nSe solicita revisar la disponibilidad de recursos, confirmar una alternativa de trabajo y acordar cómo recuperar la actividad de contraste de fuentes. El acompañamiento y las horas de práctica continúan conforme al horario.'),token)
                if i>=4 and incident['status']=='OPEN':incident=self.call('PATCH',f"/api/incidents/{incident['id']}/assign",dict(responsibleId=mentor['id'],reason='Se asigna al tutor institucional para comprobar las condiciones del laboratorio y acordar apoyos con el practicante.'),director['token'])
                if i>=6 and incident['status']=='ASSIGNED':incident=self.call('PATCH',f"/api/incidents/{incident['id']}/evaluate",dict(reason='Se revisaron los recursos y se verificó que las guías sin conexión permiten continuar. Se propone reservar una sesión para contrastar las fuentes cuando se restablezca el servicio.'),mentor['token'])
                if i>=8 and incident['status']=='UNDER_REVIEW':self.call('PATCH',f"/api/incidents/{incident['id']}/decide",dict(approved=True,reason='Se valida la alternativa de trabajo y se acuerda recuperar la comparación de fuentes. La incidencia queda resuelta sin modificar la asignación académica ni las horas registradas.'),director['token'])
            plan=self.reviewed_document('/api/activity-plans',plan,student,tutor,director,stage)
            practice_report=self.reviewed_document('/api/practice-reports',practice_report,student,tutor,director,stage)
            record=self.reviewed_document('/api/completed-activity-records',record,student,tutor,director,stage)
            if stage!='Borrador' and final['status'] in ('DRAFT','NEEDS_CORRECTION'):final=self.call('PATCH',f"/api/final-reports/{final['id']}/submit",token=token)
            if final['status']=='SUBMITTED':
                final=self.multipart('PATCH',f"/api/final-reports/{final['id']}/institutional-section",dict(completedHours=48,completedMinutes=0,reportDate='2026-10-30',**conclusions()),mentor['token'])
            if stage=='Con observaciones' and final['status']=='SUBMITTED':final=self.call('PATCH',f"/api/final-reports/{final['id']}/practice-review",dict(approved=False,antecedentsFeedback='Describa con mayor precisión el diagnóstico y la relación de las actividades con las necesidades del grupo. Vincule las conclusiones institucionales con los productos registrados en las semanas finales.'),tutor['token'])
            if stage in ('Pendiente de dirección','Aprobado','Concluida','Archivada') and final['status']=='SUBMITTED':
                final=self.call('PATCH',f"/api/final-reports/{final['id']}/institutional-review",dict(approved=True),mentor['token'])
                if final['status']=='SUBMITTED':final=self.call('PATCH',f"/api/final-reports/{final['id']}/practice-review",dict(approved=True),tutor['token'])
                if stage!='Pendiente de dirección' and final['status']=='SUBMITTED':final=self.call('PATCH',f"/api/final-reports/{final['id']}/director-review",dict(approved=True),director['token'])
            if i>=10:enrollment=self.call('PATCH',f'/api/enrollments/{eid}/complete',token=director['token'])
            if i==11:enrollment=self.call('PATCH',f'/api/enrollments/{eid}/archive')
            report.append(dict(username=student['username'],name=full_name,role='ROLE_ESTUDIANTE',stage=stage,enrollmentId=eid,status=enrollment['status'],archived=enrollment.get('archived',False),documents=dict(L1=practice_report['status'],L2=plan['status'],L3=final['status'],L6=record['status']),forms=forms))
            print(student['username'],stage,'8 semanas, 24 jornadas, L1–L6 y 3 formularios',flush=True)
            self.save_report(report)
        for user in [director,school_director,tutor,*mentors]:report.append(dict(username=user['username'],name=user['names']+' '+user['lastNames'],role=user['roles'][0]))
        report.append(dict(username=os.environ.get('SGP_DEMO_ADMIN_USER','admin'),name='Administración de pruebas',role='ROLE_ADMIN'))
        self.save_report(report)
        print(f'Carga completada: {len(report)} cuentas, 12 prácticas y ocho semanas por documento.',flush=True)

    def save_report(self, report):
        output=Path(__file__).resolve().parents[2]/'../PLE-academico/docs/calidad/ejecuciones/demostracion/usuarios-demostracion.json'
        output.parent.mkdir(parents=True,exist_ok=True)
        content=json.dumps(dict(created=len(self.created),accounts=report),ensure_ascii=False,indent=2)+'\n'
        output.write_text(content,encoding='utf-8')
        (Path(__file__).resolve().parents[2]/'../PLE-academico/docs/calidad/datos/usuarios-demostracion.json').write_text(content,encoding='utf-8')

if __name__=='__main__':
    Demo().run()
