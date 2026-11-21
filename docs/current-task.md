# Tarea actual — Fase 2: volumen y distribución Score & Tab

**Estado al 2026-11-21:** incremento de usabilidad implementado: volumen/Mute MIDI
persistentes y panel redimensionable/maximizable. Build arm64 y 1.488 pruebas UI
aprobados; arrastre, distribución y PCM/Mute comprobados en WKWebView. Validación
manual de controles/persistencia y continuidad con hardware pendientes.
**HEAD de entrada:** `530677ba635fb7d0ada7d5d7d92a8305a718269b`, árbol limpio.
Sin commits/push; la fase AlphaSynth previa fue incorporada por el usuario.
**Base upstream:** `a9f4fec1123d51218e090decaceec44c455740b5`.

## Resultado

Una AlphaTabApi 1.9.0 sirve al visor y a AlphaSynth. Hay Play, Pause, Stop, búsqueda,
cursor, carga SoundFont local, error recuperable y limpieza al cerrar/reemplazar.
Playback diferencia Guitar Pro de Follow reference; no se altera el transporte
heredado ni el motor DSP. La guitarra mantiene JUCE; la partitura usa la salida
predeterminada macOS. Sin nuevas dependencias ni cambios globales.

Build Release arm64, 1.482 tests UI y pruebas WKWebView a 1200/800 px aprobados.
CTest completo: 184/187; los dos timeouts nuevos pasan aislados (2/2), permanece
StartupPresetDeferralTests heredado. No ocultar el resultado de la primera ejecución.
La confirmación manual fue: «Se escucha y funcionan los controles y el cursor».

[Validación](guitar-studio/validation.md) conserva comandos, reportes, incidencias y
límites; [aceptación](guitar-studio/acceptance.md) asigna la evidencia a cada criterio.
[ADR 0003](adr/0003-alphasynth-score-playback.md) documenta la decisión arquitectónica.

## Usabilidad añadida

Volumen inicial 40 % (0–100) y Mute/Unmute afectan solo ScorePlayer/AlphaSynth.
App settings existentes conservan nivel y silencio, incluidos nuevos players.
Separador horizontal por puntero/teclado, mínimos Score 320 / amplificador 360 px,
Maximize/Restore y ancho conservado en sesión; a <=1000 px sigue apilado.
ResizeObserver existente de alphaTab recalcula el visor sin sustituir la API.

Los resultados anteriores de 1.482 tests/CTest pertenecen a la entrada AlphaSynth.
Este incremento pasa 1.488 tests, core selectivo 2/3 con Startup heredado y WK a
1200/800 px. No hubo una nueva suite core completa ni A/B; ver validación.

## Siguiente acción concreta

Confirmar controles nuevos en Standalone y volumen/Mute tras reiniciar. Después,
completar GP-AUDIO-04/07 y MVP-03/08 cuando haya guitarra/interfaz: preset NAM+IR+FX,
misma entrada y ajustes que la base, partitura reproduciendo mientras se cambia
pista/zoom y se ajustan efectos. Registrar dispositivos macOS/JUCE, frecuencias,
buffers, cortes, latencia y carga según [pruebas](guitar-studio/testing.md).
El usuario no disponía de hardware en su última comprobación; no sustituirlo con
señal sintetizada, tests offline o ausencia de cambios de fuente.

Se conservan los pendientes de Fase 1: matriz de diálogo/arrastre por generación,
controles manuales, recall con original movido, arranque sin red, memoria/CPU y
archivos grandes. La ventana negra histórica no reapareció en el reporte actual,
pero su causa no se aisló. Un NAM temporal ausente en preview figura en el log de
sesión; no se atribuye al visor ni se repara fuera del alcance.

Antes de distribuir, revisar procedencia de las muestras del SF2 (licencia declarada
Apache-2.0), marca/servicios y demás obligaciones; ver [integración](guitar-studio/integration.md).
No implementar Fase 3, sincronización nueva, edición, tempo/bucles avanzados ni
corregir deuda heredada sin especificación/encargo. No cerrar criterios manuales
por inferencia ni realizar commits/push.
