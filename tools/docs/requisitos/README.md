<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          README.md
  @fecha         2026-11-09 11:08:16
  @nota          Documenta Requisitos, actores y casos de uso.
-->

# Requisitos, actores y casos de uso

> **Control documental:** DOC-49B03988 · Índice · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

La [especificación Markdown](especificacion.md) es la fuente mantenida de requisitos y trazabilidad. Conserva identificadores anteriores y actualiza el modelo administrativo de asignación. Los documentos fuente no conceden permisos: la implementación y sus pruebas delimitan el comportamiento efectivo.

| Material | Propósito |
| --- | --- |
| [Especificación](especificacion.md) | Requisitos, actores, casos de uso y matrices de trazabilidad |
| [Catálogos CSV](catalogos/README.md) | Representaciones tabulares generadas desde la especificación |
| [Diagrama de casos de uso](artefactos/diagrama-casos-de-uso.puml) | Misma numeración y relaciones de la matriz CU_ACT |
| [Secuencia de login](secuencia-login.md) | Autenticación y procesos de seguridad destacados |
| [Diagramas por caso de uso e interfaz](diagramas-por-caso-de-uso/README.md) | Secuencia y robustez para los 29 casos de uso, con capturas reales de los 28 que tienen pantalla |
| [Fuente original ABP](artefactos/fuente-requisitos-abp.pdf) | Material de origen que se conserva sin modificar sus bytes |
| [Requisitos y exportaciones anteriores](../archivo/requisitos/README.md) | XLSX, PDF, CSV y diagrama previos; no son catálogos vigentes |

El generador `tools/documentacion/exportar_requisitos.py` comprueba identificadores y matrices antes de escribir. Después de editar la especificación, regenerar los CSV y el diagrama y verificar que no queden desactualizados. Los PDF y hojas de cálculo históricos no se presentan como representaciones sincronizadas.

[Índice documental](../README.md). [Permisos actuales](../producto/permisos-practicas.md).
