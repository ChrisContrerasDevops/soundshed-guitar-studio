# ADR 0003 — Reproducción local con AlphaSynth

- Fecha: 2026-11-20
- Estado: implementado; AudioWorklet/PCM comprobados en WKWebView y escucha
  confirmada por el usuario en Standalone el 2026-11-21. Continuidad con guitarra
  y aceptación completa pendientes de hardware.
- Amplía ADR 0002: la exclusión de síntesis correspondía a Fase 1.

## Decisión

Reutilizar AlphaTabApi 1.9.0 con PlayerMode.EnabledSynthesizer para notas y conservar
EnabledExternalMedia para referencias existentes. Seleccionar explícitamente el
modo evita reproducir backing tracks embebidos de Guitar Pro por accidente.
Mantener un solo renderizador; cambiar el reproductor con las APIs de alphaTab.

Empaquetar SONiVOX sf2, README y licencia del mismo paquete instalado; su licencia
declarada es Apache-2.0. Documentar procedencia y conservar avisos, incluida la
ambigüedad del README sobre bancos de muestras antes de una distribución pública.
No actualizar npm ni introducir motor MIDI adicional.

El sonido usa Web Audio y la salida del sistema, sin pasar por el grafo de guitarra.
El gesto de Play activa audio; cierres/reemplazos destruyen el reproductor. Medir
AudioWorklet bajo juce://; aceptar el fallback integrado cuando el contexto no
permita worklets y dejar explícitas sus limitaciones de rendimiento.

## Consecuencias

Controles y tiempo del visor son independientes del backing track. La selección de
salida del host JUCE no redirige automáticamente Web Audio. La continuidad con
hardware, carga de UI y consumo se valida aparte; no modificar DSP para ocultar
fallos o para mezclar las dos salidas. Los criterios son GP-AUDIO-01…07 en
[aceptación](../guitar-studio/acceptance.md).


## Evidencia

Se observaron clic confiable, AudioContext en ejecución y salida AudioWorklet bajo
`juce://juce.backend`. Play/Pause/Stop, búsqueda, cursor, cierre durante reproducción
y recuperación de SoundFont están ejercitados; el fallback no se probó en este Mac.
Resultados, alcance del host aislado y limitaciones en
[validación](../guitar-studio/validation.md). El SoundFont conserva su licencia
declarada y la revisión de procedencia pendiente antes de publicar.
