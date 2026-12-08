# @institucion   Universidad Nacional de Loja
# @carrera       Pedagogía de las Ciencias Experimentales - Informática
# @asignatura    Programación Web
# @docente       Johnny H. Sánchez L.
# @proyecto      Sistema de Gestión de Prácticas (SGP)
# @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
# @file          contenido_demostracion.py
# @fecha         2026-12-06 22:13:04
# @nota          Automatiza las tareas de contenido_demostracion del proyecto.

"""Contenido académico ficticio para simular ocho semanas de operación del SGP."""
from datetime import date, timedelta

TOPICS = [
 ('Diagnóstico del contexto y convivencia digital', 'observación de clases, entrevista al docente y diagnóstico de habilidades digitales', 'ficha diagnóstica individual, inventario del laboratorio y acuerdos de convivencia'),
 ('Organización de archivos y cuidado de equipos', 'creación de carpetas, identificación de periféricos y aplicación de rutinas de seguridad', 'árbol de carpetas organizado y lista de cotejo sobre cuidado del equipo'),
 ('Búsqueda crítica y uso responsable de información', 'comparación de fuentes, identificación de autoría y registro de referencias', 'matriz de comparación de tres fuentes y breve informe de confiabilidad'),
 ('Producción de documentos accesibles', 'redacción de informes, uso de estilos y revisión de contraste y legibilidad', 'informe colaborativo con estructura, referencias y criterios de accesibilidad'),
 ('Datos, tablas y representación de resultados', 'registro de encuestas escolares, cálculo de frecuencias y elaboración de gráficos', 'hoja de cálculo con fórmulas comprobadas y gráficos interpretados'),
 ('Pensamiento computacional y resolución de problemas', 'descomposición de problemas, construcción de secuencias y depuración de algoritmos', 'diagrama de flujo comentado y bitácora de pruebas de una solución'),
 ('Proyecto colaborativo de ciudadanía digital', 'diseño de una campaña de prevención, distribución de roles y revisión entre pares', 'prototipo de campaña con guion, piezas informativas y criterios de evaluación'),
 ('Socialización, evaluación y mejora de la intervención', 'presentación de productos, autoevaluación y sistematización de resultados', 'portafolio final, rúbrica comparada y plan de mejora acordado con el tutor'),
]
START = date(2026, 9, 7)

MISSION = ('Brindar una formación integral que articule el conocimiento científico, la convivencia democrática y el uso responsable de la tecnología. La comunidad educativa promueve el respeto a la diversidad, la participación de las familias y la construcción de aprendizajes vinculados con los problemas del entorno lojano.\n\nLa institución acompaña a estudiantes con distintos ritmos y condiciones de aprendizaje mediante evaluación formativa, apoyos pedagógicos y oportunidades de participación. Cada actividad procura fortalecer la autonomía, el trabajo colaborativo y la capacidad de argumentar decisiones con evidencias.')
VISION = ('Consolidarse como una comunidad educativa que aprende de sus propias prácticas y garantiza oportunidades de desarrollo para todos sus integrantes. Se aspira a integrar recursos digitales accesibles en las áreas curriculares y a mantener una relación de cooperación permanente con las instituciones de educación superior.\n\nLa mejora institucional se sustenta en la observación del aula, el análisis de resultados y la reflexión compartida. El laboratorio de informática se concibe como un espacio para investigar, crear soluciones y ejercer una ciudadanía digital crítica, sin reducir el aprendizaje al manejo mecánico de herramientas.')
VALUES = ('Respeto a la dignidad y a la diversidad cultural; responsabilidad en el uso de los equipos y en el cumplimiento de compromisos; honestidad académica al reconocer fuentes y autorías; solidaridad para acompañar a quienes requieren apoyo; y diálogo para resolver desacuerdos.\n\nEstos valores se concretan en acuerdos de aula, distribución equitativa de turnos, cuidado de los datos personales y retroalimentación respetuosa. El practicante participa de las rutinas institucionales y registra sus decisiones para que puedan ser revisadas con los tutores.')


def paragraphs(name, section, topic='la enseñanza de informática'):
    opening = {
     'presentation': f'El presente documento sistematiza la participación de {name} en el acompañamiento pedagógico de primero de bachillerato de la Unidad Educativa Mirador de Loja. La intervención se desarrolla en un contexto de diversidad de experiencias con dispositivos digitales, disponibilidad compartida de equipos y necesidad de fortalecer la comprensión de los procedimientos, además de su ejecución. El trabajo aborda {topic} y relaciona los aprendizajes universitarios con situaciones concretas del aula.',
     'methodology': 'Se aplicó una metodología activa organizada en diagnóstico, modelado, práctica guiada, trabajo cooperativo y reflexión final. Al inicio de cada sesión se recuperaron conocimientos previos mediante preguntas y pequeños retos. Después se presentó un procedimiento con ejemplos cercanos al contexto escolar y se propuso resolver una tarea en parejas, alternando los roles de operador y observador para evitar que una sola persona concentrara el uso del equipo.',
     'antecedents': f'La incorporación de {name} a la institución receptora se organizó mediante reunión de coordinación entre la dirección, la tutoría institucional y la tutoría universitaria. El diagnóstico inicial identificó diferencias en la organización de archivos, la lectura de instrucciones y la evaluación de fuentes digitales. Se acordó una intervención gradual para fortalecer estas habilidades sin desplazar los objetivos curriculares del docente responsable.',
     'reflection': f'La experiencia de {name} permitió reconocer que el aprendizaje mejora cuando el propósito de cada tarea es visible y la retroalimentación describe acciones concretas. Las primeras sesiones mostraron dificultades para distribuir responsabilidades y explicar los procedimientos; durante las semanas siguientes se incorporaron guías por pasos, ejemplos resueltos y espacios breves de revisión entre pares.',
    }
    first = opening.get(section, f'{name} participó en {topic}, atendiendo las orientaciones del tutor institucional y las necesidades observadas en el grupo. Se documentaron las acciones, las dificultades y los acuerdos de mejora para mantener la continuidad entre las sesiones de práctica.')
    return first + '\n\n' + ('La planificación contempló instrucciones escritas y demostraciones visuales, materiales disponibles sin conexión y alternativas para quienes necesitaban más tiempo. El seguimiento combinó observación directa, listas de cotejo, revisión de productos y conversaciones de cierre. Los registros distinguen lo planificado de lo efectivamente realizado y explican los ajustes acordados con el docente. Se cuidó la confidencialidad del alumnado y se evitó recopilar datos personales innecesarios.') + '\n\n' + ('Los resultados se analizaron con criterios compartidos antes de cada actividad: comprensión del problema, organización del trabajo, calidad del producto y capacidad para justificar decisiones. Las evidencias se organizaron por semana y se contrastaron con el diagnóstico inicial. La tutoría destacó avances en autonomía y colaboración, y propuso continuar reforzando la argumentación, la revisión de errores y la participación de estudiantes que suelen intervenir menos en las actividades colectivas.')


def objectives():
    return dict(generalObjective='Fortalecer las competencias pedagógicas y digitales mediante una intervención inclusiva de ocho semanas que articule diagnóstico, planificación, acompañamiento en aula y evaluación de evidencias de aprendizaje en primero de bachillerato.', specificObjective1='Identificar conocimientos previos, necesidades de apoyo y condiciones del laboratorio mediante observación sistemática, entrevistas y revisión de producciones, para establecer un punto de partida verificable y acordar prioridades con la tutoría institucional.', specificObjective2='Diseñar y aplicar secuencias didácticas de informática con apoyos visuales, alternativas sin conexión y trabajo cooperativo, asegurando que cada estudiante participe en la resolución de problemas y explique los procedimientos utilizados.', specificObjective3='Valorar los avances mediante rúbricas, listas de cotejo y autoevaluación; comparar los productos con el diagnóstico inicial y formular mejoras sustentadas en evidencias para la continuidad de la intervención educativa.')


def conclusions():
    return dict(conclusion1='El diagnóstico mostró que las principales diferencias no estaban únicamente en la disponibilidad de equipos, sino también en la comprensión de instrucciones y en la capacidad para organizar el trabajo. Las guías con ejemplos, los turnos acordados y la recuperación de conocimientos previos facilitaron una participación más equilibrada. La observación sistemática permitió ajustar la intervención a necesidades concretas sin etiquetar al alumnado.', conclusion2='Las actividades cooperativas favorecieron la explicación de procedimientos y la revisión de errores. Al alternar responsabilidades y utilizar criterios de evaluación conocidos, los estudiantes asumieron mayor autonomía en la producción de documentos, tablas y soluciones. Los productos semanales evidenciaron avances progresivos, aunque persistió la necesidad de acompañar la lectura crítica de fuentes y la argumentación de decisiones.', conclusion3='La retroalimentación oportuna y la comparación entre borradores y versiones finales hicieron visible el aprendizaje. La coordinación entre practicante y tutores sostuvo la continuidad de las sesiones y permitió registrar ajustes frente a dificultades de conectividad, asistencia y ritmo de trabajo. El portafolio final recoge tanto logros como aspectos pendientes y constituye una base útil para planificar el siguiente período.', recommendation1='Mantener al inicio de cada unidad un diagnóstico breve y registrar los apoyos que resultan efectivos. Actualizar las guías con capturas legibles, ejemplos cercanos y alternativas sin conexión, para que los materiales puedan utilizarse aun cuando cambien las condiciones del laboratorio o el grupo requiera más tiempo de práctica.', recommendation2='Conservar la rotación de roles y la revisión entre pares, incorporando preguntas que exijan explicar por qué una solución funciona. Reservar espacios de recuperación para quienes presenten dificultades y proponer desafíos de profundización a quienes avancen con mayor autonomía, evitando separar al grupo mediante etiquetas permanentes.', recommendation3='Revisar periódicamente el portafolio con la tutoría institucional y acordar metas de mejora medibles. Utilizar una rúbrica común para comparar versiones, proteger la información del alumnado y compartir con la comunidad educativa únicamente productos autorizados que aporten a la continuidad del proyecto.')


def weeks(name, index=0, key='activities'):
    result=[]
    for w,(title,action,evidence) in enumerate(TOPICS):
        start=START+timedelta(weeks=w)
        text=(f'Semana {w+1}: {title}.\n\nLunes: {name} realizó {action}. Se recuperaron experiencias previas, se explicó el propósito de la sesión y se organizaron parejas con responsabilidades alternadas. El grupo trabajó con ejemplos vinculados con su vida escolar y registró las decisiones tomadas.\n\nMiércoles: se desarrolló un taller de aplicación con acompañamiento diferenciado. El practicante observó los procedimientos, formuló preguntas de apoyo y revisó los avances con la tutoría institucional. Se ofrecieron instrucciones visuales y una alternativa sin conexión para sostener la participación.\n\nViernes: se socializaron resultados y se revisaron {evidence}. Cada equipo explicó una dificultad y una mejora; se registraron acuerdos para la siguiente sesión. En el paralelo '+('A' if index%2==0 else 'B')+' se priorizó '+('la claridad de las explicaciones y el uso de fuentes verificables.' if index%3==0 else 'la distribución de responsabilidades y la revisión autónoma de errores.'))
        if key=='scheduledActivities':text=text.replace('realizó','realizará').replace('se desarrolló','se desarrollará').replace('se socializaron','se socializarán')
        result.append(dict(weekNumber=w+1,startDate=str(start),endDate=str(start+timedelta(days=4)),**{key:text}))
    return result


def entries(name,index=0):
    result=[]
    for w,(title,action,evidence) in enumerate(TOPICS):
        for day in [0,2,4]:
            result.append(dict(activityDate=str(START+timedelta(weeks=w,days=day)),startTime='08:00',endTime='10:00',totalMinutes=120,developedActivities=f'{title}: {action}. {name} '+('presentó el reto, recuperó conocimientos previos y explicó los criterios de trabajo.' if day==0 else 'acompañó la resolución de tareas y ofreció apoyos visuales a las parejas que lo necesitaban.' if day==2 else f'coordinó la socialización y revisó {evidence}.')+'\n\nSe verificó el cuidado de equipos, se distribuyeron turnos y se registraron observaciones sobre comprensión, colaboración y autonomía. El cierre incluyó una autoevaluación breve y un acuerdo de mejora revisado con el docente responsable.', evidenceLink=f'https://evidencias.example.test/practicas/{index+1}/semana-{w+1}/jornada-{day+1}'))
    return result


def sessions(name):
    return [dict(supervisionDate=str(START+timedelta(weeks=w,days=2)),startTime='08:00',endTime='10:00',totalMinutes=120,supervisedActivities=f'Visita de acompañamiento {w+1}: {title}. Se observó a {name} durante {action}.\n\nLa tutoría revisó la correspondencia entre planificación, práctica y evaluación. Se destacó el uso de instrucciones graduales y se acordó reforzar la explicación de procedimientos antes de valorar el producto final. Como evidencia se analizaron {evidence}; se dejaron compromisos para la siguiente visita y se verificará su cumplimiento en la retroalimentación posterior.') for w,(title,action,evidence) in enumerate(TOPICS)]


def didactic(name,index=0):
    return dict(title=f'Secuencia de informática inclusiva — {name.split()[0]}',teacherName=name,areaSubject='Informática y ciudadanía digital',periods=24,weeks=8,startWeek=str(START),endWeek=str(START+timedelta(weeks=7,days=4)),gradeCourse='Primero de Bachillerato General Unificado',parallel='A' if index%2==0 else 'B',planningUnitTitle='Investigamos, creamos y convivimos en entornos digitales',curricularInsertions='Ciudadanía digital, lectura crítica, convivencia democrática y cuidado del entorno. Las actividades promueven el reconocimiento de autorías, la protección de datos y la participación equitativa en la producción de conocimientos.\n\nSe vinculan problemas escolares con el uso de herramientas digitales y se incluyen acuerdos para resolver conflictos mediante el diálogo y la revisión de evidencias.',learningObjectives='\n\n'.join(objectives().values()),evaluationCriteria=paragraphs(name,'reflection'),duaPrinciples='Representación: instrucciones escritas, demostraciones visuales y ejemplos resueltos con contraste y tipografía legibles. Acción y expresión: productos digitales y alternativas en papel que permitan explicar procedimientos. Implicación: retos contextualizados, elección de roles y autoevaluación.\n\nSe ajusta el tiempo de práctica según las necesidades del grupo y se evita que la velocidad de digitación determine por sí sola la valoración. Los criterios se comunican antes de la actividad y la retroalimentación incluye un siguiente paso alcanzable.',weekPlans=[dict(weekNumber=w['weekNumber'],startDate=w['startDate'],endDate=w['endDate'],contents=TOPICS[n][0]+'. Conceptos, procedimientos y actitudes vinculados con situaciones de la vida escolar.',skill='Analizar una situación, seleccionar herramientas adecuadas, elaborar un producto y explicar las decisiones utilizando evidencias del proceso.',methodologyActivities=w['activities'],resources='Computadores compartidos, proyector, guías impresas accesibles, archivos de práctica sin conexión, rúbrica y lista de cotejo. Se prevé una alternativa en papel ante interrupciones de conectividad.',evaluationIndicators='Comprende el propósito, organiza los pasos, distribuye responsabilidades y verifica el resultado. Reconoce fuentes y describe al menos una mejora respecto de su primer intento.',evaluationActivities='Observación durante el taller, revisión del producto, explicación oral por parejas y autoevaluación. Se registra una fortaleza, una dificultad y un compromiso para la siguiente sesión.') for n,w in enumerate(weeks(name,index))])


def letterhead():
    """Render a document header, visibly marked as a fictional test institution."""
    from io import BytesIO
    from PIL import Image, ImageDraw, ImageFont
    canvas=Image.new('RGB',(1400,230),'white');draw=ImageDraw.Draw(canvas)
    font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    draw.rectangle((0,0,22,230),fill='#173b56')
    draw.text((58,32),'UNIDAD EDUCATIVA MIRADOR DE LOJA',font=ImageFont.truetype(font,40),fill='#173b56')
    draw.text((60,99),'Acompañamiento pedagógico · Laboratorio de informática',font=ImageFont.truetype(font,24),fill='#334155')
    draw.text((60,155),'INSTITUCIÓN FICTICIA — DOCUMENTO DE DEMOSTRACIÓN',font=ImageFont.truetype(font,22),fill='#475569')
    draw.line((60,209,1340,209),fill='#cbd5e1',width=3)
    output=BytesIO();canvas.save(output,format='PNG');return output.getvalue()


def evidence_image(name, number):
    """Create a sample classroom worksheet; this is not a photograph of real people."""
    from io import BytesIO
    from PIL import Image, ImageDraw, ImageFont
    import textwrap
    canvas=Image.new('RGB',(1400,980),'#f8fafc');draw=ImageDraw.Draw(canvas)
    font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    title=ImageFont.truetype(font,36);body=ImageFont.truetype(font,25);small=ImageFont.truetype(font,22)
    draw.rectangle((0,0,1400,170),fill='#173b56')
    labels=['Diagnóstico de habilidades digitales','Revisión de documentos accesibles','Rúbrica de valoración del portafolio']
    draw.text((60,35),labels[number],font=title,fill='white')
    draw.text((60,98),'Material didáctico simulado · Unidad Educativa Mirador de Loja',font=small,fill='#e2e8f0')
    draw.text((60,210),name,font=body,fill='#173b56')
    rows=[['Criterio observado','Punto de partida','Resultado revisado'],['Organiza archivos y reconoce versiones','En proceso','Logrado con autonomía'],['Explica el procedimiento utilizado','Requiere apoyo','Argumenta con ejemplos'],['Contrasta fuentes y reconoce autoría','En proceso','Logrado con revisión'],['Colabora y distribuye responsabilidades','Requiere acuerdos','Participación equilibrada']]
    if number==1:rows=[['Elemento del documento','Primera versión','Versión corregida'],['Estructura y títulos','Texto continuo','Secciones organizadas'],['Legibilidad y contraste','Tamaño irregular','Estilos consistentes'],['Fuentes consultadas','Sin referencia','Autoría identificada'],['Revisión del contenido','Errores sin justificar','Correcciones explicadas']]
    for i,row in enumerate(rows):
        y=285+i*86
        draw.rectangle((55,y,1345,y+86),fill='#dbeafe' if i==0 else 'white',outline='#cbd5e1',width=2)
        for x,text,width in zip([75,690,1005],row,[40,21,23]):
            for j,line in enumerate(textwrap.wrap(text,width)):
                draw.text((x,y+15+j*29),line,font=small,fill='#173b56')
    note='Observación: se revisaron las evidencias con el tutor y se acordó reforzar la explicación de decisiones. Los nombres, resultados e institución de este material son ficticios y se utilizan únicamente para probar el sistema.'
    for j,line in enumerate(textwrap.wrap(note,92)):draw.text((60,760+j*34),line,font=small,fill='#475569')
    draw.text((60,925),'SIMULACIÓN ACADÉMICA · SIN DATOS DE MENORES',font=small,fill='#475569')
    output=BytesIO();canvas.save(output,format='PNG');return output.getvalue()
