<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          README.md
  @fecha         2026-11-09 11:08:16
  @nota          Documenta PIS-QUINTO.
-->

# PIS-QUINTO

Proyecto PIS-QUINTO. La plataforma conserva su nombre: Sistema de Gestión de Prácticas (SGP). Incluye una API Spring Boot y una aplicación React. Versión en `VERSION`.

Proyecto propietario. Copyright © 2026 Cristhian Hipólito Girón Chamba, respecto de los derechos que le correspondan sobre sus aportaciones originales. Todos los derechos reservados. La [licencia propietaria](LICENSE) exige autorización previa y escrita salvo los usos permitidos por la ley y las autorizaciones vigentes; reconoce expresamente la licencia institucional para uso académico no comercial prevista en el artículo 114 del Código Ingenios, cuando corresponda. Se respetan los derechos de otros titulares y las licencias de terceros.

## Ejecutar

Configure MySQL y las variables de entorno siguiendo la [guía de configuración](../PLE-academico/docs/operacion/configuracion-entornos.md).

```bash
cd PC01_BackEnd
./mvnw spring-boot:run
```

En otra terminal, desde `PIS-QUINTO`:

```bash
npm ci --prefix PC01_FrontEnd
npm start --prefix PC01_FrontEnd
```

## Documentación y mantenimiento

La documentación académica y técnica se mantiene separada en [PLE-academico](../PLE-academico/README.md). Consulte la [ruta de mantenimiento y mejoras](../PLE-academico/docs/desarrollo/mantenimiento-y-mejoras.md), los [requisitos](../PLE-academico/docs/requisitos/especificacion.md) y la [guía de operación](../PLE-academico/docs/operacion/despliegue-y-recuperacion.md).

`PC01_BackEnd/` y `PC01_FrontEnd/` contienen la aplicación; `tools/` conserva herramientas ejecutables de QA, demostración y operación. Las salidas de pruebas se escriben en `../PLE-academico/docs/calidad/ejecuciones/`. Los respaldos privados se conservan fuera de la web.

Despliegue remoto: [scripts reutilizables](tools/deploy/README.md) y
[estado verificado de Loxasmart](../PLE-academico/docs/operacion/despliegue-loxasmart.md).

## Verificar

```bash
npm test --prefix PC01_FrontEnd -- --watchAll=false --runInBand
npm run build --prefix PC01_FrontEnd
(cd PC01_BackEnd && ./mvnw test)
node tools/qa/check-contracts.cjs
python3 tools/documentacion/verificar_documentacion.py
```
