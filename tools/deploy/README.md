# Despliegue de PC01 en Loxasmart

Aplicación: `PC01_BackEnd` (Spring Boot 4.0.6, bytecode Java 25) y
`PC01_FrontEnd` (React 19, Create React App y navegación hash).
Las migraciones MySQL V1–V32 se conservan sin modificar.

El desarrollo local y el `pom.xml` principal permanecen en Spring Boot 4.0.6.
Para el Tomcat 10.1 compartido, `build-tomcat-war.sh` compila una copia temporal
con Spring Boot 3.5.16 y genera `PC01_BackEnd/target/PC01_BackEnd-Tomcat10.war`.
Ese proceso no altera la versión ni las clases de Spring Boot usadas en local.

El perfil `loxasmart` activa también `prod`. El desarrollo continúa usando `dev`,
MySQL local y el proxy React a `localhost:8080`. Solo la construcción de publicación
recibe `PUBLIC_URL=/_2627_PC01` y `REACT_APP_API_BASE_URL=/_2627_PC01`.

## Requisitos del servidor

- Cuenta SSH `_2627_PC01` en `72.61.10.74`, con clave autorizada y huella del servidor conocida.
- Java 25, gestor systemd de usuario y credenciales cifradas de usuario compatibles.
- Puerto de backend confirmado por el administrador; escuchar únicamente en `127.0.0.1`.
- Conectividad y permisos MySQL sobre `_2627_PC01`.
- Configuración Nginx de `/_2627_PC01/` y certificado HTTPS válido.
- Linger habilitado por el administrador para mantener el servicio sin una sesión abierta.

Ningún script usa sudo, contenedores, cambios globales o servicios de otras cuentas.
Los scripts rechazan otra cuenta SSH y nunca aceptan contraseñas por argumentos.

## Inspección y construcción

Desde `PIS-QUINTO`, configure `SSH_IDENTITY` con la ruta de su clave privada externa.
La verificación del host SSH es estricta. `SSH_KNOWN_HOSTS` permite indicar un registro
de hosts separado, previamente verificado. No se deshabilita la verificación de identidad.

```bash
bash tools/deploy/inspect.sh
bash tools/deploy/build.sh VERSION_NUEVA
```

`build.sh` ejecuta Maven `clean verify`, `npm ci`, la suite React y la construcción
para la subruta. Produce `.deploy/VERSION_NUEVA`, ignorado por Git, con WAR ejecutable, frontend,
comprobador JDBC compilado para Java 25 y `SHA256SUMS`. No incluye archivos privados.
No omite pruebas ante un fallo.

Use un **JDK** para compilar. El servidor solo necesita un entorno de ejecución.
`TEST_JAVA` permite probar con otro ejecutable Java 25. Maven Surefire carga
automáticamente Mockito como agente al iniciar las pruebas, sin auto-attach.
La compilación y las pruebas requieren JDK 25. `build.sh` selecciona el JDK mediante `tools/java25.sh`; `SGP_JAVA25_HOME` permite indicar una instalación propia.

Para generar únicamente el WAR compatible con Tomcat 10.1:

```bash
tools/deploy/build-tomcat-war.sh
```

El script crea una copia de trabajo en un directorio temporal, adapta allí las
dependencias e importaciones requeridas por Boot 3.5, añade el conector MySQL por
socket Unix y prepara el perfil Loxasmart. El WAR estándar y la configuración
local de Boot 4 quedan separados. Usa `PC01_BackEnd-Tomcat10.war` para Tomcat y
conserva el empaquetado normal para desarrollo local.

## Preparación inicial de la cuenta

```bash
bash tools/deploy/stage.sh VERSION_NUEVA
```

Esto transfiere y comprueba las huellas sin activar la aplicación. Las versiones
quedan en `~/sgp-pc01/releases/VERSION_NUEVA/`; `backend.war` recibe permisos 0600.
El WAR también se puede desplegar en un contenedor Jakarta Servlet 6.1 (Tomcat 11);
el flujo automatizado de esta guía lo ejecuta directamente con Java 25.
Nginx debe publicar exclusivamente el subdirectorio `frontend/`, nunca la raíz de una versión.

En una terminal privada dentro de la cuenta remota:

```bash
python3 ~/sgp-pc01/releases/VERSION_NUEVA/ops/provision-secrets.py
bash ~/sgp-pc01/releases/VERSION_NUEVA/ops/install-service.sh PUERTO_AUTORIZADO HOST_MYSQL
```

El primer comando pide la contraseña con entrada oculta y genera un JWT persistente.
Guarda únicamente credenciales cifradas en `~/.config/sgp-pc01/`, con permisos privados;
systemd las descifra en su directorio de credenciales en memoria al ejecutar el proceso.
El iniciador las exporta al entorno de Java, sin argumentos sensibles ni impresión de valores.
No activa trazas de shell. El archivo `runtime.env` contiene únicamente puerto y host MySQL.
La rotación de secretos se gestiona por separado y el script rechaza sobrescribirlos.

La instalación habilita solo `sgp-pc01.service` del usuario. No lo arranca:
el comprobador JDBC debe aprobar primero la conexión y el estado del esquema.

## Activación, verificación y reversión

Para una versión ya transferida, ejecutar por SSH:

```bash
bash ~/sgp-pc01/releases/VERSION_NUEVA/ops/activate.sh VERSION_NUEVA
```

Para actualizaciones nuevas, desde el equipo de construcción:

```bash
bash tools/deploy/deploy.sh VERSION_NUEVA
bash tools/deploy/rollback.sh
```

`deploy.sh` transfiere una versión nueva y la activa. Una versión existente no se
sobrescribe. `activate.sh` serializa activaciones, verifica huellas y comprueba MySQL
en lectura antes de cambiar atómicamente el enlace `current`. Después reinicia el
servicio propio, comprueba la API local y compara por HTTPS el HTML y los recursos
publicados con la versión transferida. Un certificado caducado provoca fallo.
`verify.py` también comprueba que `/api/account/me` rechaza acceso anónimo.

```bash
python3 tools/deploy/verify.py https://www.loxasmart.com/_2627_PC01
```

Si falla la activación se recupera el enlace anterior y se intenta reiniciar su
servicio. En el primer despliegue se detiene el servicio y se conserva la versión
para diagnóstico. La recuperación debe comprobarse: un reinicio anterior por sí
solo no demuestra que el sitio haya quedado operativo.

`rollback.sh` vuelve a ejecutar las comprobaciones y activación de la versión anterior.
**No revierte MySQL ni elimina registros.** Una base no vacía sin historial Flyway,
con migraciones fallidas o fuera de V32 requiere revisión separada; no se ejecutan
baseline, repair o migraciones históricas sobre ella. El primer despliegue sobre una
base vacía puede crear el esquema. Los cambios futuros de esquema deben ensayarse
en una copia respaldada y exigirán actualizar el control de compatibilidad.

## Acciones del administrador

La plantilla `nginx-location.conf.template` contiene únicamente las ubicaciones de
esta cuenta; el administrador debe sustituir el puerto, incorporarla al bloque HTTPS
existente, verificarla y recargar Nginx. Debe permitir la lectura de los recursos
estáticos y, si aplica, configurar los permisos SELinux del proxy y los archivos.
La ruta WebSocket desactiva el registro de acceso para evitar guardar su token JWT.

El administrador también debe resolver el certificado y Linger. No se intenta
habilitar Linger ni renovar certificados mediante elevación de privilegios.

Los registros del backend se consultan con `journalctl --user -u sgp-pc01.service`.
No publique volcados del entorno, contenidos de credenciales, historial de shell
o comandos con secretos. Revocar la clave temporal de despliegue corresponde al
cierre acordado de la intervención.
