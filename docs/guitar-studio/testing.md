# Estrategia de pruebas y regresión de audio

Los criterios de producto están en [aceptación](acceptance.md); este documento
define cómo verificarlos. Los resultados ejecutados están en [validación](validation.md).
Se reutilizan las herramientas existentes, sin introducir frameworks ni tests de
producto en Fase 0.

## Base de comparación

La base upstream es `a9f4fec1123d51218e090decaceec44c455740b5`. Para Fase 2,
comparar también con Fase 1 incorporada en `db9180eb24a85002f63defcd302b108cf88e1041`.
Mantener máquina, compilador, configuración, frecuencia, buffer, presets, NAM/IR,
entradas DI y semillas comparables. Registrar hashes y licencias de fixtures,
versión macOS/WebKit, interfaz/driver y modo Standalone/plugin.

No hacer checkout destructivo sobre el trabajo del usuario: el harness A/B ya usa
worktrees. Una comparación entre arquitecturas/compiladores distintos no demuestra
regresión causada por UI. Primero medir la variabilidad de la propia base.

## Capas de evidencia

| Capa | Herramientas/casos existentes | Qué prueba y qué no |
| --- | --- | --- |
| Contratos y UI | `npm run build`, `npm run verify`; Vitest/jsdom | Tipos, DOM simulado, estado y reglas; no render WebKit ni audio real |
| Importación del visor | `PracticeTabMessagesTests` y `practiceToolTab.test.ts` | Bytes, límites, hash, bindings y sync; el fixture C++ es alphaTex incluso cuando se llama `.gp5`, no decodificación GP real |
| Formatos GP | `guitarProFixtures.test.ts` y corpus con hashes | Parser alphaTab 1.9.0 real; estructura conocida GP3–8, sin certificar todas sus técnicas |
| Render WebKit | `tools/guitar-studio/wk-smoke.swift` | Módulos reales, worker, fuentes, controles y ciclos; bridge simulado, sin DSP de guitarra; modo `audio` ejercita AlphaSynth |
| Core funcional | CTest Debug: grafos, mixer, presets, NAM/IR, automatización y cambios de preset | Invariantes DSP y control; no equivale a validar el dispositivo |
| Señal offline | `tools/audio-ab/audio-ab.mjs`, Release | Comparación reproducible de efectos/cadenas; no contención del render UI |
| Coste DSP | Modo `perf` / `AudioPerf` | Tiempo de grafos; no coste total de WebView/controlador ni deadline del dispositivo |
| Host y concurrencia | Standalone arm64 real, WKWebView y captura/telemetría | Continuidad y recursos mientras se usa el visor; requiere hardware y fixtures |

Suites prioritarias del core: `SignalGraphExecutorTests`, `MultiPresetMixerTests`,
`PresetDSPLoadingTests`, `PresetManagementWorkflowTests`, `GaplessSwitchingTests`,
`SwapLatencyAlignmentTests`, `NamResamplerLatencyTests`, `AutomationNodeRealtimeTests`,
`IRCabAutomationRealtimeTests`, `IRReverbAutomationRealtimeTests`,
`MixerInstanceLockTests`, `PracticeToolCrossfadeTests` y `PracticeTabMessagesTests`.

`helpers/AudioThreadAllocations.h` detecta asignaciones en pruebas simuladas; no
demuestra ausencia de locks, I/O o incumplimientos de tiempo. Benchmarks/estrés son
optativos (`GUITARFX_TEST_BENCHMARKS`, `GUITARFX_TEST_STRESS`). Las suites extendidas
usan `GUITARFX_TEST_EXTENDED_DSP=ON`. `AudioSnapshot` y `AudioPerf` no están
registrados como tests CTest. No asumir que los targets JUCE exclusivos de Windows
están disponibles en Mac. Comandos base en [validación](validation.md).

## Comparación de señal

Después de resolver dependencias, desde la raíz:

```sh
node tools/audio-ab/audio-ab.mjs a9f4fec1123d51218e090decaceec44c455740b5 WORKTREE \
  --work-dir .cache/audio-ab --rate 48000 --block 64 --fail-on slight
node tools/audio-ab/audio-ab.mjs perf a9f4fec1123d51218e090decaceec44c455740b5 WORKTREE \
  --work-dir .cache/audio-ab --rate 48000 --block 64
```

El harness compila revisiones, descarga dependencias y puede ocupar varios GB;
no se ejecutó en Fase 0. Consultar [su documentación](../../tools/audio-ab/README.md).
Los 18 tests ligeros del analizador verifican el instrumento de comparación,
no el sonido de SoundShed.

Como comprobación adicional acotada, Fase 1 ejecutó `AudioSnapshot` de la build
Debug de Fase 0 antes de recompilar y de la candidata después:

```sh
core/build-phase0-arm64/tests/AudioSnapshot --out .cache/audio-candidate \
  --definition tools/audio-ab/snapshot.json --assets core/tests/testdata/assets \
  --di core/ui/demo/DI_Guitar_L.mp3 --rate 48000 --block 64 \
  --only chains --signals di,impulse,silence
```

Guardar cada revisión en un directorio distinto y comparar SHA256 de los WAV.
Ejecutar dos veces la candidata no reconstruye una baseline. Esta comprobación
no sustituye el harness Release, el benchmark o las mediciones de dispositivo.

Para cambios visuales, exigir igualdad o redondeo explicable en casos deterministas
y ausencia de diferencias injustificadas de nivel, espectro, cola o latencia en
los demás. Revisar el desplazamiento temporal por separado: el analizador puede
informarlo sin hacer fallar la clasificación. Rechazar NaN/Inf y cambios audibles
sin causa. Las modulaciones no deterministas se contrastan contra la variabilidad
base, no mediante una exigencia de identidad binaria universal.

Incluir bypass, NAM+IR y cadena con delay/reverb; silencio, impulso, barrido y DI
representativa. No normalizar entradas/salidas para ocultar cambios de nivel.
La cobertura del harness no incluye todos los plugins externos, WASM real,
recursos de usuario o comportamiento de hosts. En macOS el benchmark no fija
afinidad de CPU; registrar carga y condiciones térmicas.

## Continuidad mientras se usa el visor

En la misma máquina realizar una sesión base y otra candidata de al menos 10 minutos
por combinación 44.1/48 kHz × 64/128/256 muestras, con el mismo preset y señal de
entrada controlada. Alternar visor cerrado, partitura abierta y acciones de apertura,
cambio de pista/vista, desplazamiento, redimensionamiento y error de importación.
Incluir archivo representativo y uno grande dentro del límite, con derechos de uso.

Registrar cortes/xruns, silencios inesperados, latencia, CPU de audio, tiempo de
bloque p99/máximo cuando exista instrumentación, memoria y workers. El plazo es
`buffer / sampleRate` (1.33 ms a 48 kHz/64 muestras). No inferir cumplimiento del
plazo a partir de CPU promedio o escucha solamente. Si falta instrumentación,
declarar esa cobertura pendiente y especificar el método antes de añadir código.

Criterio: ningún corte, silencio o incumplimiento nuevo atribuible al visor frente
a la base; señal y latencia sin cambios injustificados. El presupuesto relativo
de CPU/memoria se fija a partir de la base medida y queda pendiente de aceptación,
sin inventar un porcentaje. Registrar problemas ya presentes y no encubrirlos.
Completar 20 ciclos de abrir/cerrar y ocultar/restaurar para detectar crecimiento
sostenido. Confirmar presets/parámetros y recuperación de proyectos anteriores.

Para render, usar referencias de contenido conocido por cada generación GP y
comparar notación, tablatura, afinación, compases/repeticiones y selección de pista.
Capturas y grabaciones, si se conservan, deben tener procedencia y uso autorizado.

## Runner WKWebView de Fase 1

Desde la raíz, después del build UI, con Xcode Command Line Tools disponibles:

```sh
mkdir -p .cache/guitar-studio-wk
xcrun swiftc -module-cache-path .cache/guitar-studio-wk/modules \
  tools/guitar-studio/wk-smoke.swift -o .cache/guitar-studio-wk/wk-smoke \
  -framework AppKit -framework WebKit
.cache/guitar-studio-wk/wk-smoke "$PWD" "$PWD/.cache/guitar-studio-wk/wide" 1200
.cache/guitar-studio-wk/wk-smoke "$PWD" "$PWD/.cache/guitar-studio-wk/narrow" 800
```

Requiere sesión gráfica. Usa un almacén WebKit efímero y captura su propia vista,
sin pedir permisos de grabación de pantalla, cambiar preferencias globales ni
instalar herramientas. Escribe `wk-report.json` y `wk-score.png`; salida 0 solo si
pasan los escenarios. `wk-smoke.mjs` monta la sección de producción y simula las
respuestas del bridge: no demuestra que el diálogo nativo abra ni que suene audio.

Complementarlo en el Standalone: abrir Score desde Play, elegir
`core/ui/tests/fixtures/guitar-studio/reading-exercise.gp`, comprobar Guitar/Bass,
tres vistas, zoom y compases; repetir por generación y con arrastre. Cancelar y
abrir un archivo inválido seguido de uno válido. Guardar/reabrir proyecto con el
original movido, comprobar recursos locales y conservar el preset. Registrar
separadamente una ventana negra o error de arranque aunque los tests aislados pasen.

## Reproducción AlphaSynth

Después de compilar el mismo runner, añadir el argumento `audio`:

```sh
.cache/guitar-studio-wk/wk-smoke "$PWD" "$PWD/.cache/guitar-studio-wk/audio" 1200 audio
.cache/guitar-studio-wk/wk-smoke "$PWD" "$PWD/.cache/guitar-studio-wk/audio-narrow" 800 audio
```

`wk-audio.mjs` observa Web Audio solo dentro del host de pruebas. Un analizador
mide PCM enviado al destino (umbral de pico > 0.0001); no captura micrófono ni
prueba que el dispositivo físico esté audible. El runner envía eventos AppKit a
su propia ventana para obtener un clic confiable y activar AudioContext. Registrar
`trustedPlay`, Worklet/ScriptProcessor, contextos, workers y recursos solicitados.
Las instrumentaciones no se empaquetan en los módulos de producción.

La matriz exige Play sin autoplay previo, progreso/cursor, Pause con posición
estable y silencio, seek pausado/en marcha, Stop a cero y silencio. Probar cambio
de modo con referencia conectada sin órdenes hacia ella, cierre durante audio,
20 aperturas/cierres y respuesta 503 de SoundFont seguida de Retry. Un fallo conserva
el reporte: distinguir ausencia de clic nativo, fallo de inicialización y PCM cero.
`scorePlayback.test.ts` cubre además aborto de petición tardía, límites de búsqueda,
timeout de carga y watchdog de progreso con temporizadores simulados.

Complementar con escucha del Standalone y la matriz de continuidad anterior:
reproducir la partitura mientras entra guitarra con NAM+IR+FX; ajustar efectos,
zoom/pista, abrir otra canción, Hide/Close y minimizar/restaurar. Registrar salida
predeterminada macOS y dispositivo JUCE por separado. Añadir ambos modos de Playback
para comprobar el transporte heredado sin introducir sincronización nueva.
No cambiar dispositivos o permisos globales automáticamente.

La prueba GP8 actual valida render de silencios; la evidencia sonora corresponde
al ejercicio original Guitar/Bass. Esto no certifica todos los instrumentos,
técnicas MIDI o archivos GP. Contar contextos cerrados no sustituye medir memoria,
CPU ni latencia sostenidas con hardware.

## Alcance de ejecución

Cambios documentales: enlaces, TOML, diff y exactitud de comandos. Cambios
de UI/bridge: build+verify, tests afectados, core cuando corresponda y aplicación
real; el MVP exige además A/B y concurrencia. No ejecutar de nuevo suites aprobadas
sin cambios/fallos que lo justifiquen.

El smoke de `tools/agent-ui-debug` usa WebView2/CDP y un `.exe`; no valida WKWebView
de macOS. En Mac usar comprobación manual documentada o automatización específica
cuando esté disponible. Si `MixerInstanceLockTests` falla bajo carga, repetirlo
aislado según advertencia upstream y registrar ambos resultados, sin esconderlo.


## Usabilidad de volumen y panel

`scorePlayback.test.ts` cubre ganancia inicial, valores persistidos inválidos,
Mute sin pausa, cambio de nivel silenciado y restauración/recreación del player.
`scoreDockLayout.test.ts` comprueba límites, pointer capture/cancelación, teclado,
maximizado, ocultación y transición responsive. Se mantienen las suites existentes.

El runner WK monta también el separador y usa eventos AppKit espaciados para
permitir pointer capture antes de mover el puntero. Verifica arrastre real en
ventana ancha y oculta el separador en estrecha; Maximize/Restore conserva ancho
y SVG. Durante reproducción cambia distribución y comprueba avance del reloj.
Mide PCM cero tras Mute, avance del tiempo y retorno de señal con Unmute, manteniendo
65 % elegido mientras está silenciado. Sigue exigiendo cero órdenes de transporte
nativo/preset; los únicos mensajes nuevos permitidos son app settings.

Validación manual: comparar nivel MIDI sin alterar guitarra/backing, probar cursor
silenciado y confirmar preferencias tras reiniciar SoundShed; probar arrastre y
maximizado con amplificador real visible, zoom 50–200 % y tamaños de ventana habituales.
Las comprobaciones con guitarra/interfaz y carga sostenida permanecen pendientes.


## Herramientas de práctica MIDI

`scorePractice.test.ts` cubre pasos/límites/Reset de velocidad, rangos inclusivos con
repeticiones, un solo compás, intervalos inválidos y pasadas ausentes, desactivar /
Clear, Solo temporal/restauración, nombres vacíos, canales compartidos y disposición.
`scorePlayback.test.ts` añade Stop con A distinto de cero. Los tests de lectura
siguen comprobando que seleccionar pista visual no controla transporte.

El runner WK ejerce los controles de producción: cambia 50→150 en marcha y compara
la duración escalada, observa dos vueltas reales de un loop de un compás, Pause /
Stop a A / cambio de velocidad, desactiva rango y busca fuera de él. Mute de guitarra
conserva acompañamiento; ambas pistas silenciadas dan PCM cero; Solo devuelve señal
y al salir recupera los silencios previos. También se mantienen cursor, volumen,
panel, importación, errores y ciclos de liberación. Usar recursos estables: no
recompilar dist simultáneamente a la carga del runner.

En Standalone comprobar escucha a 50/100/150 %, misma afinación, límites y saltos
de loop, pista guitarra silenciada con acompañamiento, y restitución de Mute al
salir de Solo. La continuidad de guitarra real NAM+IR+FX y la medición de CPU/latencia
siguen requiriendo interfaz/hardware. La duración/PCM de WebKit no mide afinación
física ni certifica fidelidad de todos los instrumentos o técnicas GP.


## Distribución inferior de referencia

Los tests dockLayout se adaptan a altura: arrastre Y, límites 220/160, teclas
Up/Down/Home/End, cancelación y restauración de la preferencia tras cambio de
altura de ventana. El runner AppKit admite dragDeltaY y comprueba panel a todo
ancho, arrastre vertical, Maximize/Restore y ausencia de solapamiento de filas,
además del conjunto de regresión musical previo. Capturas con tema oscuro para
comparar disposición con la imagen, usando el fixture original autorizado.
No copiar canciones, presets, valores o preferencias privadas de la captura.


## Rediseño de controles de referencia correcta

Comparar capturas del host WebKit con el mockup correcto: barra unificada con Play
naranja, tarjetas paralelas Practice Tools/Track Mixer y filas MIDI temáticas. El
runner conserva el corpus y el recorrido de regresión de audio/visor; probar también
800 px para la disposición apilada. La inspección visual acompaña a los checks de
IDs, DOM, tipos/lint y tests; no basta con verificar el cambio de distribución.


## Exportar PDF

scorePdf.test.ts cubre renderer de impresión sin player/lazy, pista/vista capturadas,
fuente embebida, escape/sanitización, nombre seguro, aborto, errores y limpieza.
El runner WebKit prepara HTML real del fixture y verifica SVG completos, fuente,
créditos, ausencia de cursor/scripts y liberación del worker temporal, conservando
los casos de reproducción anteriores. La exportación nativa debe producir un PDF
real y revisar sus páginas renderizadas; texto extraído o byte header no basta.
Probar cancelación del guardado, overwrite aprobado y destino sin permiso; no
interpretar cancelar como error ni interrumpir la guitarra.

## Mástil virtual

`fretboard.test.ts` carga GP7 binario real autoral (no alphaTex renombrado):
7 cuerdas, capo 2, acorde, bajo y silencios. Cubre proyección/orientación, afinación
alternativa/bajo de cinco, notas ligadas y no válidas, instrumentos sin diapasón,
etiquetas seguras, slices entre voces, eventos seek/Stop, selección independiente
de Mute y eliminación de suscripciones. Prueba además preferencias recibidas del
store y resize de teclado. `scoreView.test.ts` mantiene los casos de carga
concurrente/error tardío con los eventos reales añadidos al doble de alphaTab.

`tools/guitar-studio/wk-fretboard.mjs`, llamado por el smoke WK existente, comprueba
SVG de acorde/cuerdas/capo, cambio a bajo, etiquetas, ocultar/restaurar, resize de
teclado y puntero nativo, posición seek detenida, pausa, Stop, 150/50 %, dos vueltas
A–B con MIDI general y pista silenciados, cierre y geometría sin solapamiento.
El smoke conserva las pruebas anteriores de PCM/volumen/mezcla/cursores, formatos
GP3–8, 20 ciclos, recuperación SoundFont y preparación PDF durante reproducción.

Pendiente manual: confirmar comodidad/lectura con partituras reales largas,
preferencia al reiniciar el Standalone y guitarra NAM+IR+FX con hardware durante
resize/loops/cambio de pista. El harness usa WebKit/AlphaSynth reales y bridge
simulado; no certifica continuidad física de guitarra ni presupuesto de CPU.

## Navegación PRACTICE

`practiceWorkspace.test.ts` usa la navegación real con colaboradores simulados
para probar movimiento/identidad DOM, dock previo abierto/cerrado, SCORE desde
PRACTICE, Escape, recall, herramientas desplegadas y feature desactivada.
`wk-workspace.mjs` usa navegación productiva en WebKit y cambia de vista mientras
AlphaSynth reproduce; compara shell visible/oculto y restaurado, identidad del
surface y reloj, papel dentro del stage y por encima del mástil, scroll propio,
herramientas abiertas/cerradas y restore. El host incluye franjas shell de prueba
para medir el espacio recuperado; no simula audio de guitarra.

No exigir SVG mientras el papel está fuera de pantalla: alphaTab usa render
diferido. Llevarlo a la vista y esperar SVG, manteniendo esa configuración productiva.
Solo Play requiere gesto nativo para AudioContext; Pause/Stop se ejercitan con
click DOM en sus controles reales para evitar fallos por foco de ventana del host.
Conservar fallos intermedios y evidencia final por separado.

## Ganancia por instrumento

`scorePractice.test.ts` cubre defaults GP sin escrituras iniciales, dominio 0–1 en
la API, índices/NaN/límites, grupo de canales, modelo/master intactos, conservación
con Mute/Solo/modo/retry y reset/dispose. `practiceControls.test.ts` comprueba dos
faders independientes, etiqueta y rango, sucesivos input con el mismo nodo/foco,
porcentaje, conservación tras Mute/Solo y fieldset deshabilitado durante carga.

El smoke WK existente comprueba PCM cero con ambos niveles a cero mientras el
reloj avanza; después guitarra a 50/bajo 0 y guitarra 0/bajo 70, verificando señal
y volumen general 40 sin cambios. Reapertura del player con guitarra muteada y
bajo a cero comprueba persistencia efectiva del override en el sonido; restaurar
bajo recupera señal. Incluye retry y drag nativo de un fader en PRACTICE, identidad
DOM, tarjeta sin desborde y regresiones anteriores de transporte/loop/PDF/mástil.
Hardware NAM+IR+FX sigue pendiente; no confundir PCM de AlphaSynth con guitarra real.

## Estilos y legibilidad del mástil

`fretboard.test.ts` añade identidad de SVG/cuerdas/notas sostenidas, modos de
etiqueta/estilo, números permanentes, grosor variable, preferencias antiguas/nuevas,
defaults inválidos, mínimo 7/8 cuerdas y limpieza de observer. Conserva GP binario
real, orientación/capo/afinación/bajo, slices temporales y lifecycle.

El smoke WK verifica acorde a mínimo y máximo (distancia entre centros mayor que
suma de radios), dos estilos y capturas, modo traste/CDE/solfeo/puntos, vetas ocultas
en Schematic, ausencia de filtros y animaciones continuas; parsea la regla CSS
reduced-motion sin alterar las preferencias globales del Mac. Comprueba identidad
de geometría tras seek y de nota al pausar; se mantienen MIDI silenciado, velocidad
50/150, loop y 20 ciclos. Hace resize de puntero y teclado, plegado/foco, navegación
y controles anteriores. La inspección visual complementa assertions: no equivalen
a un benchmark de FPS/CPU o una prueba de hardware físico.
