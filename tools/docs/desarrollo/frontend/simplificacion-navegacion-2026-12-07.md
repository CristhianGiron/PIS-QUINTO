# Simplificación de navegación y limpieza de interfaz

> **Control documental:** DOC-3C251D11 · Guía técnica · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

## Comportamiento resultante

Las prácticas de estudiantes y las asignaciones de tutoría institucional se presentan como filas compactas. Cada fila conserva la identidad de la práctica, la institución, el grupo y su estado cuando corresponde. El paralelo y ciclo comunes aparecen en la cabecera; las portadas se conservan en los paralelos.

La búsqueda sin resultados conserva el paralelo seleccionado. Limpiar la búsqueda, cambiar entre actuales e historial, abrir una práctica y regresar mantiene el contexto del listado. Un paralelo fuera de las asignaciones autorizadas presenta un aviso explícito.

El listado muestra una orientación por práctica con la misma lógica de «Tu siguiente paso» del expediente. Consulta cada fuente documental autorizada una vez por actualización, con paginación, y distribuye sus registros por asignación. Una fuente fallida se indica como información pendiente de consultar. No se interpreta como ausencia de pendientes.

Los catálogos de más de seis opciones usan un solo selector con búsqueda. Los pequeños conservan el selector nativo. Se mantienen las etiquetas accesibles, validación, selección por teclado y cierre del desplegable antes de cerrar la ventana. Escribir no modifica la selección hasta elegir una opción. Los campos dependientes deshabilitados no añaden el aviso redundante de catálogo vacío.

Los avisos institucionales se reservan para las pantallas de inicio. La administración de imágenes permite consultar todas las ubicaciones existentes; ya no ofrece crear imágenes en una ubicación sin representación en la interfaz.

## Limpieza comprobada

- Se retiraron estilos antiguos de pestañas, decoraciones sin uso, reglas de botones sustituidos y clases de tarjetas retiradas.
- Las insignias comparten cinco tonos semánticos; se eliminaron recetas de color duplicadas.
- Se quitaron cuatro cabeceras de código duplicadas y envoltorios de campos que no añadían comportamiento.
- Los verificadores de navegador activos utilizan los nuevos selectores de filas e iconos.
- La revisión de dependencias desde la entrada de React no encontró módulos completos de aplicación desconectados. Se conservaron los módulos utilizados, datos, imágenes, documentación y evidencia de calidad.

## Validación

- 273 pruebas de interfaz en 67 suites: correctas. Después del último ajuste del contexto, las 14 pruebas de la página de prácticas también pasaron.
- Compilación de producción y análisis de fuentes de aplicación: correctos.
- 12 comprobaciones específicas de navegador: filas de estudiante y tutores, portadas, filtros sin coincidencias, regreso al paralelo, móvil y selector táctil/teclado dentro de una ventana.
- 42 comprobaciones generales: administración con API simulada, acceso público y cinco roles de demostración, temas claro/oscuro, paletas y tamaños móviles.
- Cero errores de navegador y cero escrituras de negocio en esas ejecuciones. Se cerraron las ocho sesiones de demostración utilizadas.
- 68 contratos estáticos y revisión documental de 115 Markdown, 924 enlaces locales y 202 rutas API: sin errores.

Evidencias de navegador: `docs/calidad/ejecuciones/simplificacion-2026-12-07/resultado.json` y `docs/calidad/ejecuciones/simplificacion-general-2026-12-07/resultado.json`. Son comprobaciones sobre Chrome con emulación móvil; no sustituyen una prueba en un teléfono físico.

La comprobación de navegador usa sesiones de demostración de solo lectura y un catálogo simulado para probar listas largas sin modificar los registros de negocio.

Herramienta reproducible: `PIS-QUINTO/tools/qa/browser-simplified-workspace.cjs`, con `SGP_VISUAL_QA_OUTPUT` apuntando a un directorio de evidencias.

[Guía de componentes de experiencia](componentes-experiencia.md) · [Sistema visual](../../producto/sistema-visual.md)
