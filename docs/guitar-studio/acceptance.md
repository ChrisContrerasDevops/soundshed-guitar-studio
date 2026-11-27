# Criterios de aceptación

## Fase 0: preparación

| ID | Criterio | Evidencia / estado |
| --- | --- | --- |
| P0-01 | SDD y cinco subagentes nativos configurados | [Índice](README.md), [AGENTS](../../AGENTS.md), [TOML](../../.codex/agents/); **5/5 invocados**, evidencia en validación |
| P0-02 | Arquitectura y dependencias reales identificadas | [Arquitectura](architecture.md), SHA base y visor heredado identificados |
| P0-03 | Compilación verificada o bloqueo reproducible | **Build Standalone Release arm64 y core Debug completados**; aplicación abierta, confirmada por el usuario; [validación](validation.md) |
| P0-04 | Alternativas, licencias y mantenimiento evaluados | [Integración](integration.md), [ADR 0002](../adr/0002-reuse-alphatab-viewer.md), posteriormente autorizado para Fase 1 |
| P0-05 | MVP y roadmap definidos | [Producto](product.md), [roadmap](roadmap.md) y criterios MVP siguientes |
| P0-06 | Estrategia contra regresiones de audio | [Pruebas](testing.md), distinción entre A/B offline y continuidad en vivo |
| P0-07 | Próxima tarea ejecutable preparada | [current-task](../current-task.md), con prerequisitos y salida |
| P0-08 | Comportamiento y motor conservados | Diff limitado a documentación/agentes; sin commits/push ni cambios de código, manifiestos o submódulos |

Los resultados y limitaciones de validación se mantienen en un solo lugar:
[validation.md](validation.md). P0-03 admite bloqueo documentado por definición;
ninguna fila de Fase 0 certifica los criterios MVP.

## MVP: evidencia exigida antes de declararlo operativo

Fase 1 implementada, con aceptación parcial al 2026-11-20. La matriz por generación
en [validación](validation.md) distingue parser, render y recorrido nativo; las
comprobaciones manuales pendientes impiden declarar aprobado todo el MVP.

| ID | Escenario y resultado observable | Verificación |
| --- | --- | --- |
| MVP-01 | Dado cada fixture autorizado GP3/4/5/GPX6/GP7/GP8, abrirlo por diálogo y arrastre muestra pista, compases, notas y tablatura esperados; no se confunde una extensión con el formato real | Matriz por formato, hash/procedencia y comparación visual |
| MVP-02 | Score abre el mismo visor desde la navegación principal; con archivo multipista, cambiar pista y alternar Tab / Notation + Tab / Notation mantiene legibilidad. Zoom 50–200 %, anterior/siguiente e ir a un compás desplazan la vista sin seek/play; se conservan límites válidos al cambiar pista/zoom | WKWebView, controles accesibles por teclado, tamaño habitual y ventana estrecha; ningún mensaje de transporte por navegación visual |
| MVP-03 | Con NAM+IR+FX activos, abrir/cerrar, cambiar vista y desplazar partitura no altera preset, parámetros, dispositivos ni audio; no inicia síntesis automáticamente (Fase 2 permite iniciarla explícitamente) | Estado antes/después, señal y sesión de concurrencia |
| MVP-04 | Cancelar, abrir vacío/corrupto/incompatible o importar más de 16 MiB produce cancelación/error controlado; luego se puede abrir uno válido. Cerrar o reemplazar durante carga no reabre una instancia obsoleta | Casos límite y recuperación; comprobar frontera de tamaño antes de leer en JS, base64, respuestas tardías y una sola instancia |
| MVP-05 | Desde arranque frío sin red, se abre archivo local sin backing track y se cargan partitura, worker y Bravura desde el paquete | Inspección de recursos/red; sin CDN ni servicio de conversión |
| MVP-06 | Guardar y reabrir un proyecto existente con partitura recupera su binding; un proyecto sin partitura y un preset anterior conservan comportamiento | Recall con original movido, sin migración incompatible |
| MVP-07 | La vista respeta créditos y el bundle de prueba conserva avisos/licencias; los requisitos de fuente y distribución quedan documentados, sin exigir publicación | Revisión de UI, contenido del bundle y evaluación de integración |
| MVP-08 | Suite core y comparaciones A/B no muestran cambios injustificados de señal, latencia o colas; la interacción con visor no agrega cortes o incumplimientos de plazo | Protocolo de [pruebas](testing.md), con baseline y resultados |
| MVP-09 | Repetir apertura/cierre, ocultar/restaurar ventana y recuperarse de error no acumula indefinidamente memoria/workers ni deja la UI bloqueada | Serie de 20 ciclos, registro de recursos antes/después |

### Estado de ejecución de Fase 1

| Criterio | Evidencia alcanzada | Pendiente |
| --- | --- | --- |
| MVP-01 | Siete fixtures; parser real, SVG en WebKit y mensaje de importación con bridge nativo real; usuario confirma apertura de la partitura indicada | Completar diálogo y arrastre manual por generación; GP8 probado con silencios |
| MVP-02 | Panel único, zoom, compases, pistas y tres vistas comprobados; WebKit a 1200/800 px; controles sin mensajes de transporte; usuario confirma interfaz y partitura visibles en build normal | Comprobación manual de todos los controles de lectura y Play |
| MVP-03 | Preset sin cambios y Play activo en smoke nativo; DSP sin modificaciones | Señal de guitarra, ajustes de efectos y continuidad con interfaz real |
| MVP-04 | Tests de errores/límites/correlación y recuperación tras archivo inválido en Standalone | Matriz manual de diálogo/arrastre y archivos grandes representativos |
| MVP-05 | Worker, script y fuentes locales; cero peticiones HTTP(S) en runner | Arranque frío completo sin red, sin cambiar configuración global automáticamente |
| MVP-06 | Tests de importación/recall por hash y bindings existentes aprobados; esquema persistido intacto | Proyecto real reabierto con original movido |
| MVP-07 | Créditos visibles, vendor/licencias conservados y corpus con procedencia | Revisión de distribución cuando se autorice publicar |
| MVP-08 | CTest 186/187, mismo fallo heredado; 21 WAV Debug idénticos; sin fallos nuevos en suites | A/B Release/perf y matriz de audio+UI con hardware; incidencia de arranque aún sin causa aislada |
| MVP-09 | 20 ciclos en WebKit por ancho, cero workers después de Close y máximo uno activo | Memoria/CPU sostenida, minimizar/restaurar Standalone y archivo grande |

Si un formato o entorno no cumple, registrar la brecha y decidir explícitamente
si se corrige o se reduce la matriz soportada. No marcar el conjunto aprobado con
fixtures faltantes, tests simulados o solo un build satisfactorio.

## Fase 2 — reproducción básica

| ID | Criterio observable | Evidencia requerida |
| --- | --- | --- |
| GP-AUDIO-01 | El fixture Guitar/Bass genera señal audible con AlphaSynth y SoundFont local | PCM no silencioso en WebKit real y escucha manual del Standalone |
| GP-AUDIO-02 | Play inicia/reanuda, Pause conserva posición, Stop vuelve a cero y detiene notas | Estado, tiempo, señal/cursor y controles en WKWebView |
| GP-AUDIO-03 | Cursor avanza con reproducción; buscar posición respeta límites y permite continuar | Tiempo/tick, cursor y seek pausado/en marcha |
| GP-AUDIO-04 | Controles propios no alteran backing tracks ni parámetros/preset de guitarra | Pruebas de aislamiento, modo referencia heredado y host real |
| GP-AUDIO-05 | AudioContext, salida Worklet/fallback y SoundFont local inicializan; licencia y atribución empaquetadas | Recursos/errores de WKWebView, activación por gesto y hashes vendor |
| GP-AUDIO-06 | Cierre, reemplazo, error de SoundFont y cambios de modo liberan recursos y permiten recuperación | Carreras, errores y ciclos con contextos/workers contados |
| GP-AUDIO-07 | Build arm64 y suites sin regresiones nuevas; guitarra NAM+IR+FX continúa al reproducir partitura | Comparación con Fase 1, fallo heredado identificado y sesión de hardware manual |

La validación parcial de Fase 1 permanece en su matriz; ningún criterio anterior
se marca aprobado por autorizar este incremento.


### Estado de ejecución de Fase 2 — 2026-11-21

| Criterio | Evidencia alcanzada | Pendiente |
| --- | --- | --- |
| GP-AUDIO-01 | PCM no silencioso en WKWebView; usuario confirma notas audibles en Standalone con ejercicio Guitar/Bass | Fidelidad de técnicas/instrumentos fuera del corpus |
| GP-AUDIO-02 | Play/Pause/Stop probados con tiempo/señal; usuario confirma controles | Ninguno para el ejercicio probado |
| GP-AUDIO-03 | Cursor animado y seek pausado/en marcha en WebKit; usuario confirma cursor | Ampliar corpus si se certifican más casos musicales |
| GP-AUDIO-04 | Cero órdenes al transporte de referencia o mensajes nativos de preset/parámetros en runner; código DSP/bridge intacto | Continuidad de guitarra y recorrido completo de referencia con hardware |
| GP-AUDIO-05 | AudioWorklet/AudioContext, clic confiable y SF2 local comprobados; avisos y texto Apache empaquetados | Fallback/macOS mínimo; trazabilidad completa del banco antes de publicar |
| GP-AUDIO-06 | Aborto/timers en tests, 20 ciclos por ancho, cierre durante audio, cambio de modo y recuperación SF2 503 | Medición sostenida de CPU/memoria con archivos grandes |
| GP-AUDIO-07 | Build arm64 y 1.482 tests UI aprobados; CTest 184/187 y dos timeouts pasan aislados; Startup heredado permanece | Sesión real guitarra+AlphaSynth, A/B Release/perf; no declarar toda la matriz aprobada |

Resultados, incidencias del runner y comandos en [validación](validation.md).


### Usabilidad de volumen y panel

| ID | Resultado observable |
| --- | --- |
| GP-UX-01 | Slider 0–100 %, inicial 40 %, modifica solo AlphaSynth; Mute silencia PCM sin detener tiempo/cursor; Unmute recupera el valor anterior |
| GP-UX-02 | Volumen/Mute sobreviven recreación del player y reinicio mediante app settings; valores inválidos usan defaults seguros |
| GP-UX-03 | Separador por puntero/teclado cambia ancho respetando mínimos; ancho conservado durante sesión; responsive estrecho apilado |
| GP-UX-04 | Maximize/Restore conserva archivo, transporte y ancho anterior; renderer se adapta, sin desbordamiento de controles |
| GP-UX-05 | Build ARM64, suites UI y prueba WebKit de reproducción/volumen/distribución; pendientes de hardware y fallos heredados permanecen explícitos |


Estado GP-UX al 2026-11-21: implementación, build y pruebas UI/WebKit aprobados.
GP-UX-01/03/04 tienen evidencia en WKWebView real; GP-UX-02 verifica app settings y
recreación en tests, con reinicio completo manual pendiente; GP-UX-05 conserva el
fallo heredado y la continuidad con guitarra pendiente. La prueba del host aislado
no cierra criterios de hardware. Evidencia en [validación](validation.md).


### Herramientas de práctica — especificación previa

| ID | Criterio |
| --- | --- |
| GP-PRACTICE-01 | Velocidad 50–150 por pasos de 5 y Reset 100; modificación en marcha conserva notas/afinación y cursor/tiempo del player |
| GP-PRACTICE-02 | Loop A/B inclusivo, validado y visible cuando hay beats; repite el intervalo MIDI, sobrevive Pause/velocidad; desactivar permite canción completa y Clear borra selección |
| GP-PRACTICE-03 | Mute por pista y Solo exclusivo restauran mezcla manual, independientes de selección visual y volumen/Mute general |
| GP-PRACTICE-04 | Cambio de canción reinicia estado, reintento/cambio de modo lo conserva; nombres vacíos y errores no rompen controles; nuevo transporte solo AlphaSynth |
| GP-PRACTICE-05 | Build arm64, suites UI, prueba de loop/tempo/mezcla y regresiones de visor/layout/volumen; limitaciones y hardware pendientes registrados |


Estado de herramientas: implementación y tests aprobados; GP-PRACTICE-01/02/03 se
ejercitan en WKWebView real con duración escalada, vueltas de loop y PCM/Mute/Solo.
GP-PRACTICE-04 incluye tests de ciclo de vida y regresiones de carga. La revisión de
afinación por escucha y continuidad con guitarra real permanecen manuales; el
control de velocidad usa el secuenciador MIDI sin alterar transposición. Los detalles
de build, resultados y límites están en [validación](validation.md).


### Ajuste visual de referencia

GP-LAYOUT-01: panel inferior a todo ancho, separador horizontal accesible, altura de
sesión y Restore conservados; GP-LAYOUT-02: práctica desplegada, tema existente,
papel legible sin solapar filas; GP-LAYOUT-03: zoom/cursor/audio y controles de
práctica siguen operativos en tamaños ancho/estrecho y modo maximizado.


GP-LAYOUT: distribución inferior/ampliada implementada, tests de altura y runner
WebKit con navegación/audio aprobados; evidencia y límites en validación. Los
criterios de hardware/manuales anteriores permanecen abiertos.


GP-DESIGN-01: transformación visible de transporte, tarjetas de práctica y pistas;
botones Mute/Solo con tema y estados accesibles. GP-DESIGN-02: controles/IDs conservados,
sin desbordamiento horizontal a 800/1200 px y sin pérdida de funciones de audio/visor.
GP-DESIGN-03: comparar captura final con estado anterior, build/UI y regresión WebKit.


GP-DESIGN-01/02: presentación renovada y regresión UI/WebKit aprobadas. La inspección
usa ahora el mockup correcto aportado tras la aclaración del usuario. Los criterios
de hardware previos se conservan; ningún cambio de DSP se deriva del rediseño.


### Exportar PDF — especificación previa

| ID | Criterio |
| --- | --- |
| GP-PDF-01 | Export PDF disponible con documento; genera PDF A4 multipágina de la pista y vista visual seleccionadas, con notas/tabs y atribución legibles |
| GP-PDF-02 | Diálogo nativo permite elegir destino, cancelar y confirmar sobrescritura; error no cierra app ni bloquea nuevos intentos |
| GP-PDF-03 | Se exporta toda la canción sin depender de lazy rendering, viewport, zoom, Solo o loop; se libera renderer temporal y no se altera AlphaSynth/DSP |
| GP-PDF-04 | Entradas acotadas, metadatos escapados, HTML sin scripts/red y nombre seguro; cierre/reemplazo invalida preparación |
| GP-PDF-05 | UI/tests, build ARM64 y PDF real inspeccionado; pendientes hardware y StartupPresetDeferralTests se conservan |


Estado GP-PDF al 2026-11-25: GP-PDF-01/03 comprobados con SVG reales y PDFs A4
inspeccionados visualmente, más preparación durante reproducción. GP-PDF-02 usa
el helper real con respuesta del selector simulada en el harness: cancelación y
escritura verificadas; usuario confirma recorrido visible de guardar/abrir el PDF.
Confirmación visible de overwrite/destinos especiales pendiente.
GP-PDF-04 cubre sanitización/aborto/limpieza en tests y CSP nativa; no es auditoría
completa de archivos hostiles. GP-PDF-05 tiene build y suite UI aprobados; conserva
hardware, fallos heredados y limitaciones detallados en validación.

## Mástil virtual (FB)

| ID | Resultado observable | Evidencia actual |
| --- | --- | --- |
| FB-01 | Cuerda/traste y acordes coinciden con el modelo GP; fila aguda arriba; 7 cuerdas, bajo, afinación y capo correctos | GP autoral binario, 7 tests UI/modelo y assertions SVG WK; repertorio amplio pendiente |
| FB-02 | Avance, pausa, Stop, seek, velocidad y A–B actualizan la misma posición que el cursor; funciona con MIDI silenciado | Unitarios y WKWebView 1200: seek/Stop/50–150 % y dos wraps silenciados aprobados |
| FB-03 | Cambio de pista/canción y cierre limpian indicadores y suscripciones; percusión/sin cuerdas se explica | UI/modelo y 20 ciclos WKWebView aprobados |
| FB-04 | Mostrar/Ocultar persiste; etiquetas opcionales; resize por puntero/teclado; normal/maximizado sin recorte horizontal del panel | UI/settings y WebKit 800/1200, puntero/teclado aprobados; reinicio Standalone pendiente |
| FB-05 | Siguen transporte, PDF, zoom, velocidad, loop, mezcla y volumen; sin cambios DSP/JUCE/backing | 1.508 UI, ARM64 y regresión WK aprobados; confirmación nativa/hardware pendientes, StartupPresetDeferralTests heredado |

## Espacio de práctica dedicado (WS)

| ID | Resultado observable | Evidencia actual |
| --- | --- | --- |
| WS-01 | PRACTICE junto a SCORE usa área central completa, sin presets, IN/OUT, cadena ni footer; PLAY restaura su distribución | Navegación productiva y geometría WK 800/1200 aprobadas; confirmación nativa del usuario pendiente |
| WS-02 | SCORE/PRACTICE/PLAY/JAM mueven la misma sección; pista, posición, reproducción y controles se conservan; no comandos DSP/backing | Identidad DOM, reloj/audio y ausencia de comandos DSP/backing aprobados en WK |
| WS-03 | Papel y mástil no se pisan al hacer scroll, resize o maximizar; el papel tiene scroll propio y controles accesibles | Rectángulos papel/stage/mástil y capturas aprobados, herramientas abiertas/cerradas |
| WS-04 | Recall de mainPanel, feature desactivada y Escape/retorno son seguros | Tres pruebas nuevas y recall WK aprobados; protocolo nativo intacto |
| WS-05 | Build arm64, suite UI y regresión existente continúan; hardware y StartupPresetDeferralTests permanecen identificados | 1.511 UI y WK aprobados; build registrado en validación |

## Volumen por pista (MIX)

| ID | Resultado observable | Evidencia actual |
| --- | --- | --- |
| MIX-01 | Cada instrumento tiene fader 0–100 %, porcentaje y nombre accesible; arrastrar no pierde el control/foco | DOM estable/foco y drag nativo WK 800/1200 aprobados |
| MIX-02 | Cambiar un nivel altera solo los canales de su pista/grupo compartido; general, guitarra y backing no cambian | API 1.9.0, estado y PCM WK aprobados; guitarra real pendiente |
| MIX-03 | Mute/Solo, cambio visual/modo, pausa/seek/velocidad/loop y reintento conservan nivel; nueva canción restaura archivo | Unitarios y regresión WK aprobados |
| MIX-04 | Cero silencia sin detener reloj/cursor/mástil; los demás instrumentos continúan | PCM y reloj/cursores WK aprobados |
| MIX-05 | UI verify y ARM64 pasan; criterios manuales y fallo heredado siguen identificados | 1.516 UI y ARM64 aprobados; manual Standalone/hardware pendiente |

## Diseño del mástil (FB-VIS)

| ID | Resultado observable | Evidencia actual |
| --- | --- | --- |
| FB-VIS-01 | Realistic muestra madera, metal, cuerdas variables e inlays; Schematic ofrece lectura plana de alto contraste; preferencias conservadas | SVG/controles + capturas WK 800/1200 aprobados; reinicio manual pendiente |
| FB-VIS-02 | Círculos y texto no se pisan en acorde; afinación/octava y trastes siempre visibles, etiquetas exclusivas CDE/solfeo/traste/puntos | Geometría mínimo/máximo aprobada en WK 7 cuerdas/bajo; modelo de 8 en unitarios |
| FB-VIS-03 | Halo discreto de entrada y reduced-motion; cuerdas/nota sostenida conservan nodos entre ticks | Identidad DOM y regla CSS WK aprobados; sin filtros/timers; preferencia SO activada pendiente manual |
| FB-VIS-04 | Plegar, resize, cambios de estilo/etiqueta, Play/Pause/seek/velocidad/A–B siguen sincronizados, incluso muteado | Regresión WK AlphaSynth aprobada, Sync intacto |
| FB-VIS-05 | UI verify y ARM64; ningún cambio DSP/AlphaSynth y pendientes manuales conservados | 1.520 UI y ARM64 aprobados; hardware/manuales conservados |
