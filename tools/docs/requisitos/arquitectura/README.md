# Arquitectura y modelo persistente

> **Control documental:** DOC-7716A3CF · Índice · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

Estos diagramas complementan los modelos de cada caso de uso. Se elaboraron desde el árbol de código y la guía de operación el 3 de diciembre de 2026.

- [Componentes](componentes.puml): responsabilidades de React, seguridad, servicios, persistencia y notificaciones.
- [Despliegue previsto](despliegue.puml): distribución recomendada; no certifica una infraestructura ya instalada.
- [Estados de la práctica](estados-practica.puml): transiciones y diferencia entre estado y archivo.
- [Modelo persistente JPA](modelo-persistente.puml): entidades, tablas y referencias entre tipos extraídas del código; no sustituye una introspección del esquema de la base instalada.

Los [diagramas de clases y entidad–relación por áreas](../modelos/README.md) cubren las 59 clases de dominio, las 60 tablas de aplicación y las 144 claves foráneas del esquema reconstruido V1–V28. Cada área tiene ambas vistas y referencias externas abreviadas.

Los diagramas de [casos de uso](../artefactos/diagrama-casos-de-uso.puml) y [secuencia detallada de acceso](../artefactos/diagrama-secuencia-login.puml) ofrecen otras vistas. Cada [caso de uso](../diagramas-por-caso-de-uso/README.md) conserva su secuencia y robustez.

Las fuentes editables son PlantUML. El constructor de recursos las convierte a SVG, con comprobación de errores y huellas. El modelo persistente puede regenerarse desde las entidades antes de actualizar las imágenes.
