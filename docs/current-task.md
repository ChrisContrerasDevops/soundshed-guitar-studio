# Tarea actual — Volumen por instrumento en Track Mixer

**Estado al 2026-11-25: implementado y validado automáticamente.** Base
`cc746d8849ecf11851ebda0bb1d5a762421fe029`; MIX-01…05 precedieron al código.
Árbol limpio al inicio, sin commits/push. No DSP/JUCE/backing ni paquetes nuevos.

## Resultado

Cada instrumento en SCORE/PRACTICE tiene Volume 0–100 % con porcentaje, nombre
accesible y teclado, junto a Mute/Solo. El fader no se reconstruye durante input.
Se conservan los niveles GP al abrir; solo se mandan overrides tras editar, mediante
changeTrackVolume de alphaTab 1.9.0. General/guitarra/backing quedan intactos. Cero
no detiene reloj/cursor/mástil. Mute/Solo, pestañas, selección visual, modo/retry y
player recreado conservan los niveles durante la canción; nueva carga recupera GP.
Los canales compartidos se vinculan y se indica en la tarjeta; sin remapping nuevo.

## Evidencia

UI **182 archivos / 1.516 tests aprobados**, build Standalone **Release arm64**,
WebKit **800/1200** con arrastre nativo y matriz PCM de niveles independientes.
Cero en ambas silencia; guitarra 50/bajo 0 y guitarra 0/bajo 70 recuperan señal.
Master queda 40; recuperación del player retiene bajo cero y subirlo devuelve sonido.
Regresión previa, mástil, loops, PDF y navegación pasan. Captura del mixer con
sliders revisada. [Validación](guitar-studio/validation.md) conserva comandos/logs.

App del repositorio abierta, PID **15926**. Siguiente comprobación manual:
PRACTICE → Practice Tools & Track Mixer → mover Volume de cada instrumento durante
Play, comparar con Mute/Solo y volumen general. Queda pendiente la confirmación
manual de esos faders en Standalone; el harness usa bridge simulado, WebKit real.

Se conservan pendientes MVP/hardware de guitarra/interfaz NAM+IR+FX, CPU/latencia,
archivos grandes, arranque sin red/recall y preferencias al reiniciar; PDF overwrite,
SONiVOX/marca/licencias antes de distribuir. StartupPresetDeferralTests sigue
heredado y registrado; no se repitió CTest ni A/B para cambios solo UI/MIDI. No cerrar
aceptación manual por inferencia ni añadir funciones fuera del encargo.
