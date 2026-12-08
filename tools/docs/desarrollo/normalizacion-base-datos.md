<!--
  @institucion   Universidad Nacional de Loja
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @file          normalizacion-base-datos.md
  @nota          Revisión de dependencias, claves e integridad del modelo persistente.
-->

# Normalización e integridad de la base de datos

> **Control documental:** DOC-979031BD · Guía técnica · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

Esta revisión cubre entidades JPA, servicios, DTO y migraciones Flyway. La base local se consultó en modo de solo lectura: MySQL 8.4.13, 61 tablas e historial hasta V27. Las diez comprobaciones de inconsistencias del auditor dieron cero; esto describe los datos examinados, no demuestra por sí solo que el diseño esté completamente normalizado.

## Auditoría ampliada del 7 de diciembre de 2026

La [revisión ampliada](auditoria-normalizacion-2026-12-07.md) consultó la instalación local en V29: 61 tablas y 54 comprobaciones de datos sin inconsistencias detectadas. Identificó debilidades adicionales de claves de negocio, nulabilidad, dependencias operativas y correspondencias no garantizadas permanentemente. Distingue estos problemas de las copias históricas intencionales y de las relaciones uno a uno cuya inscripción ya es una clave candidata. No aplicó cambios al esquema ni a los datos.

## Correcciones posteriores

Las correcciones y la situación de la instalación local en V32 se describen en [Correcciones de normalización del 7 de diciembre](correcciones-normalizacion-2026-12-07.md). Los resultados previos de esta página corresponden a la auditoría anterior a esas correcciones.

## Evaluación del modelo

Las colecciones de semanas, actividades, preguntas, respuestas, opciones, roles y niveles educativos están separadas en tablas relacionadas. Las tablas intermedias ya tienen claves primarias y, donde corresponde, restricciones de unicidad. No se detectó la necesidad de convertir estos registros a campos de listas o JSON.

Existen dependencias transitivas operativas: una práctica ofrecida determina su paralelo; un grupo determina su paralelo; un paralelo escolar determina su grado; una parroquia determina su cantón y este su provincia. Algunos registros almacenan tanto la referencia hija como la referencia padre. Esa redundancia exige controles adicionales y no permite afirmar que todo el esquema cumple tercera forma normal de manera estricta.

Las copias de datos del estudiante y la institución en L.1–L.6 tienen un propósito histórico: un informe no debe cambiar cuando posteriormente se edita un teléfono o se cambia la institución receptora. Los JSON de versiones, las revisiones y los datos del período programado en asistencias son registros históricos, distintos de las referencias operativas actuales.

## Problemas y correcciones

| Hallazgo | Consecuencia posible | Corrección |
| --- | --- | --- |
| Una actualización de asignatura a ciclo académico no limpiaba el paralelo escolar anterior | Asignatura asociada simultáneamente a universidad y escuela | Resolución conjunta del ámbito y limpieza de todas las referencias anteriores; `CHECK` que impide mezclar ámbitos |
| La actualización recibía padre e hijo en operaciones independientes | Se descartaba un paralelo válido o se aceptaban identificadores contradictorios | Validar grado/paralelo y ciclo/paralelo universitario antes de asignar; conservar el hijo cuando ambos identificadores coinciden |
| El DTO de actualización exigía seleccionar nuevamente un ámbito incluso para cambiar solo el nombre | Una actualización parcial válida era rechazada | Permitir ausencia de referencias en actualización; mantener la obligación al crear |
| Faltaba una clave única para respuesta/pregunta | Dos filas podían representar la misma respuesta lógica | `UNIQUE(response_id, question_id)` en JPA y Flyway |
| Claves foráneas individuales no garantizaban la pertenencia de la hija al padre almacenado | Una inscripción podía indicar un grupo o práctica de otro paralelo; una ubicación o asignatura podía combinar padres incompatibles | Claves foráneas compuestas y claves referenciadas explícitamente únicas |
| Una pertenencia académica inactiva podía reservar un ciclo | Bloqueo indebido de nuevas asignaciones | `CHECK` que exige `active_cycle_id IS NULL` cuando `active=0` |
| Las descripciones de asignaturas, facultades y carreras aceptaban más caracteres que sus columnas | Un texto validado por la API podía fallar al guardarse | Ampliar a 800, 500 y 500 caracteres respectivamente, sin recortar los valores existentes |

Las claves compuestas de instituciones se aplican cuando están presentes ambos identificadores. Los registros con ubicación parcial conservan sus valores nulos. Las restricciones no sustituyen la validación del servicio ni convierten automáticamente las referencias opcionales en obligatorias.

## Migración y conservación de datos

[V28](../../../PC01_BackEnd/src/main/resources/db/migration/V28__relational_scope_integrity.sql) agrega las restricciones de integridad. [V29](../../../PC01_BackEnd/src/main/resources/db/migration/V29__description_column_lengths.sql) amplía las descripciones de asignaturas, facultades y carreras a 800, 500 y 500 caracteres. No se eliminan filas ni se cambia el contenido de documentos, respuestas o adjuntos.

El 6 de diciembre de 2026 se identificó un fallo de arranque: las ampliaciones se habían añadido a V28 después de aplicarla. Se recuperó el archivo original, cuyo checksum `557170419` coincide con el historial local, y se trasladaron las ampliaciones pendientes a V29. El historial de Flyway permanece intacto; no se ejecuta `repair` ni se desactiva la validación.

Antes de modificar tablas permanentes, V28 verifica duplicados y contradicciones mediante una tabla temporal con una restricción. Si encuentra un conflicto, se detiene sin elegir un registro ganador ni borrar respuestas. Esto es necesario porque el DDL de MySQL no es transaccional: no debe descubrirse un conflicto de datos después de instalar parte de las restricciones. Un error operativo posterior durante DDL sigue requiriendo inspección; la comprobación previa no garantiza atomicidad frente a cualquier fallo del servidor.

La auditoría inicial se ejecutó con:

```bash
python3 tools/qa/audit-normalization.py --output /tmp/sgp-normalizacion-actual.json
```

El auditor usa la configuración MySQL del backend y los valores `SPRING_DATASOURCE_*` del entorno. Solo emite metadatos y cantidades. Sus consultas son de solo lectura y no muestran nombres, textos de estudiantes ni credenciales.

La migración se valida en una instancia descartable con:

```bash
python3 tools/qa/check-migrations-isolated.py
```

La auditoría original del 30 de noviembre no aplicó V28 a la base de uso diario ni reinició su backend. La actualización debe hacerse en una ventana sin escrituras: la comprobación previa y los cambios DDL no forman una única transacción. Antes de actualizar esa instalación se debe tener un respaldo restaurable, ejecutar el auditor y seguir el procedimiento de [despliegue y recuperación](../operacion/despliegue-y-recuperacion.md). No activar `ddl-auto=update`, no modificar checksums ni ejecutar `repair` para esconder discrepancias.

## Qué conservar y qué refactorizar posteriormente

Una normalización física más estricta puede retirar padres redundantes de registros operativos, derivándolos de la hija. Primero hay que definir cómo representar ubicaciones parciales y actualizar consultas, filtros y DTO. Eliminar columnas directamente rompería esos contratos y podría perder información que todavía no tiene una referencia hija.

Para los seis tipos de documentos, una tabla raíz común de documentos permitiría relacionar retroalimentación y versiones mediante claves foráneas ordinarias. Actualmente varias relaciones usan tipo más identificador; el servicio valida su correspondencia, pero una FK individual no puede apuntar condicionalmente a seis tablas. Es un refactor posterior de mayor alcance, con migración y regresión completa de revisiones y PDF.

Los campos numerados de objetivos, conclusiones y recomendaciones responden a formatos institucionales con espacios fijos. Si se permite una cantidad variable, deben convertirse en colecciones ordenadas conservando la correspondencia con los PDF. No se cambian como una limpieza aislada de columnas.

Estas mejoras estructurales son propuestas, no cambios ya aplicados. Las restricciones implementadas previenen anomalías concretas manteniendo los contratos actuales y las copias históricas.

## Verificación

Las pruebas de asignaturas cubren cambios de ámbito, actualizaciones parciales y referencias padre/hijo coherentes y contradictorias. Las pruebas MySQL cubren instalación nueva, actualización desde V20, validación del esquema JPA en perfiles dev y prod, migraciones V27→V28→V29 con conservación de registros y validación del checksum histórico de V28, rechazo de escrituras inconsistentes y detención previa ante respuestas duplicadas o ámbitos mezclados. La suite general verifica además los flujos de documentos y formularios que usan estas relaciones.

[Volver a desarrollo](README.md).

### Corrección de arranque local del 6 de diciembre de 2026

Se conservó V28 con el checksum histórico `557170419` y se aplicó V29 como
migración independiente. La base local quedó en V29; las descripciones admiten
800 caracteres en `subjects` y 500 en `faculties` y `careers`. Los conteos de las
60 tablas de aplicación permanecieron iguales antes y después de la actualización.
El respaldo completo y los conteos se guardaron en
`.backups/sgp-v28-v29-20261207T023205Z/`, fuera de los fuentes del backend.

Pasaron cuatro pruebas MySQL aisladas: actualización desde V20, actualización
V27→V28→V29 con conservación de datos y dos rechazos previos a DDL para datos
inconsistentes. La ejecución completa, que también inicia Spring dentro de la
suite, agotó 300 segundos en ese arranque; no se declara aprobada esa ejecución.
La instalación vacía alcanzó V29 antes de ese límite. Por separado se comprobó
el arranque real del backend con MySQL local y Hibernate en `validate`; la API
pública respondió HTTP 200 y CORS aceptó el origen de la IP indicada por comando.
La instancia de verificación se detuvo al terminar.
