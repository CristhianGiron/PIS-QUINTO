# Despliegue de PC01 en www.loxasmart.com

> **Control documental:** DOC-6FB0971B · Procedimiento · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

**Estado actual: despliegue retirado del servidor por solicitud del usuario.**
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
