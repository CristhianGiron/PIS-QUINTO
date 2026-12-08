<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          README.md
  @fecha         2026-11-11 11:45:51
  @nota          Documenta Calidad, verificación y aceptación.
-->

# Calidad, verificación y aceptación

> **Control documental:** DOC-E7164ACA · Índice · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

Esta área distingue las comprobaciones técnicas de la aceptación por los responsables institucionales. La candidata de referencia es `1.0.0-rc.1`; su estado final depende del acta y del entorno de destino.

## Estado documentado

| Área | Fuente de evidencia | Alcance |
| --- | --- | --- |
| Cierre técnico y actualización local V27 | [Cierre técnico](../archivo/informes/2026-11-11/cierre-tecnico-version1.md) | Respaldo, restauración, perfiles y pruebas en bases separadas |
| Dialecto y cambio de contraseña MariaDB | [Corrección de configuración](../archivo/informes/2026-11-11/correccion-dialecto-mariadb.md) | Prueba real del bloqueo y BCrypt en perfiles dev/prod |
| Mensajes de error comprensibles | [Resultados conservados](../archivo/evidencias/mensajes-error-2026-11-11/resultados.json) | 220 pruebas frontend, 2 pruebas del contrato de errores y compilación de esa entrega |
| Organización del código | [Reorganización aplicada](../archivo/informes/2026-11-11/reorganizacion-aplicada.md) | División de responsabilidades y verificaciones de esa revisión |
| Aceptación institucional | [Acta pendiente](aceptacion-version1.md) | Debe completarse con los participantes; no se presume aprobada |

Los conteos pertenecen a cada ejecución. La reorganización documental posterior no acredita por sí misma una nueva ejecución de pruebas funcionales.

## Ejecutar verificaciones

Desde la raíz del proyecto:

```bash
(cd PC01_BackEnd && ./mvnw test)
CI=true npm test --prefix PC01_FrontEnd -- --watchAll=false --runInBand
npm ci --prefix tools/qa
npm run contracts --prefix tools/qa
```

El [entorno QA](../../qa/README.md) explica Chrome, Puppeteer, build y API simulada. Los scripts están fuera de `docs/`. Los resultados nuevos se generan en `ejecuciones/`, un directorio ignorado que se crea al ejecutar herramientas; no se sobrescriben paquetes históricos para presentar una ejecución nueva.

## Fuentes y material de prueba

- [Datos de demostración](datos/README.md): registros ficticios y límites de vigencia.
- [Informes históricos](../archivo/informes/README.md): alcance y resultados fechados.
- [Evidencias históricas](../archivo/evidencias/README.md): capturas y salidas preservadas.
- [Operación y recuperación](../operacion/README.md): procedimientos sobre instalaciones.

[Índice documental](../README.md).
