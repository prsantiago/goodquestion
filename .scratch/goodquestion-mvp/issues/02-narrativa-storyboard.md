# 02: De una pregunta investigada a una narrativa con storyboard

**What to build:** enviar el mismo tipo de encargo y recibir una respuesta narrada a partir de la evidencia investigada, con un storyboard interno que describe cómo desarrollar visualmente el argumento. Se extiende el recorrido anterior con el agente de storytelling.

**Blocked by:** 01 — De una pregunta a una respuesta investigada con fuentes.

**Status:** resolved

- [x] La ejecución completa vuelve a partir de la pregunta, crea su plan e investiga antes de elaborar la narrativa.
- [x] El agente de storytelling recibe la pregunta, contexto, plan y evidencia pertinente; construye una respuesta narrativa y un storyboard para el diseño posterior.
- [x] La narrativa responde a la pregunta y puede matizar o corregir su premisa según la evidencia, sin presentar inversión u otro indicador aislado como explicación completa cuando se necesitan varias dimensiones.
- [x] El storytelling conserva la procedencia de las cifras y las distinciones de evidencia, incluyendo desacuerdos y datos aportados por el cliente.
- [x] El agente decide estructura y extensión adecuadas a la pregunta. El recorrido principal sintetiza la respuesta de forma agradable en vez de reproducir todo el análisis.
- [x] La página sencilla presenta la narrativa y sus fuentes, de modo que el cambio respecto a la respuesta investigada anterior es verificable.
- [x] El storyboard se conserva internamente para que el agente de diseño pueda construir la historia; no se añade aprobación editorial ni una vista obligatoria del storyboard para el cliente.
- [x] Un caso integrado comprueba que la narrativa utiliza los hallazgos de investigación y representa sus matices sin añadir cifras o conclusiones ajenas a la evidencia.

## Comments

### Implementación completada (TDD):
1. **Modelos de Dominio (`src/domain/storyboard.ts`)**:
   - `Storyboard`, `SceneDefinition`, `VisualSpec`, `VisualType`, `SceneType`, `VisualStateStep`, e interfaz `StorytellingAgent`.
2. **Agente de Storytelling (`src/agents/storyteller.ts`)**:
   - `DefaultStorytellingAgent` convierte `EvidenceBase` y `IngestedBrief` en un storyboard progresivo (hook, premise_challenge, data_exploration, disagreement, verdict).
   - Corrige/matiza la premisa evitando reduccionismos de inversión única.
   - Vincula cada escena a figuras e URLs con regla estricta de cero alucinaciones (todas las cifras provienen de `EvidenceBase.figures`).
   - Preserva flags de distinción (`containsProjections`, `containsSingleSource`, `containsClientData`, `containsDisagreement`).
   - Especificaciones visuales para scroll con estados y descripciones accesibles.
   - Test unitario: `tests/unit/storyteller.test.ts` (6 tests pasando).
3. **Presentador Narrativo (`src/presentation/narrative-report.ts`)**:
   - `NarrativeReportPresenter` genera una página HTML estructurada con escenas narrativas, tarjetas de cifras, insignias de matiz, claves estratégicas, especificaciones visuales y enlaces directos a fuentes.
   - Test unitario: `tests/unit/narrative-report.test.ts` (4 tests pasando).
4. **Integración en Orquestador (`src/orchestrator/pipeline.ts`)**:
   - `ResearchPipeline` extiende su ejecución para generar `storyboard` y `narrativeHtml`.
   - Test de integración end-to-end: `tests/integration/pipeline.test.ts` validando la cadena completa desde la pregunta hasta el storyboard y reporte narrativo.
5. **Verificación**:
   - `npm run build`: compilación limpia con TypeScript estricto.
   - `npm run test`: 8 suites, 34 tests pasando.


### Recuperación confirmada en Q16–Q17 (2026-10-02)

El estado resuelto anterior conserva la historia de la primera implementación;
no acredita aceptación de la recuperación ni del piloto real. El trabajo
correctivo correspondiente está en 07-investigacion-narrativa-langgraph.md.
El alcance vigente es [recovery-plan.md](../recovery-plan.md): LangGraph,
OpenRouter con Qwen gratuito y GPT-6 Luna de pago como fallback, Exa Auto,
React/shadcn, revisión renderizada y Resend; sin checkpoints o reanudación
por cuota. Los resultados anteriores con fixtures no bastan para cerrar
la aceptación real.
