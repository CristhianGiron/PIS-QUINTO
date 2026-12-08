# Correcciones de normalización e integridad — 7 de diciembre de 2026

> **Control documental:** DOC-6147B06A · Guía técnica · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

## Cambios del modelo y del esquema

La [auditoría inicial](auditoria-normalizacion-2026-12-07.md) detectó ocho áreas de mejora. Se introdujeron tres migraciones nuevas, conservando V1–V29 y sus checksums. La instalación local ya registra **V32** y el auditor confirma **54 comprobaciones sin inconsistencias** y las **22 restricciones nuevas esperadas presentes**.

| Hallazgo | Corrección | Alcance |
| --- | --- | --- |
| N01, claves de negocio | Unicidad de ciclo por carrera/nombre y código global de grado; validación al actualizar excluyendo el propio identificador | Incluye registros eliminados lógicamente, como la validación previa de creación. Los códigos nulos siguen siendo opcionales. |
| N02, inscripción incompleta | Estudiante, paralelo, práctica y estado obligatorios en JPA y MySQL | El grupo sigue siendo opcional. |
| N03, referencias operativas | Se conserva la desnormalización necesaria para las FK de inscripción/práctica/grupo y los ámbitos opcionales; el ciclo efectivo heredado se promueve al paralelo | No se certifica tercera forma normal estricta de todas las tablas. |
| N04, correspondencias | FK compuestas de asignatura/paralelo/ciclo, cuenta/paralelo escolar/grado, cuenta/grado/institución y cuenta/ciclo/carrera | Las parejas opcionales se comprueban cuando ambos identificadores están presentes; no se impone institución a todos los roles. |
| N04, respuestas | Una clave de formulario materializada enlaza cada respuesta de pregunta con el mismo formulario de su respuesta principal y de su pregunta mediante dos FK compuestas | Se rellena desde la relación existente y se sincroniza mediante el ciclo de vida JPA. |
| N05, fotos | Se eliminan `practice_photos.student_id` y `course_id`; propietario y paralelo se obtienen de la inscripción | Se adaptan consultas, colas y comprobaciones de acceso; se mantienen los DTO y enlaces públicos. |
| N06, pertenencia activa | Se exige ciclo presente para pertenencia activa, ausente para inactiva y concordante con el ciclo del paralelo | Se mantiene la unicidad estudiante/ciclo que evita dos paralelos activos. |
| N07, nombre derivado | Se elimina `grade_parallels.name`; la denominación se calcula desde grado y letra | Un cambio de nombre del grado se refleja inmediatamente en sus paralelos, sin modificar documentos históricos. |
| N08, referencias documentales | Claves generadas almacenadas por tipo con FK reales a los seis tipos L.1–L.6 y a los cuatro tipos de comentarios | No se añade una segunda identidad documental. Las versiones también deben pertenecer a la inscripción de su documento. |

Las columnas generadas de N08 se calculan desde el tipo y número existentes. La aplicación no puede escribirlas de forma independiente. Se conserva la estructura pública de los endpoints, los identificadores, la revisión y los snapshots. No se presenta esta solución como la creación de una raíz documental común.

El manejador de errores devuelve **409** con una explicación legible ante conflictos de integridad; los duplicados de ciclo y código tienen mensajes específicos, sin exponer SQL ni valores privados.

## Migraciones y compatibilidad

- [V30: claves y ámbitos permanentes](../../../PC01_BackEnd/src/main/resources/db/migration/V30__business_keys_and_permanent_scope_integrity.sql): comprueba conflictos antes del DDL, añade unicidad y obligatoriedad, promueve ciclos heredados y protege ámbitos, respuestas y pertenencias.
- [V31: referencias y nombres derivados](../../../PC01_BackEnd/src/main/resources/db/migration/V31__derive_photo_owners_and_parallel_names.sql): elimina las dos referencias redundantes de fotos y el nombre calculable de paralelos escolares.
- [V32: referencias documentales verificables](../../../PC01_BackEnd/src/main/resources/db/migration/V32__typed_document_reference_integrity.sql): impide referencias a documentos inexistentes, tipos desconocidos y versiones de otra inscripción.

Se conservan las copias históricas de personas e instituciones en L.1–L.6, los PDF, los JSON de versiones, las imágenes, sus tokens y los datos programados de asistencia. No se añade una FK al identificador histórico de período de asistencia: los períodos se sustituyen cuando se modifica una programación.

También se conserva `courses.subject_id` para compatibilidad. Cuando existía un ciclo efectivo únicamente mediante esa relación, V30 lo copia a `courses.academic_cycle_id` sin cambiar el ciclo efectivo. No se elimina ese vínculo heredado como parte de una limpieza general.

Las referencias de ubicación permiten provincia sola o provincia/cantón sin parroquia. Las referencias de asignatura permiten ámbitos generales y específicos. Su eliminación física requeriría rediseñar consultas y contratos; aquí se conserva esa capacidad y se refuerza la coherencia de los pares almacenados. Las FK compuestas no eliminan por sí mismas una dependencia transitiva.

## Ejecución local y respaldo

El compilador automático del IDE escribió las nuevas clases y recursos en el directorio observado por DevTools. La recarga del backend aplicó V30–V32 antes de completar la validación aislada prevista. Este hecho se comprobó en el historial real y en los tiempos de los recursos compilados; no debe describirse como una aplicación manual realizada después de todas las pruebas.

El respaldo tomado durante este trabajo ya era V32 y se identificó correctamente como tal: `~/.local/state/pis-quinto/backups/normalizacion-2026-12-07/sgp-v32.sql`, con directorio privado y archivo de lectura restringida. También se localizó un respaldo previo real en V29, generado durante la preparación de imágenes de demostración. Los respaldos contienen datos privados y se mantienen fuera de la documentación pública.

El ejecutor de migraciones se ajustó para compilar siempre en una copia temporal del backend. Así, ejecutar las pruebas no escribe clases o migraciones en el directorio que observa un backend de desarrollo activo. Los servidores temporales se crean en disco y se eliminan al finalizar, conservando el log y los informes de pruebas.

## Validación

La evidencia local se conserva en `docs/calidad/ejecuciones/normalizacion-2026-12-07/`:

- `auditoria-tras-v32.json`: V32, 54 comprobaciones sin inconsistencias y ninguna de las 22 restricciones esperadas ausente.
- `integridad-imagenes-v32.json`: las 46 imágenes originales del inventario previo conservan su SHA-256.

Resultados finales:

- **Backend:** 269 pruebas ejecutadas sin fallos; 9 pruebas de MySQL omitidas en esa ejecución porque requieren el servidor temporal.
- **MySQL:** las 9 pruebas específicas tienen resultado final satisfactorio, reunido de ejecuciones aisladas. Cubren instalación, actualización heredada, arranque `dev` y `prod` con validación, conflictos, restricciones permanentes y conservación de contenido.
- **Respaldo V29 anterior:** restaurado y actualizado a V32; 60 tablas y 4.505 filas conservan el contenido de todas sus columnas retenidas, incluyendo archivos binarios. Se verifica por separado que la promoción del ciclo conserva el ciclo efectivo.
- **Respaldo actual V32:** restaurado, validado y repetido sin cambios; 60 tablas y 4.568 filas conservan el contenido examinado. Este resultado demuestra restauración e idempotencia desde V32; no se presenta como una prueba de actualización desde V29.
- **API real:** 15 comprobaciones satisfactorias con estudiante, dirección de prácticas y ambas tutorías, incluyendo lectura de evidencias y archivos. Las cuatro sesiones temporales se cerraron. No se escribieron registros de negocio.
- **Servicios:** frontend y backend restablecidos con los parámetros originales; HTTP 200 en la interfaz y los catálogos públicos.
- **Modelos:** 59 clases, 60 tablas, 782 columnas y 159 FK representadas en 11 áreas; las columnas calculadas aparecen como `GENERATED`. Los recursos verifican 90 diagramas y 28 capturas históricas.

Se conservaron también los intentos fallidos: una comprobación asumía que el respaldo tomado era V29 y se corrigió al identificarlo como V32; una repetición de actualización del respaldo anterior agotó el tiempo de lectura durante DDL. La repetición con tiempo suficiente terminó correctamente. No se usó `repair`, no se borraron datos conflictivos y no se modificaron migraciones aplicadas.

Los resúmenes de pruebas están en `pruebas-backend.json`, `pruebas-mysql.json` y `api-tras-v32.json`. Los resultados de preservación corresponden a los respaldos indicados y no equivalen a una comparación transaccional única de toda la base operativa antes y después de la recarga automática.
