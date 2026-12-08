<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          README.md
  @fecha         2026-11-11 11:45:51
  @nota          Documenta Catálogos derivados de requisitos.
-->

# Catálogos derivados de requisitos

> **Control documental:** DOC-51AA1213 · Índice · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

Estos CSV se generan desde [la especificación](../especificacion.md). Utilizan UTF-8 y separadores CSV estándar; pueden abrirse en una hoja de cálculo seleccionando esa codificación. No se editan manualmente.

- [Requisitos](requisitos.csv), [actores](actores.csv) y [casos de uso](casos-de-uso.csv).
- [Requisitos y actores](requisitos-actores.csv), [casos y actores](casos-actores.csv), [requisitos y casos](requisitos-casos.csv).

Generar y comprobar desde la raíz:

```bash
python3 tools/documentacion/exportar_requisitos.py --aplicar
python3 tools/documentacion/exportar_requisitos.py
```

El XLSX anterior se conserva como [fuente histórica](../../archivo/requisitos/catalogo-anterior-2026-11-11.xlsx). El catálogo vigente se deriva de una única fuente para evitar divergencias entre formatos.

[Requisitos](../README.md).
