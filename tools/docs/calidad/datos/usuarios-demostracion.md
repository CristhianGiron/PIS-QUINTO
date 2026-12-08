<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          usuarios-demostracion.md
  @fecha         2026-11-09 11:08:16
  @nota          Documenta Usuarios de demostración cargados.
-->

# Usuarios de demostración cargados

> **Control documental:** DOC-2A195777 · Datos de demostración · Referencia · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

Datos ficticios cargados mediante la API local sobre **MySQL `sgp`**, el **22 de noviembre de 2026**. Se creó un respaldo lógico privado antes de la carga. No representan personas reales y no reemplazan los datos históricos de otra instalación.

**Contraseña de las 18 cuentas: `DemoPracticas2026!`.** Administrador: **`admin`**.

La [guía Postman](../../api/guia-postman.md#usuarios-de-prueba-usuarios-correos-y-contraseñas) incluye los nombres, roles, usuarios, correos y escenarios. El [manifiesto](usuarios-demostracion.json) recoge las cuentas de esta carga.

## Contenido de la simulación

| Datos | Cantidad |
| --- | ---: |
| Usuarios: administración, dos direcciones, tutor de prácticas, dos tutores institucionales y estudiantes | 18 |
| Estudiantes y prácticas asignadas por personal | 12 |
| Paralelos académicos y grupos de intervención | 2 de cada uno |
| Asignaturas universitarias y escolares | 4 |
| Documentos L.1–L.6 | 72, doce de cada formato |
| Semanas de L.1, actividades L.2, cronograma L.2 y L.3 | 96 en cada colección |
| Registros diarios L.6 | 288 |
| Asistencias | 288 |
| Períodos de horario | 36 |
| Sesiones de seguimiento L.5 | 96 |
| Aspectos evaluados L.4 | 96 |
| Planificaciones didácticas, de estudiante y tutor institucional | 24 |
| Semanas de planificaciones didácticas | 192 |
| Entrevistas y fichas de observación | 36 |
| Formularios respondidos | 30 |
| Preguntas por formulario | 6 |
| Evidencias gráficas didácticas simuladas | 36 |
| Plazos de entrega y revisión | 36 |
| Incidencias con distintos estados de gestión | 4 |

El período documentado comprende **del 7 de septiembre al 30 de octubre de 2026**. Cada semana contiene jornadas de lunes, miércoles y viernes; cada estudiante acumula 24 jornadas de dos horas, para un total de 48 horas. El horario y la oferta permanecen disponibles hasta diciembre para continuar la prueba.

Los textos incluyen contexto, objetivos, metodología, recursos, actividades, conclusiones y recomendaciones. Los formularios combinan respuestas abiertas, escalas, selección simple, selección múltiple y preguntas de sí/no, con interpretaciones guardadas por los estudiantes. Las evidencias son láminas de diagnóstico, revisión y valoración creadas para esta simulación; no son fotografías de personas ni documentos institucionales auténticos.

## Estados para recorrer

- Dos expedientes en borrador y dos enviados a revisión.
- Dos expedientes devueltos con observaciones por apartado.
- Dos expedientes con aprobación de tutoría pendiente de dirección.
- Dos expedientes aprobados con práctica activa.
- Una práctica concluida y una archivada, con sus cuatro documentos sujetos a revisión aprobados; L.4 y L.5 se registran por tutoría sin circuito de aprobación.
- Tres formularios en borrador, tres enviados y treinta respondidos.
- Incidencias abierta, asignada, en evaluación y resuelta; plazos futuros para continuar las pruebas.

La sección institucional del L.3 se completa únicamente después del envío del estudiante. En los L.3 enviados se adjunta un membrete marcado como demostración. Las planificaciones institucionales devueltas conservan su historial de versiones.

## Repetir y verificar

Desde la raíz del proyecto, con la API local en ejecución:

```bash
read -rsp 'Contraseña del administrador local: ' SGP_DEMO_ADMIN_PASSWORD
export SGP_DEMO_ADMIN_PASSWORD
python3 tools/demo/cargar_demostracion.py
unset SGP_DEMO_ADMIN_PASSWORD
```

Requiere Python con `requests` y Pillow. El cargador usa `SGP_DEMO_ADMIN_USER=admin` y `SGP_DEMO_URL=http://localhost:8080` por defecto; solo admite una API local. `SGP_DEMO_PASSWORD` permite establecer la contraseña inicial de las cuentas nuevas. No restablece contraseñas de cuentas ajenas ni reabre prácticas concluidas o archivadas. Reutiliza las cuentas y documentos de demostración; una nueva revisión puede añadir historial de versiones a sus borradores y correcciones. Respeta las esperas HTTP 429.

La salida de la API queda en `docs/calidad/ejecuciones/demostracion/usuarios-demostracion.json`. `created` cuenta las cuentas nuevas de esa ejecución, mientras que `accounts` enumera el conjunto de demostración. No se guardan tokens ni secretos de conexión en esos archivos.

Para verificar los registros directamente en MySQL, utilice un archivo de conexión privado con permisos 0600:

```bash
python3 tools/demo/verificar_demostracion.py \
  --defaults-file /ruta/privada/mysql-pruebas.cnf \
  --database _2627_PC01 \
  --output docs/calidad/ejecuciones/demostracion/verificacion-datos.json
```

El verificador consulta las prácticas del prefijo `demo2026.`, comprueba cantidades por estudiante, fechas distintas, horas, párrafos, enlaces y estados; no modifica la base.

Para comprobar además las consultas desde administración, estudiantes, tutorías y direcciones, los seis PDF y las imágenes enlazadas:

```bash
read -rsp 'Contraseña del administrador local: ' SGP_DEMO_ADMIN_PASSWORD
export SGP_DEMO_ADMIN_PASSWORD
python3 tools/demo/verificar_api_demostracion.py
unset SGP_DEMO_ADMIN_PASSWORD
```

Esta comprobación requiere `pdfinfo` (Poppler), genera PDF temporales en `/tmp/sgp-demo-pdf` y escribe `verificacion-api.json` en la carpeta de ejecución.
