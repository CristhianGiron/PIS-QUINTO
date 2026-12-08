<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          README.md
  @fecha         2026-11-12 16:43:34
  @nota          Documenta Diagramas por caso de uso e interfaz.
-->

# Diagramas por caso de uso e interfaz

> **Control documental:** DOC-E40D8ED0 · Índice · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

Esta carpeta reúne los **29 casos de uso** de la [especificación vigente](../especificacion.md), con la misma numeración y títulos. Cada subcarpeta conserva dos diagramas; los 28 casos con pantalla incluyen además una captura del sistema en ejecución:

- `secuencia.puml`: interacción entre actor, interfaz, controlador, reglas de negocio y persistencia; muestra únicamente el curso normal de eventos, con validaciones satisfactorias y resultado exitoso.
- `robustez.puml`: modelo de análisis con actores, fronteras (`boundary`), controles (`control`) y entidades (`entity`). Los controles y las entidades agrupan conceptos y no representan necesariamente una clase Java por símbolo.
- `interfaz.png`: captura de la pantalla real del SGP, tomada en Chrome a 1440 × 1000 píxeles con el frontend y el backend locales conectados a MariaDB. CU-026 no tiene captura porque carece de pantalla gráfica.

Los modelos son una síntesis documental contrastada con los componentes y controladores enlazados, revisada el **12 de noviembre de 2026**. No sustituyen los contratos HTTP ni acreditan pruebas funcionales. Las operaciones agrupadas (crear, consultar, editar, enviar o revisar) se realizan en solicitudes independientes; los actores agrupados tienen permisos distintos. Los diagramas de secuencia suponen que se cumplen las precondiciones y los permisos; omiten errores, excepciones y flujos alternativos. En el acceso se representa el inicio de sesión satisfactorio y la apertura de la pantalla de inicio por rol.

## Correspondencia con las pantallas

| Caso de uso | Diagramas y captura real | Pantalla o contexto | Código de referencia |
| --- | --- | --- | --- |
| CU-001 · Iniciar sesión | [Secuencia](CU-001/secuencia.puml) · [Robustez](CU-001/robustez.puml) · [Captura real](CU-001/interfaz.png) | #/login (acceso público) | [LoginPage.jsx](../../../../PC01_FrontEnd/src/features/auth/pages/LoginPage.jsx) · [AuthController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/AuthController.java) |
| CU-002 · Registrar estudiante | [Secuencia](CU-002/secuencia.puml) · [Robustez](CU-002/robustez.puml) · [Captura real](CU-002/interfaz.png) | #/register | [RegisterStudentPage.jsx](../../../../PC01_FrontEnd/src/features/auth/pages/RegisterStudentPage.jsx) · [AuthController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/AuthController.java) |
| CU-003 · Consultar información pública de registro | [Secuencia](CU-003/secuencia.puml) · [Robustez](CU-003/robustez.puml) · [Captura real](CU-003/interfaz.png) | #/register · catálogos dependientes | [RegisterStudentPage.jsx](../../../../PC01_FrontEnd/src/features/auth/pages/RegisterStudentPage.jsx) · [PublicRegistrationController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/PublicRegistrationController.java) |
| CU-004 · Gestionar perfil | [Secuencia](CU-004/secuencia.puml) · [Robustez](CU-004/robustez.puml) · [Captura real](CU-004/interfaz.png) | #/profile | [ProfilePage.jsx](../../../../PC01_FrontEnd/src/features/accounts/pages/ProfilePage.jsx) · [AccountController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/AccountController.java) |
| CU-005 · Administrar cuentas | [Secuencia](CU-005/secuencia.puml) · [Robustez](CU-005/robustez.puml) · [Captura real](CU-005/interfaz.png) | #/accounts | [AccountsPage.jsx](../../../../PC01_FrontEnd/src/features/accounts/pages/AccountsPage.jsx) · [AdminAccountController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/AdminAccountController.java) · [AccountController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/AccountController.java) |
| CU-006 · Mantener ubicaciones y catálogos | [Secuencia](CU-006/secuencia.puml) · [Robustez](CU-006/robustez.puml) · [Captura real](CU-006/interfaz.png) | #/locations · #/universities · catálogos de instituciones | [LocationsPage.jsx](../../../../PC01_FrontEnd/src/features/catalogs/pages/LocationsPage.jsx) · [LocationController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/LocationController.java) |
| CU-007 · Gestionar instituciones | [Secuencia](CU-007/secuencia.puml) · [Robustez](CU-007/robustez.puml) · [Captura real](CU-007/interfaz.png) | #/institutions | [PracticeInstitutionsPage.jsx](../../../../PC01_FrontEnd/src/features/institutions/pages/PracticeInstitutionsPage.jsx) · [InstitutionController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/InstitutionController.java) |
| CU-008 · Gestionar cursos y grupos | [Secuencia](CU-008/secuencia.puml) · [Robustez](CU-008/robustez.puml) · [Captura real](CU-008/interfaz.png) | #/courses | [CoursesPage.jsx](../../../../PC01_FrontEnd/src/features/courses/pages/CoursesPage.jsx) · [CourseController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/CourseController.java) |
| CU-009 · Asignar y consultar prácticas | [Secuencia](CU-009/secuencia.puml) · [Robustez](CU-009/robustez.puml) · [Captura real](CU-009/interfaz.png) | #/courses · PracticeOfferingsPanel | [CoursesPage.jsx](../../../../PC01_FrontEnd/src/features/courses/pages/CoursesPage.jsx) · [PracticeOfferingController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/PracticeOfferingController.java) |
| CU-010 · Asignar estudiante a grupo | [Secuencia](CU-010/secuencia.puml) · [Robustez](CU-010/robustez.puml) · [Captura real](CU-010/interfaz.png) | #/courses · estudiantes inscritos | [CoursesPage.jsx](../../../../PC01_FrontEnd/src/features/courses/pages/CoursesPage.jsx) · [EnrollmentController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/EnrollmentController.java) |
| CU-011 · Concluir o reabrir práctica | [Secuencia](CU-011/secuencia.puml) · [Robustez](CU-011/robustez.puml) · [Captura real](CU-011/interfaz.png) | #/practices · resumen de práctica | [PracticeWorkspacePage.jsx](../../../../PC01_FrontEnd/src/features/practices/pages/PracticeWorkspacePage.jsx) · [EnrollmentController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/EnrollmentController.java) |
| CU-012 · Archivar o recuperar práctica | [Secuencia](CU-012/secuencia.puml) · [Robustez](CU-012/robustez.puml) · [Captura real](CU-012/interfaz.png) | #/practice-archive | [PracticeArchivePage.jsx](../../../../PC01_FrontEnd/src/features/practices/pages/PracticeArchivePage.jsx) · [EnrollmentController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/EnrollmentController.java) |
| CU-013 · Gestionar documentos de práctica | [Secuencia](CU-013/secuencia.puml) · [Robustez](CU-013/robustez.puml) · [Captura real](CU-013/interfaz.png) | #/documents · L.1, L.2 y L.3 | [DocumentsPage.jsx](../../../../PC01_FrontEnd/src/features/documents/pages/DocumentsPage.jsx) · [ActivityPlanController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/ActivityPlanController.java) |
| CU-014 · Revisar documento | [Secuencia](CU-014/secuencia.puml) · [Robustez](CU-014/robustez.puml) · [Captura real](CU-014/interfaz.png) | #/documents · bandeja por revisar | [DocumentsPage.jsx](../../../../PC01_FrontEnd/src/features/documents/pages/DocumentsPage.jsx) · [ActivityPlanController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/ActivityPlanController.java) |
| CU-015 · Consultar evaluación o seguimiento | [Secuencia](CU-015/secuencia.puml) · [Robustez](CU-015/robustez.puml) · [Captura real](CU-015/interfaz.png) | #/documents/activity-evaluations · #/documents/follow-up | [DocumentsPage.jsx](../../../../PC01_FrontEnd/src/features/documents/pages/DocumentsPage.jsx) · [ActivityEvaluationController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/ActivityEvaluationController.java) · [PracticeFollowUpReportController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/PracticeFollowUpReportController.java) |
| CU-016 · Gestionar registro de actividades | [Secuencia](CU-016/secuencia.puml) · [Robustez](CU-016/robustez.puml) · [Captura real](CU-016/interfaz.png) | #/documents/completed-records | [DocumentsPage.jsx](../../../../PC01_FrontEnd/src/features/documents/pages/DocumentsPage.jsx) · [CompletedActivityRecordController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/CompletedActivityRecordController.java) |
| CU-017 · Gestionar evidencias fotográficas | [Secuencia](CU-017/secuencia.puml) · [Robustez](CU-017/robustez.puml) · [Captura real](CU-017/interfaz.png) | #/photos · evidencias de la práctica | [PhotosPage.jsx](../../../../PC01_FrontEnd/src/features/evidence/pages/PhotosPage.jsx) · [PracticePhotoController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/PracticePhotoController.java) |
| CU-018 · Gestionar entrevistas y fichas | [Secuencia](CU-018/secuencia.puml) · [Robustez](CU-018/robustez.puml) · [Captura real](CU-018/interfaz.png) | #/forms · #/observation-forms | [PracticeFormsPage.jsx](../../../../PC01_FrontEnd/src/features/practice-forms/pages/PracticeFormsPage.jsx) · [PracticeFormController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/PracticeFormController.java) |
| CU-019 · Gestionar jornadas y asistencias | [Secuencia](CU-019/secuencia.puml) · [Robustez](CU-019/robustez.puml) · [Captura real](CU-019/interfaz.png) | #/schedules | [SchedulesPage.jsx](../../../../PC01_FrontEnd/src/features/schedules/pages/SchedulesPage.jsx) · [PracticeScheduleController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/PracticeScheduleController.java) |
| CU-020 · Gestionar planificación didáctica | [Secuencia](CU-020/secuencia.puml) · [Robustez](CU-020/robustez.puml) · [Captura real](CU-020/interfaz.png) | #/didactic-plans | [DidacticPlansPage.jsx](../../../../PC01_FrontEnd/src/features/documents/pages/DidacticPlansPage.jsx) · [DidacticPlanController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/DidacticPlanController.java) |
| CU-021 · Consultar panel y notificaciones | [Secuencia](CU-021/secuencia.puml) · [Robustez](CU-021/robustez.puml) · [Captura real](CU-021/interfaz.png) | #/dashboard · #/notifications | [NotificationsPage.jsx](../../../../PC01_FrontEnd/src/features/notifications/pages/NotificationsPage.jsx) · [NotificationController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/NotificationController.java) |
| CU-022 · Enviar anuncio | [Secuencia](CU-022/secuencia.puml) · [Robustez](CU-022/robustez.puml) · [Captura real](CU-022/interfaz.png) | #/notifications · formulario de anuncio | [NotificationsPage.jsx](../../../../PC01_FrontEnd/src/features/notifications/pages/NotificationsPage.jsx) · [NotificationController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/NotificationController.java) |
| CU-023 · Consultar reporte de coordinación | [Secuencia](CU-023/secuencia.puml) · [Robustez](CU-023/robustez.puml) · [Captura real](CU-023/interfaz.png) | #/reports | [ReportsPage.jsx](../../../../PC01_FrontEnd/src/features/reports/pages/ReportsPage.jsx) · [ReportController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/ReportController.java) |
| CU-024 · Administrar imágenes de interfaz | [Secuencia](CU-024/secuencia.puml) · [Robustez](CU-024/robustez.puml) · [Captura real](CU-024/interfaz.png) | #/overview · imágenes de interfaz; PageHeader para consulta | [DashboardPage.jsx](../../../../PC01_FrontEnd/src/features/dashboard/pages/DashboardPage.jsx) · [InterfaceImageController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/InterfaceImageController.java) |
| CU-025 · Descargar documento PDF | [Secuencia](CU-025/secuencia.puml) · [Robustez](CU-025/robustez.puml) · [Captura real](CU-025/interfaz.png) | #/documents · acción PDF del módulo | [DocumentsPage.jsx](../../../../PC01_FrontEnd/src/features/documents/pages/DocumentsPage.jsx) · [ActivityPlanController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/ActivityPlanController.java) |
| CU-026 · Recuperar contraseña administrativa | [Secuencia](CU-026/secuencia.puml) · [Robustez](CU-026/robustez.puml) · Sin pantalla gráfica | Sin pantalla React implementada · cliente HTTP externo | [App.jsx](../../../../PC01_FrontEnd/src/app/App.jsx) · [AdminRecoveryController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/AdminRecoveryController.java) |
| CU-027 · Gestionar incidencias | [Secuencia](CU-027/secuencia.puml) · [Robustez](CU-027/robustez.puml) · [Captura real](CU-027/interfaz.png) | #/practices · incidencias | [PracticeIncidentsPage.jsx](../../../../PC01_FrontEnd/src/features/practices/pages/PracticeIncidentsPage.jsx) · [PracticeIncidentController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/practiceincident/PracticeIncidentController.java) |
| CU-028 · Conservar versiones documentales | [Secuencia](CU-028/secuencia.puml) · [Robustez](CU-028/robustez.puml) · [Captura real](CU-028/interfaz.png) | #/practices · versiones documentales | [PracticeDocumentVersionsPage.jsx](../../../../PC01_FrontEnd/src/features/documents/pages/PracticeDocumentVersionsPage.jsx) · [PracticeDocumentVersionController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/documentversion/PracticeDocumentVersionController.java) |
| CU-029 · Configurar plazos y recordar tareas | [Secuencia](CU-029/secuencia.puml) · [Robustez](CU-029/robustez.puml) · [Captura real](CU-029/interfaz.png) | #/practices · plazos | [PracticeDeadlinesPage.jsx](../../../../PC01_FrontEnd/src/features/practices/pages/PracticeDeadlinesPage.jsx) · [PracticeDeadlineController.java](../../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/controller/practicedeadline/PracticeDeadlineController.java) |

## Reglas para interpretar los modelos

- CU-009 conserva la asignación por personal académico; el estudiante consulta sus prácticas asignadas.
- CU-013 y CU-014 usan L.2 como ejemplo concreto. L.1 y L.3 tienen implementaciones propias; L.3 añade intervención institucional. L.4/L.5 son registros del tutor (CU-015) y L.6 tiene su flujo propio (CU-016).
- CU-026 **no tiene pantalla React implementada**: conserva sus diagramas y se documenta como operación por API, sin una imagen sustitutiva. La recuperación exige que la función esté habilitada y que la clave sea válida.
- CU-027 diferencia reporte, asignación, evaluación y decisión académica por rol. CU-028 muestra la consulta de versiones conservadas; las capturas se originan en las operaciones documentales y la captura inicial no reconstruye revisiones pasadas.
- CU-029 usa horas de Ecuador y recordatorios internos; el vencimiento no cierra ni bloquea automáticamente la práctica.

## Procedencia de las capturas

Las 28 imágenes se tomaron el **12 de noviembre de 2026**, con la interfaz React actual y llamadas a la API real de Spring Boot sobre la base local existente. Se utilizaron las cuentas de demostración documentadas y una sesión administrativa iniciada manualmente. Los nombres y registros de las cuentas de demostración son ficticios. No se usaron respuestas de API simuladas ni se retocaron las imágenes.

El [registro de capturas](capturas-verificacion.json) identifica caso, archivo, fecha UTC, ruta, rol, títulos visibles, dimensiones y comprobaciones de carga. Las imágenes muestran el estado existente: puede haber listados vacíos o datos heredados. La captura de un formulario no acredita que se haya enviado, aprobado, registrado o concluido la operación. Se abrieron pantallas y controles; las escrituras de negocio se bloquearon durante la captura.

El script [capturar-casos-de-uso.cjs](../../../academico/capturar-casos-de-uso.cjs) permite reproducirlas con el frontend en `http://localhost:3000` y la API en `http://localhost:8080`:

```bash
node tools/academico/capturar-casos-de-uso.cjs
node tools/academico/capturar-casos-de-uso.cjs --admin
```

Ejecutar ambos comandos **en secuencia**. El primero usa las cuentas existentes de demostración; `SGP_CAPTURAS_DEMO_PASSWORD` permite indicar su contraseña vigente. El segundo requiere una ventana de Chrome con depuración habilitada y una sesión administradora iniciada por el usuario; `SGP_CAPTURAS_BROWSER_ENDPOINT` indica el archivo local con su endpoint de depuración (por defecto `/tmp/sgp-capturas-admin-endpoint`). La contraseña administrativa y los tokens no se guardan en el registro. `SGP_CAPTURAS_FRONTEND` y `SGP_CAPTURAS_API` permiten cambiar las direcciones locales; `SGP_CAPTURAS_CASOS=9,14,25` limita los casos que se regeneran. Los identificadores de prácticas y cursos del script corresponden a esta base de demostración; deben adaptarse para otra instalación.

## Abrir y exportar

Abrir cualquier `.puml` con la extensión PlantUML de VS Code y ejecutar **PlantUML: Preview Current Diagram** (`Alt+D` con la configuración habitual). Las dos fuentes de cada caso son independientes y no requieren inclusiones remotas. Abrir `interfaz.png` directamente para consultar la captura.

Si PlantUML está instalado localmente, desde la raíz de `PIS-QUINTO` se puede exportar una carpeta a SVG:

```bash
java -Djava.awt.headless=true -jar /ruta/a/plantuml.jar -tsvg docs/requisitos/diagramas-por-caso-de-uso/CU-001/*.puml
```

Las exportaciones son derivadas de los `.puml`; no es necesario guardarlas en el repositorio. Para actualizar un caso, contrastar la especificación, su componente y controlador; ajustar los dos diagramas, renovar la captura y mantener esta correspondencia cuando cambie la pantalla o el alcance.

[Índice de requisitos](../README.md) · [Normas documentales](../../gestion/normas-documentacion.md).
