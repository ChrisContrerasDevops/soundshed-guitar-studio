# Visión y MVP

Guitar Studio permitirá practicar guitarra viendo una partitura y su tablatura en
la misma aplicación que procesa la guitarra con los amplificadores NAM, IR y
efectos de SoundShed. La prioridad es conservar el sonido y la respuesta del equipo
de práctica mientras se consulta música local.

Usuario inicial: guitarrista con Mac Apple Silicon, interfaz de audio y archivos
Guitar Pro de uso autorizado. Plataforma de aceptación inicial: aplicación JUCE
Standalone con WebView; los formatos plugin y otras plataformas siguen formando
parte de la base y no deben sufrir cambios incidentales.

## Funcionalidades y estado real

| Capacidad | Situación en la revisión base | Papel en el MVP |
| --- | --- | --- |
| Amplificación NAM, cabinas IR, efectos y presets | Implementados en SoundShed | Reutilizar y comprobar regresión |
| Abrir/arrastrar partitura, conservarla en biblioteca | Implementado en Practice Tool | Validar archivos reales y errores |
| Tablatura, notación y vista combinada | Implementado con alphaTab 1.9.0 | Validar render y fuentes en WKWebView |
| Selección de pista, desplazamiento y vista | Implementado en UI | Validar legibilidad y uso simultáneo |
| Acceso directo y panel acoplado de partitura | Implementado en Fase 1 | Botón Score en la navegación principal; mueve el mismo visor sin duplicar estado, conserva Play y sus controles |
| Zoom y navegación por compases | Implementado en Fase 1 | Zoom 50–200 %, anterior/siguiente e ir al compás; desplazamiento visual sin controlar transporte |
| Partitura sin backing track | Documentada como vista estática | Flujo principal, sin servicios remotos |
| Recuperar partitura vinculada a proyecto/referencia | Implementado | Conservar compatibilidad y comprobar recall |
| Cursor y sincronización con backing track/YouTube | Implementados upstream | Preservar; no requisito de sincronización nueva |
| Audio sintetizado de partitura | AlphaSynth integrado en Fase 2 | Incremento autorizado descrito abajo |
| Edición/exportación GP | No implementadas | Fuera del alcance |
| Visor Nano Q nativo | No implementado | Fuera del MVP |

La presencia de código no equivale a aceptación: consultar los resultados de
[validación](validation.md) y los [criterios](acceptance.md).

## Alcance

El MVP permite abrir un archivo local GP3/GP4/GP5, GPX (GP6) o GP (GP7/8), elegir
la pista y alternar tablatura/notación/combinada mientras el audio existente sigue
activo. La matriz exacta se certifica con fixtures autorizadas de cada generación;
no se promete fidelidad de todos los efectos de Guitar Pro por la extensión.
La visualización local no dependerá de cuenta, CDN, backend nuevo ni conexión.
Se mantienen los límites de importación y la persistencia existentes.

En Fase 1 abrir Guitar Pro no reproducía sus notas: no había Play/Pause propio.
Los controles heredados actuaban sobre backing track/vídeo. Fase 2 amplía esa
frontera con transporte de notas independiente, especificado a continuación.

Flujo: iniciar Standalone → elegir dispositivo y preset existentes → abrir Score
desde la navegación principal → Open Guitar Pro y archivo local → seleccionar
pista/vista, zoom y compás → practicar y ajustar controles de audio → ocultar el
panel o cerrar la partitura sin cambiar el preset ni detener la guitarra.
Practice Tool conserva su acceso original; ambos accesos utilizan una única vista.
El panel se acopla al área de trabajo sin bloquear los controles de Play; en ventanas
estrechas se apila con altura acotada y desplazamiento propio. Ocultar conserva la
partitura; Close libera el renderizador. No se requiere backing track ni cuenta.
Cancelar o recibir un archivo inválido debe dejar un estado recuperable y conservar
el audio. Los detalles comprobables están exclusivamente en [aceptación](acceptance.md).

Fase 1 también acota el ciclo de carga: cerrar o abrir otra partitura invalida la
carga anterior, las respuestas tardías de recuperación no reabren una vista cerrada
y el arrastre comprueba 16 MiB antes de leer bytes. Se permiten identificadores
opcionales de solicitud en los mensajes existentes para correlacionar respuestas;
no cambia el formato persistido ni la responsabilidad de parsing/render de la UI.

Fuera de la síntesis autorizada en Fase 2, no se añaden lector propio, JVM, cambios
del motor DSP, editor musical,
exportación, grabación nueva, sincronización nueva, servicios en nube ni soporte de
visor Nano Q. Las capacidades heredadas fuera del MVP no se eliminan ni desactivan.
El nombre Guitar Studio identifica este trabajo; no autoriza todavía rebranding del
binario ni uso de marcas/servicios de SoundShed para distribuir el fork.

## Fase 2 — reproducción básica autorizada

El visor ofrece un selector Playback: Guitar Pro / Follow reference. Guitar Pro
reproduce las notas con AlphaSynth, con Play, Pause y Stop propios. Pause mantiene
posición; Stop vuelve al inicio y corta las voces. Una barra de posición permite
saltar dentro de la canción y el cursor sigue el audio; los controles de lectura
por compás conservan su función visual. Se oyen las pistas del archivo según sus
ajustes MIDI; seleccionar pista cambia la notación, sin introducir solo/mute nuevos.

Al abrir una partitura local sin referencia se usa Guitar Pro. Las referencias
existentes pueden seguir usando su modo heredado, que permanece disponible. Un
cambio de modo detiene solo el reproductor del visor, sin pausar, buscar ni cambiar
el volumen del backing track. No hay reproducción automática al abrir/cambiar
archivo. Hide conserva el estado; Close y reemplazar canción liberan audio y workers.

El SoundFont se carga desde el paquete, sin red ni soundfonts de usuario en esta
fase. Los estados de carga, listo, reproducción y error son visibles; un fallo de
sonido permite seguir leyendo y reintentar. AudioContext se activa desde una acción
del usuario. AudioWorklet se comprueba bajo el esquema real de WKWebView; si no está
disponible se documenta el fallback integrado de alphaTab, sin añadir otro motor.
El sonido del visor sale por la salida predeterminada del Mac; la guitarra conserva
el dispositivo elegido en SoundShed. No hay mezcla de AlphaSynth en el DSP JUCE.

El primer incremento no añadió tempo/bucles; el encargo de herramientas de práctica
descrito abajo autoriza esas dos capacidades. Siguen fuera la sincronización nueva
de vídeo/backing tracks, edición y exportación. La reproducción simultánea con guitarra requiere la
comprobación manual pendiente; los tests de señal offline no la sustituyen.


### Usabilidad Score & Tab — incremento del 2026-11-21

Volumen MIDI 0–100 %, inicialmente 40 %, y Mute/Unmute junto al transporte propio.
Mute aplica ganancia cero sin pausar ni mover el cursor; Unmute restaura el valor
seleccionado. Ajustar el slider silenciado actualiza ese valor sin desactivar Mute.
Volumen y estado Mute se conservan usando app settings existentes, se aplican a
nuevos players/reintentos y afectan exclusivamente AlphaSynth. No se envía ganancia
al transporte de referencia ni al motor de guitarra.

En disposición horizontal, arrastrar el separador amplía Score respetando mínimos
funcionales de ambos paneles; el ancho se conserva durante la sesión. El separador
admite teclado. Maximizar ocupa el área de trabajo dentro de la aplicación;
Restore recupera la distribución/ancho anterior. Controles y zoom siguen accesibles.
La disposición estrecha mantiene apilado responsive sin arrastre horizontal.
alphaTab debe recalcular el render al cambiar el ancho; no se crea otra instancia
ni se reinicia el transporte al redimensionar. No se añaden loops ni edición.


### Herramientas de práctica — incremento del 2026-11-21

En modo Guitar Pro: velocidad 50–150 % en pasos de 5, inicial 100 %, con Reset.
AlphaSynth cambia el tempo MIDI sin remuestrear notas; audio, cursor y posición
usan su mismo reloj. No se controla la velocidad del backing/vídeo.

Loop A–B selecciona compases inclusivos, valida 1 <= A <= B <= total y usa un
intervalo de ticks de la secuencia MIDI. En archivos con repeticiones se elige
la primera aparición de A y el primer B a partir de ella: un único intervalo
continuo, sin concatenar todas las apariciones. Activar repite, desactivar libera
el rango de reproducción manteniendo A/B; Clear elimina selección y marcas.
Pausa/velocidad no borran loop. Stop vuelve a A y conserva selección; el siguiente Play parte
del rango activo. Se muestran marcas de selección de alphaTab cuando hay beats.

Los controles nuevos se agrupan en un desplegable Practice tools inicialmente
cerrado para conservar espacio en la vista estrecha.

Lista compacta de pistas: nombre o Track N, Mute individual y Solo exclusivo.
Solo temporal mantiene los Mute manuales para restaurarlos al desactivarse;
cambiar Solo mueve la exclusividad. Pista visual y mezcla son independientes.
Con Solo activo se escucha la pista elegida aunque tuviera Mute previo; al salir
se restaura ese estado. Canales MIDI compartidos por pistas pueden limitar el
silencio independiente en alphaTab; no se reescribe MIDI ni se crea otro motor.
Volumen/Mute general conserva sus preferencias y domina la salida de la mezcla.

Velocidad/loop/mezcla son de sesión por canción; cambiar documento los reinicia,
reintentar audio/cambiar modo los conserva para la misma canción, sin autoplay.
En Follow reference se ocultan los controles nuevos y se conserva su transporte.
No se implementa grabación, edición o sincronización nueva. Se mantienen pendientes
la continuidad de guitarra y la matriz manual previa.
