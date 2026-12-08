<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          README.md
  @fecha         2026-11-11 11:45:51
  @nota          Documenta Herramientas del proyecto.
-->

# Herramientas del proyecto

Las herramientas y la documentación están incluidas en este repositorio. Las guías se consultan en [`docs/`](docs/README.md); no requieren una copia externa de la PLE.

| Carpeta | Propósito |
| --- | --- |
| [Documentos](docs/README.md) | Guías técnicas, requisitos, API, memoria académica y evidencias conservadas |
| `java25.sh` | Selección del JDK 25 para la terminal actual: `source tools/java25.sh` |
| `configurar-java25-global.sh` | Instalación y selección de Java 25 para todos los usuarios de Ubuntu/Debian; requiere `sudo` |
| `documentacion/` | Catálogo, cabeceras, enlaces y exportación de requisitos; respaldo, recuperación y empaquetado |
| [QA](qa/README.md) | Contratos estáticos y recorridos de navegador con su propio lockfile |
| `academico/` | Capturador de imágenes para la memoria académica |
| `demo/` | Carga de datos ficticios en una API de pruebas autorizada |

Los scripts de respaldo y demostración pueden leer o modificar una instalación según sus parámetros. Consulte [operación](docs/operacion/README.md) antes de usarlos. La verificación documental y de contratos es local; no ejecuta modificaciones de base.

[Documentación](docs/README.md). [Convenciones](docs/gestion/normas-documentacion.md).
