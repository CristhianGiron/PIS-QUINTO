<!--
  @institucion   Universidad Nacional de Loja
  @carrera       Pedagogía de las Ciencias Experimentales - Informática
  @asignatura    Programación Web
  @docente       Johnny H. Sánchez L.
  @proyecto      Sistema de Gestión de Prácticas (SGP)
  @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
  @file          apariencia-y-cuenta.md
  @fecha         2026-11-09 11:08:16
  @nota          Documenta Cuenta y apariencia.
-->

# Cuenta y apariencia

> **Control documental:** DOC-6002C998 · Guía funcional · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

El avatar de la barra superior abre **Cuenta y preferencias**, tanto en escritorio como en móvil. El panel organiza el nombre, correo y roles de la cuenta, el acceso a **Mi perfil**, las preferencias de apariencia y, al final, **Cerrar sesión**. La navegación móvil ofrece también **Cuenta y apariencia**.

## Modo de pantalla y paleta

Son decisiones independientes:

- **Claro** y **Oscuro** mantienen la elección aunque cambie el dispositivo.
- **Sistema** sigue la preferencia clara u oscura del dispositivo. Es el valor inicial cuando no hay una elección guardada.
- Las paletas **Azul académico**, **Grafito** y **Verde pizarra** muestran una vista previa y funcionan con cualquiera de los modos. Cada una cambia el fondo general, las superficies, los bordes, las cabeceras de tablas y la navegación lateral, además de los acentos. Azul académico utiliza tonos azulados; Grafito, grises ligeramente violáceos; Verde pizarra, verdes naturales. Los estados de error, advertencia y éxito conservan su significado.

Los cambios se aplican al instante, se guardan en el navegador y se sincronizan entre controles y pestañas. Se conservan las elecciones previas válidas. Si el navegador impide guardar, la selección continúa durante la sesión y el panel informa de ello.

## Idioma de la interfaz

El selector de idioma ofrece español, inglés, francés y kichwa. La elección se guarda en el navegador y se aplica a los títulos y explicaciones de las tarjetas, los encabezados de sección, las etiquetas, los botones y las instrucciones de los flujos según el rol. Los resúmenes numéricos conservan sus cantidades al traducirse.

Los textos de los registros se conservan en su idioma original: nombres, descripciones de evidencias, documentos, actividades, preguntas, opciones, respuestas, interpretaciones y observaciones. Esto también se cumple cuando un texto registrado coincide exactamente con una etiqueta de la interfaz. Las traducciones son locales y no modifican datos de la API ni envían contenido a servicios externos.

Los catálogos de interfaz se mantienen en `PC01_FrontEnd/src/i18n/`. Los valores de registros se delimitan con `UserContent` o `translate="no"`; las tarjetas y cabeceras con títulos procedentes de registros usan `contentTitle`. Las marcas de la estructura principal que deshabilitan la traducción externa del navegador no deshabilitan el selector propio del SGP. El observador omite sus propias escrituras y conserva las actualizaciones posteriores de React.

La regresión `tools/qa/browser-card-translations.cjs` comprueba la aplicación compilada con respuestas API simuladas, sesiones de administrador y estudiante, tres idiomas de destino y vistas de escritorio y móvil. Las pruebas de componentes comprueban además el regreso a español y la conservación de contenido coincidente.

## Interacción y accesibilidad

El panel permite navegación con teclado: Tab permanece dentro, Escape cierra y devuelve el foco al botón de apertura. Pulsar fuera también cierra. El contenido central puede desplazarse sin perder el cierre ni la acción de sesión. Las opciones de modo y paleta utilizan grupos de botones de radio nativos.

Los ajustes de accesibilidad se conservan al cambiar la apariencia. Cuando un ajuste de contraste o de color está activo, el panel explica que modifica los colores mostrados. Las herramientas de accesibilidad pueden abrirse sobre este panel y cerrarse sin cerrar la cuenta.

[Resultados de QA](../archivo/informes/2026-11-06/cuenta-apariencia.md).

[Volver a producto](README.md).
