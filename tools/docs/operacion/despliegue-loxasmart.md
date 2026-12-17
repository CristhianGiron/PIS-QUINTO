# Despliegue de PC01 en www.loxasmart.com

> **Control documental:** DOC-6FB0971B · Procedimiento · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

**Estado actual, 8 de diciembre: nueva versión transferida; arranque pendiente del puerto autorizado.**

Por nueva solicitud del usuario se construyó `20261208-pc01-r1`, disponible en
`.deploy/20261208-pc01-r1/` desde la raíz del proyecto. Backend y comprobador JDBC
compilados para Java 25. Maven: 279 pruebas evaluadas, 9 omitidas, sin fallos ni
errores. React: 67 suites y 275 pruebas correctas; compilación para `/_2627_PC01/`
completada. Las huellas de todos los archivos del paquete se verificaron localmente.

El usuario autorizó una nueva clave pública identificada como
`pc01-deploy-session-2026-12-08`. Se comprobó el acceso SSH y se transfirió la versión a
`/home/_2627_PC01/sgp-pc01/releases/20261208-pc01-r1/`. Todas las huellas del manifiesto
SHA-256 se verificaron de nuevo en el servidor. El JAR tiene permisos 0600; el frontend
es legible por permisos Unix. La nueva unidad `sgp-pc01.service` está cargada, inactiva
y deshabilitada. No se arrancó la aplicación ni se modificó MySQL o Nginx.

El servidor confirmó Java 25.0.5.1 y mantiene `Linger=no`; `www` continúa sin permiso
de escritura para nuestra cuenta. Siguen pendientes `runtime.env`, `db-password.cred`
y `jwt-secret.cred`. El puerto 8081 es una propuesta pendiente de autorización, no un
puerto asignado. El arranque y las pruebas públicas quedan pendientes del puerto
autorizado y de la configuración necesaria de MySQL, credenciales y Nginx. La clave
temporal permanece autorizada para continuar cuando se resuelvan estos puntos.

JAR preparado: 84 836 263 bytes; SHA-256
`7554208e54f5bdcaba46cd65a9986049ad280f0018b3713cbac3d09581f5153f`.

### Sustitución autorizada del esquema remoto de prueba

El usuario confirmó expresamente que las seis tablas remotas eran de prueba y
autorizó eliminarlas para instalar el SGP completo, preservando la base local.
El procedimiento se ejecutó exclusivamente por SSH en la cuenta remota, sobre
`_2627_PC01`, sin modificar la base local, usuarios, privilegios ni configuración
global de MySQL.

Antes del reemplazo se comprobó el conjunto exacto de seis tablas y la migración
`V1__access_control.sql`. Se creó un respaldo mediante `mysqldump` y se guardó
cifrado con credenciales de usuario de systemd. Se verificó su descifrado byte a
byte antes de retirar las tablas. El SQL y la contraseña no se guardaron en texto
plano. Respaldo remoto privado:

```text
/home/_2627_PC01/.local/share/sgp-pc01/backups/before-sgp-schema-20261208T194741Z/
  database.sql.cred
  manifest.json
  migration.log
```

El directorio tiene permisos 0700 y el archivo cifrado 0600; su huella se comprobó
de nuevo después de la instalación. La base `_2627_PC01` se conservó y se eliminaron
únicamente las tablas de prueba que el usuario autorizó.

Se aplicaron las migraciones V1–V32 extraídas del JAR validado de la versión
`20261208-pc01-r1`, con las mismas bibliotecas Flyway del backend. Resultado:

- **61 tablas**, incluido `flyway_schema_history`.
- **32 migraciones aplicadas correctamente** y versión final **V32**.
- **159 claves foráneas**.
- Validación Flyway correcta y segunda ejecución idempotente con **0 migraciones**.
- Backend de usuario todavía inactivo y deshabilitado; no se arrancó la aplicación.

Para usar la conexión por socket ya autorizada, el procedimiento abrió un puente
temporal en un puerto loopback efímero hacia `/var/lib/mysql/mysql.sock`. Ese puente
solo se utilizó para las migraciones y se cerró al terminar. No es un puerto asignado
al backend ni un servicio persistente. No se abrió un puerto público ni se cambió
la configuración compartida.

**Pendiente:** la conexión TCP permanente del backend continúa sin estar habilitada.
La instalación del esquema resuelve la incompatibilidad de las tablas de prueba,
pero no resuelve el listener loopback ni los permisos TCP del usuario. Las
credenciales no quedaron almacenadas para systemd; el backend sigue pendiente del
puerto autorizado y de completar su configuración de conexión y publicación.

### Diagnóstico MySQL previo al reemplazo de las tablas de prueba

Los datos de seis tablas y V1 en esta sección son históricos; fueron sustituidos
con autorización según la sección anterior.

El 8 de diciembre se realizaron conexiones desde la cuenta SSH mediante el cliente
MySQL, con contraseña introducida en el prompt oculto. No se guardó la contraseña
en archivos, argumentos de procesos o documentación. Las consultas se ejecutaron
en transacciones `READ ONLY`, sin cambios de esquema o datos.

Resultados actuales:

| Comprobación | Resultado |
| --- | --- |
| Motor | MySQL 8.4.13 |
| Socket `/var/lib/mysql/mysql.sock` | Autenticación correcta sobre `_2627_PC01` |
| Cuenta autenticada por socket | `_2627_PC01@localhost` |
| Permisos de esa cuenta | `ALL PRIVILEGES` únicamente sobre `_2627_PC01` y `USAGE` global |
| TCP a `localhost:3306` y `127.0.0.1:3306` | Conexión rechazada: no hay listener en loopback |
| `bind_address` de MySQL | `72.61.10.74` |
| TCP a `72.61.10.74:3306` | Hay listener, pero la autenticación falla con error 1045 para `_2627_PC01@72.61.10.74` |
| Historial Flyway | V1, `access control`, script `V1__access_control.sql`, checksum `1684419940`, aplicada correctamente |
| Tablas existentes | `accounts`, `account_roles`, `auth_sessions`, `persons`, `roles`, `flyway_schema_history` |

La contraseña es válida para la cuenta local por socket. Esto no acredita el acceso
JDBC TCP configurado en nuestro backend: esa ruta continúa bloqueada. El administrador
debe proporcionar un endpoint TCP accesible con autorización para la cuenta desde
el origen del backend, por ejemplo habilitando loopback o autorizando el origen
concreto del servidor. No se solicita acceso MySQL público para otros equipos.

La base remota corresponde al backend independiente de acceso PC01, no al esquema
del SGP completo que contiene la versión transferida. Sus migraciones V1 tienen
identidades distintas; no se debe ejecutar Flyway `repair`, baseline ni sobrescribir
ese historial para hacer coincidir ambos proyectos. Se requiere acordar una base
separada con permisos para el SGP completo, o planificar una migración compatible
con respaldo y validación de conservación de los datos existentes. No se intentó
arrancar el backend ni inicializar el esquema sobre esta base.

Estas comprobaciones sustituyen el estado histórico de "autenticación no verificada"
de las secciones anteriores: ahora se verificó socket, mientras que TCP sigue
rechazando la cuenta. Las credenciales no quedaron provisionadas para systemd.

### Comprobación posterior: puerto 8080 y Tomcat compartido

Por solicitud del usuario se comprobó el puerto 8080: existe un listener y un intento
temporal de enlace en `127.0.0.1:8080` devolvió `errno=98`, `Address already in use`.
No se detuvo el servicio existente.

Al solicitarse la instalación dentro de ese Tomcat, se consultaron los metadatos
públicos del contenedor por SSH. `catalina.jar` informa **Apache Tomcat 10.1.62**.
Nuestra cuenta no tiene escritura en `/var/lib/tomcat/webapps`,
`/usr/share/tomcat/webapps` ni `/etc/tomcat/Catalina/localhost`; tampoco existe un
contexto `_2627_PC01` delegado. No se leyeron credenciales de Tomcat.

El proyecto usa Spring Boot 4.0.6. La documentación de
[Spring Boot 4.0](https://docs.spring.io/spring-boot/4.0/system-requirements.html)
exige Servlet 6.1 o superior para desplegar en un contenedor externo. La
[tabla oficial de Apache](https://tomcat.apache.org/whichversion.html) identifica
Tomcat 10.1 con Servlet 6.0 y Tomcat 11 con Servlet 6.1. Por ello el contenedor
compartido inspeccionado no satisface el requisito, incluso preparando un WAR.
El proyecto actual genera un JAR ejecutable; no se sustituyó por un WAR incompatible.

**Actualización 15 de diciembre de 2026:** se autorizó mantener Spring Boot 4.0.6
para el desarrollo local y crear una compilación separada del WAR con Spring Boot
3.5.16 para Tomcat 10.1. `tools/deploy/build-tomcat-war.sh` realiza la compilación
en una copia temporal, incorpora la configuración MySQL por socket Unix y produce
`PC01_BackEnd/target/PC01_BackEnd-Tomcat10.war`, sin modificar el POM principal ni
las clases locales. Ese WAR se probó primero en un contexto temporal y luego se
desplegó en `/_2627_PC01`; el frontend quedó en `/_2627_PC01-ui`.

**Antecedente: el despliegue anterior fue retirado del servidor por solicitud del usuario.**
Se eliminaron el JAR, el frontend, las herramientas remotas y la unidad systemd
añadidos durante la intervención. Se retiró la clave SSH temporal y se confirmó
que el servidor ya la rechaza; sus archivos locales también se eliminaron.
`www`, Nginx, Tomcat, MySQL y los archivos preexistentes se conservaron.
El proyecto y los artefactos locales se mantienen. Las secciones siguientes
documentan el estado histórico anterior a esta limpieza.

Comprobación realizada el 7 de diciembre de 2026, hora de Ecuador.
No se ha certificado el funcionamiento remoto de la aplicación.

## Proyecto y configuración

La aplicación vigente está en `PIS-QUINTO/PC01_BackEnd` y
`PIS-QUINTO/PC01_FrontEnd`; `PLE-academico` contiene documentación y evidencias.
No se desplegaron las copias académicas de `entregas-academicas`.

El backend usa Spring Boot 4.0.6, Spring Security y JWT, JPA/Hibernate, MySQL,
Flyway, WebSocket de notificaciones, generación PDF y servicios de imágenes.
Incluye 40 controladores, 57 servicios, 60 modelos, 42 repositorios y 32 migraciones.
Los archivos e imágenes persistentes se gestionan mediante las entidades y servicios
existentes. No se transfirió una base local ni se importaron datos demo.

El frontend usa React 19, Create React App y navegación mediante hash.
La API se centraliza en `src/api/client.js`; los recursos importados se empaquetan
durante la construcción. La publicación configura las dos variables de construcción
para `/_2627_PC01`, y se corrigieron los enlaces públicos de evidencias y el WebSocket
para conservar ese prefijo.

El nuevo perfil `loxasmart` incorpora `prod`, exige puerto y credenciales del entorno,
escucha en loopback, valida el esquema, impide Flyway clean/baseline y limita los
orígenes HTTP/WebSocket a `https://www.loxasmart.com`. El mecanismo temporal de
recuperación de administrador permanece deshabilitado en producción.
El perfil local `dev`, los puertos y el proxy de desarrollo se conservan.

## Evidencia de validación

| Comprobación | Resultado |
| --- | --- |
| Backend Maven `clean verify`, pruebas en Java 25 | 279 evaluadas: 270 ejecutadas, 9 omitidas; sin fallos ni errores |
| MySQL 8.4 temporal aislado, migraciones V1–V32 | 7 ejecutadas, 2 omitidas por ausencia de snapshots; sin fallos ni errores |
| React después de `npm ci` | 67 suites, 275 pruebas correctas |
| Compilación React para la subruta | Correcta |
| Contratos de API | 68 comprobados; ninguno ausente |
| API y frontend locales con JAR, Java 25 y H2 en memoria | JSON público correcto, cuenta privada protegida, HTML y 6 recursos coincidentes |
| Chrome local en escritorio y móvil | Acceso e imágenes visibles; sin errores HTTP o JavaScript |
| Transferencia SSH | JAR y frontend transferidos; manifiesto SHA-256 completo comprobado en destino |
| Definición systemd de usuario | Cargada; inactiva y deshabilitada a la espera de configuración |
| Cifrado systemd de usuario | Probado correctamente con un valor desechable |
| MySQL remoto autenticado | Pendiente: no existen todavía las credenciales cifradas esperadas |
| Sitio público | HTTP devuelve 404; HTTPS rechaza el certificado caducado |

Las pruebas locales con H2 no acreditan la conexión MySQL remota ni la configuración
de Nginx. Las pruebas MySQL aisladas nunca usaron la base operativa.

Capturas reales de la comprobación local:
[escritorio](../calidad/ejecuciones/despliegue-loxasmart-2026-12-07/login-local-1366.png),
[móvil](../calidad/ejecuciones/despliegue-loxasmart-2026-12-07/login-local-390.png).
El [registro local](../calidad/ejecuciones/despliegue-loxasmart-2026-12-07/smoke-local.json)
identifica expresamente que no es una verificación del despliegue remoto.

## Archivos instalados

- Versión: `20261207-pc01-r1`.
- Directorio remoto: `/home/_2627_PC01/sgp-pc01/releases/20261207-pc01-r1/`.
- JAR: `backend.jar`, 84 836 322 bytes, permisos 0600.
- SHA-256 del JAR: `10f92895249fdbf4fe8acebeb7c08e463a5a98cc551d7480c9dac13fd5cc8e54`.
- Frontend: subdirectorio `frontend/`; Nginx debe publicar únicamente ese directorio.
- Unidad: `~/.config/systemd/user/sgp-pc01.service`.
- Herramientas y plantilla Nginx: subdirectorio `ops/` de la versión.
- Preparación inicial de credenciales: `~/.local/share/sgp-pc01/setup/provision-secrets.py`.

Los scripts reutilizables están en
[`PIS-QUINTO/tools/deploy`](../../deploy/README.md).
Incluyen inspección, construcción, transferencia independiente, instalación del
servicio, activación, verificación y reversión. No contienen contraseñas ni claves
privadas. La clave privada SSH de esta intervención se mantiene temporalmente fuera
del repositorio; debe acordarse su revocación al cerrar la intervención.

## Intervenciones pendientes

La inspección posterior de Nginx y Tomcat confirmó que no hay una publicación
delegada a esta cuenta en las configuraciones accesibles. Véanse los
[hallazgos de solo lectura y la solicitud concreta al administrador](inspeccion-publicacion-loxasmart.md).

1. **Usuario:** completar la provisión de la contraseña MySQL en una terminal SSH
   privada de `_2627_PC01`. La confirmación recibida no se pudo corroborar: no existen
   `~/.config/sgp-pc01/db-password.cred` ni `jwt-secret.cred`. No se solicita enviar la
   contraseña por chat. El script usa entrada oculta y almacena únicamente texto cifrado.
2. **Administrador:** confirmar el puerto asignado al backend. `8080` ya está ocupado;
   no se usó ese servicio ni se eligió un puerto libre sin autorización.
3. **Administrador:** resolver el host MySQL. `localhost:3306` y `127.0.0.1:3306`
   rechazan TCP; `72.61.10.74:3306` sí acepta TCP. Se permite configurar el host sin
   cambiar las propiedades locales. No hay todavía una autenticación remota validada.
4. **Administrador:** incorporar las ubicaciones de la plantilla Nginx para la ruta
   solicitada y confirmar los permisos SELinux pertinentes. `~/www` pertenece a root
   y no es escribible por esta cuenta. No se modificó la configuración global.
5. **Administrador:** renovar el certificado de `loxasmart.com` y comprobar la cobertura
   de `www.loxasmart.com`. El certificado observado venció el 13 de noviembre de 2026,
   a las 17:26:03 UTC. Las verificaciones mantienen habilitada la validación TLS.
6. **Administrador:** habilitar Linger para `_2627_PC01`; actualmente es `no`.
   El gestor de usuario funciona, pero no se garantiza continuidad sin una sesión.

Después de resolver estos puntos: comprobar MySQL en lectura, instalar el puerto y
host autorizados, activar la versión, verificar la API local y la publicación HTTPS
con sus recursos, y comprobar el servicio después de cerrar la sesión SSH.
La verificación de la sesión cerrada requiere Linger y no se marca como realizada.

## Protección de la base y reversión

El comprobador JDBC no ejecuta DDL/DML. Una base no vacía sin historial Flyway o con
versión distinta de V32 queda bloqueada para revisión: hay migraciones históricas
que eliminan columnas o duplicados. No se aplican baseline/repair para forzar el
arranque. La inicialización de una base vacía solo ocurrirá durante la activación
autorizada y verificada por el comprobador.

Las versiones se conservan, el enlace `current` cambia atómicamente y las activaciones
se serializan. Si falla una activación se recupera el binario anterior cuando existe;
en el primer despliegue se detiene el servicio. `rollback.sh` verifica y reactiva la
versión anterior, pero **no revierte el esquema ni borra datos**. La reversión remota
todavía no se ensayó porque no hay una primera versión operativa.
