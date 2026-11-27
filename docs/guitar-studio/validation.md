# Validación de Guitar Studio

## Diseño del mástil — 2026-11-26

Base `91f27abe73cac33cc001041e5cb85ac3c6cc9648`, árbol limpio al inicio.
Especificación FB-VIS-01…05 antes de código. Solo presentación SVG/CSS/controles;
`fretboardSync`, posiciones del modelo, AlphaSynth, DSP y JUCE no cambiaron. Sin
paquetes, configuración global, commits o push. Evidencia en
`.cache/fretboard-design-2026-11-26/`.

| Validación | Resultado |
| --- | --- |
| UI build/verify | **182 archivos / 1.520 tests aprobados**, frente a 182/1.516; tipos/lint/checks aprobados (`ui-build.log`, `ui-verify.log`). Comando `VITEST_MAX_WORKERS=4 npm --prefix core/ui run verify` |
| Unitarios nuevos | Cuatro casos añadidos: geometría/notas sostenidas no recreadas, materiales/modos/números/gauges, cleanup del observer, preferencias antiguas/nuevas y mínimo 7/8 cuerdas. Se conservan parser/modelo/ticks existentes |
| WK 800 y 1200 | **Aprobados** (`wk-800/`, `wk-1200-final/`): acorde 7 cuerdas/capo y bajo, estilo, traste/solfeo/puntos, números estructurales, foco Hide, resize de puntero y teclado, separación de círculos a mínimo/máximo y recursos locales |
| Rendimiento acotado | Identidad de SVG/cuerdas entre posiciones y notas sostenidas al pausar; sin filtros SVG ni animaciones continuas. No es benchmark de FPS/CPU |
| Movimiento reducido | Regla CSS parseada en WK (`animationName=none`); preferencia real del host `reducedMotionActive=false`. No se cambió configuración global; revisión con preferencia del SO activada queda manual |
| Regresión con audio | 1200: Play/Pause, seek, velocidad 50/150, 2 wraps A–B con MIDI silenciado, cursor/mástil, volumen por instrumento/general, Mute/Solo, navegación, recuperación SoundFont y preparación PDF durante reproducción: **aprobados** |
| Capturas revisadas | `wk-800/wk-fretboard-realistic.png`, `wk-800/wk-fretboard-schematic.png` y equivalentes `wk-1200-final/`: materiales/colores distintos, marcadores circulares y afinación legibles, acordes separados |
| ARM64 final | Build Release **aprobado**, `build-arm64-final.log`; `lipo` arm64 y cuatro assets idénticos al bundle (`bundle-check.json`) |
| Arranque | App exacta del repositorio reabierta, **PID 19494** (`standalone-launch.log`). Confirmación visual del usuario en Standalone pendiente |

Comandos WK: compilar `tools/guitar-studio/wk-smoke.swift` con Swift/AppKit/WebKit
y module cache local existente. Ejecutar
`.cache/fretboard-design-2026-11-26/wk-smoke "$PWD" "$PWD/.cache/fretboard-design-2026-11-26/wk-1200-final" 1200 audio`
y equivalente 800 sin `audio`; esta última no ejecuta la matriz PCM completa.
Las capturas del componente se obtienen directamente con WKSnapshotConfiguration,
sin imágenes de IA o retoque. Bridge y franjas shell son simulados; WebKit y
AlphaSynth reales, sin guitarra/DSP en el host de prueba.

Se conservan corridas iniciales: un borde consumía 1 px de altura útil y se sustituyó
por sombra interior; después se ajustó la aserción de CSSOM al nombre de animación
normalizado por WebKit. Las corridas finales pasan. Una revisión especializada sin
bloqueantes recomendó devolver foco al plegar; implementación y tests lo comprueban.

Límites: espaciado regular para leer, no escala física exacta; digitación por beat
sin animación de bends/slides/let-ring. 8 cuerdas cubiertas con modelo sintético en
unitarios; GP real autoral de 7 y bajo en WK. Preferencias tras reinicio, repertorio
amplio, hardware NAM+IR+FX y CPU/latencia siguen manuales. StartupPresetDeferralTests
permanece heredado y registrado; no se repitió CTest/A-B para un cambio solo visual.
Pendientes MVP, PDF overwrite y licencias/distribución se conservan.


## Volumen por instrumento — 2026-11-25

Base `cc746d8849ecf11851ebda0bb1d5a762421fe029`, árbol limpio al inicio.
Especificación MIX-01…05 antes de implementación. Faders por instrumento mediante
`changeTrackVolume` de alphaTab 1.9.0, dominio 0–1 confirmado en d.ts y fuente
instalados. No se modificaron DSP/JUCE, backing, modelo GP, dependencias o ajustes
globales; sin commits/push. Evidencia: `.cache/track-volume-2026-11-25/`.

| Validación | Resultado |
| --- | --- |
| UI build/verify | **182 archivos / 1.516 tests aprobados**, frente a 181/1.511; tipos, lint y todos los checks UI pasan (`ui-build.log`, `ui-verify.log`). Comando `VITEST_MAX_WORKERS=4 npm --prefix core/ui run verify` |
| Estado/DOM nuevos | Tres casos de ganancia/canales/lifecycle y dos de fader/foco/independencia; no reemplaza inputs durante arrastre; cinco tests nuevos |
| WK 1200 + AlphaSynth | **Aprobado** (`wk-1200/wk-report.json`, `audio.perTrackVolume=true`): ambos niveles a cero silencian PCM con reloj activo; guitarra 50/bajo 0 y guitarra 0/bajo 70 producen señal; general permanece 40 % |
| Recuperación | Override de bajo cero sobrevive recreación de player y se verifica con PCM; subir a 60 recupera sonido. Reintento SoundFont conserva nivel y controles |
| Arrastre y layout | **Aprobados a 800 y 1200** con evento nativo en el fader; mismo nodo DOM, ancho dentro de tarjeta y resto de navegación sin solapamiento. `wk-800/wk-score.png` inspeccionado con mixer abierto |
| Regresión existente | GP3–8, 20 ciclos, transporte/velocidad/A–B, Mute/Solo/general, mástil, recuperación SF, navegación SCORE/PRACTICE y preparación PDF siguen pasando |
| Build real | Standalone Release **arm64 aprobado** (`build-arm64.log`); `lipo` y tres assets modificados idénticos al bundle (`bundle-check.json`) |
| Arranque | App exacta del repositorio reabierta, **PID 15926** (`standalone-launch.log`); interacción/escucha manual del nuevo fader aún pendiente |

El smoke Swift usa recursos/UI/AlphaSynth reales y bridge simulado, sin DSP de
guitarra. Ejecuciones: `.cache/track-volume-2026-11-25/wk-smoke "$PWD" "$PWD/.cache/track-volume-2026-11-25/wk-1200" 1200 audio`
y equivalente 800 sin `audio`. En 800 no se ejecuta la matriz PCM completa.
Los canales compartidos se vinculan: la API cambia primario/secundario y no permite
mezclarlos independientemente sin routing nuevo. Niveles por canción/sesión; al
cerrar o cargar otra se restablece el archivo, sin preferencias globales por pista.

Se mantienen los pendientes MVP/hardware, CPU/latencia y recall, PDF overwrite y
licencias/distribución. `StartupPresetDeferralTests` sigue siendo el fallo heredado
registrado anteriormente; no se repitió CTest ni A/B al no cambiar código nativo/audio.
Sin regresiones nuevas detectadas en las pruebas ejecutadas.


## Pestaña PRACTICE y navegación — 2026-11-25

La captura posterior del usuario reabrió la aceptación visual del mástil: el papel
podía sobrepasar su fila y la cabecera del amplificador ocupaba demasiado espacio.
La comprobación geométrica anterior era insuficiente; se añadió comparación directa
papel/stage/mástil y navegación productiva. Evidencia local:
`.cache/practice-workspace-2026-11-25/`. Sin commits/push ni cambios DSP/JUCE,
transporte backing, paquetes o configuraciones globales.

| Validación | Resultado |
| --- | --- |
| UI verify | **181 archivos / 1.511 tests aprobados** frente a 180/1.508, incluidos tres casos nuevos de navegación real/coordinación (`ui-verify-bounded.log`) |
| Comando reproducible | `VITEST_MAX_WORKERS=4 npm --prefix core/ui run verify`; limitación solo de este proceso, sin cambiar configuración del proyecto o Mac |
| WebKit 800 | **Aprobado**, `wk-800-final/wk-report.json`; PRACTICE recupera área central, toolbar/mástil quietos al hacer scroll en el papel, herramientas abiertas/cerradas, retorno SCORE/PLAY y recall |
| WebKit 1200 + audio | **Aprobado**, `wk-1200-final/`: navegación durante reproducción conserva surface y reloj; shell se restaura; 2 wraps A–B silenciados, seek, velocidad, mezcla, volumen y preparación PDF siguen pasando |
| Geometría/capturas | `wk-800-final/wk-score.png` y `wk-1200-final/wk-score.png` inspeccionados: sin presets/I/O/cadena/footer, filas sin superposición; papel de 262/297 px en host de 850 px alto con aviso de prueba adicional |
| Build final | `npm --prefix core/ui run build` y build Standalone Release **ARM64 aprobados** (`ui-build-final.log`, `build-arm64-final.log`); seis assets idénticos (`bundle-check.json`) |
| Ejecución | App exacta del repositorio abierta, **PID 14278** (`standalone-launch.log`); confirmación visual del usuario pendiente |
| Revisión | Agente de arquitectura/layout sin bloqueantes; misma AlphaTabApi, sección única y feature flag conservado |

Se preservan las corridas fallidas. Un wrap mostró un callback de cursor tardío:
el adaptador ahora conserva el currentTick notificado en vez de releer el getter;
prueba específica añadida al caso de sync existente. La prueba con contenedor
comprimido/filtro de settings detectó papel vacío; contenido intrínseco del dock
y eliminación del filtro transparente corrigieron el render diferido. Se espera
SVG solo cuando el viewport está visible, manteniendo lazy rendering del producto.
Otros fallos del host fueron clicks nativos con ventana sin foco; Pause/Stop y el
cambio de navegación se ejercitan en controles DOM reales tras desbloquear WebAudio
con Play nativo. La corrida final pasa. Una corrida UI con paralelismo por defecto
agotó ocho workers (timeout de arranque); la repetición acotada aprobó todos los
archivos/tests sin cambiar dependencias ni omitir pruebas.

El fallo heredado StartupPresetDeferralTests y la evidencia core selectiva 2/3 de
hoy siguen identificados en el incremento anterior; no se volvió a modificar o
compilar el DSP para esta navegación. No se repitió A/B offline. Continúan pendientes
hardware de guitarra/interfaz, CPU/latencia, matrices MVP y preferencias tras reinicio.


## Mástil virtual — 2026-11-25

Base observada `c7bea13afcc2dcb4dd311bfba6ef7b1dda2e5f57`; especificación FB-01…05
antes de código. Revisión especializada de API/modelo y código sin hallazgos
bloqueantes. No se modificaron DSP/JUCE, presets, backing, versiones ni lockfiles;
sin commits/push. Evidencia local: `.cache/fretboard-2026-11-25/`.

| Validación | Resultado / evidencia |
| --- | --- |
| `npm --prefix core/ui run build` y `run verify` | **180 archivos / 1.508 tests aprobados**, frente a 179/1.501; tipos, lint, ciclos, protocolo, estado, tamaños UI y estilos aprobados (`ui-build.log`, `ui-verify.log`) |
| Modelo/UI del mástil | **7 pruebas nuevas** con GP binario real, cuerda grave/aguda, acorde, capo, bajo 4/5, afinación alternativa, ligaduras, silencios, notas inválidas, percusión, slices/seek/mute, lifecycle, etiquetas y preferencias |
| WebKit a 1200 px + AlphaSynth | **Aprobado** (`wk-1200-final/wk-report.json`): notas/cuerdas/trastes exactos, seek en pausa, 150/50 %, Stop normal/en A, dos wraps A–B con MIDI general y pista silenciados; resize nativo/teclado y etiquetas |
| Regresión WK existente | GP3–8, 20 aperturas/cierres, volumen/Mute, Mute/Solo, cursor, errores SoundFont/recuperación, referencia independiente y preparación PDF durante audio: **aprobados**; AudioWorklet activo, PCM pico 0,33645, sin ScriptProcessor ni peticiones remotas |
| Recursos WK | Al cierre de la serie, 2 workers del último visor; pico 3 durante relevo; los anteriores se liberan. Son estados del harness aislado, sin DSP de guitarra |
| WebKit a 800 px | **Aprobado** (`wk-800/`): panel sin solapamiento/desborde, desplazamiento horizontal interno, normal/maximizado, resize y controles; esta corrida no ejecuta el bloque de comprobaciones PCM |
| Capturas inspeccionadas | `wk-800/wk-fretboard.png` y `wk-1200-final/wk-fretboard.png`: partitura y mástil alineados, siete cuerdas/capo y posiciones visibles |
| Build Standalone Release | **ARM64 aprobado** (`build-arm64.log`); `lipo` confirma arm64 y siete recursos del bundle idénticos a UI compilada (`bundle-check.json`) |
| Ejecución Standalone | NSWorkspace abrió la app exacta del repositorio, PID 11310 (`standalone-launch.log`). Confirmación visual/interacción del usuario pendiente; el harness no reemplaza ese recorrido nativo |
| CTest Debug selectivo | **2/3**: PracticeTabMessagesTests y PracticeToolCrossfadeTests pasan. **StartupPresetDeferralTests sigue fallando, heredado** (`ctest.log`), sin cambios de audio para corregirlo |
| Herramientas de regresión de audio | `node --test tools/audio-ab/analysis.test.mjs tools/audio-ab/perf.test.mjs`: **18/18** (`audio-tools.log`); comprueba herramientas, no hardware ni una nueva captura A/B |

Comandos WK: compilar `tools/guitar-studio/wk-smoke.swift` con `xcrun swiftc`,
frameworks AppKit/WebKit y module cache local existente; ejecutar
`.cache/fretboard-2026-11-25/wk-smoke "$PWD" "$PWD/.cache/fretboard-2026-11-25/wk-1200-final" 1200 audio`
y equivalente `800` sin `audio`. Los clicks/drag van a su ventana de prueba;
bridge nativo simulado. No se cambiaron permisos ni configuración global.

Fixture autoral: `fretboard-exercise.gp`, SHA256
`028439b9457433323e84af3ad63e6a935fa2367c0e40c8c8c1ed71eb661f0824`.
Generador y procedencia en `core/ui/tests/fixtures/guitar-studio/README.md`.
Las primeras corridas detectaron dobles del visor sin los nuevos eventos; se
actualizaron y la suite final pasa. No se añadieron dependencias canvas para jsdom:
el render verdadero se comprueba en WebKit, no en el DOM simulado.

**Límites y pendientes:** digitación por beat, sin envolvente acústica exacta de
let-ring/bends/rasgueos; primera pauta afinada y trastes 0–96. Verificar en Standalone
la preferencia tras reiniciar, lectura con repertorio largo y comodidad de resize.
Guitarra/interfaz real NAM+IR+FX, frecuencias/buffers, CPU/latencia y pendientes MVP
anteriores siguen abiertos. A/B offline histórico 21/21 permanece como evidencia
anterior, no se presenta como repetido. La causa histórica de ventana negra no se
ha aislado. Mantener pendientes de distribución/SONiVOX y PDF overwrite/destinos.




## Export PDF — iniciado 2026-11-21, cierre 2026-11-25

HEAD observado `52e836c4788782da21042a35b4af5da9da9c8f09`. Especificación y criterios
GP-PDF-01…05 precedieron al código. Se conservó el rediseño y los cambios del usuario;
sin commits/push. Evidencia local en `.cache/score-pdf-2026-11-21/` (nombre del inicio).

| Validación | Resultado |
| --- | --- |
| UI build + verify | **179 archivos / 1.501 tests aprobados** frente a 178/1.497; tipos, lint y checks aprobados (`ui-verify-header-final.log`) |
| PDF unitario | Cuatro pruebas nuevas: render sin audio/lazy, pista/vista, fuente, metadatos escapados, sanitización, nombre, aborto, error/limpieza |
| WKWebView | **Preparación durante audio activo aprobada** y HTML de Tab/Notation/ScoreTab generado (`wk-pdf-release/`); se conservan casos musicales anteriores y liberación de worker |
| Build Standalone | **Release arm64 aprobado** (`standalone-header.log`); helper macOS sin warnings en esa compilación; bundle comparado |
| Helper nativo final | Exporta realmente `combined-header.pdf`, `tab-header.pdf`, `notation-header.pdf`, `multipage-release.pdf`; cancelación sin archivo (`cancel-release.json`) |
| PDF real / visual | CoreGraphics/PDFKit: **A4 595×842 pt**, una página por vista del ejercicio; documento sintético de cuatro copias paginado en **3 páginas**; PNGs inspeccionados |
| CTest selectivo Debug | **2/3**, PracticeTabMessagesTests y PracticeToolCrossfadeTests pasan; `StartupPresetDeferralTests` conserva fallo heredado (`ctest-selective.log`) |
| Tamaños C++ | Mismos **9 excesos heredados**, sin subir límites (`cpp-sizes.log`) |
| Formato C++ automático | Herramienta invocada, no ejecutable por faltar clang-format 22.1.3 fijado (`format.log`); sin instalar herramientas globales |
| Standalone real | Build abierta con executableURL del repositorio verificada (PID inicial 5723). **Usuario confirmó** que abre diálogo, guarda y el PDF se ve bien |

Se usa el mismo target CMake/herramientas de fases previas. No hay cambios core/DSP,
protocolos de guitarra, paquetes npm, lockfiles o submódulos. Los cambios nativos son
solo editor + helper de impresión y su registro CMake ARC. La copia del helper JS
oficial JUCE ya presente en el submódulo no añade otro framework o motor PDF.

El harness nativo enlaza el **mismo helper/archivo estático del producto**. Sustituye
solo la respuesta de NSSavePanel por un destino de caché para automatizar pruebas;
WKWebView, fuentes, NSPrintOperation, validación y escritura/reemplazo son reales.
Se verificó también la cancelación sin archivo. El documento de tres páginas es una
prueba sintética de paginación, no una certificación de un corpus completo de canciones
largas. El recorrido visible de guardado lo confirmó separadamente el usuario.

La impresión conserva encabezado/metadatos mediante HTML escapado independiente
del perfil; alphaTab dibuja sistemas sin duplicar título/álbum/artista. La fuente
Bravura va embebida y el crédito alphaTab permanece en el papel. Los SVG completos
no dependen de lo visible en pantalla, y no incluyen cursor/selección. Se revisaron
notas, tablatura y cortes entre sistemas en las páginas renderizadas con PDFKit.
No estaban disponibles pdftoppm/pdfinfo; se usaron las APIs incluidas en macOS sin
instalar herramientas del sistema, siguiendo la revisión visual de la skill PDF.

Incidencias de desarrollo preservadas: tipos de NodeList/Map y control-regex de ESLint
se corrigieron; el primer test buscaba atribución solo en SVG, por lo que se añadió
crédito explícito al documento. Una automatización inicial intentó NSSavePanel.ok
(no implementado en macOS 27) y falló en el **harness**, no en SoundShed; se sustituyó
por la respuesta simulada del selector. La revisión posterior encontró título ausente
en Notation y lo hizo independiente del perfil. Una espera fija de 900 ms del cursor
se sustituyó por esperar cambio real, conservando el límite de la prueba.

Pendiente: overwrite con confirmación visible y destinos especiales/volúmenes,
macOS mínimo y formatos plugin, archivos grandes, impresión bajo carga, continuidad
de guitarra NAM+IR+FX con hardware y matrices previas. El usuario no disponía de
hardware en su última confirmación. No se repitió A/B offline ni suite core completa.
La exportación actual es macOS; otras plataformas muestran disponibilidad explícita.


## Rediseño con referencia correcta — 2026-11-21

El usuario aclaró que había enviado imágenes equivocadas y aportó el mockup
«Interfaz de práctica Guitar con partitura ampliada.png». Este incremento rehace
la apariencia de los controles, además del reparto de panel anterior. Referencia
actualizada en producto/aceptación antes de implementar. HEAD de entrada al rediseño
`53e7b481926a02ba722b1a9e762dcda044ea3705`, con cambios de layout previos conservados.

Tarjeta con borde naranja, encabezado con icono, toolbar unificada con transporte,
sliders temáticos, tarjetas paralelas Practice Tools/Track Mixer y filas MIDI con
estados de color/texto. Papel y créditos alphaTab intactos. Opciones heredadas en
Playback source; navegación/zoom conservados. A 800 px las tarjetas se apilan.

Evidencia local `.cache/score-redesign-2026-11-21/`:

| Comprobación | Resultado |
| --- | --- |
| UI build + verify final | **178 archivos / 1.497 pruebas aprobados**, tipos, lint y checks incluidos (`ui-verify-final.log`) |
| Layout final | Typecheck/ESLint y **4/4** tests afectados aprobados; límite de altura descuenta márgenes de tarjeta |
| WKWebView ancho | **Aprobado**: se solicitaron 1672 px y macOS limitó la ventana a **1470 px** (`wk-wide/wk-report.json`); captura inspeccionada frente a referencia |
| Captura final ancha | **Aprobada**, `wk-preview/wk-score.png`; incluye sliders finales y conserva la regresión musical |
| WKWebView estrecho | **Aprobado a 800 px** (`wk-800/wk-report.json`), captura con sliders finales y disposición apilada inspeccionada |
| Regresión musical | AudioWorklet/PCM, volumen, Play/Pause/Stop, velocidad, dos vueltas de loop, Mute/Solo, cursor, zoom/compases, formatos, 20 ciclos, modo/reintento y liberación aprobados |
| Standalone Release | **Build ARM64 aprobado** (`standalone-build.log`), assets comparados (`bundle-check.json`) |
| Apertura real | PID inicial **90565**, executableURL verificada bajo el repositorio (`standalone-launch.log`); no se reutilizó la copia de Aplicaciones |

La captura WebKit usa el ejercicio original Guitar/Bass y bridge simulado; permite
comparar presentación pero no sustituye guitarra real. Se solicitó confirmación
visual del usuario en SCORE de la nueva ventana. La escucha/continuidad con interfaz
real y las matrices anteriores siguen pendientes; no se repitió CTest ni A/B DSP por
este ajuste de presentación. StartupPresetDeferralTests continúa registrado como
heredado. Sin cambios DSP, backing track, dependencias o configuración global; sin
commits/push ni cambios al índice del usuario.


## Ajuste visual según captura — 2026-11-21

Referencia: imagen adjunta del usuario (disposición, no contenido musical/preset).
HEAD `cb8571a4a6f436171d77cfff856fd39019fd53d1`; las herramientas de práctica
anteriores estaban staged al comenzar. Se conservó el índice y no hubo commits/push.
Especificación GP-LAYOUT-01…03 escrita antes del cambio.

El panel ahora abre ampliado a todo ancho, con Restore/Hide como en la captura.
Restore vuelve al reparto vertical: área de amplificador arriba y Score debajo,
separador horizontal que ajusta altura (píldora central), mínimos 160/220 px y
altura recordada en sesión. Practice tools empieza abierto. Se conserva el tema
configurado; no se cambió canción, preset, branding ni preferencias del usuario.

Evidencia local en `.cache/score-layout-2026-11-21/`:

- Standalone Release **arm64 aprobado**, `standalone-build.log`; assets coinciden
  (`bundle-check.json`), abierto con NSWorkspace (PID inicial 87570). La inspección
  AX mediante Computer Use agotó su espera; no se afirma revisión visual automática
  de la ventana nativa. Confirmación visual final en Standalone pendiente del usuario.
- UI build y verify: **178 archivos / 1.497 tests aprobados**, tipos, lint, checks.
- WKWebView 800 px: **aprobado**, `wk-800/wk-report.json`, mismo arrastre y regresiones.
- Tras ajustar la apertura ampliada: typecheck/ESLint y **4/4** tests de layout
  aprobados (altura, cancelación, teclado, Restore y redimensionado de ventana).
- WKWebView 1200 px: **aprobado**, `wk-final/wk-report.json`. Panel a todo ancho,
  arrastre vertical nativo, límites, Restore, render GP3–8, vistas, zoom/compases,
  20 ciclos y toda la regresión musical (velocidad, loop, volumen, Mute/Solo,
  recursos, cambio de modo/reintento y cursor); tema oscuro y captura inspeccionada.

Las primeras ejecuciones dejaron evidencia de SVG diferido con el viewport fuera
del área visible (`wk-1200`, `wk-1200-top`, `wk-layout-diagnostic`). Al abrir ampliado
como la referencia el contenido es visible inicialmente. Además se corrigió el
viewport maximizado que con height:auto crecía hasta el contenido entero, anulando
scroll por compases (`wk-expanded`). Ahora tiene altura acotada responsive; la
repetición aprobó navegación y ausencia de solapamiento de filas. Se conserva lazy
rendering y la instancia alphaTab, sin instrumentación de producto nueva.

No hubo cambios de DSP, transporte o dependencias. No se repitió CTest por este
ajuste de layout: StartupPresetDeferralTests y las verificaciones de guitarra con
hardware pendientes siguen documentados en las secciones anteriores.


## Herramientas de práctica — 2026-11-21

Entrada `cb8571a4a6f436171d77cfff856fd39019fd53d1`, árbol limpio (incremento anterior
incorporado por el usuario). Especificación y GP-PRACTICE-01…05 antes del código.
Evidencia en `.cache/score-practice-2026-11-21/`; sin commits/push ni cambios globales.

| Validación | Resultado |
| --- | --- |
| UI completa | **178 archivos / 1.497 pruebas aprobados**, frente a 177/1.488; tipos, lint y checks incluidos (`ui-verify-final2.log`) |
| Controller de práctica | Ocho tests nuevos: velocidad, rangos/repeticiones/límites, Solo, canales compartidos y ciclo de vida; test adicional Stop a A |
| Regresión selectiva core Debug | **2/3**: PracticeTabMessagesTests y PracticeToolCrossfadeTests pasan; mismo StartupPresetDeferralTests heredado (`ctest-targeted.log`) |
| Standalone Release arm64 | **Build aprobado** (`standalone-build-final.log`), assets coinciden (`bundle-check.json`), aplicación abierta mediante NSWorkspace (PID inicial 82289) |
| WebKit final estrecho | **Aprobado** a 800 px (`wk-800-layout/wk-report.json`): velocidad, dos vueltas, Stop a A, Mute/Solo y layout sin solapamiento |
| Rango visual | **Aprobado**: geometría y fondo de selección visibles (`wk-final/wk-report.json`), dos vueltas reales y ciclo de vida completo |
| WebKit ciclo de vida | **Aprobado** a 1200 px (`wk-1200-lifecycle/wk-report.json`): modo/reintento conserva estado y nueva canción lo reinicia |
| Cambios nativos/DSP | Ninguno; CTest usa el binario Debug anterior, sin fuentes nuevas. No se repitió suite core completa ni A/B offline |

Se verificaron fuentes/tipos alphaTab **1.9.0 instalado**. La velocidad cambia el
secuenciador MIDI, sin tocar pitch/transpose, muestras del SoundFont ni DSP JUCE.
La posición y duración son las notificadas por AlphaSynth y escalan con el tempo.
La revisión de afinación audible sigue separada de la medición de duración/PCM.

WKWebView ancho inicial (`wk-1200/`) aprobó los controles reales, duración de
57.600 ms a 50 %, cambio a 150 % en marcha, dos vueltas de A=2/B=2, desactivar rango
y seek fuera de él. Mute de guitarra deja señal de bajo; silenciar ambas da PCM
cero; Solo temporal vuelve a producir señal y salir restaura los silencios. Se
mantienen los casos de volumen general, cursor, distribución, formatos GP3–8,
20 ciclos, error SoundFont y liberación de workers/contextos. No hubo órdenes al
backing track ni cambios de presets/parámetros en el bridge simulado.

La revisión identificó Stop a A como posición válida del loop: se eliminó el cero
forzado del supervisor. También se limpia el mensaje de loop al cambiar canción.
La vista estrecha encontró render diferido sin SVG cuando el viewport quedaba fuera
de pantalla (`wk-800/`, `wk-800-final/`, `wk-800-compact/` preservan los fallos).
Se agruparon las herramientas en un desplegable inicialmente cerrado y el runner
mantiene visible el viewport mientras espera el SVG, como exige el lazy rendering
de alphaTab. No se desactivó el renderer lazy ni se introdujo otro motor.

El build utilizó el mismo target/toolchain/configuración arm64 y el empaquetado
POST_BUILD heredados. Tras añadir el color del resaltado A–B se copió únicamente
la hoja CSS final al bundle con `cmake -E copy_if_different`; la comparación confirma
que coincide. El proceso Standalone se abrió antes de ese último ajuste de estilo;
el color final se carga al volver a abrir la aplicación. La vista maximizada conserva al menos 180 px para la partitura y evita
comprimir las filas de herramientas; la hoja declara el color de at-selection,
porque alphaTab aporta su geometría pero no el color de la selección.

La prueba ampliada de modo (`wk-1200-final/`) esperaba solo posición positiva:
con A>1 esa posición ya existe antes del Play; falló una aserción prematura. El
runner ahora espera también Playing, y la repetición de ciclo de vida pasó.
La revisión manual de herramientas/afinación se solicitó tras abrir Standalone;
no se asume respuesta ni escucha nueva por el éxito del host aislado. Las comprobaciones del host aislado no incluyen la guitarra DSP ni
certifican instrumentos/técnicas fuera del corpus. Se mantienen pendientes escucha
50/100/150 con afinación, guitarra real NAM+IR+FX simultánea, CPU/latencia/memoria,
archivos grandes, matriz manual previa y persistencia real de volumen tras reinicio.
La licencia/procedencia SONiVOX previa no cambia; revisión antes de distribución.


## Usabilidad Score & Tab — 2026-11-21

HEAD inicial `530677ba635fb7d0ada7d5d7d92a8305a718269b`, árbol limpio: el usuario
incorporó el incremento AlphaSynth previo. Especificación y criterios GP-UX-01…05
se escribieron antes del código. Se conservan los pendientes y evidencia históricos.
Logs/reportes en `.cache/score-usability-2026-11-21/` (ignorados por Git).

| Validación | Resultado |
| --- | --- |
| UI `npm --prefix core/ui run build` y `run verify` | **177 archivos / 1.488 pruebas aprobados** frente a 176/1.482; tipos, ESLint, ciclos (0), estado, protocolo, tamaños y estilos aprobados (`ui-verify-final.log`) |
| Nuevas pruebas | Ganancia/Mute/preferencias y recreación de player; cuatro casos de layout por puntero/teclado/responsive |
| Standalone Release | **Build arm64 aprobado**, assets comparados con fuente (`standalone-build.log`, `bundle-check.json`); abierto normalmente, PID inicial 72349 |
| WKWebView 1200 px | **Aprobado**, arrastre nativo amplía panel, mínimos, Maximize/Restore, audio y Mute; `wk-1200-final/wk-report.json`; captura maximizada final `wk-1200-settled/` |
| WKWebView 800 px | **Aprobado**, separador oculto, disposición apilada, Maximize/Restore y audio/Mute; `wk-800/wk-report.json` |
| Core selectivo | **2/3 aprobados**: PracticeToolCrossfadeTests y PracticeTabMessagesTests; mismo StartupPresetDeferralTests heredado (`ctest-targeted.log`) |
| DSP/bridge/dependencias | Sin cambios C++/DSP, contratos, manifests, lockfiles o submódulos. Sin commits/push |

El build usa el CMake local/target de Fase 2 descrito abajo; se tocó únicamente el
`link.txt` generado para activar el empaquetado POST_BUILD heredado. Las pruebas core
reutilizan el binario Debug existente: no hay cambios en sus fuentes. No se repitió
la suite core completa ni A/B offline por este cambio de UI; la evidencia previa
permanece separada, incluido StartupPresetDeferralTests y los timeouts aislados.

En WebKit real se observó salida AudioWorklet y PCM no silencioso; tras Mute el pico
bajó de 0,00001 mientras el tiempo siguió avanzando, y Unmute recuperó señal con el
65 % seleccionado durante silencio. Cambiar distribución durante reproducción
conservó el reloj; no se enviaron órdenes al backing ni parámetros/presets. Se
mantienen 20 ciclos, importación GP3–8, errores, seek/cursor y recuperación SoundFont.
El host aislado no contiene DSP de guitarra y no certifica continuidad con hardware.

La primera automatización de arrastre falló porque enviaba down/move/up juntos;
`wk-1200/` conserva ese resultado. Se espaciaron 100 ms los eventos de su ventana
AppKit para permitir pointer capture, y la repetición pasó sin cambio de producto.
La captura del runner espera al render asíncrono antes de evaluar la vista maximizada.

La API se verificó en `alphaTab.d.ts` y `alphaTab.js` del paquete **1.9.0 instalado**:
`AlphaTabApi.masterVolume`/AlphaSynth admiten ganancia 0–1; no se llama a esa propiedad
en modo referencia. Valores de volumen/Mute usan `setSetting` y app settings del
host. Tests simulan llegada de preferencias y recreación; la persistencia completa
tras reinicio de la aplicación y la revisión manual de los nuevos controles se
registrarán cuando las confirme el usuario. No se afirma una escucha nueva por
el solo éxito del runner.

Se mantienen pendientes guitarra/interfaz con NAM+IR+FX, CPU/memoria sostenida,
archivos grandes, matriz manual y procedencia de SoundFont antes de distribución.


## Fase 2 — reproducción AlphaSynth, 2026-11-21

HEAD de entrada y de salida: `db9180eb24a85002f63defcd302b108cf88e1041`, Fase 1
incorporada por el usuario. Especificación, aceptación y ADR 0003 precedieron a la
implementación. Mismo Mac/toolchain documentado abajo; sin cambios DSP/C++, bridge,
versiones, lockfiles, submódulos o configuración global. Sin commits ni push.
Evidencia local en `.cache/phase2-2026-11-20/` (nombre conservado del inicio).

### Resultados y comparación

| Comprobación | Base Fase 1 | Resultado Fase 2 |
| --- | --- | --- |
| UI build + `npm --prefix core/ui run verify` | 175 archivos / 1.475 tests | **176 / 1.482 aprobados**, tipos/lint/checks incluidos (`ui-verify.log`) |
| Ajuste final de refresco del panel | — | Typecheck y ESLint aprobados; selección final **44/44 tests**, 3 archivos (`ui-targeted-final.log`); WKWebView con módulos finales |
| Standalone Release arm64 | Aprobado | **Build, relink/empaquetado y apertura aprobados** (`standalone-package.log`, `bundle-check.json`) |
| Core CTest Debug `-j4` | 186/187; StartupPresetDeferralTests | **184/187**: mismo Startup más AutomationSlotThreadTests y SteadyStateProfiler por timeout (`ctest.log/xml`) |
| Repetición aislada de los dos timeouts `-j1` | — | **2/2 aprobados**, 4,27 s (`ctest-isolated.log/xml`); no reproducidos de forma aislada |
| Analizador audio A/B | 18/18 | **18/18** (`audio-analysis-tests.log`); valida herramienta, no hardware |
| Pins / tamaños C++ | 13 pins; 9 excesos heredados | **13 pins válidos; mismos 9 excesos**, sin modificar límites (`dependency-pins.log`, `cpp-sizes.log`) |
| Señal DSP offline Debug | 21/21 WAV idénticos a Fase 0 | Evidencia previa conservada; no se repitió A/B ni se cambió código DSP en este incremento |
| AlphaSynth en WebKit real | No implementado | **AudioWorklet, PCM, transporte/cursor/seek y recuperación aprobados a 1200 y 800 px** |
| Standalone audible | Sin síntesis | **Confirmado por el usuario**: «Se escucha y funcionan los controles y el cursor» |

Los CTest reutilizan la build Debug existente: no hay cambios en fuentes C++ desde
la comparación Fase 1. `StartupPresetDeferralTests` conserva el fallo de rutas del
fixture en macOS descrito abajo. Los dos timeouts ocurrieron durante actividad
concurrente de build/UI; su causa no está aislada. Registrar ambos resultados,
sin presentar el pase aislado como una suite completa 186/187 nueva. No se detectó
una regresión persistente nueva en estas suites; eso no certifica concurrencia real.

### WKWebView y aplicación real

Reportes y capturas: `wk-audio-expanded/` (1200 px) y
`wk-audio-800-coordinates/` (800 px). El runner usa módulos/estilos de producción,
esquema `juce://juce.backend`, almacén efímero y bridge simulado. No ejecuta DSP de
guitarra. Resultados:

- AudioContext activo tras clic nativo confiable; `AudioWorkletNode` observado,
  dos cargas de Worklet por escenario y cero ScriptProcessor. Contexto seguro.
- Pico PCM medido 0,5461 (1200 px), 0,5594 (800 px), sin peticiones HTTP(S).
  Es evidencia de señal enviada a Web Audio; la escucha física se confirmó aparte.
- Play, Pause con tiempo estable y silencio, seek pausado/a 5 s y en marcha/a 12 s,
  Stop a cero y silencio, cursor animado. Sin autoplay al abrir.
- Referencia conectada: cero órdenes play/pause/seek por controles Guitar Pro;
  cambios de referencia no pausan la síntesis. Cambio de modo libera el contexto.
- Cierre durante audio, 20 ciclos y recuperación tras SoundFont 503. 32 contextos
  creados, 31 cerrados y uno final abierto; 62 workers creados, dos finales
  (render/synth), pico transitorio tres durante destrucción asíncrona. Cada Close
  espera cero contextos activos/workers antes de reabrir; no es medición de memoria.
- Siete fixtures GP3–8 siguen parseando/renderizando; el caso de sonido es el
  ejercicio original Guitar/Bass. No se certifica audio de todas las generaciones.

La primera prueba de audio a 800 px y su repetición no recibieron clic confiable
(`trustedPlay=false`, ninguna salida creada); se conservan en `wk-audio-800/` y
`wk-audio-800-recheck/`. Se corrigió solo el runner: activar su ventana antes del
clic y convertir coordenadas mediante NSView. La repetición final pasó, sin cambios
de producto para resolver ese fallo. La inspección de las capturas mantiene el
crédito alphaTab y los controles dentro del ancho.

Se abrió la build normal mediante NSWorkspace (PID inicial 62838); el usuario abrió
`reading-exercise.gp`, oyó notas y confirmó Play/Pause/Stop y cursor. El binario es
arm64 y su SHA256 es
`d8b8564d61758b7f61fe3dba9de61d0ea4a0e3019315ee2bde88c5dddb955841`.
`standalone-evidence.json` recoge esa confirmación y las diez comparaciones de assets
con el bundle. No se añadió instrumentación al producto. La ventana negra anterior
no fue informada en esta comprobación; su causa histórica sigue sin aislar.

El extracto de sesión confirma restauración del preset y no contiene un nuevo error
UI; sí contiene un error de recurso NAM temporal ausente durante un preview de tono.
No se alteró ese flujo ni se repararon recursos del perfil. No hay evidencia que lo
atribuya a AlphaSynth; queda registrado para distinguirlo de la escucha del visor.

### Reproducción de build y pruebas

Desde la raíz, usando los directorios ya configurados de Fase 0:

```sh
npm --prefix core/ui run build
npm --prefix core/ui run verify
.cache/phase0-toolchain/bin/cmake --build juce/builds-phase0-arm64 \
  --config Release --target SoundshedGuitar_Standalone --parallel 4
.cache/phase0-toolchain/bin/ctest --test-dir core/build-phase0-arm64 \
  -C Debug -j4 --output-on-failure --output-junit "$PWD/.cache/phase2-2026-11-20/ctest.xml"
.cache/phase0-toolchain/bin/ctest --test-dir core/build-phase0-arm64 \
  -C Debug -j1 --output-on-failure -R '^(AutomationSlotThreadTests|SteadyStateProfiler)$'
node --test tools/audio-ab/analysis.test.mjs tools/audio-ab/perf.test.mjs
node tools/check-dependency-pins.mjs
node tools/check-cpp-file-sizes.js
```

El empaquetado CMake heredado copia la UI en POST_BUILD del enlace. Un build
incremental solo TypeScript puede dejar assets anteriores en la `.app`. Se resolvió
sin cambiar CMake: tocar el `link.txt` generado y repetir el mismo target, activando
el enlace y la copia existente; luego comparar hashes de JS/HTML/CSS/SoundFont.
Para este generador Unix Makefiles:

```sh
touch juce/builds-phase0-arm64/CMakeFiles/SoundshedGuitar_Standalone.dir/link.txt
.cache/phase0-toolchain/bin/cmake --build juce/builds-phase0-arm64 \
  --config Release --target SoundshedGuitar_Standalone --parallel 4
open "juce/builds-phase0-arm64/SoundshedGuitar_artefacts/Release/Standalone/Soundshed Guitar.app"
```

El runner se compila y ejecuta según [pruebas](testing.md#reproducción-alphasynth),
con rutas de salida separadas para preservar fallos. El SoundFont y sus avisos se
verifican en [integración](integration.md#soundfont-local-de-fase-2).

### Pendientes conservados

- Guitarra/interfaz real con NAM+IR+FX simultáneos a AlphaSynth; frecuencia/buffer,
  salida predeterminada macOS frente al dispositivo JUCE, cortes, latencia y CPU.
  El usuario no tenía ese hardware en su última confirmación; no se afirma aprobado.
- Matriz manual de Fase 1 (diálogo/arrastre por formato, controles, recall con original
  movido, arranque frío sin red, recursos sostenidos y archivos grandes), A/B Release
  y rendimiento. La escucha nueva no cierra automáticamente esos criterios.
- ScriptProcessor/fallback, macOS mínimo y fidelidad MIDI extensa no comprobados.
- Procedencia completa de las muestras SONiVOX antes de publicación; licencia
  declarada Apache-2.0 y avisos empaquetados no sustituyen esa revisión.

No hay bloqueo de build ni de reproducción básica. El incremento está implementado
y tiene evidencia técnica/manual de escucha; la aceptación completa permanece
parcial en [aceptación](acceptance.md).


## Fase 1 — 2026-11-20

HEAD de entrada: `72294ee2ac0206066c831ab71e57b7f9fe2f3916` (árbol limpio).
La base de producto sigue siendo `a9f4fec1123d51218e090decaceec44c455740b5`.
Especificación y aceptación se actualizaron antes de implementar. No se cambiaron
DSP, versiones npm, lockfile, CMake ni submódulos; no hubo commits/push ni cambios
globales. Mismo entorno macOS arm64 y tooling de Fase 0, detallado más abajo.
Los logs están en `.cache/phase1-2026-11-19/`; se conserva el nombre del directorio
inicial aunque la ejecución y este informe se completaron el día 20.

### Resultado frente a la base

| Comprobación | Fase 0 | Fase 1 / evidencia local |
| --- | --- | --- |
| Standalone Release arm64 | Build aprobado | **Aprobado**, `standalone-build.log`; `lipo -archs`: arm64 |
| UI build, tipos y lint | Aprobados | **Aprobados**, `ui-build.log`, `ui-results.json` |
| Vitest | 172 archivos / 1.455 tests | **175 archivos / 1.475 tests aprobados**; parser real, cargas concurrentes y respuestas tardías añadidos |
| Checks UI | Todos aprobados | Ciclos, estado, protocolo, presentación, pickup sensing, tamaños y estilos **aprobados** |
| Core Debug / CTest | 186/187 | **186/187**, salida 8; solo `StartupPresetDeferralTests`; `ctest-result.json`, `ctest.xml` |
| Pruebas del analizador A/B | 18/18 | **18/18**, `audio-analysis-tests.log` |
| Señal offline | Sin comparación ejecutada | **21/21 WAV idénticos por SHA256**, siete cadenas × DI/impulso/silencio; `audio-comparison.json` |
| Pines | 13 aprobados | **13 aprobados**, `dependency-pins.log`; gitlinks JUCE/Eigen sin cambios |
| Tamaños C++ | 9 incumplimientos | **Los mismos 9**, salida 1, `cpp-sizes.log`; sin elevar presupuestos |
| Recursos del bundle | alphaTab 1.9.0 y Bravura locales | Build copia 6/6 vendor; UI candidata y bundle coinciden, `bundle-ui-check.json` |

`StartupPresetDeferralTests` conserva el problema de rutas del fixture macOS
explicado en Fase 0. No se corrigió ni ocultó. Las suites prioritarias de grafos,
mixer, presets, NAM/IR, automatización, latencia y Practice Tool pasaron dentro de
CTest. No hubo fallos nuevos en estas suites; esto no resuelve por sí solo la
incidencia visual de arranque descrita a continuación.

La comparación de señal usó **Debug arm64, 48 kHz, buffer 64**, el binario de Fase 0
antes de reconstruir y el candidato después. Se mantuvieron assets, definición y
DI. No se ejecutaron el harness completo Release de dos worktrees ni el benchmark
`AudioPerf`; no se deducen latencia de dispositivo, rendimiento o continuidad de
UI+audio a partir de los hashes.

### Ejecución real e incidencia de ventana negra

La primera apertura de la candidata creó el proceso, pero el usuario confirmó una
ventana negra. El registro contenía `InvalidStateError: The object is in an invalid
state`, sin stack. **Esa apertura no se considera aprobada.** No hay evidencia para
atribuirla al visor o clasificarla como fallo heredado.

Se ejecutó el HTML completo en un host WKWebView independiente: llegó a `uiReady`,
retiró el splash y no registró errores (`full-ui-probe-result/`). Después, dos
reinicios normales del Standalone con diagnóstico temporal en el bundle generado
llegaron a UI completa; el segundo ejercitó el bridge nativo real:

- Importación, guardado por hash y respuesta de los siete fixtures; SVG visible en
  el DOM y pistas/compases esperados.
- Zoom 150 %, compás 12, pista Bass, vista combinada; Play activo y mismo preset.
- Archivo inválido: error controlado, retirada de notación anterior y reapertura
  correcta del ejercicio. No hubo error no capturado en ese recorrido.

Evidencia: `native-smoke.log`, `native-smoke.js` y offsets locales de la sesión.
Las líneas con origen `phase1-diagnostic`/`phase1-native-smoke` reutilizan el canal
existente de log de bootstrap: **son resultados del diagnóstico**, no nuevos
fallos de bootstrap. La prueba importa bytes por el mismo mensaje del arrastre;
no automatiza la selección de archivo en el diálogo del sistema.

Se restauró exactamente `index.html`, se borraron los dos scripts temporales del
bundle y se abrió la build normal (PID 57651). Ejecutable SHA256
`d8b8564d61758b7f61fe3dba9de61d0ea4a0e3019315ee2bde88c5dddb955841`.
**Confirmación visual recibida del usuario:** «veo la interfaz y se abre la
partitura». Confirma la recuperación del arranque y apertura en la build normal;
no se identificó la causa de la ventana negra inicial ni se afirma una corrección
definitiva. La sesión normal posterior no añadió errores al log durante la
revisión. No se añadieron hooks de diagnóstico al producto ni se cambiaron
permisos/dispositivos del Mac.

El usuario también indicó que no encuentra Play/Pausa para la partitura. La
implementación es de visualización y mantiene alphaTab en `EnabledExternalMedia`,
sin síntesis propia. Esta observación no valida reproducción: queda registrada
como expectativa fuera del alcance actual, explicitado en [producto](product.md).

### Corpus Guitar Pro y render WebKit

Procedencia, hashes y licencia en
[fixtures/README](../../core/ui/tests/fixtures/guitar-studio/README.md) y su manifiesto.
Los fixtures upstream conservan los bytes del tag alphaTab v1.9.0 y MPL-2.0; el
ejercicio multipista es original, generado con el exportador GP7+ instalado.

| Formato / fixture | Contenido esperado y comprobado por parser | WKWebView / bridge real |
| --- | --- | --- |
| GP3 `notes-gp3.gp3` | 1 pista, 1 compás, afinación estándar, trastes 1–4 | SVG / aprobado |
| GP4 `notes-gp4.gp4` | Igual | SVG / aprobado |
| GP5 `notes-gp5.gp5` | Igual | SVG / aprobado |
| GP6 `notes-gp6.gpx` | Igual | SVG / aprobado |
| GP7 `notes-gp7.gp` | Igual | SVG / aprobado |
| GP8 `barnumbers-gp8.gp` | Steel Guitar, 6 compases de silencios | SVG / aprobado; no acredita técnicas GP8 con notas |
| GP7+ `reading-exercise.gp` | 12 compases, Guitar/Bass, 6/4 cuerdas, 100 bpm | Ambas pistas y controles / aprobado |

No se certifica la fidelidad de todas las técnicas, repeticiones, archivos grandes
ni otros formatos que upstream admite. `.gp7` se añadió al filtro nativo para igualar
el arrastre; `.gp` es la extensión de los fixtures GP7/8, no se infiere versión por
extensión. MusicXML/Capella/alphaTex siguen disponibles, fuera de esta matriz GP.

El runner [wk-smoke.swift](../../tools/guitar-studio/wk-smoke.swift) carga módulos
reales, CSS y fixtures bajo `juce://juce.backend`, con CSP equivalente y respuestas
nativas **simuladas**. A 1200 y 800 CSS px pasó apertura, tres perfiles de pentagrama,
pistas, zoom, compases, movimiento del mismo panel, recuperación de error y
20 ciclos. Cada Close dejó cero workers; máximo uno simultáneo, uno al finalizar
con partitura abierta. No hubo peticiones HTTP(S) del visor ni mensajes de
transporte/audio por sus controles visuales. No es una medición de memoria RSS.

Informes y capturas: `wk-1200/wk-report.json`, `wk-800/wk-report.json` y sus
`wk-score.png`. La captura estrecha muestra partitura+tablatura y atribución alphaTab.
Ese host **no ejecuta el motor de audio**; se complementa con la prueba nativa
anterior, no se presenta como captura del Standalone.

### Reproducción y cobertura pendiente

Con las builds ya configuradas en Fase 0:

```sh
npm --prefix core/ui run build
npm --prefix core/ui run verify
.cache/phase0-toolchain/bin/cmake --build core/build-phase0-arm64 --parallel 4
.cache/phase0-toolchain/bin/ctest --test-dir core/build-phase0-arm64 -C Debug -j 4 --output-on-failure
.cache/phase0-toolchain/bin/cmake --build juce/builds-phase0-arm64 --config Release --target SoundshedGuitar_Standalone --parallel 4
```

Se ejecutaron individualmente todos los scripts de `verify` para conservar sus
salidas. Reproducción del runner WebKit y protocolo de audio en [pruebas](testing.md).

Pendientes: controles de lectura manuales, completar diálogo/arrastre por
formato, recall de proyecto con original movido, y la matriz de concurrencia con
hardware. El usuario confirmó que **no dispone ahora de hardware para comprobar
audio**. No se cambian dispositivos ni se marca MVP-03/MVP-08 como completo.
También faltan memoria/CPU bajo carga y macOS mínimo soportado. No hay bloqueo de
compilación o dependencia pendiente. Revisión final: `git diff --check` aprobado,
enlaces locales sin destinos rotos y cinco TOML válidos. El bundle restaurado
coincide con los archivos UI generados; no contiene scripts temporales.

Se utilizó revisión especializada de arquitectura para definir reutilización,
navegación y ciclo de vida. Otras revisiones delegadas terminaron por límite de uso;
el agente principal continuó análisis, implementación y pruebas. No se presenta
una revisión independiente final de cinco agentes que no ocurrió.

## Revalidación del 2026-11-18

HEAD al comenzar: `7863d35` (Fase 0 incorporada por el usuario); comparación del
producto contra `a9f4fec1123d51218e090decaceec44c455740b5`. Árbol inicialmente limpio.
Logs de esta ejecución en `.cache/phase0-2026-11-18/`, ignorados por Git.
El registro del 17 de noviembre se conserva más abajo como histórico, no como
estado actual de los prerequisitos.

| Comprobación actual | Resultado |
| --- | --- |
| Xcode Command Line Tools / SDK | Disponibles; una prueba C++20 con `clang++ -arch arm64` compiló y ejecutó; `file` confirmó Mach-O arm64 |
| CMake / CTest | **3.31.10**, instalados en `.cache/phase0-toolchain` mediante venv; sin instalación del sistema ni PATH global |
| Submódulos | **JUCE 9.0.5 y Eigen 5.0.1** inicializados en los SHA registrados; árboles limpios y sin cambios de gitlink |
| Standalone Release | **Build completado**, salida 0; `lipo` confirma **arm64**, versión 1.8.0 |
| Ejecución macOS | **Aplicación abierta**, confirmada por el usuario tras aceptar los avisos de macOS y micrófono; proceso y recursos/NAM verificados |
| npm | **192 paquetes instalados** desde el lockfile; versiones de manifiesto/lockfile sin cambios |
| UI build, typecheck, lint | **Aprobados**; HTML y vendor generados |
| Vitest | **172 archivos / 1.455 tests aprobados** |
| Core Debug / CTest | Build completo; **186/187 aprobados**, salida 8. `StartupPresetDeferralTests` falla también aislado |
| Checks UI | Ciclos, escrituras de estado, protocolo, presentación, pickup sensing, tamaños y estilos: **aprobados** |
| Assets alphaTab / Bravura | Versión instalada **1.9.0**; script, licencia, dos fuentes y OFL copiados idénticos a npm por SHA256 |
| Herramientas de comparación A/B | **18/18 tests aprobados**; no es procesamiento de audio real |
| Pines de dependencias | **13 dependencias comprobadas**, sin ramas flotantes |
| Perfiles Codex | **5/5 descubiertos e invocados** con selector nativo en sesión normal de solo lectura |
| Tamaños C++ | Persisten los mismos **9 fallos heredados**, sin modificar código ni límites |

### Resolución de descargas y herramientas aisladas

El sandbox devuelve `ENOTFOUND`/fallo DNS para los hosts externos. Con acceso de red
autorizado, npm, GitHub y PyPI respondieron HTTP 200. Se resolvió npm mediante caché
local, menos conexiones simultáneas y un timeout/reintento acotado, sin cambiar
registry, TLS, proxy, certificados ni versiones. Se conservaron los avisos sobre
ESLint deprecado y el script opcional de `fsevents`; no se autorizó globalmente la
ejecución de scripts ni se necesitó para compilar/probar la UI.

Comandos ejecutados desde la raíz (requieren acceso de red para descargar):

```sh
python3 -m venv .cache/phase0-toolchain
.cache/phase0-toolchain/bin/python -m pip install --disable-pip-version-check \
  --cache-dir .cache/pip --timeout 30 --retries 1 'cmake>=3.25,<4'
npm --prefix core/ui ci --cache /private/tmp/guitar-studio-npm-cache \
  --no-audit --no-fund --fetch-retries=1 --fetch-retry-mintimeout=1000 \
  --fetch-retry-maxtimeout=5000 --fetch-timeout=60000 --maxsockets=4
```

El rango resolvió a CMake 3.31.10; para reconstruir este mismo entorno usar
`cmake==3.31.10`. El venv es tooling local, no una dependencia nueva del producto.
Se ejecutaron `build` y todos los scripts de `verify` individualmente para registrar
cada resultado; `ui-results.json` y `ui-*.log` contienen sus códigos de salida.

El clonado completo de JUCE falló dos veces con `curl 56`, `curl 18`, `early EOF`
y `invalid index-pack output`. El siguiente comando, incluido su reintento interno,
completó ambos submódulos sin cambiar las revisiones:

```sh
git -c http.version=HTTP/1.1 submodule update --init --recursive --depth 1
git submodule status
```

`http.version` se aplica solo a ese comando; no se escribió configuración Git
global. Resultado: JUCE `d60b7a78030661574a615b586d9325ba7a7fa7dd`, Eigen
`bc3b39870ecb690a623a3f49149a358b95c5781d`.

El primer configure CMake estaba descargando todo el historial de nlohmann/json.
Se detuvo ese proceso y sus hijos propios (salida 143, cancelación deliberada),
para usar un checkout superficial del **mismo** tag mediante la opción estándar
de FetchContent, sin editar CMakeLists ni sustituir versiones:

```sh
git clone --depth 1 --single-branch --branch v3.11.3 \
  https://github.com/nlohmann/json.git .cache/phase0-sources/json-3.11.3
git -C .cache/phase0-sources/json-3.11.3 describe --tags --exact-match
git -C .cache/phase0-sources/json-3.11.3 rev-parse HEAD
.cache/phase0-toolchain/bin/cmake -S juce -B juce/builds-phase0-arm64 \
  -G 'Unix Makefiles' -DCMAKE_BUILD_TYPE=Release -DCMAKE_OSX_ARCHITECTURES=arm64 \
  -DFETCHCONTENT_SOURCE_DIR_NLOHMANN_JSON="$PWD/.cache/phase0-sources/json-3.11.3"
```

Tag verificado: `v3.11.3`; commit
`9cca280a4d0ccf0c08f47a99aa71d1b0e52f8d03`. El core independiente usa 3.12.0;
no reutilizar este override del host para cambiar esa versión del core.

Una segunda descarga completa repetía el historial de Eigen dentro de
AudioDSPTools. Se canceló ese configure (143) y se completó el submódulo usando
objetos Git locales, con `--dissociate` para no dejar dependencia de su almacén:

```sh
git -C juce/builds-phase0-arm64/_deps/nam_oversampler_audio_dsp_tools-src \
  submodule update --init --reference "$PWD/Dependencies/eigen" --dissociate \
  -- Dependencies/eigen
.cache/phase0-toolchain/bin/cmake -S juce -B juce/builds-phase0-arm64 \
  -G 'Unix Makefiles' -DCMAKE_BUILD_TYPE=Release -DCMAKE_OSX_ARCHITECTURES=arm64 \
  -DFETCHCONTENT_SOURCE_DIR_NLOHMANN_JSON="$PWD/.cache/phase0-sources/json-3.11.3" \
  -DFETCHCONTENT_SOURCE_DIR_NAM_OVERSAMPLER_AUDIO_DSP_TOOLS="$PWD/juce/builds-phase0-arm64/_deps/nam_oversampler_audio_dsp_tools-src"
```

El Eigen anidado quedó en su pin `6d829e766ff1b1ab867d93631163cbc63ed5798f`,
sin sustituirlo por Eigen 5.0.1. También se conservó el Eigen propio de NAM.
El configure final del host terminó correctamente; JUCE compiló `juceaide`.
Se mantuvo el aviso heredado de política CMP0177 de CLAP y la ausencia de clave
para búsqueda Jam; ninguno impidió generar el target Standalone.

Para el core se preparó `v3.12.0`, SHA
`55f93686c01528224f448c19128836e7df245f72`, y se reutilizaron las fuentes ya
descargadas por el host, con un directorio de compilación Debug independiente:

```sh
git clone --depth 1 --single-branch --branch v3.12.0 \
  https://github.com/nlohmann/json.git .cache/phase0-sources/json-3.12.0
phase0_core_deps=()
for phase0_dep in signalsmith_linear signalsmith_stretch stftpitchshift \
  neuralampmodelercore nam_oversampler_audio_dsp_tools guitarfx_miniz_src \
  guitarfx_minimp3_src guitarfx_sqlite_src guitarfx_wasmtime_src; do
  phase0_name=$(printf '%s' "$phase0_dep" | tr '[:lower:]' '[:upper:]')
  phase0_core_deps+=("-DFETCHCONTENT_SOURCE_DIR_${phase0_name}=$PWD/juce/builds-phase0-arm64/_deps/${phase0_dep}-src")
done
.cache/phase0-toolchain/bin/cmake -S core -B core/build-phase0-arm64 \
  -G 'Unix Makefiles' -DCMAKE_BUILD_TYPE=Debug -DCMAKE_OSX_ARCHITECTURES=arm64 \
  -DGUITARFX_CORE_BUILD_TESTS=ON \
  -DFETCHCONTENT_SOURCE_DIR_NLOHMANN_JSON="$PWD/.cache/phase0-sources/json-3.12.0" \
  "${phase0_core_deps[@]}"
```

Este configure también terminó correctamente. Las opciones son de esta build,
no cambios a CMakeLists, pins ni configuración global. `CI` no estaba definida;
se evitó así la selección universal del helper de CI. Logs:
`cmake-host-configure-final.log`, `cmake-core-configure.log` y el argv exacto en
`core-configure-command.json` bajo el directorio de evidencias local.

### Standalone arm64 y arranque

```sh
.cache/phase0-toolchain/bin/cmake --build juce/builds-phase0-arm64 \
  --config Release --target SoundshedGuitar_Standalone --parallel 4
lipo -archs 'juce/builds-phase0-arm64/SoundshedGuitar_artefacts/Release/Standalone/Soundshed Guitar.app/Contents/MacOS/Soundshed Guitar'
open 'juce/builds-phase0-arm64/SoundshedGuitar_artefacts/Release/Standalone/Soundshed Guitar.app'
```

Build: salida **0**; arquitectura: **arm64**. Ejecutable SoundShed 1.8.0,
bundle `com.soundshed.guitar`, SHA256
`a408beb4a28b8ff44c54e0c38ca2d73fbb843233691e583b173bb6318f134e5d`.
No se construyeron/instalaron plugins, instalador ni distribución firmada.
Se conservaron los warnings heredados del compilador; no impidieron el enlace.
El paquete contiene `index.html`, `dist/main.js`, alphaTab minificado, su licencia,
Bravura WOFF/WOFF2 y OFL idénticos al build UI por SHA256.

`open` terminó con salida 0. Se identificó el proceso por la ruta completa del
artefacto (PID 45801 en esta ejecución) y AppKit informó `finishedLaunching=true`,
`terminated=false`. El incremento del log desde el arranque registra carga de
recursos, motor NAM e inicialización/restauración de sesión. El perfil existente
emitió un aviso de último preset no encontrado y utilizó su preset predeterminado;
no se corrigieron ni reemplazaron datos del usuario. Lanzar la aplicación utiliza
su perfil normal `~/Library/Soundshed Guitar`.

Evidencia local: `standalone-build.log`, `standalone-artifact.json`,
`app-smoke.json` y `standalone-session-new.log`. Este último contiene únicamente
las líneas añadidas durante esta ejecución y no se versiona. La consulta automática
inicial no encontró ventanas en pantalla. Después, **el usuario confirmó que
aceptó los avisos de macOS y del micrófono y se abrió el programa**. Es evidencia
manual de apertura de la aplicación; no se confunde con validar render Guitar Pro,
entrada/salida de guitarra, latencia o continuidad de audio. El agente no cambió
permisos del sistema ni seleccionó dispositivos.

### Core Debug, regresión y límites

```sh
.cache/phase0-toolchain/bin/cmake --build core/build-phase0-arm64 --parallel 2
.cache/phase0-toolchain/bin/ctest --test-dir core/build-phase0-arm64 \
  -C Debug -j 4 --output-on-failure \
  --output-junit "$PWD/.cache/phase0-2026-11-18/ctest.xml"
.cache/phase0-toolchain/bin/ctest --test-dir core/build-phase0-arm64 \
  -C Debug -j 1 -R '^StartupPresetDeferralTests$' --output-on-failure
```

El build del core terminó con salida **0**. Los tests usan `-g`, `-arch arm64`
y aserciones activas, sin `NDEBUG`. CTest ejecutó los **187** casos registrados por
defecto en **200,90 s**: **186 aprobados y uno fallido**, salida **8**. La repetición
aislada del fallo tardó **0,17 s**, también salida **8**; no depende de ejecutar la
suite en paralelo. Logs: `core-build.log`, `ctest.log`, `ctest.xml`,
`ctest-result.json` y `ctest-startup-isolated.log` en la caché de evidencias.

Pasaron las suites prioritarias de grafos, mixer, presets, cambio sin cortes,
alineación de latencia, resampling NAM, automatización en tiempo real, IR cab/reverb,
bloqueo entre instancias, crossfade de Practice Tool e importación de tablaturas.
También pasaron `WasmEffectHostTests` y el smoke `SteadyStateProfiler`.
Esto acredita las invariantes comprobadas por la suite original; no certifica
latencia del dispositivo, fidelidad Guitar Pro ni concurrencia del visor con audio.

**Fallo heredado identificado:** `StartupPresetDeferralTests` prepara su fixture
en `root/Soundshed Guitar/data/v1/soundshed.db`
([línea de apertura](../../core/tests/StartupPresetDeferralTests.cpp)), mientras
`FileSystem::ResolvePlatformRootDirectory()` usa
`root/Library/Soundshed Guitar` en macOS. El helper aísla el perfil del test,
pero el fixture escribe en otra base de datos. Esta discrepancia explica la
ausencia del preset de prueba y es la causa probable a corregir/verificar en una
tarea acotada; no se aplicó un parche ni se marcó el test como aprobado.
Fuentes, tests y build scripts coinciden con la base inmutable. No se retocó DSP
ni se ocultaron los nueve fallos heredados del check de tamaños C++.

Los benchmarks/estrés optativos y DSP extendido permanecieron desactivados según
la configuración original. `AudioSnapshot` y `AudioPerf` compilaron, pero no se
ejecutó el harness A/B entre revisiones: no hubo cambios de producto y esa medición
pertenece a la validación del MVP. Los **18 tests del analizador** sí pasaron.

**Estado de salida:** sin bloqueo de herramientas, descarga, build o arranque.
Fase 1 puede comenzar con su validación especificada. Sigue pendiente resolver
o clasificar explícitamente el fallo del fixture antes de aceptar MVP-08, disponer
del corpus GP autorizado y medir render/continuidad de audio en hardware. Fase 0
no acredita una suite completamente aprobada ni el MVP operativo.

Revisión documental: cinco TOML válidos y **77 enlaces locales en 13 documentos**
sin destinos ausentes. `git diff --check` aprobado; el diff del producto contra
HEAD y la base original está vacío. Solo se actualiza documentación SDD; no hubo
commits ni push. Los artefactos/tooling/logs permanecen ignorados por Git.

### Agentes: pruebas del cliente instalado

Cliente Codex 0.169.0-alpha.11.1. La primera sesión no descubrió los perfiles por
falta de confianza del proyecto. El usuario autorizó explícitamente marcar **solo
este repositorio** como confiable con `codex exec --trust`; no se cambiaron otros
proyectos, modelos, permisos globales ni herramientas del sistema.

Tras esa autorización el cliente ofreció los cinco nombres en el selector nativo.
La prueba con `--ephemeral` falló al crear cada hijo con `no rollout found` para el
hilo padre. La repetición en sesión normal de solo lectura completó **5/5**.
Se contrastó el selector `agent_type` de cada llamada con el registro real del
cliente: no se usó un nombre de tarea como sustituto del perfil.

| Perfil | Hilo devuelto | Evidencia de respuesta |
| --- | --- | --- |
| `architecture` | `/root/architecture` | `tabView.ts:228`, `EnabledExternalMedia` |
| `functional_analysis` | `/root/functional_analysis` | `panel.ts`: arrastre, pista y vista |
| `security` | `/root/security` | `PracticeTabMessages.h:38`, 16.777.216 bytes |
| `qa` | `/root/qa` | `package.json:11`, `vitest run` (solo lectura) |
| `documentation` | `/root/documentation` | Título y fecha de `current-task.md` |

Sesión de comprobación: `01a1f0e7-b71f-72a0-a803-8a14ffe11b2f`.
Evidencia local saneada: `native-agents-proof.json`, resultado:
`native-agents-persistent-result.json`, ambos bajo el directorio de logs de esta
ejecución. No se versionan registros completos del cliente. Hubo como máximo tres
hijos activos a la vez; todos finalizaron. El cliente no ofrece cierre explícito
de hilos, por lo que no se afirma su eliminación. El aviso de timeout al refrescar
el catálogo de modelos no impidió esta prueba.

Los TOML no necesitaron cambios. Usar sesión normal para esta comprobación con
esta versión del cliente. La confianza autoriza configuración local de Codex/MCP;
no sustituye políticas administradas ni se extendió a otros proyectos.

## Registro histórico — 2026-11-17

Fecha local: **2026-11-17, America/Santiago**. Repositorio:
`soundshed-guitar-studio`, origin `https://github.com/ChrisContrerasDevops/soundshed-guitar-studio.git`.
Base HEAD: `a9f4fec1123d51218e090decaceec44c455740b5`; árbol inicialmente limpio.
No se cambió origin, no se hizo commit/push y no se lanzó la aplicación ni se
instalaron plugins. Los resultados siguientes no certifican todavía el MVP.

### Entorno observado

| Comprobación | Resultado |
| --- | --- |
| `uname -m` | `arm64` |
| `sw_vers` | macOS 27.2.1, build 26B131 |
| `xcode-select -p` | `/Library/Developer/CommandLineTools` |
| `xcrun --show-sdk-version` | 27.2 |
| `clang --version` | Apple clang 21.0.0, target arm64-apple-darwin27.2.0 |
| `node --version` / `npm --version` | v24.22.2 / 11.19.1; Node 24 coincide con CI UI |
| `cmake --version` / `ninja --version` | No encontrados en PATH; Ninja es opcional |
| `python3 --version` | 3.9.6; parser TOML disponible como `pip._vendor.tomli` |
| `codex --version` | 0.169.0-alpha.11.1 |
| `git submodule status` | JUCE y Eigen sin inicializar (prefijo `-`) |

Revisiones registradas: JUCE `d60b7a78030661574a615b586d9325ba7a7fa7dd`;
Eigen `bc3b39870ecb690a623a3f49149a358b95c5781d`.
No se descargaron ni alteraron esos submódulos en Fase 0.

### Resultados ejecutados

Todos los comandos parten de la raíz, salvo donde se indica `core/ui`.

| Comando / comprobación | Resultado | Límite de la evidencia |
| --- | --- | --- |
| `bash -n build_macos.sh` | Aprobado | Sintaxis solamente; no ejecuta packaging |
| `cmake -S juce -B juce/builds-phase0-arm64 -DCMAKE_BUILD_TYPE=Release -DCMAKE_OSX_ARCHITECTURES=arm64` | Bloqueado, salida 127: `command not found: cmake` | No hubo configuración ni compilación C++ |
| `npm ci --cache /private/tmp/guitar-studio-npm-cache --no-audit --no-fund --fetch-retries=0 --fetch-timeout=15000` en `core/ui` | Falló, salida 1: `ENOTFOUND registry.npmjs.org` | Red del sandbox |
| Mismo `npm ci`, timeout 20000, con acceso de red autorizado | Falló, salida 1: `FETCH_ERROR`, timeout descargando `keyv-4.5.4.tgz` | La instalación no terminó; puede quedar `node_modules` parcial e ignorado |
| `npm run build` en `core/ui` | Bloqueado, salida 127: `tsc: command not found` | No hay bundle UI verificado |
| `npm run verify` en `core/ui` | Bloqueado al primer typecheck: `tsc: command not found` | ESLint/Vitest y checks posteriores de esa cadena no ejecutados |
| `node --test tools/audio-ab/analysis.test.mjs tools/audio-ab/perf.test.mjs` | **18/18 aprobados** | Tests del analizador, no render del motor |
| `node tools/check-protocol.mjs` | **Aprobado**, 219 tipos UI→engine, 141 engine→UI; GUID coincidente | Coherencia estática de protocolo |
| `node tools/check-cpp-file-sizes.js` | **Fallo heredado**, nueve archivos sobre presupuesto | No se elevan límites ni se corrige código en Fase 0 |
| Parser TOML y campos nativos | **5/5 perfiles válidos**, nombres únicos | No prueba activación en una sesión nueva |
| Enlaces locales de documentación | **72 enlaces válidos en 13 documentos** | Comprobación de destinos locales, no disponibilidad futura de fuentes web |
| `git diff --check` y comparación de fuentes/manifiestos contra HEAD | **Aprobados**, producto sin cambios | Solo documentación y perfiles nuevos; README enlaza el índice |
| CTest, A/B de señal, perf, arranque WKWebView y audio real | No ejecutados | Requieren build/dependencias y, para audio real, hardware |

Logs de npm locales, no versionados:
`/private/tmp/guitar-studio-npm-cache/_logs/2026-11-18T01_49_36_543Z-debug-0.log`
y `2026-11-18T01_49_57_004Z-debug-0.log` en el mismo directorio.
Sus nombres usan UTC; corresponden al 17 de noviembre en Santiago. No se incluyen
logs completos ni secretos en el repositorio.

Fallos de tamaño observados en archivos sin modificar:

| Archivo | Líneas / presupuesto |
| --- | --- |
| `core/src/dsp/effects/IRCabEffect.h` | 2543 / 2500 |
| `core/src/dsp/effects/WasmEffect.cpp` | 2480 / 2250 |
| `core/tests/WasmEffectHostTests.cpp` | 1938 / 1500 |
| `core/src/automation/AutomationSlotTable.cpp` | 1556 / 1500 |
| `core/tests/Tone3000ResourceWorkflowTests.cpp` | 1047 / 800 |
| `core/tests/ResourceFilePathTests.cpp` | 850 / 800 |
| `core/src/controller/internal/PresetArchiveSupport.cpp` | 820 / 800 |
| `core/src/controller/PluginControllerHostState.cpp` | 817 / 800 |
| `core/src/dsp/SignalGraphExecutor.h` | 801 / 800 |

### Reproducción una vez resueltos los prerequisitos

Disponer de CMake ≥3.25, Command Line Tools, Node 24 y red para npm, submódulos,
CPM/FetchContent y bundles Wasmtime. No hace falta Ninja con Unix Makefiles.
No asumir que resolver el primer bloqueo garantiza que no existan otros.

```sh
git submodule update --init --recursive
npm --prefix core/ui ci
npm --prefix core/ui run build
npm --prefix core/ui run verify
cmake -S juce -B juce/builds-phase0-arm64 \
  -DCMAKE_BUILD_TYPE=Release -DCMAKE_OSX_ARCHITECTURES=arm64
cmake --build juce/builds-phase0-arm64 \
  --config Release --target SoundshedGuitar_Standalone --parallel 4
lipo -archs 'juce/builds-phase0-arm64/SoundshedGuitar_artefacts/Release/Standalone/Soundshed Guitar.app/Contents/MacOS/Soundshed Guitar'

cmake -S core -B core/build-phase0-arm64 \
  -DCMAKE_BUILD_TYPE=Debug -DCMAKE_OSX_ARCHITECTURES=arm64 \
  -DGUITARFX_CORE_BUILD_TESTS=ON
cmake --build core/build-phase0-arm64 --parallel 4
ctest --test-dir core/build-phase0-arm64 -C Debug -j 4 --output-on-failure
```

Al cerrar el registro del 17, estos comandos de recuperación **no se habían
ejecutado después del bloqueo**. Revisar
`CI` antes de configurar: `juce/cmake/PamplejuceMacOS.cmake` fuerza universal para
Release si la variable está definida, incluso vacía. Comprobar la arquitectura
del artefacto con `lipo`, no solo el flag.
Los directorios propuestos están ignorados por las reglas existentes. El CMake
heredado tiene `COPY_PLUGIN_AFTER_BUILD FALSE`.

No usar el helper de distribución como requisito de aceptación Standalone:
`build_macos.sh` predetermina universal+pkg y solicita AAX aunque no haya SDK.
`--native --no-pkg` no elimina esa solicitud. No se modificó ni ejecutó su limpieza
de staging. Los SDK/formats adicionales y firma se evalúan cuando se distribuya.

### Documentos y agentes

Se comprueban cinco archivos TOML con parser real, campos obligatorios no vacíos,
nombres únicos y correspondencia nombre/archivo. Se revisan enlaces locales de los
documentos nuevos y alcance del diff contra HEAD. El formato autónomo está descrito
en la [documentación oficial](https://learn.chatgpt.com/docs/agent-configuration/subagents).
No hay `config.toml` nuevo ni cambios de preferencias globales.

Comando de comprobación de los perfiles, desde la raíz:

```sh
python3 - <<'PY'
from pathlib import Path
import pip._vendor.tomli as tomli
paths = sorted(Path('.codex/agents').glob('*.toml'))
assert len(paths) == 5
names = set()
for path in paths:
    data = tomli.loads(path.read_text())
    assert set(data) == {'name', 'description', 'developer_instructions'}, path
    assert all(isinstance(v, str) and v.strip() for v in data.values()), path
    assert data['name'] == path.stem and data['name'] not in names, path
    names.add(data['name'])
print('5 perfiles TOML válidos')
PY
git diff --check
git diff --exit-code HEAD -- core juce nanoq android ios tools build_macos.sh .gitmodules .github
git status --short
```

La sintaxis y estructura no prueban descubrimiento en una sesión nueva del cliente.
La activación de esos cinco perfiles queda por comprobar al abrir el proyecto;
las auditorías delegadas de Fase 0 fueron agentes de la sesión, no una prueba de
invocación de los TOML recién creados. El helper de manual Codex falló por DNS;
el formato se contrastó con la documentación oficial mediante navegación web.
