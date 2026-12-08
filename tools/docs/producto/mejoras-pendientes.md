<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          mejoras-pendientes.md
  @fecha         2026-11-09 11:08:16
  @nota          Documenta Pendientes y evolución del SGP.
-->

# Pendientes y evolución del SGP

> **Control documental:** DOC-E1477FFD · Guía funcional · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

Este documento delimita lo que falta para la entrega y las ampliaciones opcionales. Los cambios implementados se explican en sus guías; los resultados de pruebas permanecen en el archivo fechado.

## Cierre de la candidata

La versión de referencia es `1.0.0-rc.1`. La base local fue actualizada a V27 después de respaldo, restauración y ensayo. La configuración predeterminada de MariaDB y los mensajes de error recibieron correcciones posteriores documentadas. Consulte el [estado de calidad](../calidad/README.md) para no confundir ejecuciones diferentes.

| Pendiente | Responsable | Criterio de cierre |
| --- | --- | --- |
| Aceptación por roles | Dirección, tutorías, administración y estudiante participante | Completar el [acta de aceptación](../calidad/aceptacion-version1.md) con resultados reales |
| Instalación definitiva | Responsable de operación | Configurar conexión privada, secreto JWT persistente, dominio, HTTPS, proxy y servicio según el destino |
| Política de recuperación | Responsable de operación | Definir periodicidad, retención y copia protegida fuera del equipo; repetir restauración según la política |
| Decisión de versión final | Responsables del proyecto | Resolver las incidencias de aceptación y aprobar la promoción a `1.0.0` |

Los procedimientos y la comprobación local no sustituyen estas decisiones institucionales. Al instalar en otra base, se deben volver a verificar su historial y respaldo; la validación local no certifica otros entornos.

## Ampliaciones opcionales

- Correo externo para complementar los avisos internos.
- Asignación administrativa por lotes e integración con matrícula universitaria.
- Delegaciones temporales de tutoría y rúbricas configurables.
- Firma electrónica si la institución la requiere.
- Ajustes de interfaz surgidos de la aceptación con usuarios.

Estas ampliaciones no forman parte del cierre técnico ya trabajado. Las pruebas de carga y monitorización se dimensionarán según el volumen y condiciones de la instalación.

[Producto](README.md). [Operación](../operacion/README.md). [Archivo de informes](../archivo/informes/README.md).
