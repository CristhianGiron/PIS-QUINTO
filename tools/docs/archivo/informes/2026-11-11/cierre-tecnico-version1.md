<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          cierre-tecnico-version1.md
  @fecha         2026-11-11 11:03:08
  @nota          Documenta Cierre técnico de la versión 1.
-->

# Cierre técnico de la versión 1

> **Estado: Histórico.** Resultado o fuente de su fecha original; consulte las [guías vigentes](../../../README.md) para el funcionamiento actual.

Fecha: 11 de noviembre de 2026. Candidata **1.0.0-rc.1**. Estado: **preparación y verificación técnica completadas en la instalación local; aceptación institucional pendiente**.

## Instalación encontrada y actualización

La base local `sgp` se encontraba en Flyway V23, con 54 tablas InnoDB, 25 cuentas, 14 inscripciones, 14 pertenencias académicas y 3 ofertas de prácticas. No había backend escuchando en los puertos habituales comprobados. El código incluía V24–V27, aún sin aplicar a esa base.

Se creó un respaldo privado, se restauró en MariaDB temporal y se compararon las huellas de todas las columnas y filas de las 54 tablas. El ensayo aplicó V24–V27, validó Hibernate y conservó los datos originales. La aplicación a la base real se hizo después de la autorización explícita del usuario para V24–V27; la revisión automática había requerido esa confirmación antes de permitir la modificación persistente.

La base local quedó en **V27**, con historial correcto y **53 tablas de negocio originales sin cambios en sus valores**. El historial Flyway cambió como parte de la actualización esperada. El backend empaquetado inició con validación de esquema y respondió HTTP 200 en la consulta pública. Las consultas privadas sin sesión devolvieron HTTP 401. Se comprobó que la recuperación temporal de administrador estaba deshabilitada, con el HTTP 400 y mensaje de deshabilitación que define su contrato actual.

Para evitar inserciones por inicializadores durante la validación se usaron `prod,test`, conexión MariaDB explícita, Flyway activo y Hibernate `validate`. No equivale a certificar el comportamiento de inicializadores o del planificador con un despliegue productivo permanente. El proceso temporal se detuvo al terminar; no se creó un servicio de sistema ni se dejó un backend permanente iniciado.

## Respaldo y recuperación comprobados

| Comprobación | Resultado |
| --- | --- |
| Respaldo previo V23 | Restauración y huellas de 54 tablas correctas |
| Ensayo V23 → V27 | Migraciones correctas y datos de negocio originales conservados |
| Respaldo posterior V27 | Restauración independiente, 61 tablas y 1.876 filas verificadas |
| PDF binario | PDF de prueba de 1170205 bytes conservado en una versión documental de una copia temporal; huella idéntica después de exportar e importar |
| Permisos de copias privadas | Carpetas 0700; SQL y manifiestos 0600 |

Respaldo previo privado: `/home/cristhian/Escritorio/SGP/.backups/sgp-cierre-v1-20261111-105207`. SHA-256: `517d1f851289e7011ce38661231707aa8e53e24b4ec5d76336301f88891daab4`.

Respaldo posterior privado: `/home/cristhian/Escritorio/SGP/.backups/sgp-cierre-v1-20261111-105207-v27`. SHA-256: `02c807fc517c934bc87d864b2f76f6498e6719be22c41995b8c664795f07246d`.

Los SQL y archivos de conexión no se incorporan al repositorio ni al ZIP de entrega. La prueba de PDF utilizó un documento académico ya existente como fixture en la base desechable; no se añadió esa versión ficticia al expediente real. Las 1.876 filas corresponden al conjunto completo de tablas, incluidos catálogos e historial; no al número de estudiantes.

Las herramientas de respaldo incluyen BLOB e identifican diferencias de contenido, no solo conteos. Su uso y el procedimiento de restauración se explican en la [guía de operación](../../../operacion/despliegue-y-recuperacion.md). Queda por acordar con operación la periodicidad, retención y copia protegida fuera del equipo; las copias locales verificadas no sustituyen esa política.

## Aceptación técnica por rol

En la copia restaurada se crearon usuarios ficticios completos de los seis roles. Para cada uno se comprobaron por HTTP real: login con BCrypt, perfil y roles, restricción de administración de cuentas, renovación del refresh token, rechazo de reutilización y revocación tras logout. Los usuarios y sesiones ficticios se eliminaron de la copia; no se cambiaron las contraseñas ni los datos de cuentas reales.

Las regresiones de pertenencia, asignación administrativa, incidencias, documentos, plazos, cierre, asistencia, separación de roles y continuidad se ejecutaron en una **segunda base MariaDB de QA**, creada vacía y migrada con Flyway: **84 casos aprobados**. No se presenta esa ejecución como escritura sobre el conjunto real restaurado. El intento inicial de ejecutar fixtures sobre la copia con datos existentes encontró colisiones de códigos y expectativas de conteos de una base vacía; se corrigió el aislamiento del ensayo, sin borrar o adaptar los datos reales para hacer pasar pruebas.

La aceptación humana sigue pendiente. El [acta preparada](../../../calidad/aceptacion-version1.md) define 14 pasos y responsables: asignación, trabajo del estudiante, revisión y corrección documental, asistencia, incidencias, versiones, plazos, PDF, cierre y archivo. Sus resultados y firmas están vacíos de forma deliberada: no se asigna una aprobación a participantes que aún no han realizado la sesión.

## Versión, operación y entrega

`VERSION`, Maven y npm identifican `1.0.0-rc.1`. No se etiqueta como `1.0.0` final hasta la aceptación y decisión institucional. La recuperación temporal queda deshabilitada en el perfil productivo. El iniciador exige configuración, rechaza secretos JWT cortos o de desarrollo, fuerza migraciones con validación y usa loopback de forma predeterminada. La plantilla contiene valores vacíos para secretos y las credenciales locales se excluyen de Git.

Paquete generado fuera del repositorio: `/home/cristhian/Escritorio/SGP/entregas/sgp-1.0.0-rc.1.zip`. SHA-256: `3754ce2672e3f5d7d37682f40bc2189b8a3f9aed3a935a1fdef891310f9df8a2`. Contiene JAR, frontend compilado, plantilla sin secretos, herramientas de operación, `VERSION`, instrucciones y manifiesto de huellas. No contiene volcados SQL, conexiones privadas ni datos de respaldo. El manifiesto reconoce que la preparación de la candidata incluye cambios de trabajo posteriores al commit de origen; no afirma corresponder a un tag Git ya publicado.

La conexión privada de operación, el secreto JWT persistente, HTTPS, dominio, proxy API/WebSocket, monitorización y servicio permanente deben configurarse en el entorno de destino. No se reutiliza el secreto efímero empleado en las verificaciones. No se hizo despliegue remoto ni se publicaron repositorios, tags o paquetes.

## Validación final

| Comprobación | Resultado |
| --- | --- |
| Suite backend | 252 casos: 250 aprobados y 2 SQL optativos omitidos; cero fallos/errores |
| Regresiones por rol en MariaDB QA | 84 aprobadas, cero fallos/errores |
| Autenticación HTTP en copia restaurada | Seis roles, renovación y revocación correctas |
| Construcción JAR | Correcta, versión 1.0.0-rc.1 |
| Suite frontend | 59 suites, 212 pruebas aprobadas |
| Construcción frontend | Correcta, versión 1.0.0-rc.1 |
| Restauración posterior | 61 tablas / 1.876 filas y esquema V27 |
| Iniciador de operación | Tres configuraciones incompletas o inseguras rechazadas; arranque simulado comprueba propiedades productivas forzadas, sin conexión a base; sintaxis shell comprobada |
| Paquete entregable | Huellas por archivo y ZIP comprobados, sin SQL ni conexiones privadas |

No se repitieron pruebas de carga ni un recorrido humano en navegador sobre la base real. Las comprobaciones de navegador de la [reorganización anterior](reorganizacion-aplicada.md) conservan su alcance y fecha; no se suman a una aceptación de usuarios. Persisten los avisos ya documentados de Browserslist y React `act` en pruebas aprobadas.

[Evidencias agregadas](../../evidencias/cierre-version1-2026-11-11/resultados.json). [Índice de informes](../README.md).

La corrección posterior de los valores predeterminados de driver y dialecto para MariaDB y su paquete sustituto están registrados en [corrección del dialecto MariaDB](correccion-dialecto-mariadb.md). Las pruebas de este cierre forzaban el dialecto; la regresión posterior comprueba los valores de ambos perfiles sin sobrescribirlo.
