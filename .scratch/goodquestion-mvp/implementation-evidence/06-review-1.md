# Ticket 06: revisión inicial

Referencia: `fea1ec0...ccda079`. Skill: `code-review`, revisiones independientes.
Fecha: 2026-10-03. Los hallazgos iniciales se conservan; las correcciones se
registran debajo sin reemplazar el resultado de la revisión.

## Standards

No hard violations of the documented standards found. LangGraph orchestration,
injected external I/O, React presentation, cryptographically random identifiers,
noindex directives, and absence of checkpointers follow the applicable ADRs.

Two plausible baseline findings, both judgment calls:

- Primitive Obsession: `dimensionsCovered` stores dimension names, although
  claims and queries identify dimensions by ID. Two different dimensions with
  the same display name can make an uncovered dimension appear covered.
  Store covered dimension IDs and use names only for display.
- Divergent Change: `research-app.tsx` combines HTTP routing, asynchronous
  execution, vendor metric aggregation, terminal artifact persistence, disk
  retrieval, and HTML document assembly. Extract execution/persistence behind
  a job service so the server consumes job state through a narrower interface.

## Spec

One substantive finding; acceptance remains pending.

- P2: A single supported claim automatically declares an entire dimension
  covered. Ticket 06 requires that central dimensions are covered and decisive
  claims contrasted, with visible gaps. Grounding verification checked existing
  claims and paragraphs without checking central questions and comparisons.
  Require an explicit assessment of coverage and contrast, allowing qualified
  conclusions with visible gaps.
- Pending acceptance evidence: a live browser execution must demonstrate
  Encargo → plan → consulted sources → backed answer. The reported live attempt
  had failed validation; fixtures alone do not satisfy this criterion.

No additional clear scope creep found. Full Encargo reaches planning unchanged;
Exa searches and reads execute; failures remain observable; fallback is restricted
to authorized models; no checkpoints are introduced.

Summary: Standards 2 judgment calls, worst concern mixed server responsibilities;
Spec 1 substantive finding, worst concern overstated dimension coverage, plus
pending live acceptance.

## Correcciones posteriores

- Cobertura identificada por ID, con evaluación explícita de cada dimensión
  respecto a sus preguntas, estado completo/parcial/ausente y lagunas.
- Evaluación del contraste de afirmaciones decisivas; contraste insuficiente
  exige lagunas visibles y una respuesta matizada respaldada.
- `ResearchJobs` conserva ejecución, métricas y persistencia; el servidor HTTP
  consume `submit` y `get` sin gestionar esos detalles.
- Prueba integrada de cobertura parcial y dos dimensiones con el mismo nombre.
- Extracción de métricas desde la metadata de la respuesta LangChain, con
  prueba del protocolo OpenRouter real controlado en el límite HTTP externo.
- Decimales con coma y punto se comparan sin confundir valores distintos;
  se preserva el literal de la cita.
- Las afirmaciones de datos del cliente requieren su cita de procedencia y
  pueden citar documentación externa del método sin declarar verificación externa.

La revisión de cierre y la demostración real se registran por separado.
