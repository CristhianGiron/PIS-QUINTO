# Sistema visual y comportamiento de los controles

> **Control documental:** DOC-AD35417F · Guía funcional · Vigente · Referencia: 1.0.0-rc.1 · Revisión documental: 2026-12-08

La interfaz comparte una presentación institucional compacta. Los cambios del 7 de diciembre de 2026 consolidan los componentes comunes y corrigen variantes que se habían acumulado entre módulos. Se conservan la identidad institucional, las portadas, las funciones y los permisos por rol.

## Escala común

La geometría se define en [design-tokens.css](../../../PC01_FrontEnd/src/styles/design-tokens.css) y se aplica mediante los componentes y [academic.css](../../../PC01_FrontEnd/src/styles/academic.css). Las paletas conservan sus colores de superficie y navegación, mientras los estados mantienen su significado.

| Elemento | Criterio compartido |
| --- | --- |
| Campos y acciones normales | Altura mínima de 44 px; radio de 10 px. |
| Botones de icono | 36 px con puntero preciso y 44 px con entrada táctil; nombre accesible y foco visible. |
| Iconos de apoyo | Contenedor compacto de 32 px y símbolo de la familia Lucide; sin aros gruesos ni capas decorativas. |
| Superficies | Radio de 14 px y elevación suave. Las tarjetas informativas no muestran resaltado de acción al pasar el cursor. |
| Menús y paneles pequeños | Radio de 12 px, borde y sombra compartidos. |
| Diálogos | Radio de 16 px, cabecera y cierre comunes, contenido desplazable y pie distinguible. |
| Movimiento | Transiciones breves; se respeta la preferencia de movimiento reducido. |

Las dimensiones son una escala común, no una obligación de convertir avatares, gráficos, fotografías y pasos de un asistente en controles idénticos. Cada elemento conserva una forma acorde con su función.

## Componentes que deben reutilizarse

- [ActionBar](../../../PC01_FrontEnd/src/components/ui/ActionBar.jsx): acciones principales, secundarias, de cierre y destructivas; mantiene carga, bloqueo y explicación de acciones deshabilitadas.
- [IconButton](../../../PC01_FrontEnd/src/components/ui/IconButton.jsx): controles que solo muestran un símbolo, con etiqueta accesible, título, referencia para foco y estado de carga.
- [FormControls](../../../PC01_FrontEnd/src/components/ui/FormControls.jsx): entradas, contraseñas, selectores y áreas de texto. `EntitySelect` y los filtros de `DataTable` reutilizan exactamente la misma definición de campo.
- [Modal](../../../PC01_FrontEnd/src/components/ui/Modal.jsx): ventanas de formulario, ayuda y confirmación. `ConfirmDialog` reutiliza este componente, en una capa superior cuando existe otro diálogo abierto.
- [StatusBadge y Badge](../../../PC01_FrontEnd/src/components/ui/StatusBadge.jsx): estados del registro y estados de revisión. Una aprobación se muestra como éxito en ambos contextos.
- [IconTile](../../../PC01_FrontEnd/src/components/ui/IconTile.jsx): iconos de tarjetas, métricas, estados vacíos y cabeceras de confirmación.
- [ModuleTabs](../../../PC01_FrontEnd/src/components/ui/ModuleTabs.jsx): selección de apartados con estilo común y navegación de teclado. Los asistentes de varios pasos conservan sus números y su indicación de progreso.

No añadir recetas independientes de altura, borde y foco a cada selector. Los espacios especiales para iconos se expresan en el componente correspondiente: una regla global no debe anular el relleno lateral reservado para búsqueda o contraseña.

## Significado de las acciones y estados

| Significado | Tratamiento |
| --- | --- |
| Consulta, creación o guardado | Acción informativa; el peso principal o secundario indica la jerarquía. |
| Aprobación, activación o finalización | Éxito. |
| Corrección, reapertura o atención pendiente | Advertencia. |
| Eliminación, bloqueo o rechazo | Peligro. |
| Cancelación, borrador o dato auxiliar | Neutro. |

La etiqueta y el estado siguen siendo visibles: el color no sustituye el texto. La misma acción mantiene su significado al pasar de un listado a una confirmación. La intención explícita de una operación peligrosa tiene prioridad sobre la deducción del verbo.

Las revisiones documentales dejaron de usar el color de marca como sustituto de aprobación. Los gráficos conservan colores distintos para categorías, pero sus etiquetas y superficies respetan el tema activo. Las muestras del selector de apariencia representan la paleta que permiten elegir, no el color de un estado.

## Comportamiento compartido

Los diálogos mantienen el foco dentro de la ventana activa. Escape cierra solamente la capa superior; al cancelar se recupera el foco anterior y se conserva el bloqueo de desplazamiento del diálogo padre. Cancelar mediante el fondo de una confirmación no ejecuta la operación.

Los campos no editables se distinguen de los editables. Los campos con error conservan el borde de error también al recibir el foco. Los botones con carga impiden repetir la misma acción y conservan su nombre accesible.

Las tarjetas de navegación mantienen su indicador de acceso. Las métricas y los datos de perfil son informativos y no simulan ser enlaces mediante cambios de fondo al pasar el cursor.

## Validación de esta revisión

La suite de la interfaz registra **263 pruebas satisfactorias en 66 suites** y la compilación de producción finaliza correctamente. La revisión en navegador usa la compilación de producción, los tres temas de color y los modos claro y oscuro, diferenciando administración con API simulada de los recorridos con cuentas reales.

La evidencia se conserva en `docs/calidad/ejecuciones/coherencia-visual-2026-12-07/`. El ejecutor es [browser-visual-consistency.cjs](../../qa/browser-visual-consistency.cjs): verifica geometría compartida de campos, diálogos, cancelación y ausencia de desbordamiento. Bloquea escrituras de negocio y cierra las sesiones de prueba.

El lint general de todos los archivos de pruebas todavía señala 28 incumplimientos previos de reglas de Testing Library en otras pruebas. Esta comprobación se distingue de la suite funcional y de la compilación de producción; no se desactivaron esas reglas ni se corrigieron archivos ajenos a esta revisión para ocultarlas.

La revisión en navegador comprende **42 capturas y comprobaciones**: administración con API simulada en las tres paletas y ambos modos; acceso y registro públicos; y perfiles y prácticas de cinco roles con API real en escritorio y móvil. Se distinguen explícitamente las fuentes de datos en el resultado. No se envían formularios ni se confirman operaciones de negocio; las cinco sesiones reales se cierran al terminar.

La inspección de las capturas detectó además un recorte de nombre/correo en el perfil móvil. Se corrigieron el ancho mínimo de sus contenedores y el ajuste de palabras, con una comprobación adicional de contenido recortado. Los botones comunes también evitan estirarse por ocupar una celda de la cuadrícula de página; conservan el ancho completo cuando se solicita expresamente o corresponde al diseño móvil.
