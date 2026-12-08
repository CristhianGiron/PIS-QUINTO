<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          mensajes-error.md
  @fecha         2026-11-11 11:33:06
  @nota          Documenta Mensajes de error comprensibles.
-->

# Mensajes de error comprensibles

> **Control documental:** DOC-860D87C7 · Guía funcional · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

Los errores conservan la presentación existente de las alertas. Su texto explica el problema y el siguiente paso sin mostrar consultas SQL, excepciones Java, trazas o páginas HTML del servidor.

## Comportamiento

- Un error inesperado del servidor muestra una explicación breve y recomienda reintentar o consultar a administración. En el cambio de contraseña, el mensaje identifica esa acción.
- Un fallo de conexión recomienda comprobar la conexión y volver a intentarlo.
- Las respuestas de servicio no disponible, archivo demasiado grande y exceso de intentos ofrecen una indicación específica cuando no hay un mensaje de negocio útil.
- Los mensajes de validación comprensibles, como «La contraseña actual es incorrecta», y los errores de campo se conservan.
- Las cancelaciones de peticiones mantienen `AbortError`; no se confunden con fallos de conexión.
- El cliente HTTP aplica esta política a formularios, consultas, descargas y renovación de sesión. No cambia los permisos, estados HTTP ni la recuperación de sesión.

Ejemplo para el fallo SQL reportado al cambiar contraseña:

> No pudimos cambiar tu contraseña en este momento. Inténtalo de nuevo en unos momentos. Si el problema continúa, comunícalo a administración.

El backend conserva el detalle de las excepciones inesperadas en su registro para diagnóstico y devuelve una respuesta genérica. El frontend añade protección ante respuestas técnicas de versiones anteriores o de un proxy. Los datos introducidos en el formulario no se borran por mostrar este error.

No se garantiza que un problema de conexión signifique que una escritura no se realizó: por eso no se afirma que ningún dato haya cambiado. El usuario debe revisar el resultado antes de repetir una operación cuando corresponda.

[Flujos y permisos](README.md). [Cliente HTTP](../../../PC01_FrontEnd/src/api/client.js).

Validación del 11 de noviembre de 2026: 220 pruebas frontend en 60 suites, 2 pruebas del contrato de errores del backend y compilación de producción correctas. La prueba de cambio obligatorio de contraseña verifica una alerta comprensible y conserva los valores introducidos. [Evidencias](../archivo/evidencias/mensajes-error-2026-11-11/resultados.json).
