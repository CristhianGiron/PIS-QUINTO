<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          correccion-dialecto-mariadb.md
  @fecha         2026-11-11 11:20:31
  @nota          Documenta Corrección del dialecto MariaDB en operaciones de seguridad.
-->

# Corrección del dialecto MariaDB en operaciones de seguridad

> **Estado: Histórico.** Resultado o fuente de su fecha original; consulte las [guías vigentes](../../../README.md) para el funcionamiento actual.

Fecha: 11 de noviembre de 2026. Se corrige el error reportado al ejecutar el bloqueo pesimista de la cuenta durante el cambio de contraseña.

## Causa y corrección

El backend configuraba `MySQLDialect` por defecto en los perfiles `dev` y `prod`, mientras que la instalación local utiliza MariaDB. Hibernate generaba `for update of a1_0`, que el servidor rechazaba. La URL y el driver predeterminados también identificaban MySQL. Las comprobaciones anteriores de MariaDB sobrescribían explícitamente el dialecto y no cubrían este arranque habitual.

Los valores predeterminados ahora corresponden al motor local: URL `jdbc:mariadb://localhost:3306/sgp`, driver `org.mariadb.jdbc.Driver` configurable y `MariaDBDialect` en ambos perfiles. Una instalación MySQL puede seguir usando sus valores explícitos de URL, driver y dialecto; deben ser compatibles entre sí.

Se conserva `PESSIMISTIC_WRITE` y la transacción de seguridad. No se sustituyó la consulta por SQL específico ni se retiró el bloqueo para ocultar el error. Esta corrección no modifica la contraseña temporal ni los datos del usuario `admin`.

## Regresión

La prueba optativa `MigrationChainMariaDbTest` arranca sucesivamente con `dev,test` y `prod,test`, sin sobrescribir el dialecto. Solo fuerza el driver de la instancia temporal porque el perfil `test` aporta H2. En ambos casos comprueba el dialecto MariaDB efectivo y ejecuta el flujo real de `AccountService.changePassword` sobre una cuenta ficticia, incluido `lockForSecurityUpdate`, BCrypt, eliminación del cambio obligatorio e incremento de versión de autenticación. La transacción de la cuenta ficticia se revierte.

El esquema de prueba es creado y migrado en MariaDB desechable. No se llama al cambio de contraseña sobre la cuenta real para verificar esta corrección. La misma ejecución conserva las comprobaciones de cadena V1–V27 y actualización V20–V27.

## Uso después del cambio

Reinicie el backend desde las fuentes actualizadas para que vuelva a cargar las propiedades. Si usa un JAR, recompílelo o use el paquete corregido. Una variable de entorno o configuración del IDE con `SPRING_JPA_HIBERNATE_DIALECT=org.hibernate.dialect.MySQLDialect` debe cambiarse a MariaDB para esta instalación.

El proceso local observado no tenía sobrescrituras de driver o dialecto mediante variables de entorno; por eso debe recoger los valores nuevos al reiniciar. No se detuvo el backend abierto por el usuario.

[Configuración de entornos](../../../operacion/configuracion-entornos.md). [Índice de informes](../README.md).

Resultado: **2 pruebas SQL aprobadas**, sin fallos ni omisiones, con cambio de contraseña verificado en ambos perfiles. [Evidencia de la regresión](../../evidencias/dialecto-mariadb-2026-11-11/resultados.json).

Paquete corregido: `/home/cristhian/Escritorio/SGP/entregas/sgp-1.0.0-rc.1-mariadb-fix.zip`. SHA-256: `a1516549cac671ca29ac4641adb061b65c87b6fe12aedfd46d23c064c8d36904`. Sustituye al paquete anterior para instalaciones MariaDB; la entrega previa se conserva sin sobrescribirla.
