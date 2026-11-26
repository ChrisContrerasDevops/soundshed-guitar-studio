# Tarea actual — Pestaña PRACTICE y corrección de layout

**Estado al 2026-11-25: implementado y validado automáticamente.** El usuario
reabrió la aceptación visual del mástil con una captura de papel superpuesto y
navegación incómoda. Se especificó WS-01…05 antes del cambio; base HEAD
`c7bea13afcc2dcb4dd311bfba6ef7b1dda2e5f57`, conservando el trabajo previo sin commit.

## Resultado

PRACTICE junto a SCORE ocupa el área bajo navegación, sin presets/I/O, cadena ni
footer. Mueve la misma sección y AlphaTabApi; no recarga canción ni modifica DSP,
JUCE, presets o transportes. Mantiene reloj y reproducción al cambiar vistas. PLAY
restaura controles del amplificador; SCORE conserva su dock y distribución previa.
Las herramientas/mezclador son plegables, cerradas solo al primer acceso. Partitura
con scroll propio, mástil con fila/altura independiente; viewport y stage ya no se
superponen. El dock usa tamaño intrínseco y la sección elimina filtro transparente
heredado para no perder el render diferido. El mástil conserva el tick notificado
ante callbacks de cursor tardíos tras seek/wrap. No hay nuevas dependencias.

## Evidencia

UI **181 archivos / 1.511 pruebas aprobados** con
`VITEST_MAX_WORKERS=4 npm --prefix core/ui run verify`; límite local al proceso para
resolver ocho timeouts de arranque de workers en una corrida sin límite. No se
omitieron tests. WKWebView **800 y 1200** aprobados: navegación productiva, mismo
surface/reloj durante reproducción, shell restaurado, scroll sin mover toolbar o
mástil, geometría sin superposición y herramientas abiertas/cerradas. Se conservan
GP3–8, 20 ciclos, velocidad, dos wraps A–B silenciados, mezcla/volumen y PDF durante
reproducción. Capturas inspeccionadas y logs en
[validación](guitar-studio/validation.md). Revisión de arquitectura sin bloqueantes.

Build **Release ARM64 aprobado**, seis recursos del bundle comparados con la UI.
App exacta del repositorio reabierta, PID **14278**, con registro en
`.cache/practice-workspace-2026-11-25/standalone-launch.log`. Sin commits/push,
instalaciones ni modificaciones de configuración global.

## Siguiente comprobación concreta

En la build abierta, pulsar **PRACTICE** a la derecha de SCORE y abrir una canción
propia. Confirmar lectura/scroll y mástil separados; volver a SCORE/PLAY para ver
amplificador, sin perder canción ni reproducción. La confirmación visual del usuario
de esta distribución está pendiente; el harness usa WebKit/AlphaSynth reales con
bridge y franjas shell simulados. Verificar también recall después de reiniciar.

Se conservan los pendientes MVP/hardware de [aceptación](guitar-studio/acceptance.md):
guitarra/interfaz NAM+IR+FX, frecuencias/buffers, CPU/latencia, archivos grandes,
importación/recall y arranque sin red. StartupPresetDeferralTests sigue heredado;
core selectivo anterior de hoy 2/3. No se repitió A/B ni se cambió el motor para
resolverlo. PDF guardado ya confirmado; overwrite/destinos especiales pendientes.
Revisión SONiVOX/marca/licencias antes de distribuir. No cerrar criterios manuales
por inferencia ni añadir edición/grabación u otras funciones sin encargo.
