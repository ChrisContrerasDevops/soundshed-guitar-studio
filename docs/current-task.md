# Tarea actual — Exportar PDF en Score & Tab

**Estado al 2026-11-25:** opción Export PDF implementada en macOS. UI 179 archivos /
1.501 pruebas aprobados; preparación WebKit durante reproducción y PDF A4 real de
una/tres páginas comprobados. [Validación](guitar-studio/validation.md) conserva
comandos, resultados y límites. El trabajo empezó el 21; se mantiene ese nombre de
caché. HEAD observado al cierre: `52e836c4788782da21042a35b4af5da9da9c8f09`.
Sin commits/push, cambios DSP, nuevos paquetes o configuraciones globales.

## Resultado

Export PDF guarda toda la canción de la pista y vista seleccionadas (Tab, Notation
o Notation + Tab), con escala de impresión estable y no el zoom de pantalla.
Un renderer temporal alphaTab sin audio/lazy genera SVG completos y fuente embebida;
se destruye al terminar. El helper del editor usa NSSavePanel y WKWebView/AppKit
para paginar y guardar A4. El destino lo elige el usuario; no viene de JavaScript.
Se muestran preparación, éxito, cancelación y error. Otras plataformas indican
que PDF está disponible en la aplicación macOS. El transporte y mezcla no cambian.

Se conserva el rediseño confirmado por el usuario: borde naranja, toolbar unificada,
Practice Tools/Track Mixer, papel ancho, panel inferior y Maximize/Restore. Siguen
velocidad, loop y Mute/Solo, volumen general, navegación y zoom anteriores.

## Siguiente comprobación concreta

En la build arm64 abierta: SCORE → abrir canción → seleccionar pista/vista →
Export PDF → elegir destino → abrir PDF. Verificar también cancelar y sobrescribir
un PDF de prueba propio con confirmación del sistema. El harness nativo ejercita
el helper real y simula solo la elección del destino. El usuario confirmó el
2026-11-25 que el diálogo abre, guarda y el PDF se ve bien. Queda comprobar overwrite
visible con un PDF de prueba y destinos especiales.

Se conservan los pendientes anteriores: guitarra/interfaz NAM+IR+FX durante uso de
partitura/exportación, frecuencias/buffers, CPU/latencia, archivos grandes, matriz
manual de importación/recall, arranque sin red y preferencias tras reinicio. No había
hardware disponible en la última confirmación. StartupPresetDeferralTests sigue
heredado. La causa histórica de la ventana negra no se aisló.

Antes de distribuir revisar procedencia de SONiVOX, marca/servicios y obligaciones
correspondientes. No añadir edición, grabación o sincronización nueva ni corregir
deuda ajena sin encargo. No realizar commits/push ni cerrar criterios manuales por
inferencia. Arquitectura y criterios están enlazados desde el índice SDD.
