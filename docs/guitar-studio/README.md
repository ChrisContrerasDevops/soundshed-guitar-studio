# Guitar Studio — desarrollo guiado por especificaciones

Fase 0, iniciada el 17 de noviembre de 2026; revalidación técnica el 18. Base: SoundShed
`a9f4fec1123d51218e090decaceec44c455740b5`. Esta documentación describe el proyecto
derivado; la referencia técnica upstream se conserva en el resto de `docs/`.

**Estado al 2026-11-21:** Fase 2 implementa reproducción Guitar Pro con AlphaSynth
1.9.0 y SoundFont local: Play/Pause/Stop, posición y cursor sobre el visor de Fase 1.
El incremento de usabilidad añade volumen/Mute persistente y panel con separador
y Maximize/Restore. Las herramientas de práctica añaden velocidad, A–B y Mute/Solo
MIDI por pista. El ajuste visual solicitado ubica Score a todo el ancho bajo el
amplificador, con separador horizontal y herramientas desplegadas. Ver validación
del incremento actual. La referencia visual correcta se implementa con toolbar
unificada, tarjetas Practice Tools/Track Mixer y controles naranja integrados.
Build arm64 y pruebas WebKit completados; el usuario confirmó sonido, controles y
cursor en SoundShed. La continuidad de guitarra con hardware y pendientes manuales
de Fase 1 mantienen la aceptación parcial. Resultados en [validación](validation.md).

| Fuente única | Contenido |
| --- | --- |
| [Producto](product.md) | Visión, usuarios, funciones y alcance MVP |
| [Arquitectura](architecture.md) | Base real, dependencias y límites recomendados |
| [Integración](integration.md) | alphaTab/TuxGuitar, licencias y riesgos |
| [Aceptación](acceptance.md) | Criterios de Fase 0 y del MVP |
| [Pruebas](testing.md) | Regresión de audio y verificación del visor |
| [Validación](validation.md) | Entorno, resultados y comandos reproducibles |
| [Roadmap](roadmap.md) | Fases y decisiones pendientes |
| [ADR 0001](../adr/0001-sdd-and-existing-baseline.md) | Metodología y respeto a la base |
| [ADR 0002](../adr/0002-reuse-alphatab-viewer.md) | Recomendación del visor |
| [ADR 0003](../adr/0003-alphasynth-score-playback.md) | Reproducción AlphaSynth y salida independiente |
| [Tarea actual](../current-task.md) | Estado activo y siguiente comprobación |

## Metodología

Una tarea comienza por el problema, comportamiento actual, alcance y criterios
observables. Primero se ajusta la especificación; después se implementa el cambio
autorizado y se valida contra esos criterios. El cierre aporta evidencia y actualiza
la tarea actual. Un ADR conserva decisiones duraderas y sus consecuencias, no pasos
de ejecución. No se exige un documento nuevo por prueba, pantalla o subtarea.

El encargo del 18 de noviembre resolvió CMake local, submódulos y npm conservando
los pins. El standalone arm64 compiló y el usuario confirmó su apertura después
de aceptar los avisos del sistema. La implementación posterior conserva versiones,
persistencia y DSP. Los resultados actuales y la cobertura pendiente están al
comienzo de [validación](validation.md).

Estados de evidencia: **verificado**, **fallo heredado**, **bloqueado** o **pendiente**.
El estado del producto se decide por [aceptación](acceptance.md), no por la existencia
de archivos. El build y el arranque permiten avanzar a validar el visor existente;
no certifican los criterios MVP ni autorizan publicar una distribución.

## Configuración Codex

[AGENTS.md](../../AGENTS.md) contiene las reglas comunes. Los cinco TOML de
[`.codex/agents/`](../../.codex/agents/) usan `name`, `description` y
`developer_instructions`; son subagentes nativos, no skills ni prompts Markdown.
Se descubren en el ámbito del proyecto. No se añade `config.toml`: los archivos
autónomos bastan y se heredan modelo, permisos y preferencias de la sesión.
La política administrada del cliente sigue aplicándose. Fuente:
[documentación oficial de subagentes](https://learn.chatgpt.com/docs/agent-configuration/subagents).

Abrir la raíz `soundshed-guitar-studio` como proyecto de Codex. Ejemplo de encargo:
«Usa `architecture` para revisar ADR 0002 y `qa` para comprobar los criterios de
Fase 1; solo lectura y sin cambios DSP». No hace falta activar los cinco a la vez.
El 18 de noviembre se comprobó la invocación nativa de los cinco perfiles con Codex
0.169.0-alpha.11.1, después de que el usuario autorizara confiar únicamente en este
repositorio. Usar una sesión normal: en esta versión `--ephemeral` descubrió los
perfiles, pero falló al crear los hilos hijos. La evidencia y los nombres del selector
están en [validación](validation.md). No hace falta cambiar los TOML ni fijar modelos.

Referencias heredadas de entrada: [quickstart](../agent-quickstart.md),
[arquitectura](../architecture-overview.md), [visor](../practice-tool-tablature.md)
y [convenciones](../../.github/copilot-instructions.md).
