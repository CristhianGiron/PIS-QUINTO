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

## Prerrequisitos

| Componente | Requisito |
| --- | --- |
| Node.js | Versión 22.12 o posterior de la rama 22, para el frontend y las herramientas de QA. [Descarga oficial](https://nodejs.org/en/download). |
| npm | Versión 10, incluida en la distribución de Node.js 22. Se usa `npm ci` con el lockfile del proyecto. |
| Java | JDK 25 LTS completo para compilar y ejecutar el backend. Se requiere `javac`, además de `java`; un JRE no basta para compilar. [Distribuciones de OpenJDK](https://jdk.java.net/). |
| Maven y Spring Boot | El repositorio incluye Maven Wrapper (`mvnw` y `mvnw.cmd`), configurado con Maven 3.9.15. Spring Boot 4.0.6 y sus dependencias se descargan desde `pom.xml`; no necesita instalar Spring Boot, Spring CLI ni Maven globalmente. |
| MySQL | Servidor MySQL 8.4, iniciado y accesible; una base `_2627_PC01` y un usuario con permisos para aplicar migraciones y operar sobre ella. |
| Red y terminal | Acceso a los repositorios de npm y Maven durante la primera instalación. Los ejemplos usan Bash; en Windows use `mvnw.cmd` y la sintaxis de variables de su terminal. |
| Python | Python 3.10 o posterior para las herramientas documentales; no se necesita para arrancar React o Spring Boot. |

Compruebe las herramientas instaladas:

```bash
node --version
npm --version
java -version
javac -version
mysql --version
```

Configure `JAVA_HOME` y el `PATH` para que su terminal utilice el JDK 25 por defecto. En este equipo ya se selecciona automáticamente al abrir una terminal nueva. Si necesita seleccionarlo manualmente, `source tools/java25.sh` configura la terminal actual. Si lo instaló en otra ubicación, defina `SGP_JAVA25_HOME=/ruta/al/jdk-25` antes de cargarlo. En Windows, configure `JAVA_HOME` con su JDK 25 y agregue `%JAVA_HOME%\bin` al `PATH`. Compruebe que tanto `java` como `javac` indiquen la versión 25.

La instalación comprobada y los resultados de pruebas se describen en el [informe de migración a Java 25](tools/docs/desarrollo/migracion-java25-2026-12-08.md).

Con el JDK instalado, puede comprobar el Wrapper desde la raíz de `PIS-QUINTO`:

```bash
cd PC01_BackEnd
./mvnw --version
```

El Wrapper descarga Maven si todavía no está disponible en su caché. En Linux/macOS, si perdió el permiso de ejecución, use `chmod +x mvnw`.

## Ejecutar

Los comandos siguientes parten de la raíz de `PIS-QUINTO`. Configure MySQL según la [guía de entornos](tools/docs/operacion/configuracion-entornos.md). Para una instalación nueva, cree primero una base vacía, por ejemplo desde un cliente MySQL con permisos:

```sql
CREATE DATABASE `_2627_PC01` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

En la terminal del backend, configure las credenciales de su usuario MySQL y arranque Spring Boot:

```bash
export SPRING_DATASOURCE_URL=jdbc:mysql://localhost:3306/_2627_PC01
export SPRING_DATASOURCE_USERNAME=usuario_sgp
read -r -s -p 'Contraseña MySQL: ' SPRING_DATASOURCE_PASSWORD
export SPRING_DATASOURCE_PASSWORD
cd PC01_BackEnd
./mvnw spring-boot:run
```

Spring no carga automáticamente archivos `.env`. El perfil predeterminado es `dev`; Flyway crea o actualiza las tablas y Hibernate valida el esquema. Una base existente sin historial Flyway requiere revisar el [procedimiento de migración](tools/docs/operacion/configuracion-entornos.md) antes de iniciar.

En otra terminal, también desde la raíz de `PIS-QUINTO`:

```bash
npm ci --prefix PC01_FrontEnd
npm start --prefix PC01_FrontEnd
```

Abra **http://localhost:3000**. La API se ejecuta en **http://localhost:8080**. Mantenga ambas terminales abiertas; los puertos `3000`, `8080` y la conexión MySQL deben estar disponibles.

## Documentación y mantenimiento

La documentación académica y técnica está incluida en [`tools/docs/`](tools/docs/README.md). Sus enlaces se pueden consultar con una copia de este repositorio, sin disponer de la carpeta externa de la PLE.

| Consulta | Documento |
| --- | --- |
| Índice de documentos | [Documentación del SGP](tools/docs/README.md) |
| Requisitos, actores y casos de uso | [Especificación](tools/docs/requisitos/especificacion.md) |
| API y Postman | [Guía de pruebas de la API](tools/docs/api/guia-postman.md) |
| Configuración y perfiles | [Configuración de entornos](tools/docs/operacion/configuracion-entornos.md) |
| Despliegue, respaldo y recuperación | [Guía de operación](tools/docs/operacion/despliegue-y-recuperacion.md) |
| Desarrollo y mantenimiento | [Ruta de mantenimiento y mejoras](tools/docs/desarrollo/mantenimiento-y-mejoras.md) |
| Memoria académica | [Documentación académica](tools/docs/academico/README.md) |
| Herramientas y verificaciones | [Herramientas del proyecto](tools/README.md) |

`PC01_BackEnd/` y `PC01_FrontEnd/` contienen la aplicación; `tools/` reúne documentos y herramientas de QA, demostración y operación. Las salidas nuevas de pruebas se escriben en `tools/docs/calidad/ejecuciones/`, excluidas de Git salvo la evidencia conservada que enlazan las guías. Los respaldos privados se conservan fuera del repositorio.

Despliegue remoto: [scripts reutilizables](tools/deploy/README.md) y
[estado verificado de Loxasmart](tools/docs/operacion/despliegue-loxasmart.md).

## Verificar

```bash
npm test --prefix PC01_FrontEnd -- --watchAll=false --runInBand
npm run build --prefix PC01_FrontEnd
(cd PC01_BackEnd && ./mvnw test)
node tools/qa/check-contracts.cjs
python3 tools/documentacion/verificar_documentacion.py
```
