# Tarea actual — Diseño del mástil virtual

**2026-11-26: implementado y validado automáticamente.** Base
`91f27abe73cac33cc001041e5cb85ac3c6cc9648`, árbol limpio al inicio. Especificación
FB-VIS-01…05 anterior al código. Sin commits/push ni dependencias nuevas.

## Resultado

Estilos Realistic/Schematic con preferencias persistidas. Madera oscura/veta vectorial,
metal, cejuela, cuerdas variables/entorchadas e inlays; alternativa plana de alto
contraste. Afinación/octava y trastes estructurales siempre legibles; selector de
marcadores traste, CDE, Do/Re/Mi o puntos (fallback a preferencias anteriores).
Círculos iluminados y halo de entrada 140 ms con reduced-motion; sin pulsación,
filtros o timers. Geometría SVG y notas sostenidas reutilizadas. Mínimo dependiente
de cuerdas y radio adaptativo evitan solapamientos; mantiene plegado/resize y devuelve
foco al toggle al ocultar. No se cambian Sync, modelo alphaTab, AlphaSynth, DSP,
JUCE, backing ni presets/mezcla.

## Evidencia

UI **182 archivos / 1.520 tests** y build Release **ARM64** aprobados. WK **800 y
1200**: estilos/capturas, acorde de 7 cuerdas/capo y bajo, mínimo/máximo, drag y
teclado/foco; regla de movimiento reducido válida. Regresión de audio/cursores,
50/150 %, dos wraps A–B silenciados, mezcla, PDF y navegación aprobadas. Revisión
especializada sin bloqueantes; [validación](guitar-studio/validation.md) registra
comandos, corridas y límites. Cuatro assets verificados en el bundle.

App del repositorio reabierta, PID **19494**. Próximo recorrido manual: PRACTICE →
Fretboard → Style Realistic/Schematic y Markers; abrir canción propia, probar acorde,
pista/bajo, plegado y resize. Falta confirmación visual nativa del usuario y de
preferencias al reiniciar; los snapshots provienen del harness WebKit real con
bridge simulado. No se cambió la preferencia global de movimiento reducido del Mac
(actualmente desactivada); comprobarla activada es manual.

Se mantienen pendientes MVP/hardware NAM+IR+FX, repertorio amplio/CPU/latencia,
recall/arranque sin red, PDF overwrite/destinos y licencias/marca/SONiVOX antes de
distribuir. StartupPresetDeferralTests sigue heredado; no CTest/A-B nuevo para este
cambio visual. Espaciado uniforme, digitación por beat sin bends/slides/let-ring
continuos; 8 cuerdas sintéticas en unitarios, GP 7 cuerdas/bajo reales en WK.
