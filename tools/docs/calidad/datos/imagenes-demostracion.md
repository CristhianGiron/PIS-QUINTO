# Imágenes de la demostración local

> **Control documental:** DOC-ED23CEBB · Datos de demostración · Referencia · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

Carga realizada el 6 de diciembre de 2026 sobre MySQL `sgp`, mediante la API local y cuentas de demostración. Se guardó antes una copia completa de la base en `.backups/sgp-imagenes-20261207T042803Z/sgp.sql`, fuera del repositorio. La hora del nombre del respaldo está expresada en UTC.

| Espacio | Antes | Después | Añadidas |
| --- | ---: | ---: | ---: |
| Fotos de perfil | 0 | 18 | 18 |
| Portadas de paralelos | 0 | 2 | 2 |
| Imágenes de instituciones | 0 | 2 | 2 |
| Banners | 0 | 4 | 4 |
| Membretes L.3 | 10 | 12 | 2 |
| Evidencias fotográficas | 36 | 56 | 20 |

Se completaron 48 cargas. Las evidencias nuevas corresponden a las diez prácticas operativas; las dos concluidas conservan sus fotos anteriores. Los dos L.3 sin membrete estaban en borrador: se adjuntó una imagen sin enviar ni aprobar los documentos. Los 46 archivos anteriores mantienen sus hashes SHA-256 y los estados de los doce informes permanecen iguales.

## Dónde verlas

- **Perfil** y menú de cuenta: retratos de muestra.
- **Paralelos y prácticas** y **Paralelos y estudiantes**: portadas de informática y aula en la tarjeta del paralelo. Las fichas individuales de estudiantes y su resumen no repiten esa portada.
- **Instituciones de prácticas**: fotografía ilustrativa del centro ficticio. **Estructura académica → Universidades**: logo UNL existente.
- **Resumen de seguimiento**: banner de cabecera, aviso de inicio y administración de imágenes. La interfaz muestra el primer aviso activo de cada ubicación; las tres imágenes de inicio están disponibles en el administrador.
- **Mis prácticas → abrir una práctica activa → Evidencias**: dos fotografías web nuevas por estudiante, además de sus tres evidencias originales. Se pueden ampliar y descargar. Las descripciones indican que son ilustrativas y no acreditan una actividad real.
- **Documentos → L.3 → vista previa PDF**: membrete también incluido en la exportación.

## Fuentes

Las fotografías educativas proceden de PxHere, con licencia CC0 indicada en sus páginas:

- [Aprendizaje con computadoras](https://pxhere.com/en/photo/955444).
- [Aula y enseñanza](https://pxhere.com/es/photo/1237486).
- [Comunidad de aprendizaje](https://pxhere.com/en/photo/826369).

Los 18 retratos proceden de [Random User](https://randomuser.me/photos); son imágenes ilustrativas para pruebas y no representan a las personas de las cuentas. Su [aviso de procedencia](https://randomuser.me/copyright) remite a UI Faces. Para la UNL y los dos membretes se reutilizó el logo institucional que ya acompañaba al proyecto.

Los archivos se descargaron y almacenaron en MySQL, sin depender de enlaces externos para mostrarlos. Se conservaron los JPG y PNG originales, sin edición de píxeles.

## Verificación y repetición

La ejecución generó `fuentes.json`, `resultado.json`, `integridad.json`, `carga.log`, un PDF de muestra y capturas en `docs/calidad/ejecuciones/imagenes-demostracion-2026-12-06/`. El manifiesto conserva URL de descarga, fuente, dimensiones y SHA-256 de cada fotografía. Estos archivos son evidencia local generada y no contienen contraseñas ni tokens.

Se verificaron 68 descargas de imágenes, incluidas las rutas públicas de evidencias y banners. La vista previa del L.3 se exportó correctamente a un PDF de diez páginas con el membrete en cada página. La revisión de navegador cubre ocho pantallas con servicios reales, sin interceptar ni simular las respuestas de la API. Todas sus imágenes cargaron, sin errores HTTP de la API ni excepciones de JavaScript; también se comprobó la ampliación de una evidencia y una vista móvil de 390 × 844.

El cargador `PIS-QUINTO/tools/demo/cargar_imagenes_demostracion.py` admite `--manifest`, `--backup` y `--output`; exige API local y las variables `SGP_DEMO_ADMIN_PASSWORD` y `SGP_DEMO_PASSWORD`. Omite los espacios que ya tienen imágenes y reconoce sus banners y fotos por títulos y descripciones reservados. No crea usuarios ni modifica contraseñas. Para reutilizar el manifiesto en otro equipo, deben actualizarse las rutas locales de sus archivos descargados.

La opción `--session-cache` es únicamente para QA: guarda sesiones en un archivo privado fuera del repositorio. El verificador `PIS-QUINTO/tools/qa/browser-images-demo.cjs` recibe su ruta mediante `SGP_IMAGE_SESSION_CACHE` y el destino de las capturas mediante `SGP_IMAGE_QA_OUTPUT`.
