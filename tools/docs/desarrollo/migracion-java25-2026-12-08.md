# Migración del backend a Java 25 LTS

> **Control documental:** DOC-EF01F844 · Guía técnica · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

El 8 de diciembre de 2026 se migró la compilación y ejecución del backend de PIS-QUINTO a Java 25. Se mantiene Spring Boot 4.0.6 y Maven Wrapper 3.9.15. Java 25 es una versión LTS según la [hoja de soporte de Oracle](https://www.oracle.com/java/technologies/java-se-support-roadmap.html); los plazos de actualización dependen del distribuidor del JDK.

## Instalación comprobada

El equipo disponía del entorno de ejecución OpenJDK 25.0.5.1, pero `javac` y `JAVA_HOME` correspondían a Java 21. No estaba instalado el paquete JDK 25 completo.

Se preparó una instalación local completa en `/home/cristhian/Escritorio/SGP/.tools/java-25`, combinando el runtime instalado con el paquete oficial Ubuntu `openjdk-25-jdk-headless` de la misma versión `25.0.5.1+2-1~26.04.1`. Se verificaron `java`, `javac`, Maven y la generación de clases Java 25. Esta instalación queda fuera del repositorio de la aplicación; las alternativas globales del sistema no se cambiaron.

Desde la raíz de PIS-QUINTO:

```bash
java -version
javac -version
cd PC01_BackEnd
./mvnw --version
./mvnw verify
```

El selector [java25.sh](../../java25.sh) exige un JDK completo de versión 25 y configura la terminal actual. Admite `SGP_JAVA25_HOME`, un `JAVA_HOME` compatible, la instalación local y ubicaciones habituales de Linux/macOS. En otro equipo, instale su propio JDK 25; la carpeta local no viaja al clonar el repositorio.

## Java predeterminado en las terminales

Se configuraron `/home/cristhian/.bashrc` y `/home/cristhian/.profile` para seleccionar automáticamente el JDK 25 en las terminales nuevas. Se guardaron copias previas en `.backups/java25-terminal-20261208-003639/`, fuera del repositorio. Basta abrir una terminal nueva y ejecutar `./mvnw spring-boot:run` desde `PC01_BackEnd`, sin cargar manualmente el selector.

Se verificaron una shell de inicio nueva, `java`, `javac` y Maven con 25.0.5.1. También arrancó Spring Boot con el comando habitual, devolvió HTTP 200 en `/api/public/institutional-defaults` y se detuvo después de la comprobación. El registro y el resultado están en `spring-arranque-predeterminado.log` y `spring-arranque-predeterminado.json`, dentro del directorio de ejecución indicado abajo.

Este cambio afecta al usuario `cristhian`. La configuración para todos los usuarios requiere autenticación interactiva de `sudo`, no disponible en esta sesión. Para aplicarla en Ubuntu/Debian, desde la raíz del repositorio:

```bash
sudo bash tools/configurar-java25-global.sh
```

El [script administrativo](../../configurar-java25-global.sh) instala el JDK 25 del sistema, selecciona las alternativas de `java` y `javac`, respalda la configuración anterior y actualiza `JAVA_HOME` para las nuevas sesiones. No se ejecutó con privilegios administrativos durante esta intervención.

## Configuración migrada

- [pom.xml](../../../PC01_BackEnd/pom.xml): `java.version=25`; Maven Surefire inicia Mockito como agente, sin auto-attach.
- [Dockerfile](../../../PC01_BackEnd/Dockerfile): imagen base `eclipse-temurin:25-jdk`.
- [Construcción para despliegue](../../deploy/build.sh): selección del JDK 25 y comprobador JDBC compilado con `--release 25`.
- [README principal](../../../README.md), [README del backend](../../../PC01_BackEnd/README.md), guías de operación y entrega: requisitos y comandos actualizados.

La base `_2627_PC01` y las migraciones SQL existentes no se modificaron como parte de esta migración de Java. Los nuevos binarios requieren Java 25; los runtimes 17 y 21 no pueden ejecutarlos.

## Validación ejecutada

| Comprobación | Resultado |
| --- | --- |
| JDK y Maven | Java y javac 25.0.5.1; Maven 3.9.15 sobre el mismo JDK |
| Compilación limpia | Fuentes y pruebas compiladas con `release 25` |
| Maven `verify` | BUILD SUCCESS; 270 pruebas ejecutadas correctamente y 9 omitidas por sus condiciones MySQL |
| MySQL aislado | 7 pruebas ejecutadas correctamente y 2 omitidas porque requieren respaldos opcionales |
| Flyway y perfiles | Cadena V1–V32, actualización con datos y arranque `dev`/`prod` con Hibernate en `validate` |
| JAR ejecutable | 530 clases propias con versión de bytecode 69; manifiesto `Build-Jdk-Spec: 25` |
| Comprobador JDBC | Compilado con Java 25; bytecode 69 |

La primera ejecución de la suite dentro del aislamiento restringido falló únicamente en `NetworkOriginsTest` por acceso denegado a las interfaces de red. La repetición con acceso local pasó completa. Las pruebas de migración usaron un servidor MySQL temporal, eliminado al terminar; no utilizaron la base de la aplicación.

Los registros locales están en `tools/docs/calidad/ejecuciones/java25-2026-12-08/`: `entorno.json`, `resultado.json`, `maven-verify.log`, `maven-verify-local.log`, `mysql-migrations.log` y sus informes Surefire. Son resultados regenerables excluidos de Git.

La compilación muestra avisos de APIs obsoletas de Lombok y ambigüedad Jackson 2/3 en dos DTO; no impidieron la compilación ni las pruebas. El Dockerfile se actualizó, pero no se construyó una imagen ni se realizó un despliegue remoto en esta verificación.
