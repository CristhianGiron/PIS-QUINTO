# Inspección de publicación de _2627_PC01

> **Control documental:** DOC-C16EC89E · Procedimiento · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

Fecha: 7 de diciembre de 2026, hora de Ecuador.
Inspección remota mediante SSH como `_2627_PC01`, exclusivamente de lectura.

**Actualización posterior:** por solicitud del usuario se retiraron los artefactos
de despliegue y la unidad systemd añadidos al servidor. La clave SSH temporal fue
revocada y eliminada del equipo local. Los hallazgos siguientes corresponden a la
inspección previa a esa limpieza; las configuraciones preexistentes no se modificaron.

**Conclusión:** no se encontró un mecanismo de publicación autónomo para esta cuenta
en Nginx, Tomcat o los servicios de usuario inspeccionados. El JAR y el frontend ya
están preparados en nuestro directorio personal, con sus huellas verificadas.

## Configuración Nginx accesible

`/etc/nginx/nginx.conf` y los archivos de `/etc/nginx/snippets/`, `conf.d/` y
`default.d/` inspeccionados tienen permisos de lectura públicos y pertenecen a root.
Nuestra cuenta no puede escribir en `nginx.conf`, `tomcat.conf` ni `nodejs.conf`.

El archivo principal contiene inclusiones activas de:

```nginx
include snippets/tomcat.conf;
include snippets/nodejs.conf;
include /etc/nginx/conf.d/*.conf;
```

El bloque HTTPS incluye también `/etc/nginx/default.d/*.conf`. La búsqueda literal
de `_2627_PC01` en `/etc/nginx` no devolvió referencias. No se encontró una inclusión
que delegue a nuestro HOME una configuración editable por nuestra cuenta.
No se ejecutó `nginx -T`, no se leyeron claves TLS y no se recargó Nginx.
Los hallazgos describen los archivos en disco; no se puede certificar desde ellos
cuándo fue la última recarga del proceso Nginx.

## Contenido relevante de tomcat.conf

El archivo `/etc/nginx/snippets/tomcat.conf` se pudo leer completo. Define:

```nginx
upstream tomcat-server-http {
    server 127.0.0.1:8080;
}

server {
    listen 80;
    listen [::]:80;
    server_name app.loxasmart.com;

    location / {
        root /home/app/www;
        try_files $uri $uri/ @tomcat-server-http;
    }

    location @tomcat-server-http {
        proxy_pass http://tomcat-server-http;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Read-IP $remote_addr;
        proxy_set_header Host $http_host;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_cache_bypass $http_upgrade;
    }
}
```

La referencia a Tomcat configura un proxy compartido para `app.loxasmart.com`;
no asigna el puerto 8080 a nuestra cuenta ni publica `https://www.loxasmart.com/_2627_PC01`.
No se inspeccionó el contenido de `/home/app/www` ni los directorios privados de
otras cuentas. `nodejs.conf` configura otro dominio y otro upstream, sin referencia
a nuestra cuenta; tampoco constituye un puerto asignado a PC01.

## Directorio www y posibles mecanismos Tomcat

`namei`, `stat`, `readlink`, `find` y `test -w` confirmaron lo siguiente:

| Ruta | Hallazgo |
| --- | --- |
| `/home/_2627_PC01` | Propietario `_2627_PC01`, grupo `cpcei`, permisos 0755 |
| `/home/_2627_PC01/www` | Directorio real, vacío, propietario `root:root`, permisos 0755 |
| Enlace simbólico de `www` | No existe |
| Escritura efectiva en `www` | Denegada a nuestra cuenta |
| `/var/lib/tomcat/webapps` | Propietario `root:tomcat`, permisos 0775; no escribible por nuestra cuenta |
| `/usr/share/tomcat/webapps` | Enlace a `/var/lib/tomcat/webapps` |
| Contexto `/etc/tomcat/Catalina/localhost/_2627_PC01.xml` | No existe |
| Contextos equivalentes bajo `/var/lib/tomcat/conf` y `/usr/share/tomcat/conf` | No existen |
| Aplicación o WAR `_2627_PC01` en los destinos estándar de Tomcat | No existen |

Nuestra cuenta pertenece a `cpcei`, sin pertenencia al grupo `tomcat`.
La lectura selectiva de `/etc/tomcat/server.xml` mostró un conector HTTP en 8080 y
un Host con `appBase="webapps"`, `autoDeploy="true"` y `unpackWARs="true"`.
No mostró un contexto para `_2627_PC01`. Se omitieron recursos, usuarios y cualquier
atributo ajeno a conectores y despliegue; no se leyó `tomcat-users.xml`.

El autodespliegue de Tomcat no delega escritura a nuestra cuenta. No se listaron
los despliegues de otros estudiantes ni se intentó usar el administrador de Tomcat.
La entrega actual es un JAR ejecutable Spring Boot; usar un Tomcat compartido requeriría
confirmación del administrador, compatibilidad comprobada y preparación de un WAR.

## Servicios de nuestra cuenta

`systemctl --user list-unit-files`, `list-units`, `list-timers` y la lectura de la
unidad propia no mostraron un servicio de aplicación preexistente para PC01.
La unidad `sgp-pc01.service` es la que se instaló durante esta intervención:
está deshabilitada y no hay un backend nuestro ejecutándose.

Su definición usa el JAR de `~/sgp-pc01/current/backend.jar`, un archivo de puerto/host
y credenciales cifradas de systemd. Todavía faltan `runtime.env`, `db-password.cred`
y `jwt-secret.cred`. `Linger=no` continúa vigente. No apareció una tarea de usuario
que publique la aplicación; `crontab` no está instalado y los temporizadores de
usuario inspeccionados corresponden a mantenimiento del sistema.

## Preparación disponible en nuestro HOME

Directorio remoto:

```text
/home/_2627_PC01/sgp-pc01/releases/20261207-pc01-r1/
  backend.jar
  frontend/
  ops/
  SHA256SUMS
```

Se repitió `sha256sum --quiet -c SHA256SUMS` en el servidor: todos los archivos
coinciden con el manifiesto. El JAR tiene permisos 0600 y el frontend es legible
por el servidor web por permisos Unix; la política SELinux efectiva aún debe confirmarla
el administrador. La definición de servicio está en
`~/.config/systemd/user/sgp-pc01.service`.

No fue necesario alterar ni volver a transferir estos artefactos. Toda la
investigación remota de esta etapa fue de lectura: no se arrancaron servicios,
no se cambiaron permisos y no se ejecutaron escrituras MySQL.

## Solicitud concreta para el administrador

Puede enviarse este texto al responsable del servidor:

> Necesitamos publicar Spring Boot + React de la cuenta `_2627_PC01` en
> `https://www.loxasmart.com/_2627_PC01/`. La aplicación ya está preparada en
> `/home/_2627_PC01/sgp-pc01/releases/20261207-pc01-r1/`.
>
> 1. Asignar y comunicar un puerto TCP exclusivo para nuestro backend en
>    `127.0.0.1`. El puerto 8080 pertenece al Tomcat compartido; no lo utilizaremos.
>    No necesitamos exponer el puerto del backend a Internet.
> 2. Incorporar al servidor HTTPS correspondiente las ubicaciones de nuestra
>    plantilla `/home/_2627_PC01/sgp-pc01/releases/20261207-pc01-r1/ops/nginx-location.conf.template`,
>    sustituyendo `__BACKEND_PORT__` por el puerto asignado. Debe publicar
>    `/_2627_PC01/` desde `/home/_2627_PC01/sgp-pc01/current/frontend/`, enviar
>    `/_2627_PC01/api/` a `http://127.0.0.1:PUERTO/api/` y
>    `/_2627_PC01/ws/notifications` a `http://127.0.0.1:PUERTO/ws/notifications`,
>    con soporte WebSocket, cabeceras de proxy y carga de archivos de hasta 60 MB.
>    La plantilla desactiva el registro de acceso del WebSocket porque su query
>    transporta un token. El enlace `current` se creará durante la activación.
> 3. Validar y recargar Nginx; confirmar los permisos SELinux que correspondan
>    para leer nuestro frontend y conectar al puerto del backend. No se necesita
>    modificar el propietario de `~/www` si se utiliza la ruta preparada anterior.
> 4. Renovar el certificado HTTPS y verificar que cubra `www.loxasmart.com`.
>    El certificado observado venció el 13 de noviembre de 2026.
> 5. Habilitar Linger para `_2627_PC01`, de forma que su servicio systemd de usuario
>    continúe funcionando sin una sesión SSH abierta y pueda iniciarse tras reinicio.
> 6. Confirmar el endpoint MySQL y los permisos sobre la base `_2627_PC01`:
>    `localhost:3306` rechaza TCP y `72.61.10.74:3306` acepta TCP. Necesitamos
>    conexión desde el proceso de la cuenta y los permisos del esquema y de las
>    migraciones previstas, sin eliminar información existente. Las credenciales
>    se comunicarán por un canal privado; no deben incorporarse a Nginx ni al repositorio.
>
> Si el mecanismo institucional previsto es Tomcat compartido, por favor confirmar
> su versión compatible, el contexto `_2627_PC01`, el destino de WAR y el mecanismo
> de entrega autorizado para nuestra cuenta. Actualmente ninguno de esos destinos
> está delegado. No modificaremos el Tomcat compartido por nuestra cuenta.

La provisión privada de la contraseña y del secreto JWT, la activación y la
verificación real se completarán tras disponer de estos datos. No se declara
exitosa la publicación mientras la URL pública y la API no funcionen por HTTPS.
