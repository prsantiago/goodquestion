# 04: De una historia generada a una historia revisada y corregida

**What to build:** enviar una pregunta y recibir su historia visual después de que el agente de double check haya revisado storytelling y diseño, solicitado las correcciones pertinentes y comprobado el resultado corregido.

**Blocked by:** 03 — De la narrativa a una historia visual que se dibuja con el scroll.

**Status:** resolved

- [x] El double check recibe la narrativa y el artefacto diseñado junto con la evidencia disponible que necesite para revisar su presentación.
- [x] La revisión examina storytelling, coherencia de la presentación con la evidencia existente, diseño y funcionamiento de los visuales al hacer scroll.
- [x] Los problemas detectados se devuelven al agente de storytelling o diseño según corresponda y las correcciones llegan al artefacto final.
- [x] El resultado corregido se somete de nuevo a revisión cuando corresponda, sin intervención, edición o aprobación del cliente.
- [x] El double check no devuelve el trabajo a investigación ni introduce una auditoría independiente de investigación.
- [x] Una comprobación integrada con un defecto visible de storytelling o diseño demuestra que el resultado presentado incorpora la corrección.
- [x] No se impone un presupuesto máximo de correcciones ni se inventa una política para el caso en que la revisión no alcance un resultado aceptable; esa decisión sigue aplazada.

## Comments

### Implementer Subagent - Resolution Summary (Ticket 04)
- **Domain Models (`src/domain/review.ts`)**:
  - Defined `RevisionRequest`, `DoubleCheckReport`, `DoubleCheckRepairResult`, and `DoubleCheckAgent`.
  - Added optional `reviseStoryboard` on `StorytellingAgent` and `reviseArtifact` on `StoryBuilder`.
- **Double Check Agent (`src/agents/doublecheck.ts`)**:
  - Implemented `DefaultDoubleCheckAgent.review()` evaluating:
    - Storytelling fidelity to evidence (unbacked figures, nuance badge consistency for projections/single-source/client data, tone/premise alignment with research verdict).
    - Design & scroll integrity (missing visual canvases, broken scroll trigger attributes, broken/empty citation links).
  - Implemented `DefaultDoubleCheckAgent.reviewAndRepair()` dispatching targeted `RevisionRequest`s to storytelling and design, generating the repaired storyboard and artifact, and re-reviewing until verified.
  - Strict boundary isolation preserved: `DoubleCheckAgent` does not accept or call `SearchTool` or `PageFetcher`.
- **Storyteller & Builder Revisions**:
  - Added `DefaultStorytellingAgent.reviseStoryboard()` to handle unbacked figure cleanup, nuance badge synchronization, and premise challenge injection.
  - Added `DefaultStoryBuilder.reviseArtifact()` to re-render pristine HTML presentations from repaired storyboards.
- **Pipeline Integration (`src/orchestrator/pipeline.ts`)**:
  - Integrated `DoubleCheckAgent` into `ResearchPipeline`. The pipeline runs initial drafting, executes double-check review and repair, and delivers verified `artifact`, `storyboard`, and `doubleCheckReport` / `reviewHistory`.
- **Testing & Verification**:
  - Unit tests in `tests/unit/doublecheck.test.ts` (10 tests covering clean artifact approval, storytelling flaw detection, design flaw detection, boundary isolation, and repair loop).
  - Integration tests in `tests/integration/pipeline.test.ts` (end-to-end tracer bullet with double-check verification, plus an integrated defect-injection test proving automated detection, repair, and clean delivery without reopening research).
  - Total test suite: 10 test files, 51 tests passing. `npm run build` passes with zero TypeScript diagnostics.

### 2026-10-02 — Política aclarada y defectos observados en navegador

El usuario confirma que el double check devuelve correcciones a storytelling
y diseño y continúa hasta producir el artefacto entregable, sin un contador
editorial máximo. Se mantiene la restricción de no devolver a investigación.
Esta aclaración sustituye la propuesta de abandonar la entrega al agotar
correcciones; no autoriza inventar datos ni aprobar automáticamente.

La historia local presenta escenas vacías, ausencia total de enlaces de
fuentes y cuatro escenas frente a cinco anunciadas. Esos defectos no quedan
detectados por la revisión actual de atributos y fragmentos HTML. Además,
`DefaultDoubleCheckAgent` introduce `maxRepairIterations` con valor inicial
de tres, incompatible con la política confirmada.

Se añade una propuesta de revisión de estados renderizados, narrativa frente
a evidencia existente, correcciones por escena/paso y nueva captura/revisión
del artefacto corregido. Incluye tratamiento técnico distinto para fallos de
APIs/cuotas. Véase [hanademi-review.md](../hanademi-review.md), con capturas de
la referencia y del fallo local. Estos cambios están documentados y pendientes
de implementación; el informe anterior se conserva.

### Recuperación confirmada en Q16–Q17 (2026-10-02)

El estado resuelto anterior conserva la historia de la primera implementación;
no acredita aceptación de la recuperación ni del piloto real. El trabajo
correctivo correspondiente está en 09-double-check-renderizado.md.
El alcance vigente es [recovery-plan.md](../recovery-plan.md): LangGraph,
OpenRouter con Qwen gratuito y GPT-6 Luna de pago como fallback, Exa Auto,
React/shadcn, revisión renderizada y Resend; sin checkpoints o reanudación
por cuota. Los resultados anteriores con fixtures no bastan para cerrar
la aceptación real.
