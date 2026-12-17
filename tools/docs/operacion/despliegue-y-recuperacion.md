<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          despliegue-y-recuperacion.md
  @fecha         2026-11-11 11:02:14
  @nota          Documenta Operación y recuperación de la versión 1.
-->

# Operación y recuperación de la versión 1

> **Control documental:** DOC-8FB2910B · Procedimiento · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

La versión candidata es `1.0.0-rc.1`, indicada en `VERSION`, el módulo Maven y el paquete frontend. La candidatura técnica no sustituye la aceptación de los responsables institucionales.

## Construcción e instalación

Desde la raíz `PIS-QUINTO`:

```bash
(cd PC01_BackEnd && ./mvnw clean package)
npm ci --prefix PC01_FrontEnd
npm run build --prefix PC01_FrontEnd
```

Entregables: `PC01_BackEnd/target/PC01_BackEnd-1.0.0-rc.1.war` y el contenido completo de `PC01_FrontEnd/build/`. El WAR puede instalarse en Tomcat 11 o iniciarse con `java -jar`; la automatización de Loxasmart usa esta segunda modalidad con Java 25. Copie ambos a una carpeta de versión fuera del repositorio y registre sus huellas SHA-256. El perfil predeterminado es de desarrollo; una instalación operativa debe usar explícitamente `prod`.

Prepare una copia privada de [la plantilla de variables](../../../PC01_BackEnd/.env.prod.example) fuera del repositorio, con permisos 0600. Complete la conexión y un secreto JWT de al menos 32 caracteres, generado aleatoriamente y mantenido entre reinicios. No publique ese archivo ni lo agregue a los paquetes de entrega. Spring no carga automáticamente archivos `.env`.

Desde una shell confiable, después de comprobar el contenido de ese archivo:

```bash
set -a
source /ruta/privada/sgp-prod.env
set +a
bash tools/documentacion/iniciar_produccion.sh
```

El iniciador exige conexión, contraseña y secreto JWT, usa `prod`, habilita Flyway y valida el esquema con Hibernate. Por defecto escucha solo en `127.0.0.1:8080`, para colocarlo detrás del servidor web correspondiente. No registra secretos ni los incluye en los argumentos del proceso.

En producción la recuperación temporal de administrador queda deshabilitada y su clave vacía. No la habilite como mecanismo habitual de recuperación. Configure el dominio frontend y su comunicación con `/api/` y `/ws/notifications` en el servidor web; revise CORS para el origen de la instalación. HTTPS, certificados, servicio de sistema, DNS y monitorización corresponden al entorno de despliegue y no se dan por configurados por compilar el proyecto.

## Antes de actualizar

1. Detenga el backend y otros procesos que puedan escribir. Reserve una ventana de mantenimiento.
2. Compruebe versión de Flyway, esquema, espacio y permisos. No use `repair` ni active baseline automático para omitir divergencias históricas.
3. Cree un respaldo y compruebe su restauración en una base separada.
4. Ensaye la nueva versión sobre esa copia. Conserve los artefactos anteriores y el respaldo antes de iniciar la actualización real.
5. Inicie el nuevo backend, compruebe migraciones, validación del esquema, consultas públicas y acceso por roles.

## Crear un respaldo privado

Utilice un archivo de conexión MySQL fuera del repositorio, con permisos 0600:

```ini
[client]
host=127.0.0.1
port=3306
protocol=tcp
user=USUARIO_DE_RESPALDO
password=CONTRASENA_PRIVADA
```

La contraseña no se pasa mediante argumentos de shell. El usuario necesita los permisos de lectura y exportación correspondientes a las tablas, vistas, rutinas y eventos de la instalación.

```bash
python3 tools/documentacion/respaldar_base.py \
  --defaults-file /ruta/privada/client.cnf \
  --database _2627_PC01 \
  --output-dir /ruta/privada/respaldos/sgp-AAAA-MM-DD-HHMM
```

El destino debe ser nuevo y estar fuera del repositorio. Se crea con permisos 0700; el SQL y manifiesto, con 0600. La herramienta usa una transacción consistente de exportación, exige tablas InnoDB y compara huellas de filas antes y después. Incluye BLOB como imágenes y PDF. Si detecta cambios concurrentes, falla y conserva el archivo parcial para diagnóstico privado; no presenta la copia como un respaldo final válido. Mantenga las escrituras detenidas durante este procedimiento.

El manifiesto conserva conteos y huellas, no los valores de las filas. La marca de restauración no se declara por el mero hecho de generar el SQL. Los respaldos contienen datos y credenciales cifradas del sistema; almacénelos con acceso restringido y una política de retención. Una copia local no sustituye una copia protegida fuera del equipo.

## Restaurar y comprobar

Cree una base **nueva y separada**, con el juego de caracteres adecuado, usando una instancia aislada. No importe el SQL sobre la base operativa ni sobre una base con información que deba conservarse. Verifique primero la huella del volcado contra `manifest.json`.

Ejemplo, una vez creada la base vacía `sgp_restauracion` en la instancia aislada:

```bash
mysql --defaults-file=/ruta/privada/aislada.cnf \
  sgp_restauracion < /ruta/privada/respaldo/database.sql
python3 tools/documentacion/verificar_respaldo.py \
  --defaults-file /ruta/privada/aislada.cnf \
  --database sgp_restauracion \
  --manifest /ruta/privada/respaldo/manifest.json
```

La verificación compara el archivo SQL y todas las columnas registradas, incluidos los bytes de PDF e imágenes. Debe realizarse antes de arrancar servicios que escriban sobre la restauración. Después se puede probar el inicio con migraciones y validar la conservación de las tablas originales, excluyendo los cambios esperados del historial Flyway.

La recuperación de un cambio de esquema se ensaya mediante restauración; no se incluyen migraciones inversas automáticas. Ante un fallo de actualización, detenga las escrituras y determine con el responsable de base de datos cómo restaurar la copia y el artefacto compatible. No suponga que ejecutar un binario anterior revierte el esquema.

## Registro de aceptación y entrega

Use el [acta de aceptación](../calidad/aceptacion-version1.md). Registre entorno, versión, participantes, fecha y resultados. Las firmas y decisiones institucionales deben completarlas las personas responsables. El [informe de cierre técnico](../archivo/informes/2026-11-11/cierre-tecnico-version1.md) distingue la comprobación automatizada de esa aceptación.

[Desarrollo y operación](../desarrollo/README.md).

Para MySQL genere una entrega nueva con la configuración vigente. Los paquetes anteriores preparados para MariaDB se conservan como antecedentes y no incluyen este cambio de motor.
