<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          normas-documentacion.md
  @fecha         2026-11-11 11:45:51
  @nota          Documenta Normas de documentación del SGP.
-->

# Normas de documentación del SGP

> **Control documental:** DOC-FE15CE60 · Control documental · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

Estas son las convenciones internas adoptadas para organizar, revisar y conservar la documentación del proyecto. La estructura se basa en propósito, fuente única, control de estado y trazabilidad. Una norma académica institucional que se entregue posteriormente debe incorporarse explícitamente a estos criterios; no se atribuye certificación externa al repositorio.

## Ubicación y nombres

| Contenido | Ubicación |
| --- | --- |
| Requisitos y trazabilidad | `docs/requisitos/` |
| Funciones, responsabilidades y permisos | `docs/producto/` |
| Contratos, cuerpos y ejemplos HTTP | `docs/api/` |
| Extensión y organización del código | `docs/desarrollo/` |
| Entornos, despliegue y recuperación | `docs/operacion/` |
| Estado de verificación y aceptación | `docs/calidad/` |
| Memoria académica y sus fuentes | `docs/academico/` |
| Control de documentos | `docs/gestion/` |
| Resultados y fuentes históricos | `docs/archivo/` |
| Scripts ejecutables | `tools/` |

Los documentos propios usan nombres descriptivos en español, minúsculas sin tildes y guiones entre palabras. `README.md` es el índice de cada área y se conserva como excepción reconocible por las herramientas. Los nombres de API, código, formatos institucionales, datos originales y archivos históricos no se traducen por razones estéticas.

Los informes se agrupan por fecha `AAAA-MM-DD`; las evidencias nuevas que se archiven usan `<tema>-AAAA-MM-DD`. Las entregas congeladas llevan fecha o versión. No se crean carpetas vacías anticipando contenido.

## Contenido mínimo

Cada guía vigente contiene un título principal único, propósito y alcance claros, explicación o procedimiento, límites relevantes y enlaces a su índice o fuentes. El bloque de control indica tipo, estado, versión de referencia y fecha de revisión documental. La cabecera institucional identifica autoría; su fecha no se utiliza como fecha original de creación o de aprobación.

Los procedimientos presentan pasos ejecutables y resultados esperados. Los contratos HTTP indican método, ruta, permisos y ejemplos con identificadores sustituibles. Las tablas se usan para comparaciones o trazabilidad; no para fragmentar párrafos. Los ejemplos no publican credenciales privadas ni tokens.

Los textos distinguen hechos comprobados, comportamiento implementado y trabajo pendiente. No se afirma que una suite automatizada equivalga a aceptación humana o a certificación de producción. Se conservan nombres y responsabilidades actuales: el personal asigna las prácticas y el estudiante trabaja sobre ellas.

## Estados documentales

| Estado | Significado |
| --- | --- |
| Vigente | Guía mantenida para la versión de referencia; no acredita aceptación del producto |
| Referencia | Material académico o datos originales con un propósito definido |
| Plantilla pendiente | Documento preparado que requiere completarse o aprobarse por responsables |
| Histórico | Resultado o fuente de una fecha anterior, separado de las guías vigentes |

Las firmas y resultados de aceptación no se completan en nombre de otras personas. Los informes históricos conservan sus fechas, conteos y límites; no se actualizan con números de pruebas posteriores. Las rutas históricas embebidas en JSON/logs conservan su contexto de origen y pueden resolverse mediante el registro de reorganización.

## Fuente única y documentos derivados

La especificación Markdown es la fuente de requisitos. `exportar_requisitos.py` genera catálogos CSV y el diagrama de casos de uso, validando identificadores, dimensiones y matrices. La memoria académica LaTeX mantiene su propio alcance; su PDF y paquete histórico no se regeneran por reorganizar carpetas.

Una guía no debe duplicar páginas de ejemplos ya explicadas en otra fuente: debe enlazarlas. Los binarios originales, referencias académicas, migraciones y evidencias conservan sus bytes. El catálogo de gestión y el índice de cabeceras tienen propósitos distintos y no se editan manualmente.

## Depuración y conservación

Se elimina un archivo cuando es una copia idéntica con una fuente conservada, una caché regenerable o un documento sustituido sin información única necesaria. Se registra motivo y destino. Antes de borrar se comprueban enlaces, scripts y recursos asociados.

No se eliminan pruebas históricas o fuentes de requisitos únicamente por su antigüedad. Se archivan cuando ya no describen la versión vigente. Los PDF, imágenes y JSON que sustentan resultados permanecen con su procedencia; cuando dos copias son idénticas, se conserva una y se redirigen referencias. Una nueva ejecución escribe en `docs/calidad/ejecuciones/`, excluida de Git; después se selecciona y archiva la evidencia que corresponda.

## Mantenimiento y comprobación

Las fuentes de este repositorio están en `tools/docs/`. Las herramientas leen y escriben en esa carpeta; una copia de la PLE externa debe actualizarse de forma explícita si se desea reflejar estos cambios. Los enlaces de las guías deben permanecer dentro del repositorio. Las rutas históricas de informes y registros mantienen su contexto original.

Desde la raíz del proyecto:

```bash
python3 tools/documentacion/exportar_requisitos.py --aplicar
python3 tools/documentacion/catalogar_documentos.py --aplicar
python3 tools/documentacion/actualizar_cabeceras.py --aplicar
python3 tools/documentacion/exportar_requisitos.py
python3 tools/documentacion/catalogar_documentos.py
python3 tools/documentacion/actualizar_cabeceras.py
python3 tools/documentacion/verificar_documentacion.py
npm run contracts --prefix tools/qa
```

Las comprobaciones documentales no ejecutan operaciones sobre la base real. Los traslados de herramientas se verifican además con sus comandos de lectura, instalación desde lockfile y sintaxis.

[Gestión documental](README.md). [Índice general](../README.md).
