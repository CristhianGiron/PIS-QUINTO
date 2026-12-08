<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          componentes-experiencia.md
  @fecha         2026-11-09 11:08:16
  @nota          Documenta Componentes de experiencia de usuario.
-->

# Componentes de experiencia de usuario

> **Control documental:** DOC-CAB90EEC · Guía técnica · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

Referencia para modificar los flujos recientes sin perder contexto de práctica, recuperación de trabajo o accesibilidad. Las rutas de esta página se refieren a `PC01_FrontEnd/src/`.

## Contexto y acceso

| Elemento | Ubicación | Uso |
| --- | --- | --- |
| `PracticeWorkspacePage` | `features/practices/pages/PracticeWorkspacePage.jsx` | Selecciona práctica y apartado, verifica disponibilidad y monta el contenido |
| `usePracticeWorkspace()` | `features/practices/context/PracticeWorkspaceContext.js` | Devuelve la práctica seleccionada o `null` fuera de ese contexto |
| `usePracticeRequest()` | `features/practices/context/PracticeWorkspaceContext.js` | Filtra resultados al contexto y comprueba el `enrollmentId` de operaciones |
| `PracticeOverview` | `features/practices/components/PracticeOverview.jsx` | Carga indicadores, siguiente paso, próximas jornadas e historial |
| `practiceExperience` | `utils/practiceExperience.js` | Selección de fuentes autorizadas, recomendaciones y eventos |

El filtro de contexto no es autorización. Los servicios del backend siguen comprobando rol, asignación y alcance. Los identificadores de un evento de historial no deben confundirse con identificadores de inscripción.

## Formularios y recuperación

`GuidedForm` recibe las mismas propiedades principales de `StructuredForm`: `value`, `onChange`, `hiddenFields`, `readOnlyFields`, `relations` y `customFields`. Agrupa claves visibles por pasos y conserva el objeto completo al cambiar de paso. La revisión final deshabilita la edición; el guardado usa los permisos y validaciones del módulo.

`useRecoverableDraft(scope, onRestore, enabled)` retorna `recovery`, `status`, `change`, `recover`, `discard` y `markClean`. La clave combina cuenta y alcance suministrado. Incluya práctica, módulo y registro en ese alcance.

- Llame `change(nextValue)` ante cambios del usuario, no ante cada carga inicial del servidor.
- Use `DraftRecovery` para mostrar recuperación y estado de la copia local.
- Llame `markClean()` después de que el servidor confirme el guardado.
- Deshabilite edición y recuperación mientras se guarda para evitar que una respuesta anterior borre cambios más recientes.
- No incluya tokens, contraseñas ni objetos `File` en el borrador. Los adjuntos requieren selección posterior.

La copia es local al navegador. No debe describirse como sincronización o guardado automático en el servidor.

## Agenda e indicadores

`AgendaView({ schedules, compact })` recibe programaciones autorizadas. La vista completa ofrece semana/lista y búsqueda cuando existen varias programaciones. La vista compacta muestra próximas jornadas y limita el detalle.

`weeklyEntries` respeta fechas de vigencia y día de la semana; asocia asistencia mediante `schedulePeriodId`. `upcomingJornadas` excluye períodos ya terminados hoy. `summarizeAttendances` suma minutos válidos de presencia y atraso; las ausencias justificadas no suman tiempo asistido.

Una consulta fallida debe mantenerse diferenciada de una lista vacía o un indicador en cero.

## Bandeja y navegación

`NotificationsPage` combina `useNotifications`, `inboxNotifications` y `groupInboxByDate`. La campana comparte el hook y el componente `NotificationItem`. El backend determina qué avisos pertenecen a la cuenta.

`setHashRoute` y `useHashRoute` gestionan el cambio de ruta y permiten cancelar la navegación con trabajo pendiente mediante `sgp-before-navigate`. La navegación interna debe reutilizar esta utilidad para mantener el comportamiento esperado.

## Orientación y estados de la práctica

`PracticeStatusBadge` distingue la habilitación de una asignación de la aprobación documental. `StatusBadge` conserva sus etiquetas habituales para documentos y admite una etiqueta contextual. No cambie globalmente `APPROVED`: en una asignación se presenta como **En curso**, mientras un documento conserva **Aprobado**.

`PracticeOverview` sitúa su siguiente acción antes de los accesos de trabajo, mantiene esos accesos disponibles durante la carga y presenta métricas e historial mediante divulgación progresiva. Una consulta documental fallida no debe convertirse en una recomendación de crear un documento inexistente; ofrece reintento. Los documentos enviados no generan una invitación a enviarlos otra vez.

`practiceListRoute` conserva el filtro y el paralelo en la URL. El enlace de la ruta de navegación vuelve al listado de origen mientras permanece abierto el espacio de prácticas; el menú principal sigue ofreciendo una entrada general. Reutilice `setHashRoute` para conservar el aviso de cambios sin guardar. Las fotografías no tienen un estado de finalización derivado de su fecha.

El verificador `tools/qa/browser-student-clarity.cjs` recibe sesiones privadas por `SGP_STUDENT_QA_SESSIONS` y un destino por `SGP_STUDENT_QA_OUTPUT`. Recorre casos reales de estudiante y administración, comprueba ausencia de escrituras, errores de API y desbordamiento. Los tokens nunca se incluyen en sus evidencias.

## Inicio y pendientes del personal

`AppShell` espera a disponer del perfil autenticado antes de montar páginas que consultan recursos de un rol. Si el perfil falla, ofrece reintento sin abrir una página de respaldo con permisos desconocidos.

`StaffHomePage` separa tareas diarias y catálogos mediante los permisos existentes. El acceso a seguimiento permanece visible; no requiere consultar contadores para permitir la navegación. `DashboardPage` coloca pendientes antes de métricas y monta el panel de indicadores con una clave distinta a la del estado de carga: evita que el panel herede el estado expandido del esqueleto inicial.

`institutionAssignments` cuenta entrevistas pendientes únicamente con estado `SENT`, manteniendo las prácticas distintas aunque correspondan al mismo estudiante. `InstitutionWorkPage` calcula el aviso prioritario con las filas filtradas, conserva la búsqueda en su enlace de retorno y ofrece recuperación de búsquedas vacías. Los estados y permisos de las operaciones siguen siendo responsabilidad de las APIs existentes.

`tools/qa/browser-staff-clarity.cjs` recibe sesiones privadas con `SGP_STAFF_QA_SESSIONS` y un directorio por `SGP_STAFF_QA_OUTPUT`. Recorre los cinco perfiles del personal con API real, verifica menús, divulgación progresiva, orden de pendientes y vista móvil sin guardar cambios de negocio.

## Accesos compactos

`WorkflowCard` presenta icono de 32 px, título, descripción y flecha en una fila. La altura mínima es de 76 px y crece con el contenido; no reserva espacio inferior para la flecha ni recorta nombres o descripciones. El formato se comparte entre prácticas, documentos, catálogos, cuentas y trabajo institucional. `imagePath` presenta una portada grande de 128 px de alto sobre el título y la descripción del paralelo; la portada se presenta una sola vez en el nivel de paralelos, sin repetirse en cada estudiante. Mantenga la navegación por teclado y el foco visible al ajustar su densidad.

## Separación de tareas

Use una sola superficie principal por vista: listado, lectura o edición. Los listados admiten búsqueda y filtros; los formularios para crear o modificar se abren mediante una acción explícita en `Modal`. Las operaciones largas conservan páginas propias o formularios por pasos. Un diálogo debe mostrar sus errores dentro de su contenido y cerrarse después de una operación confirmada correctamente; ante error, conserva los valores introducidos.

`CoursesPage` usa apartados excluyentes para prácticas, estudiantes, grupos, inscripciones y configuración. `CourseRoster` y `PracticeOfferingsPanel` mantienen sus formularios fuera de los listados. El cambio de grupo de una inscripción y la asignación de tutores también se realizan en diálogos. `PageHeader` admite `bannerPlacement={null}` para omitir avisos decorativos durante tareas de gestión concentrada.

La revisión `tools/qa/browser-focused-workspaces.cjs` trabaja contra la API local real. Recibe sesiones temporales por `SGP_UI_SESSION_CACHE` y la carpeta de evidencias por `SGP_UI_QA_OUTPUT`; comprueba superficies excluyentes, apertura y cierre de formularios, permisos de tutor, móvil y desbordamiento. No debe guardar cambios de negocio ni incluir tokens en las evidencias.

## Diálogos, listados y estados vacíos

- `Modal` y `ConfirmModal` utilizan `useDialogFocus`. El callback de cierre puede cambiar sin reiniciar el foco; la ventana superior controla Tab/Escape y el bloqueo de desplazamiento se cuenta entre ventanas anidadas.
- `ListToolbar` mantiene búsqueda y acciones en una fila adaptable.
- `DataTable` pagina resultados; los listados con filtros permiten seleccionar columnas y guardar vistas de filtros. Las columnas disponibles provienen de la configuración autorizada, no de preferencias guardadas.
- `EmptyState` acepta `text`, `title`, `action` e `icon`. Use una acción pertinente, como limpiar búsqueda o consultar otra vista.
- `Alert` es un aviso flotante. Las instrucciones extensas o permanentes del formulario deben permanecer dentro del contenido de la página.

## Comprobar cambios

Ejecute pruebas de componentes y `npm run build` desde `PC01_FrontEnd`. Para cambios compartidos de contexto, agenda o diálogos, consulte los scripts de regresión en el [índice QA](../../calidad/README.md). Las capturas y los fixtures no validan permisos del backend.

[Guía de desarrollo](guia-desarrollo.md) · [Referencia general](guia-desarrollo.md) · [Comportamiento de usuario](../../producto/experiencia-de-trabajo.md).
