<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          README.md
  @fecha         2026-11-09 11:08:16
  @nota          Documenta PC01_BackEnd — backend de PIS-QUINTO.
-->

# PC01_BackEnd — backend de PIS-QUINTO

API REST de PIS-QUINTO implementada con Spring Boot y Maven. El proyecto requiere
Java 17 y MySQL; la configuración de perfiles y base de datos está centralizada en la
[guía de entornos](../../PLE-academico/docs/operacion/configuracion-entornos.md).

## Ejecución y pruebas

Desde `PC01_BackEnd`:

```bash
./mvnw spring-boot:run
./mvnw test
```

La API local se ejecuta en `http://localhost:8080`. Configure las variables de
conexión y seleccione el perfil requerido antes de iniciar el servicio. Por defecto
usa `jdbc:mysql://localhost:3306/sgp`, Connector/J y `MySQLDialect`. Flyway
aplica V1–V32 y Hibernate valida el esquema. Para comprobar las migraciones
en una instancia MySQL temporal, ejecute desde la raíz del proyecto:

```bash
python3 tools/qa/check-migrations-isolated.py
```

## Documentación

- [Guía Postman de la API](../../PLE-academico/docs/api/guia-postman.md): autenticación, variables
  y secuencia de pruebas de endpoints.
- [Configuración de entornos](../../PLE-academico/docs/operacion/configuracion-entornos.md).
- [Documentación general](../../PLE-academico/docs/README.md).
