# Tarea actual — rediseño Score & Tab según referencia correcta

**Estado al 2026-11-21:** rediseño implementado; UI 178 archivos / 1.497 tests y
regresión WebKit aprobados. Evidencia en [validación](guitar-studio/validation.md).
Referencia confirmada por el usuario: «Interfaz de práctica Guitar con partitura
ampliada.png». Las imágenes anteriores eran capturas del aspecto actual, no el
mockup deseado; el ajuste de distribución inicial fue insuficiente.

Tarjeta con borde/acento naranja, toolbar de archivo/pista/notación/transporte/MIDI,
sliders temáticos, Practice Tools y Track Mixer en paralelo, pistas con estados
Mute/Solo, papel blanco debajo. Disposición de una columna a menor ancho. Mantener
apertura ampliada, Restore/Hide, altura de sesión y teclado. Las opciones heredadas
siguen en Playback source; navegación/zoom siguen accesibles. Sin nuevas dependencias.

HEAD al iniciar rediseño `53e7b481926a02ba722b1a9e762dcda044ea3705`; se conservan
cambios locales anteriores sin modificar el índice ni realizar commits/push.

## Resultado

Una AlphaTabApi 1.9.0 conserva parser, renderer, cursor y AlphaSynth. Practice tools
contiene velocidad por pasos de 5 y Reset, A/B inclusivo por compases, Enable/Disable
loop/Clear, pistas Mute y Solo exclusivo. Solo restaura Mute manual al salir;
canales compartidos se controlan juntos y están señalados. Cambiar pista visual
no modifica mezcla. Stop con loop vuelve a A. Cambiar canción reinicia herramientas;
reintentar audio o cambiar modo conserva estado sin autoplay.

Se mantienen volumen/Mute general persistidos, Play/Pause/Stop/seek, zoom, panel
redimensionable y Maximize/Restore. Las tarjetas Practice Tools y Track Mixer aparecen desplegadas. Sin cambios DSP, presets, backing tracks, bridge,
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
