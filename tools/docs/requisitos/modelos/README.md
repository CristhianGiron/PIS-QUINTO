# Clases y entidad–relación por áreas

> **Control documental:** DOC-39C10392 · Índice · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

Los diagramas se dividen en 11 áreas para conservar su legibilidad. Cada área tiene una vista de clases de dominio y otra del esquema relacional.

| Área | Clases | Entidad–relación | Cobertura propia |
| --- | --- | --- | --- |
| Identidad y acceso | [Clases](identidad/clases.puml) | [ER](identidad/entidad-relacion.puml) | 6 clases; 7 tablas |
| Estructura académica | [Clases](academico/clases.puml) | [ER](academico/entidad-relacion.puml) | 7 clases; 7 tablas |
| Instituciones y territorio | [Clases](instituciones/clases.puml) | [ER](instituciones/entidad-relacion.puml) | 7 clases; 7 tablas |
| Asignación de prácticas | [Clases](asignacion/clases.puml) | [ER](asignacion/entidad-relacion.puml) | 6 clases; 6 tablas |
| Informes L.1 y L.3 | [Clases](informes/clases.puml) | [ER](informes/entidad-relacion.puml) | 4 clases; 4 tablas |
| Plan de actividades L.2 | [Clases](planes/clases.puml) | [ER](planes/entidad-relacion.puml) | 3 clases; 3 tablas |
| Evaluación, seguimiento y registro L.4–L.6 | [Clases](evaluacion/clases.puml) | [ER](evaluacion/entidad-relacion.puml) | 6 clases; 6 tablas |
| Revisión, planificación y versiones | [Clases](revision/clases.puml) | [ER](revision/entidad-relacion.puml) | 6 clases; 6 tablas |
| Formularios e instrumentos | [Clases](formularios/clases.puml) | [ER](formularios/entidad-relacion.puml) | 6 clases; 6 tablas |
| Jornadas y evidencias | [Clases](asistencia/clases.puml) | [ER](asistencia/entidad-relacion.puml) | 4 clases; 4 tablas |
| Incidencias y plazos | [Clases](incidencias/clases.puml) | [ER](incidencias/entidad-relacion.puml) | 4 clases; 4 tablas |

## Fuentes y alcance

Las 59 clases se extraen de las entidades Java, con atributos, métodos explícitos y multiplicidades JPA. Los métodos generados por Lombok no se repiten. Las asociaciones inversas mappedBy se dibujan desde su propietario; las clases externas se abrevian para evitar repetir el sistema completo.

Las 60 tablas, 782 columnas y 159 claves foráneas se obtuvieron reconstruyendo las migraciones V1–V32 en MySQL temporal, mediante el cliente SQL. No se consultó ni modificó la base operativa. Se incluyen PK, FK, claves únicas, nulabilidad, referencias compuestas y nombres de restricciones CHECK. La tabla intermedia account_roles aparece en ER y la asociación equivalente en clases. No se incluye flyway_schema_history, que es metadato de despliegue.

Las cardinalidades ER derivan de las restricciones SQL, mientras que las del diagrama de clases derivan del mapeo JPA. Una referencia lógica sin FK no se presenta como integridad referencial de MySQL. El código y el esquema reconstruido pueden expresar restricciones diferentes; no se igualan artificialmente.

Cada clase y tabla pertenece a una sola área. Las referencias externas se repiten de forma abreviada. La comprobación de cobertura exige las 59 clases, las 60 tablas y todas las claves foráneas extraídas antes de generar los recursos.

## Regeneración

Desde la raíz del espacio de trabajo:

~~~bash
python3 PLE-academico/herramientas/extraer_esquema.py
python3 PLE-academico/herramientas/generar_modelos.py
python3 PLE-academico/herramientas/preparar_recursos.py --plantuml-jar /ruta/a/plantuml.jar
python3 PLE-academico/herramientas/construir.py
~~~

El primer comando necesita MySQL y crea una instancia desechable sin red; no acepta una conexión a la base operativa. El segundo verifica la huella de las migraciones antes de usar el esquema. El constructor de recursos verifica la cobertura y conserva las fuentes editables y los SVG.
