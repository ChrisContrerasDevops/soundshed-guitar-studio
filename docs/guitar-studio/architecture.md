# Arquitectura base y recomendada

Inspección de `a9f4fec1123d51218e090decaceec44c455740b5`, 2026-11-17.
La descripción general upstream sigue en [architecture-overview](../architecture-overview.md).
Este documento precisa lo necesario para Guitar Studio y distingue código existente
de decisiones por validar.

## Mapa del repositorio

| Área | Responsabilidad real |
| --- | --- |
| `core/src/` | C++20 compartido: controlador, servicios, presets, almacenamiento y DSP |
| `core/src/controller/` | Servicios y unidades del controlador por dominio |
| `core/src/dsp/` | Mixer, grafos, NAM, IR, efectos, metrónomo y looper |
| `core/ui/` | SPA HTML/CSS/TypeScript en WebView; `tsc`, ensamblado HTML y copia de vendor, sin bundler |
| `core/protocol/` | Contratos compartidos y comprobaciones del protocolo |
| `juce/` | Host Standalone y plugins, dispositivos, callback y WebView; WKWebView en macOS |
| `nanoq/` | UI nativa alternativa; no dispone del visor de tablaturas |
| `android/`, `ios/` | Hosts móviles, fuera de la aceptación inicial |
| `core/tests/`, `juce/tests/`, `tools/` | Pruebas, benchmarks y herramientas existentes |
| `.github/workflows/`, `build_macos.sh` | CI y empaquetado existentes |

## Flujos existentes

```mermaid
flowchart LR
    GP[Archivo Guitar Pro local] --> IO[PracticeTabMessages: bytes, hash y límite]
    IO <--> Store[JsonStore: practice-tab]
    IO --> Bridge[Bridge JSON/base64]
    Bridge --> Tab[Practice Tool: tabView]
    Tab --> AT[alphaTab: parser y render en WebView]
    AT --> Score[Partitura y tablatura]
    UI[Controles de audio existentes] --> Controller[PluginController y servicios]
    Input[Entrada de guitarra / JUCE] --> Callback[ProcessAudio]
    Callback --> Mixer[MultiPresetMixer / SignalGraphExecutor]
    Mixer --> FX[NAM, IR y efectos existentes]
    FX --> Output[Salida JUCE]
    Reference[Referencia de medios existente] -. tiempo / transporte .-> Tab
```

El esquema separa responsabilidades; no sustituye el detalle de mezcla en
[signal-chain](../signal-chain.md). `PluginProcessorAdapter.cpp` llama a
`PluginController::ProcessAudio`; `ProcessAudioLocked` procesa el mixer y después
mezcla metrónomo y backing track mediante `PracticeToolService::RenderPostChain`.
Este backing track es audio existente, distinto del render de notación.

**Precisión sobre tiempo real:** el callback actual usa `mDSPMutex` con
`try_to_lock`; si no lo obtiene en tiempo real devuelve `false` y el adapter puede
entregar silencio. En offline espera. No es una ruta íntegramente lock-free,
aunque algunas colas/intercambios sí lo sean. No se modifica esa política en Fase 0.

## Frontera del visor

El detalle funcional vive en [practice-tool-tablature](../practice-tool-tablature.md).
Los puntos de extensión ya existen:

| Contrato | Implementación |
| --- | --- |
| Fachada de la vista | `core/ui/ts/practiceTool/tab.ts` y `tab/tabView.ts` |
| Ciclo de vida y estado | `tab/session.ts`, `tab/tabState.ts`, `tab/panel.ts` |
| Carga diferida | `tab/alphaTabLoader.ts`, script clásico local |
| Importación | `browsePracticeToolTab`, `importPracticeToolTabData` |
| Recuperación/respuesta | `requestPracticeToolTab`, `practiceToolTabLoaded`, `practiceToolTabFailed` |
| Almacenamiento | `core/src/controller/PracticeTabMessages.{h,cpp}`, `JsonStore`, ID por hash |
| Recursos empaquetados | `core/ui/scripts/copy-vendor.js`: alphaTab, LICENSE, Bravura y OFL |

### Mapa de reutilización comprobado el 2026-11-18

La instalación desde el lockfile confirmó `@coderline/alphatab` **1.9.0** y el build
UI copió los seis assets vendor previstos (incluido jszip). El flujo reutilizable es:

| Capacidad existente | Punto de entrada y recorrido | Reutilización en Fase 1 |
| --- | --- | --- |
| Abrir por diálogo | `panel.ts:300` → `browsePracticeToolTab` → `PracticeTabMessages.cpp:79` → selector en `PluginProcessorAdapter.cpp:1031` | Probar archivos reales, conservar diálogo y contrato |
| Arrastrar archivo | `panel.ts:278` → `File.arrayBuffer()` → base64 → `importPracticeToolTabData` | Conservar puente portable; comprobar errores y consumo antes del límite nativo |
| Guardar/recuperar bytes | `PracticeTabMessages.cpp`: hash, `JsonStore` tipo `practice-tab`, `requestPracticeToolTab` y respuestas Loaded/Failed | Reutilizar deduplicación/recall; no crear otra biblioteca ni parser C++ |
| Interpretar y dibujar | `session.ts:170` convierte base64 a `Uint8Array`; `tabView.ts:304` llama `AlphaTabApi.load(bytes, [trackIndex])` | Validar GP3–8 en WebKit; no escribir un lector |
| Cambiar pista/vista | `panel.ts:305`, `tabView.ts:327`: `renderTracks`, perfiles Tab/ScoreTab/Score | Usar controles y estado existentes; escala inicial 0.9, sin prometer un control de zoom nuevo |
| Persistencia | `tabState.ts`: `tabId`, `trackIndex`, sync; `practiceTool.tabs` guarda hasta 300 referencias; `practiceTool.tabStaves` conserva vista | Probar proyectos existentes y archivo original movido |
| Referencia y cursor | `reference.ts`, `youtubeReference.ts`, `syncPoints.ts` y modo `EnabledExternalMedia` | Mantener el transporte existente; vista estática sin referencia y sin síntesis propia |
| Ciclo de vida/recursos | `alphaTabLoader.ts` carga script local una vez; `tabView.ts:315` destruye API al cerrar | Comprobar worker, Bravura, recuperación y ciclos en WKWebView |

Los filtros GP del diálogo son `.gp`, `.gpx`, `.gp3`, `.gp4`, `.gp5`; el arrastre
acepta además `.gp7`. Ambos admiten MusicXML, Capella y alphaTex por las extensiones
de su lista. Esta asimetría heredada se registra, sin corregirla en Fase 0.
La extensión no certifica el formato ni la fidelidad del parser. El límite nativo
es 16 MiB; el arrastre lee el archivo completo en JS antes de enviarlo, por lo que
el límite no demuestra por sí solo acotación de memoria en la WebView.

La suite UI original pasó 172 archivos / 1.455 tests en esta revisión. Es evidencia
de lógica y contratos simulados, no una prueba de render GP real o audio simultáneo.
Los resultados de build nativo y de agentes se mantienen en [validación](validation.md).

El C++ lee/almacena bytes y responde al bridge; no parsea Guitar Pro. La importación
rechaza vacíos y archivos de más de 16 MiB, con comprobación previa del tamaño
base64 en el flujo de arrastre. La UI interpreta el contenido. No se introduce
otro contrato ni persistencia en paralelo.

En la base y Fase 1 alphaTab usa `PlayerMode.EnabledExternalMedia`: no hay
soundfont ni síntesis de partitura. Un cursor puede seguir el transporte existente; el MVP también admite
vista estática sin referencia. El modo externo no significa que el visor carezca
de efectos sobre el transporte: hay solicitudes de seek/play/pause que deben
mantener sus salvaguardas actuales y probarse.

Recomendación: conservar esta frontera, assets locales y carga bajo demanda.
Verificar worker, fuentes, CSP y esquema `juce:` en WKWebView antes de ratificar
[ADR 0002](../adr/0002-reuse-alphatab-viewer.md). No trasladar importación, parsing,
renderizado ni logging al callback; tampoco añadir un puente del visor al grafo DSP.

## Implementación de Fase 1 (2026-11-20)

Se conserva la frontera descrita arriba. El mapa del 18 de noviembre documenta la
base; los cambios actuales son:

- `tab/dock.ts` mueve la sección existente entre Practice Tool y el panel Score.
  Conserva una única instancia y respeta las feature flags; Hide conserva el
  documento y Close destruye el renderizador. Play sigue siendo el panel principal.
- `tab/readingControls.ts` y `tabView.ts` usan `display.scale`, `updateSettings`,
  `render` y `boundsLookup` de alphaTab para zoom y desplazamiento por compás.
  Estos controles no emiten seek/play ni mensajes de parámetros.
- `tabView.ts` invalida cargas pendientes mediante una generación; ignora callbacks
  de instancias destruidas y libera worker/RAF al cerrar. Pista, vista y zoom
  reutilizan la instancia; abrir otro archivo sustituye la anterior.
- `session.ts`, el bridge y `PracticeTabMessages.cpp` correlacionan importación y
  recuperación con un `requestId` opcional, limitado a 128 caracteres en C++.
  Loaded/Failed lo devuelven; cancelar el diálogo devuelve `cancelled: true` solo
  para solicitudes correlacionadas. Mensajes sin ID conservan compatibilidad.
  Los nombres de mensajes, hashes, documentos JsonStore y bindings no cambian.
- El arrastre rechaza vacíos y más de 16 MiB **antes** de `arrayBuffer`; el límite
  nativo permanece. El diálogo también admite `.gp7`, igual que el arrastre.

El parser de alphaTab se ejecuta de forma síncrona en el hilo de UI; el worker
atiende el renderizado. No se ha trasladado parsing al worker ni al callback de
audio. El límite comprimido no garantiza un límite de memoria descomprimida o
tiempo para archivos hostiles/complejos. El corpus probado es deliberadamente
pequeño; medir archivos representativos mayores sigue pendiente.

La prueba en WKWebView confirmó scripts, worker y Bravura locales bajo `juce:`;
el Standalone confirmó importación/persistencia/respuesta y SVG con su bridge real.
La continuidad con hardware y la incidencia de arranque están delimitadas en
[validación](validation.md). No se añadió ninguna dependencia de producto.

## Reproducción de Fase 2 (2026-11-21)

[ADR 0003](../adr/0003-alphasynth-score-playback.md) amplía la frontera de Fase 1.
Se conserva una sola `AlphaTabApi`, el parser, renderizador, almacenamiento y bridge.
`tabView.ts` cambia el reproductor con `updateSettings`: `EnabledSynthesizer` para
las notas, `EnabledExternalMedia` para seguir referencias. No se usa `Automatic`,
que podría elegir una pista de audio embebida del archivo GP.

```mermaid
flowchart LR
    Score[Modelo alphaTab existente] --> MIDI[AlphaSynth: worker MIDI]
    SF[SONiVOX local] --> MIDI
    MIDI --> Worklet[AudioWorklet / Web Audio]
    Worklet --> System[Salida predeterminada macOS]
    MIDI --> Cursor[Posición y cursor del mismo visor]
    Controls[Play / Pause / Stop / posición GP] --> MIDI
    Guitar[Guitarra] --> DSP[Motor SoundShed sin cambios]
    DSP --> Device[Dispositivo seleccionado en JUCE]
```

- `scorePlayer.ts` supervisa SoundFont, disponibilidad, transporte y errores.
  Descarga local abortable; espera máxima de carga de 20 s y vigilancia de progreso
  de 10 s, porque algunos errores Web Audio solo se registran dentro de alphaTab.
  `playerReady` exige MIDI y banco listos; Play llama sincrónicamente a `api.play()`
  dentro del gesto del usuario. No se reproduce automáticamente.
- `playbackControls.ts` muestra controles propios y estados. Pause conserva tiempo,
  Stop vuelve a cero y el slider busca en milisegundos. La selección de pista sigue
  siendo visual: suenan las pistas según el MIDI del documento.
- En modo Guitar Pro se excluyen los puntos de sincronización externos del tiempo
  del sintetizador y se ignoran cambios de referencia. Al volver a Follow reference
  se restauran sus puntos y el handler heredado; no se envían órdenes al backing
  track durante cambios de modo/cierre. No cambia el esquema persistido.
- Cerrar/reemplazar destruye la API; cambiar modo destruye solo el player anterior.
  Se cancelan solicitudes, suscripciones y timers propios. alphaTab libera de forma
  asíncrona el worker y AudioContext; las pruebas esperan su finalización.
  Retry audio reconstruye el player manteniendo la notación y sin autoplay.
- `copy-vendor.js` añade el SF2, sus avisos/procedencia y texto Apache-2.0. El bundle
  contiene diez assets vendor; no cambian manifests, lockfiles ni dependencias.

WKWebView bajo `juce://juce.backend` usó efectivamente AudioWorklet y produjo PCM.
El fallback ScriptProcessor integrado de alphaTab no se ejercitó en este Mac.
El usuario confirmó escucha, controles y cursor en el Standalone. No hay ruta de
AlphaSynth al mixer JUCE ni selección de dispositivo nueva: escuchar guitarra y
partitura en una misma interfaz requiere que la salida macOS y la del host sean
compatibles. No se enumeran dispositivos ni se pide permiso de micrófono para
sintetizar. La continuidad simultánea con guitarra sigue pendiente de hardware.

## Compilación y dependencias

| Componente | Base observada |
| --- | --- |
| CMake / lenguaje | Host ≥3.25, core ≥3.22; C++20 |
| JUCE | Submódulo; versión requerida 9.0.5; macOS deployment target 11.0 por defecto |
| Eigen | Submódulo preferido; fallback FetchContent 5.0.1 |
| NeuralAmpModelerCore | Fork DLC86, revisión `bea723b300e2dfe54f417c9e9f9d7f68b4a8f30d` |
| AudioDSPTools | Revisión `63bdfc9db16cb45da8f1dcb3af4c572286753dde`; parches CMake existentes |
| Otros DSP | FusedWaveNet/NEON arm64, Signalsmith Linear/Stretch y stftPitchShift |
| Infraestructura | nlohmann/json, miniz 3.1.2, SQLite 3.54.1, Wasmtime 48.0.8 |
| UI | alphaTab 1.9.0, jszip; TypeScript, ESLint y Vitest/jsdom |

Las fuentes de versiones son [core/CMakeLists](../../core/CMakeLists.txt),
`core/cmake/`, [juce/CMakeLists](../../juce/CMakeLists.txt), submódulos y
[package-lock](../../core/ui/package-lock.json). No se actualizan durante esta fase.
Existe una divergencia heredada: el host aporta nlohmann/json 3.11.3 y el core
independiente pide 3.12.0. Debe constar al comparar builds, no corregirse aquí.

`build_macos.sh` construye universal e instalador por defecto, limpia su staging y
solicita AAX junto con otros formatos. Para validar el MVP se recomienda CMake
directo al target Standalone arm64, sin instalar plugins. Ninja es opcional;
Unix Makefiles es una alternativa. Comandos y bloqueos en [validación](validation.md).
El deployment target del binario no demuestra que todas las APIs WebKit del visor
funcionen desde macOS 11; el mínimo soportado del producto queda por comprobar.


### Volumen y distribución del visor (2026-11-21)

`scoreVolume.ts` lee/escribe `practiceTool.scoreVolume` (porcentaje, default 40) y
`practiceTool.scoreMuted` (booleano, default false) mediante `appSettingsStore` y
el mensaje `setSetting` existente. No hay almacenamiento paralelo ni cambio de
contrato nativo. `stateHandlers.ts` aplica las preferencias recibidas al iniciar
y en cambios notificados; nuevos players/reintentos leen el mismo estado.

Se verificaron tipos y implementación del paquete instalado alphaTab 1.9.0:
`AlphaTabApi.masterVolume` delega al player; AlphaSynth admite ganancia 0–1.
`ScorePlayer.applyVolume()` aplica volumen/100 o cero si Mute está activo. Solo
existe ScorePlayer en modo Synth: nunca se modifica el volumen del handler externo.
El valor seleccionado se conserva separado del silencio, sin detener el clock.

`dockLayout.ts` conserva el ancho solo en la instancia de sesión. Usa Pointer Events
con captura, cancelación, separador accesible por teclado y límites 320 px Score /
360 px área de amplificador. A <=1000 px se mantiene apilado. Maximize oculta el
panel principal con CSS sin destruirlo; Restore recupera el ancho previo. La
`ResizeObserver` interna de alphaTab (`HtmlElementContainer` de la versión instalada)
recalcula el render manteniendo API, zoom, archivo y transporte.


### Herramientas de práctica MIDI (2026-11-21)

`scorePractice.ts` conserva velocidad, rango y mezcla por canción, separado del
volumen general persistido. `practiceControls.ts` presenta controles accesibles
sin reconstruir la lista de pistas en cada evento de posición; los nombres usan
textContent. El controller se crea en scoreLoaded y se libera al cerrar/reemplazar;
se conserva al cambiar de modo o reintentar audio.

APIs verificadas en tipos/fuentes instalados alphaTab 1.9.0: playbackSpeed (factor),
playbackRange (ticks), isLooping, changeTrackMute/changeTrackSolo y
highlightPlaybackRange/clearPlaybackRangeHighlight. El cambio de tempo modifica
el secuenciador MIDI, sin transponer notas ni remuestrear salida de guitarra.
AlphaSynth informa tiempo/duración en milisegundos escalados por velocidad y el
cursor usa su mismo tick. Stop con rango activo vuelve a A; se conserva la posición
notificada por el player, sin forzar un cero ajeno al rango.

El rango se obtiene de tickCache.masterBars (orden real con repeticiones): primera
aparición de A hasta fin exclusivo de la primera B posterior. El resaltado usa
endTick-1 para evitar pintar el compás siguiente. Asignar playbackRange busca A:
por ello apply se usa al preparar/recrear player; postRenderFinished solo refresca
marcas, sin reenviar rango ni cambiar tiempo. Desactivar usa rango null, conservando
A/B; Clear descarta ambos. En referencia se limpian rango/marcas sin enviar tempo
ni mezcla al handler externo.

La unidad mínima de mezcla alphaTab es un canal MIDI. Se agrupan pistas con canales
compartidos y se indica la limitación. Solo exclusivo omite temporalmente los Mute
manuales y los restaura al salir; la selección para leer no altera esa mezcla.
Los flags originales del documento se respetan (múltiples Solo se normalizan al
primero). Sin cambios C++, bridge, DSP, backing tracks o dependencias.


### Distribución inferior según imagen de referencia (2026-11-21)

El encargo visual posterior sustituye el reparto lateral por una columna: área de
amplificador, separador horizontal de 8 px y Score & Tab a todo ancho. dockLayout
conserva altura de sesión mediante --score-dock-height (inicial 46 %), mínimos de
220 px para Score y 160 px para el área principal. Puntero Y y teclas Up/Down
ajustan altura; Home/End fijan límites. ResizeObserver recalcula al cambiar ventana.
Maximize/Restore conserva el mismo DOM/player y recupera la altura elegida; las
barras de entrada/preset/cadena exteriores a main siguen en la estructura original.

El tema se conserva: la referencia oscura no cambia preferencias globales ni
sustituye el preset/canción por los de la captura. Practice tools empieza desplegado;
la geometría CSS permite envolver controles y desplazar cada área. Es un cambio de
presentación y dimensionado; las herramientas musicales y DSP siguen intactos.


### Rediseño de la referencia correcta

El usuario aclaró que las primeras capturas eran del estado actual y aportó un
mockup distinto. Se rehízo la presentación conservando cada ID y listener: toolbar
única con grupos de archivo/vista/transporte/nivel, fila fina de progreso, Practice
Tools y Track Mixer en grid, y papel debajo. Las opciones heredadas Follow reference
siguen en Playback source; navegación/zoom se conserva en una fila secundaria.

practiceControls solo añade clases/atributos de presentación (nombre, estado audible,
Solo) a las filas del mezclador; usa textContent para los metadatos. No cambia
ScorePractice, ScorePlayer ni APIs de síntesis. El CSS usa variables de tema existentes,
acento naranja, controles integrados y estados aria-pressed; las tarjetas pasan a
una columna por debajo de 1100 px. La altura máxima tiene en cuenta márgenes de la
tarjeta para conservar el mínimo del amplificador. No se añaden librerías o imágenes
raster al producto; la referencia es visual, no una fuente de instrucciones.


### Exportar PDF

La impresión popup de AlphaTabApi.print usa window.open/print; el host actual no
crea ese popup ni un diálogo de impresión. Se reutilizan sus parámetros de render
A4 (escala 0,8, lazy desactivado) en un renderer temporal con PlayerMode.Disabled.
pdfExport.ts captura pista/vista y serializa todos los SVG, con Bravura embebida,
metadatos escapados, elementos activos eliminados y crédito explícito alphaTab.
El renderer se destruye incluso tras aborto/error; la instancia musical no cambia.

El editor registra exportScorePdf como función nativa de JUCE solo en macOS. Se
carga bajo demanda el helper frontend oficial de JUCE ya presente en el submódulo;
no se añade un protocolo de audio ni una dependencia externa. ScorePdfExport_mac.mm
muestra NSSavePanel, carga el HTML en WKWebView efímero con JavaScript desactivado y
CSP sin red, y usa NSPrintOperation A4 para PDF paginado. Escribe primero un temporal
verificado con CoreGraphics y después mueve/reemplaza el destino aprobado por el
usuario. No se aceptan rutas de destino desde JS. Límite 16 MiB, una tarea nativa,
timeouts y cancelación al cerrar editor; no se modifica el callback DSP.

## Mástil virtual (2026-11-25)

`tab/fretboard.ts` proyecta el modelo a posiciones y dibuja SVG sin audio ni bridge.
`fretboardSync.ts` adapta la única AlphaTabApi de `tabView.ts`:
`activeBeatsChanged` refresca durante reproducción; `playerPositionChanged.currentTick`
resuelve seek/pausa/Stop. `tickCache.findBeat` devuelve el ancla del cursor; se avanza
por `beatLookup.nextBeat` hasta el slice relativo al `masterBar.start` de esa pasada
y se reúnen `highlightedBeats` de la pauta afinada seleccionada. No hay conversión
de segundos por tempo, ni dependencia de NoteOn/Off, volumen o canales silenciados.
La selección visual cambia el instrumento del mástil, sin cambiar la mezcla MIDI.

`Staff.tuning` va de aguda a grave; `Note.string=1` es la grave. Se muestra
`row=stringCount-note.string`, `Note.fret` relativo al capo y `realValue` para el
nombre sonoro; no se infiere digitación MIDI. Se conservan destinos de ligaduras,
acordes y voces simultáneas del slice. Primera pauta afinada de la pista; instrumentos
sin afinación muestran aviso. Trastes 0–96 (mínimo dibujado 24); valores no válidos
se omiten. Bends, slides, armónicos y let-ring conservan posición escrita, sin
simular envolvente acústica o movimiento continuo.

`fretboardPanel.ts` mantiene el panel singleton debajo de la partitura, altura de
sesión 140–320 px, resize por puntero/teclado y `ResizeObserver` en el SVG. El mástil
desplaza internamente en horizontal en ventanas estrechas; el contenedor no desborda.
El papel conserva al menos 220 px y scroll propio; el dock conserva scroll para
los controles en ventanas pequeñas. Mostrar/Ocultar, nombres y números usan el
app-settings store existente (`practiceTool.fretboardVisible/Labels/Frets`).
Las suscripciones del adaptador se eliminan antes de destruir alphaTab al cerrar
o cambiar canción. No se cambia JUCE/DSP ni transporte de referencia.

## PRACTICE y límites de layout (2026-11-25)

PRACTICE es un panel principal (`mainPanel: practice`) de la navegación existente,
no un segundo visor. `navigation.ts` anuncia `mainPanelChanged`; el coordinador
`tab/dock.ts` mueve la misma sección entre Jam, SCORE y `practice-workspace-content`.
Al entrar suspende solo la distribución del dock, recuerda si estaba abierto y
al salir la restaura. Se conserva AlphaTabApi, transporte, mezcla, selección,
preferencias y workers. El feature flag PracticeTool/build Jam gobierna el acceso;
restore deshabilitado vuelve a PLAY. Escape vuelve a PLAY. No cambia protocolo.

CSS de `html[data-main-panel=practice]` oculta control bar, signal-path-stage,
compact-stage-tabs, footer y looper strip sin cambiar su estado/audio. La navegación
principal queda disponible. Controles/lector/mástil son filas independientes:
viewport con scroll propio dentro del stage limitado; panel de mástil de altura
propia; herramientas plegables, summary visible. Scroll exterior solo de respaldo
cuando la suma de mínimos no cabe. SCORE usa altura intrínseca del stage y contenido
sin compresión para que el viewport no pinte sobre el mástil. Se elimina el filtro
de fondo heredado de settings en esta sección transparente.

La captura del usuario reabrió la aceptación visual del mástil: el antiguo smoke
comparaba stage/hint y no el borde real del papel contra el stage/mástil. La prueba
actual compara los tres rectángulos, scroll del papel sin mover controles, retorno
al dock, herramientas expandidas y restore de navegación con la misma instancia.
El adaptador del mástil retiene el último currentTick notificado: un callback de
cursor encolado tras seek/wrap no debe volver a leer una posición antigua.

## Ganancia MIDI por pista (2026-11-25)

`ScorePractice` almacena overrides de volumen por canción; `getState().tracks[].volume`
expone 0–100 %. Sin override muestra `playbackInfo.volume / 16 * 100` y no envía
cambios iniciales, conservando el comportamiento original. `setVolume` valida,
redondea a 1 % y limita 0–100; `AlphaTabApi.changeTrackVolume([track], value/100)`
cambia los canales primario/secundario sin editar el modelo GP. Se reutilizan los
grupos transitivos de canales compartidos de Mute/Solo: editar un fader vincula
el grupo y la UI lo indica. General, DSP y backing quedan fuera de esta ruta.

`apply` recupera solo overrides al estar listo/recrear el player; en modo referencia
se conservan sin mandar ganancia al transporte externo. Mute/Solo no borran niveles;
newsong crea otro controlador sin overrides. La implementación instalada de alphaTab
1.9.0 confirma el dominio 0–1 y el efecto por canales; no se añade motor o paquete.

`practiceControls` reconstruye tarjetas solo si cambian identidad/nombre/Mute/Solo;
parchea valor, relleno, porcentaje y aria-valuetext en cada fader existente. Así un
`input` no destruye el elemento con captura de arrastre/foco. Inputs range nativos
con nombre accesible y paso 1 mantienen soporte de teclado. CSS añade una segunda
fila de volumen en cada tarjeta, sin cambiar el grid responsive ni la sesión del visor.

## Presentación del diapasón (2026-11-26)

Solo cambia la capa SVG/CSS y sus controles. `fretboardSync`, posiciones/afinaciones
y AlphaSynth quedan intactos. `FretboardView` separa la firma de geometría
(instrumento, dimensiones, estilo y etiquetas) de las notas. Madera con gradientes
y patrón vectorial de veta, binding, trastes metálicos, cejuela, cuerdas de grosor
relativo y entorchado e inlays se generan una vez por cambio de estructura. Un Map
por cuerda/traste/altura conserva notas sostenidas y actualiza únicamente entradas
y salidas de círculos. IDs de gradientes únicos por instancia; no assets externos.

Realistic usa materiales SVG; Schematic oculta textura/sombras y usa colores planos.
Halo CSS de 140 ms solo al insertar nota, sin pulsación ni filtros/temporizadores;
reduced-motion desactiva la animación. La descripción SVG enumera posiciones sin
aria-live por tick. Nombres de cuerda muestran altura abierta efectiva/octava y
tooltip con afinación base/capo; números estructurales siempre visibles. Espaciado
uniforme favorece lectura frente a escala física exacta.

`fretboardStyle` y `fretboardMarkers` usan el store app settings; el selector exclusivo
lee `fretboardLabels/Frets` anteriores si no existe valor nuevo. No se reescribe al
cargar. Altura mínima clamp(70+28×(cuerdas−1),140,320) y radio adaptativo separan
acordes; altura elegida sigue siendo de sesión. Hide devuelve foco al toggle externo.
El ResizeObserver se desconecta en dispose/remontaje. No se añaden dependencias.
