# Ruta de mantenimiento y mejoras

> **Control documental:** DOC-6493F5B1 · Guía técnica · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

Esta guía organiza el trabajo futuro del SGP. La PLE es un recurso académico y técnico separado de la aplicación. Los resultados históricos describen sus propias fechas; vuelva a comprobar el comportamiento después de cambiar código.

## Comprender antes de cambiar

1. Lea los [requisitos](../requisitos/especificacion.md) y los [permisos de prácticas](../producto/permisos-practicas.md).
2. Localice el módulo en la [estructura del proyecto](estructura-proyecto.md), el controlador de la API y su servicio.
3. Para cambios de datos, revise la [normalización e integridad](normalizacion-base-datos.md). El código contiene V28; su presencia no demuestra que esté aplicada en una instalación.
4. Registre el problema, un ejemplo reproducible, el resultado esperado y los roles afectados.

## Preparar el entorno

Desde `PIS-QUINTO`, configure MySQL según [operación](../operacion/configuracion-entornos.md). Use una base de pruebas separada al ensayar cambios de esquema. El backend necesita un JDK 25 LTS completo; el frontend usa React y su lockfile de npm.

```bash
cd PC01_BackEnd
./mvnw spring-boot:run
```

En otra terminal, desde `PIS-QUINTO`:

```bash
npm ci --prefix PC01_FrontEnd
npm start --prefix PC01_FrontEnd
```

## Implementar una mejora

Conserve los contratos de autenticación y los permisos por rol. Las prácticas se asignan por personal autorizado. Modifique la funcionalidad en su módulo y reutilice los componentes compartidos. Agregue pruebas cuando cambie comportamiento o corrija una regresión.

Para nuevas migraciones, agregue una versión posterior a la última existente; no modifique migraciones ya aplicadas. Ensaye con una copia y valide restricciones y conservación de datos.

## Validar

Desde `PIS-QUINTO`:

```bash
npm test --prefix PC01_FrontEnd -- --watchAll=false --runInBand
npm run build --prefix PC01_FrontEnd
(cd PC01_BackEnd && ./mvnw test)
node tools/qa/check-contracts.cjs
python3 tools/documentacion/verificar_documentacion.py
```

Los recorridos del navegador están en `tools/qa/`; requieren el sistema y datos de prueba adecuados. Las comprobaciones de migración necesitan MySQL aislado. Los resultados nuevos se guardan en `tools/docs/calidad/ejecuciones/`.

## Actualizar la PLE

La fuente documental está en `tools/docs/`. Edite la guía que corresponde al cambio y actualice requisitos si cambian reglas del producto. Desde la raíz del espacio de trabajo:

```bash
python3 PLE-academico/herramientas/construir.py
python3 PIS-QUINTO/tools/documentacion/verificar_documentacion.py
```

El constructor genera solo contenido seleccionado para publicación en `PLE-academico/sitio/dist/`. Excluye inventarios de cuentas de demostración, respaldos y registros; sustituye credenciales de ejemplo. Incluye las capturas de ejecución verificadas y los diagramas SVG con su contexto y fecha. Las fuentes locales completas se conservan para consulta.

La publicación posterior usa el proyecto privado de Sites declarado en `sitio/.openai/hosting.json`. Construya y revise el paquete antes de publicar una versión. Las notas, favoritos y avance de la PLE se guardan únicamente en el navegador; expórtelos antes de cambiar de equipo.

## Entregar una versión

Siga [despliegue y recuperación](../operacion/despliegue-y-recuperacion.md): construya artefactos nuevos, respalde, pruebe la restauración por separado y complete la aceptación con los responsables. Una compilación correcta no sustituye esas comprobaciones.
