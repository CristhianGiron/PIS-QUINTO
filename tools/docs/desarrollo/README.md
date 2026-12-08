<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          README.md
  @fecha         2026-11-09 11:08:16
  @nota          Documenta Desarrollo y operación.
-->

# Desarrollo y operación

> **Control documental:** DOC-68128AC7 · Índice · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

## Preparación del entorno

1. Consulte [configuración de entornos](../operacion/configuracion-entornos.md) y seleccione el perfil.
2. Ejecute el [backend](../../../PC01_BackEnd/README.md).
3. Ejecute el frontend con la [guía de desarrollo](frontend/guia-desarrollo.md).
4. Pruebe la API mediante la [guía Postman](../api/guia-postman.md).

Los entornos locales usan MySQL por defecto. La guía identifica cómo configurar sus perfiles y cómo comprobar el historial de migraciones de cada instalación. Las pruebas H2 no sustituyen la verificación sobre el motor de destino.

El backend utiliza JDK 25 LTS. Consulte la [migración a Java 25 y su validación](migracion-java25-2026-12-08.md).

## Referencias del frontend

- [Guía de desarrollo](frontend/guia-desarrollo.md): estructura, permisos y extensión de páginas.
- [Componentes de experiencia de usuario](frontend/componentes-experiencia.md): contexto de práctica, borradores, agenda, bandeja y diálogos.

- [Simplificación de navegación y limpieza](frontend/simplificacion-navegacion-2026-12-07.md): filas compactas, contexto de búsqueda y selección de catálogos.

## Modelo de datos

- [Normalización e integridad de la base de datos](normalizacion-base-datos.md): hallazgos, correcciones, migración y límites de la revisión.

## Verificación

- [Pruebas y resultados](../calidad/README.md).
- [Mantenimiento documental](../gestion/normas-documentacion.md).

[Volver al índice documental](../README.md).

- [Estructura y convenciones del proyecto](estructura-proyecto.md).

- [Operación, respaldo y recuperación de la versión 1](../operacion/despliegue-y-recuperacion.md).
