# Auditoría de normalización e integridad — 7 de diciembre de 2026

> **Control documental:** DOC-A3620F7E · Guía técnica · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

## Correcciones posteriores

Las correcciones y la situación de la instalación local en V32 se describen en [Correcciones de normalización del 7 de diciembre](correcciones-normalizacion-2026-12-07.md). Los resultados previos de esta página corresponden a la auditoría anterior a esas correcciones.

## Resultado y alcance

Se revisaron las entidades JPA, los servicios que actualizan sus relaciones, las migraciones Flyway y los metadatos reales de MySQL local `sgp`. La instancia consultada usa MySQL 8.4.13 y está en **V29**, con **61 tablas incluyendo `flyway_schema_history`**. Se ejecutaron **54 comprobaciones de datos** y todas dieron cero inconsistencias en sus respectivos ámbitos.

**Hay debilidades verificadas en el diseño y sus restricciones, pero no se encontraron filas inconsistentes mediante esas comprobaciones.** No son afirmaciones equivalentes: que el conjunto actual sea coherente no implica que el esquema impida todas las anomalías futuras ni que todas sus tablas cumplan tercera forma normal.

Las consultas se ejecutaron con `START TRANSACTION READ ONLY` y `ROLLBACK`. Se guardaron conteos y metadatos, sin nombres, contraseñas ni contenido de documentos. No se aplicaron migraciones, no se alteraron entidades o servicios y no se modificaron datos. Las consultas son independientes; esta auditoría no es una fotografía transaccional única de toda la instancia ni una prueba de concurrencia de las APIs.

## Hallazgos prioritarios

| ID | Prioridad | Clase | Hallazgo verificado |
| --- | --- | --- | --- |
| N01 | Alta | Claves de negocio e integridad | `academic_cycles(career_id,name)` y `grades(code)` no tienen unicidad en MySQL, aunque el servicio intenta impedir duplicados al crear. La actualización tampoco repite esas validaciones. |
| N02 | Alta | Obligatoriedad e integridad | Una inscripción puede almacenar `account_id`, `course_id`, `practice_id` o `status` nulos. Las columnas reales y las relaciones JPA permiten esos nulos. |
| N03 | Media | Normalización operativa | Se repiten referencias determinadas por otras referencias: práctica→paralelo en inscripciones; parroquia→cantón→provincia en instituciones; paralelo→ciclo o grado en asignaturas. |
| N04 | Alta | Correspondencia de relaciones | Hay claves foráneas individuales, pero faltan controles permanentes para varios ámbitos: asignatura/paralelo/ciclo, cuenta/grado/institución y respuesta/pregunta/formulario. |
| N05 | Media | Redundancia e integridad | En fotos de práctica se almacenan inscripción, estudiante y paralelo. La inscripción ya determina los otros dos y no hay una restricción compuesta que mantenga su coincidencia. |
| N06 | Media | Desnormalización controlada incompleta | `active_cycle_id` materializa el ciclo para impedir dos pertenencias activas al mismo ciclo. Su `CHECK` cubre pertenencias inactivas, pero no exige un ciclo válido y coincidente cuando `active=1`. |
| N07 | Media | Dato derivado y anomalía de actualización | `grade_parallels.name` se calcula con nombre del grado y letra, pero el cambio de nombre del grado no recalcula sus paralelos. |
| N08 | Media | Referencias polimórficas | Versiones y retroalimentación identifican documentos mediante tipo y número, sin FK permanente al documento concreto. |

### N01. Unicidad incompleta y actualizaciones duplicables

[AcademicCycleService](../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/service/AcademicCycleService.java) verifica `existsByNameIgnoreCaseAndCareerId` al crear, pero `update` asigna el nombre sin comprobar otro ciclo con ese nombre en la misma carrera. [GradeService](../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/service/GradeService.java) verifica `existsByCode` al crear, pero actualiza el código sin comprobar otro grado.

Los metadatos confirman que las tablas tienen PK en `id`, pero no las restricciones únicas correspondientes. Además del caso secuencial de actualización, consultar si existe y luego insertar sin una restricción única no protege por sí solo dos solicitudes concurrentes.

**Propuesta:** añadir unicidad física conforme a las reglas actuales y validar también la actualización, excluyendo el identificador del propio registro. Antes de la migración debe revisarse la política de códigos opcionales, comparación de texto y registros eliminados lógicamente. En particular, el servicio actual de grados trata el código como global; cambiarlo a único por institución sería una decisión de negocio distinta.

**Datos examinados:** cero grupos de ciclos duplicados por carrera/nombre y cero códigos de grado repetidos.

### N02. Referencias obligatorias de inscripciones admiten nulos

[Enrollment](../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/model/Enrollment.java) declara relaciones sin `optional=false` ni `nullable=false`, y el estado no tiene `@Column(nullable=false)`. MySQL confirma `IS_NULLABLE=YES` para estudiante, paralelo, práctica y estado.

Una FK no impone por sí sola la obligatoriedad de su columna. Asimismo, una fila con algún componente nulo puede eludir la comprobación de una FK compuesta; no basta con la existencia de las claves de V28. La unicidad de estudiante/práctica tampoco expresa la identidad de una inscripción completa si esos identificadores son nulos.

**Propuesta:** después de comprobar y conciliar instalaciones históricas, declarar como obligatorios estudiante, paralelo, práctica y estado en JPA y en una migración nueva. El grupo puede seguir siendo opcional porque esa posibilidad forma parte del flujo actual.

**Datos examinados:** cero inscripciones con alguna de esas referencias obligatorias o el estado ausentes.

### N03. Dependencias transitivas en referencias operativas

Ejemplos verificables:

- En `enrollments`, `practice_id → course_id`; una misma práctica contiene varias inscripciones. `practice_id` no es una clave candidata de la inscripción y determina una columna no clave.
- En `institutions`, una parroquia determina su cantón y este su provincia, pero se almacenan las tres referencias. La dependencia se aplica a los registros que tienen seleccionado el nivel hijo; también existen ubicaciones parciales que deben seguir representándose.
- En `subjects`, un `course_id` determina su ciclo y un `grade_parallel_id` determina su grado. Se conservan tanto la referencia hija como la padre.

Estas son redundancias operativas relevantes para una revisión de tercera forma normal. Las FK compuestas de V28 limitan algunas contradicciones, pero **agregar una restricción de coherencia no elimina la redundancia**.

**Propuesta:** definir una referencia canónica y derivar los padres cuando exista la hija. Para ubicaciones y asignaturas de alcance general deben conservarse los casos válidos sin referencia hija. Cambiar físicamente estas columnas requiere adaptar consultas, filtros, autorización y DTO; no debe resolverse borrándolas directamente.

### N04. Las comprobaciones previas de V28 no son restricciones permanentes

[V28](../../../PC01_BackEnd/src/main/resources/db/migration/V28__relational_scope_integrity.sql) comprueba respuestas de preguntas pertenecientes a otro formulario antes de ejecutar sus `ALTER TABLE`. Después agrega `UNIQUE(response_id,question_id)`, pero no instala una FK compuesta o un control permanente que exija que la pregunta y la respuesta pertenezcan al mismo formulario. Los metadatos no muestran un trigger de aplicación que complete esa garantía.

También falta una restricción de correspondencia `subjects(course_id,academic_cycle_id)` con el paralelo, mientras sí existe la de `subjects(grade_parallel_id,grade_id)`. En `accounts` hay referencias individuales a institución, grado y paralelo escolar, sin restricciones compuestas que garanticen su pertenencia entre sí. Las reglas opcionales de cuentas con varios roles deben definirse antes de restringirlas indiscriminadamente.

**Propuesta:** diseñar garantías permanentes para los ámbitos que deban coincidir, manteniendo validaciones del servicio. La respuesta/pregunta/formulario requiere una decisión de modelado específica; una FK individual adicional no expresa esa condición. No modificar V28 ya aplicada: la solución deberá introducirse en una migración posterior y probarse con datos contradictorios en una instancia aislada.

**Datos examinados:** cero respuestas de otro formulario, asignaturas con ciclo contradictorio y cuentas con ámbitos de grado/institución contradictorios según las comprobaciones ampliadas.

### N05. Repetición de estudiante y paralelo en las fotos

[PracticePhoto](../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/model/PracticePhoto.java) contiene `enrollment`, `student` y `course`. La inscripción determina estudiante y paralelo, pero puede haber varias fotos de una inscripción: aquí esa dependencia no procede de una clave candidata de la foto.

El servicio obtiene los tres valores de la inscripción durante la carga, lo cual mantiene el uso normal coherente. Sin embargo, el esquema solo presenta FK individuales: no impide que una importación o escritura directa combine una inscripción con otro estudiante o paralelo válidos.

**Propuesta:** derivar estudiante y paralelo de la inscripción, o documentar una desnormalización explícita y proteger su coherencia. La auditoría también revisa esas correspondencias en documentos, jornadas y planificaciones.

**Matiz de normalización:** cuando `enrollment_id` es único en una tabla documental, es una clave candidata. Su repetición de identificadores entre tablas sigue siendo una cuestión de mantenimiento, pero no demuestra por sí sola una infracción de tercera forma normal dentro de esa tabla. No debe trasladarse automáticamente el diagnóstico de fotos a todos los documentos.

**Datos examinados:** cero contradicciones entre inscripción, estudiante y paralelo en las nueve tablas que almacenan los tres y cero contradicciones de estudiante en formularios.

### N06. El ciclo materializado necesita más garantías

[V23](../../../PC01_BackEnd/src/main/resources/db/migration/V23__one_active_parallel_per_cycle.sql) creó `active_cycle_id` y `UNIQUE(student_id,active_cycle_id)` para reservar una sola pertenencia activa por ciclo. V28 añadió `CHECK(active=1 OR active_cycle_id IS NULL)`.

Ese control impide reservar un ciclo desde una pertenencia inactiva, pero admite una pertenencia activa sin ciclo o con otro ciclo existente. La exclusividad podría eludirse con nulos o con un ciclo incorrecto mediante escrituras fuera del servicio. [CourseMembershipService](../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/service/CourseMembershipService.java) sí asigna el ciclo correcto y bloquea al estudiante al actualizar su pertenencia.

**Propuesta:** conservar la finalidad de esta desnormalización para aplicar la unicidad, pero reforzar ambos sentidos de la regla y su concordancia con el ciclo efectivo del paralelo. Hay que considerar el vínculo heredado `courses.subject_id` antes de proponer una FK simple al ciclo directo del paralelo.

**Datos examinados:** cero pertenencias activas sin ciclo o con ciclo contradictorio y cero pertenencias inactivas que reservan un ciclo.

### N07. Nombre derivado que puede quedar desactualizado

[GradeParallelService](../../../PC01_BackEnd/src/main/java/com/sgp/systemsgp/service/GradeParallelService.java) construye el nombre como `grade.name + " " + letter`. Actualizar el grado mediante `GradeService` cambia su nombre, pero no actualiza esos nombres almacenados. La presentación puede quedar con dos denominaciones diferentes para el mismo grado.

**Propuesta:** calcular la denominación en el DTO o mantener una política explícita de actualización. No se propone una sustitución masiva de nombres guardados en documentos históricos.

Es un dato derivado con riesgo de mantenimiento, no una demostración independiente de violación de tercera forma normal: el par grado/letra ya es una clave candidata del paralelo.

**Datos examinados:** cero nombres de paralelos distintos de la combinación actual de grado y letra.

### N08. Documentos identificados por tipo y número

`feedback_comments(document_type,document_id)` y `practice_document_versions(document_kind,document_id)` no tienen FK desde `document_id` hacia las distintas tablas documentales. En versiones se almacena además la inscripción, que depende del documento señalado.

**Propuesta:** evaluar una raíz documental común con identidad y ciclo de vida propios, relacionando las versiones y la retroalimentación con esa raíz. Debe preservar revisiones, PDF, autorizaciones, estados y referencias históricas. La falta de FK polimórfica es una debilidad de integridad; no debe presentarse por sí sola como una infracción automática de primera forma normal.

**Datos examinados:** cero referencias a documentos ausentes en versiones L.1–L.6 y en los cuatro tipos de retroalimentación, cero tipos de versión desconocidos y cero versiones cuya inscripción discrepe de su documento.

## Duplicaciones que no se deben eliminar como limpieza

- Los nombres, identificaciones, teléfonos y datos institucionales capturados en L.1–L.6 representan el momento de elaboración. Cambiarlos por los datos actuales de `Person` o `Institution` alteraría documentos históricos.
- Los JSON y PDF de versiones son evidencia histórica; no son una lista operativa que deba dividirse por considerar que todo JSON vulnera primera forma normal.
- Las asistencias guardan la franja programada original y un identificador de período que puede dejar de existir cuando se reemplaza una programación. El servicio elimina y reconstruye períodos: añadir una FK a ese identificador sin rediseñar su historial rompería ese comportamiento.
- Las respuestas de selección se guardan por texto. El servicio comprueba pertenencia y rechaza opciones exactamente repetidas; mantener el texto puede responder a una captura de la respuesta. Usar identificadores estables sería una mejora de integridad, pero no se concluye que ese texto sea, por sí solo, un error de normalización.
- Los campos institucionales numerados de objetivos, conclusiones y recomendaciones deben evaluarse según si el formato tiene espacios fijos o admite una cantidad variable. No se propone eliminarlos por su nombre.

## Orden recomendado de corrección

1. **Garantías locales de menor alcance:** unicidad de ciclos y códigos de grado, comprobaciones de actualización y obligatoriedad de los campos de inscripción. Reconciliar primero cualquier instalación con datos antiguos que incumpla esas reglas.
2. **Coherencia de ámbitos:** resolver restricciones permanentes de asignatura/ciclo, cuenta/ámbito escolar, respuesta/formulario y pertenencia/ciclo. Separar decisiones válidas para cuentas con varios roles y ubicaciones parciales.
3. **Normalización de referencias operativas:** elegir las fuentes canónicas, actualizar repositorios y contratos y retirar redundancias de forma gradual, comenzando por relaciones con dependencia clara como inscripción/práctica/paralelo y fotos/inscripción.
4. **Refactor de mayor alcance:** identidad documental común y revisión del vínculo heredado `courses.subject_id` frente a `subjects.course_id`, conservando la compatibilidad durante la transición.

Ninguna de estas correcciones se aplicó como parte de la búsqueda. La siguiente migración debe ser nueva, validarse sobre una copia descartable, comprobar conservación de datos y contar con un respaldo restaurable. No editar migraciones aplicadas, ejecutar `repair` para ocultar diferencias o usar `ddl-auto=update` para esta tarea.

## Evidencia y repetición

El [auditor de solo lectura](../../qa/audit-normalization.py) se amplió de diez a 54 comprobaciones. Puede repetirse desde la raíz del espacio de trabajo:

```bash
python3 PIS-QUINTO/tools/qa/audit-normalization.py --output /tmp/sgp-normalizacion.json
```

En `docs/calidad/ejecuciones/normalizacion-2026-12-07/` se conservaron el resultado inicial y el ampliado, columnas y nulabilidad, claves y FK, índices, checks, triggers y el resumen `garantias-esquema.json`. Los archivos generados contienen metadatos y cantidades; no incluyen filas de personas o documentos. El resultado de esta revisión es una auditoría verificable, no una certificación universal de tercera forma normal.
