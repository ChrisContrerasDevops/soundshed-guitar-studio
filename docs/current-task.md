# Tarea actual — Fase 2: herramientas de práctica Score & Tab

**Estado al 2026-11-21:** velocidad 50–150 %, loop A–B y Mute/Solo implementados.
Validación UI: 178 archivos / 1.497 pruebas. Build y comprobaciones WebKit finales
se registran en [validación](guitar-studio/validation.md). Aceptación completa sigue
parcial por hardware y matriz manual conservada.
**HEAD de entrada:** `cb8571a4a6f436171d77cfff856fd39019fd53d1`, árbol limpio;
el usuario incorporó el incremento de volumen/panel. Sin commits/push.
**Base upstream:** `a9f4fec1123d51218e090decaceec44c455740b5`.

## Resultado

Una AlphaTabApi 1.9.0 conserva parser, renderer, cursor y AlphaSynth. Practice tools
contiene velocidad por pasos de 5 y Reset, A/B inclusivo por compases, Enable/Disable
loop/Clear, pistas Mute y Solo exclusivo. Solo restaura Mute manual al salir;
canales compartidos se controlan juntos y están señalados. Cambiar pista visual
no modifica mezcla. Stop con loop vuelve a A. Cambiar canción reinicia herramientas;
reintentar audio o cambiar modo conserva estado sin autoplay.

Se mantienen volumen/Mute general persistidos, Play/Pause/Stop/seek, zoom, panel
redimensionable y Maximize/Restore. El desplegable Practice tools empieza cerrado
para conservar espacio de lectura. Sin cambios DSP, presets, backing tracks, bridge,
dependencias ni configuraciones globales.

[Especificación](guitar-studio/product.md), [aceptación](guitar-studio/acceptance.md),
[arquitectura](guitar-studio/architecture.md) y [pruebas](guitar-studio/testing.md)
distinguen implementación de evidencia. StartupPresetDeferralTests sigue heredado;
la repetición selectiva core se registra sin ocultar ese fallo.

## Siguiente comprobación concreta

En Standalone: abrir ejercicio Guitar/Bass, desplegar Practice tools, escuchar
50/100/150 % (misma afinación), loop A=2/B=2, Pause/Stop/Reset/Disable y Solo/Mute.
Confirmar con guitarra/interfaz NAM+IR+FX que silenciar guitarra MIDI deja bajos y
otros instrumentos mientras continúa la guitarra real. Registrar dispositivos,
frecuencias/buffers, cortes, latencia y carga según la estrategia existente.
El usuario no disponía de hardware en la última confirmación; no sustituirlo con
PCM sintetizado ni pruebas offline. La escucha confirmada en el incremento original
AlphaSynth no certifica estos controles nuevos.

Se conservan pendientes de Fase 1 y usabilidad: matriz diálogo/arrastre por formato,
recall con original movido, arranque frío sin red, memoria/CPU, archivos grandes y
preferencias de volumen/Mute tras reinicio real. La causa de la ventana negra
histórica no se aisló. Continuidad de guitarra, A/B Release y perf siguen pendientes.

Antes de distribuir: procedencia completa de muestras SONiVOX (licencia declarada
Apache-2.0), marca/servicios y obligaciones del artefacto; ver integración. No ampliar
a edición, grabación o sincronización nueva ni reparar deuda ajena. No realizar
commits/push ni cerrar criterios manuales por inferencia.
