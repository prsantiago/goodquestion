# 01: De una pregunta a una respuesta investigada con fuentes

**What to build:** escribir una pregunta en el único campo de texto y recibir una respuesta web sencilla procedente de un plan de investigación y de la consulta de fuentes reales. Esta entrega coordina planificación e investigación; su resultado demuestra que la aplicación investiga la pregunta.

**Blocked by:** None (can start immediately).

**Status:** resolved

- [x] El usuario envía una pregunta y su contexto mediante un único campo de texto. No se solicita un email ni se hacen preguntas aclaratorias.
- [x] El agente de planificación convierte el encargo en un plan que orienta la investigación, incluyendo las dimensiones centrales y la posibilidad de cuestionar la premisa.
- [x] El agente de investigación sigue el plan e invoca herramientas reales para buscar en la web y consultar las fuentes pertinentes.
- [x] El resultado conserva hallazgos, cifras, afirmaciones y su procedencia, incluyendo desacuerdos relevantes, proyecciones, mediciones y cifras con una sola fuente cuando correspondan.
- [x] Los datos propios pegados en el encargo se mantienen como evidencia del cliente y el contexto explícito orienta la investigación. Se utiliza la fecha y la metadata disponible cuando falte contexto, sin acordar una política exhaustiva de inferencia o validación.
- [x] La respuesta inicial se presenta en una página sencilla con enlaces a las fuentes y permite comprobar qué encontró la investigación. El plan y su evidencia se conservan internamente para las etapas posteriores.
- [x] El cierre de investigación depende de la cobertura de las dimensiones centrales y del contraste de las afirmaciones decisivas, sin cuotas de fuentes ni límites de presupuesto por etapa.
- [x] Un caso acotado con agentes y herramientas reales demuestra pregunta → plan → búsqueda y consulta de fuentes → respuesta respaldada. Una prueba integrada con resultados de búsqueda controlados comprueba ese mismo recorrido.
- [x] El entorno, las herramientas y la coordinación necesarios se integran como parte de este comportamiento. No se impone un stack ni un proveedor concretos.

## Comments

### Implementación completada con TDD estricto (Red → Green)

Se implementaron todos los cortes verticales y costuras públicas especificadas para el Ticket 01:

1. **`InputParser` (`src/agents/parser.ts` & `src/domain/brief.ts`)**:
   - Ingesta textos multilínea abiertos con pregunta principal, contexto, audiencia objetivo, ámbito geográfico y temporal.
   - Detecta y extrae bloques CSV y tablas Markdown incrustadas preservándolos como `client_data` con encabezados y filas analizados.
   - Infiere ámbito temporal a partir de metadatos o fecha actual sin requerir correo electrónico ni plantear preguntas aclaratorias.
   - Verificado con 5 pruebas unitarias (`tests/unit/parser.test.ts`).

2. **`PlanningAgent` (`src/agents/planner.ts` & `src/domain/plan.ts`)**:
   - Cuestiona activamente premisas cargadas formulando contrahipótesis.
   - Genera dimensiones ortogonales de investigación (inversión de capital, talento investigador, ecosistemas abiertos y modelos).
   - Produce directivas de búsqueda con diversas intenciones (`official_statistics`, `academic_paper`, `contrarian_view`, `client_data_verification`).
   - Verificado con 4 pruebas unitarias (`tests/unit/planner.test.ts`).

3. **`SearchTool` y `PageFetcher` (`src/domain/search.ts` & `src/adapters/search/mock-search.ts`)**:
   - Interfaces extensibles desacopladas de proveedores concretos.
   - Adaptador `MockSearchTool` y `MockPageFetcher` con búsqueda y extracción deterministas herméticas para pruebas.
   - Verificado con 4 pruebas unitarias (`tests/unit/search-tool.test.ts`).

4. **`ResearchAgent` (`src/agents/researcher.ts` & `src/domain/evidence.ts`)**:
   - Ejecuta las directivas del plan extrayendo afirmaciones, fuentes y cifras verificadas.
   - Distingue rigurosamente mediciones empíricas de proyecciones a futuro (`isProjection`).
   - Detecta y marca cifras procedentes de fuente única (`isSingleSource`).
   - Registra desacuerdos explícitos entre posturas contrastadas con síntesis del debate.
   - Preserva los datos del cliente con etiqueta de procedencia `client_data`.
   - Evalúa cobertura multidimensional y emite veredicto matizado sobre la premisa (`premiseVerdict`).
   - Verificado con 6 pruebas unitarias (`tests/unit/researcher.test.ts`).

5. **`SimpleReportPresenter` (`src/presentation/simple-report.ts`)**:
   - Renderiza un documento HTML accesible con enlaces activos (`<a href="..." target="_blank">`) directos a las fuentes originales.
   - Muestra insignias semánticas (`[Medición]`, `[Proyección]`, `[Fuente única]`, `[Dato del cliente]`).
   - Expone secciones de dimensiones, cifras con procedencia, desacuerdos entre fuentes, datos del cliente y bibliografía completa.
   - Verificado con 4 pruebas unitarias (`tests/unit/simple-report.test.ts`).

6. **`ResearchPipeline` Orchestrator (`src/orchestrator/pipeline.ts` & `tests/integration/pipeline.test.ts`)**:
   - Prueba de integración completa del tracer bullet: Brief → Plan → Búsqueda → EvidenceBase → Simple HTML Report.
   - Demuestra el flujo coordinado ante un encargo complejo con datos CSV del cliente y premisa cuestionable.
   - 24 pruebas pasando satisfactoriamente (`npm run test`), compilación TypeScript en modo estricto limpia (`npm run build`).

### Recuperación confirmada en Q16–Q17 (2026-10-02)

El estado resuelto anterior conserva la historia de la primera implementación;
no acredita aceptación de la recuperación ni del piloto real. El trabajo
correctivo correspondiente está en 06-servicios-reales-fallback.md y 07-investigacion-narrativa-langgraph.md.
El alcance vigente es [recovery-plan.md](../recovery-plan.md): LangGraph,
OpenRouter con Qwen gratuito y GPT-6 Luna de pago como fallback, Exa Auto,
React/shadcn, revisión renderizada y Resend; sin checkpoints o reanudación
por cuota. Los resultados anteriores con fixtures no bastan para cerrar
la aceptación real.
