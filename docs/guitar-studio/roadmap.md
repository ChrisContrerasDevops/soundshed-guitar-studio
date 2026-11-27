# Roadmap

| Fase | Resultado | Criterio de salida |
| --- | --- | --- |
| 0 — Base y SDD | Arquitectura, agentes, especificación y evidencia de validación; ningún cambio funcional | P0-01…P0-08, admitiendo los bloqueos reproducibles de build |
| 1 — MVP sobre el visor heredado | Implementados panel Score, zoom y compases; corpus GP3–8, build y pruebas disponibles. Aceptación manual incompleta | MVP-01…MVP-09 demostrados en Standalone, ADR 0002 ratificado o revisado |
| 2 — Reproducción básica Guitar Pro | Implementados AlphaSynth 1.9.0, SoundFont local, transporte propio, cursor, volumen/Mute, panel ajustable con rediseño visual, Export PDF macOS, mástil virtual sincronizado con estilos Realistic/Schematic, pestaña PRACTICE dedicada y herramientas de práctica (velocidad, A–B, Mute/Solo, volumen por instrumento); escucha confirmada, hardware pendiente | GP-AUDIO-01…GP-AUDIO-07; conservar pendientes MVP de Fase 1 |
| 3 — Evolución y distribución | Alcance decidido según evidencia: compatibilidad de plugins/plataformas, mejoras de práctica y preparación de distribución | Especificación propia antes de implementar; licencias/marca/servicios resueltos antes de publicar |

No se crean fases separadas por cada prueba o documento. El trabajo pendiente está
en [current-task](../current-task.md). Fase 2 fue autorizada expresamente para reproducción básica; no implica dar por
aprobados los criterios pendientes de Fase 1 ni distribuir el fork.

La revalidación del 18 de noviembre resolvió tooling, descargas y build arm64; el
usuario confirmó la apertura del programa. La evidencia y las limitaciones de
pruebas permanecen en [validación](validation.md). Al 20 de noviembre existen corpus
y evidencia WKWebView/bridge real. El usuario confirmó interfaz y partitura visibles
tras reiniciar; faltan completar la matriz manual y validar audio con hardware.

Al 21 de noviembre Fase 2 tiene build ARM64, pruebas de AudioWorklet/PCM y escucha
confirmada por el usuario. Se mantienen los pendientes de Fase 1, los de hardware
de Fase 2 y la revisión de procedencia SONiVOX antes de distribución pública.

## Decisiones pendientes

| Decisión | Responsable | Momento / evidencia necesaria |
| --- | --- | --- |
| Ratificar aceptación completa de alphaTab | Arquitectura + QA | Render y bridge comprobados; falta continuidad de audio y cierre de aceptación manual |
| Matriz GP certificada y macOS mínimo | Producto + QA | Fixtures legales por generación y pruebas WebKit; macOS 11 en CMake no basta |
| Interfaz de audio, archivos grandes y presupuesto CPU/memoria | QA + responsable del proyecto | Corpus mínimo disponible; fijar equipo, presets y umbral con baseline |
| Correcciones de fallos heredados de checks/build | Responsable técnico | Evaluar cada bloqueo; no aumentar límites ni actualizar dependencias sin causa |
| Identidad Guitar Studio y acceso a APIs SoundShed | Responsable del proyecto | Antes de distribución: permisos escritos o alternativa definida |
| Obligaciones del artefacto distribuido | Responsable de distribución | Licencias exactas, fuente correspondiente y derechos de NAM/IR/partituras |

La prioridad inicial Standalone macOS arm64 y la visualización local son decisiones
de alcance documentadas para avanzar. La síntesis básica se incorpora por encargo explícito en Fase 2. Plugins y funciones
avanzadas siguen fuera del incremento.
