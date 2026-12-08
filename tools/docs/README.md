<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          README.md
  @fecha         2026-11-09 11:08:16
  @nota          Documenta Documentación del Sistema de Gestión de Prácticas.
-->

# Documentación del Sistema de Gestión de Prácticas

> **Control documental:** DOC-B4791A8D · Índice · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

Esta es la entrada de la documentación vigente del SGP, incluida en `tools/docs/` dentro del repositorio PIS-QUINTO. La versión de referencia se consulta en [`VERSION`](../../VERSION). Las guías explican el comportamiento actual; los informes del archivo documentan una ejecución concreta y no equivalen a una aceptación institucional.

Para instalar y ejecutar la aplicación, consulte los [prerrequisitos y pasos de arranque](../../README.md#prerrequisitos). Esta documentación se mantiene desde el repositorio; la copia externa de la PLE no es necesaria para consultarla ni para ejecutar las herramientas documentales.

## Consulta por propósito

| Necesidad | Punto de entrada |
| --- | --- |
| Conocer requisitos, actores y casos de uso | [Requisitos](requisitos/README.md) |
| Comprender tareas, roles y reglas de trabajo | [Producto](producto/README.md) |
| Probar la API | [API y Postman](api/README.md) |
| Modificar el código | [Desarrollo](desarrollo/README.md) |
| Configurar, desplegar, respaldar o recuperar | [Operación](operacion/README.md) |
| Consultar el estado de validación y preparar aceptación | [Calidad](calidad/README.md) |
| Consultar la memoria académica y sus fuentes | [Documentación académica](academico/README.md) |
| Mantener y localizar documentos | [Gestión documental](gestion/README.md) |
| Revisar resultados, fuentes o entregas anteriores | [Archivo histórico](archivo/README.md) |

## Estructura

```text
docs/
├── academico/    Bitácora, imágenes, PDF, LaTeX y secuencias académicas
├── api/          Contratos, ejemplos y recorridos Postman
├── archivo/      Informes fechados, evidencias, requisitos y entregas anteriores
├── calidad/      Validación, aceptación y datos de demostración
├── desarrollo/   Arquitectura del árbol y guías de extensión
├── gestion/      Convenciones, catálogo y metadatos
├── operacion/    Configuración, despliegue y recuperación
├── producto/     Funciones y permisos de usuario
└── requisitos/   Especificación, catálogos derivados y diagramas
```

Los ejecutables de mantenimiento y QA están en [`tools/`](../README.md); las dependencias y resultados nuevos de pruebas no forman parte del contenido documental publicado. Las rutas antiguas se consultan en el [registro de reorganización](gestion/reorganizacion-documental-2026-11-11.json).

## Fuentes y alcance

- La [especificación](requisitos/especificacion.md) es la fuente de sus catálogos CSV y del diagrama de casos de uso. Los archivos anteriores quedan identificados como históricos.
- Las [guías de producto](producto/README.md) y los [contratos API](api/README.md) distinguen los permisos efectivos; un diagrama o un ejemplo no concede acceso.
- [Calidad](calidad/README.md) distingue pruebas automatizadas, comprobación local y aceptación de personas. Los registros anteriores no se presentan como una ejecución sobre el código actual.
- Las contraseñas de ejemplo, capturas y configuraciones de demostración no son credenciales universales ni configuración productiva.
