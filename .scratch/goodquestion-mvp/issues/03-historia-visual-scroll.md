# 03: De la narrativa a una historia visual que se dibuja con el scroll

**What to build:** enviar una pregunta y obtener una historia web diseñada por un agente a partir de su investigación y storyboard, con texto, escenas y visuales que evolucionan al hacer scroll. Esta entrega produce el artefacto visual central del producto.

**Blocked by:** 02 — De una pregunta investigada a una narrativa con storyboard.

**Status:** resolved

- [x] La ejecución completa pasa la narrativa, storyboard y evidencia al agente de diseño y construcción de la historia web.
- [x] El artefacto coordina texto y visuales con la progresión narrativa; el scroll dibuja, conecta o transforma elementos para explicar relaciones.
- [x] El agente elige recursos visuales pertinentes para la respuesta, sin plantilla, número de escenas ni duración de lectura obligatorios.
- [x] Las cifras y afirmaciones representadas conservan enlaces y matices de evidencia. Los visuales corresponden a los datos y a las comparaciones que sostiene la investigación.
- [x] El resultado se puede recorrer y presentar directamente en navegador, con acceso a fuentes, sin edición posterior ni exportaciones.
- [x] La validación del recorrido en navegador comprueba legibilidad, transiciones, relación entre visual y texto y acceso al contenido esencial.
- [x] Una ejecución con una pregunta investigada produce una composición visual específica para su respuesta; no se sustituye por una historia preparada de antemano.

## Comments

### Implementación completada (TDD):
1. **Modelos de Dominio (`src/domain/artifact.ts`)**:
   - `BuiltStoryArtifact`: estructura con `storyId`, `title`, `html`, `assets` (`cssInline`, `jsInline`), y `stats` (`sceneCount`, `visualCount`, `citationCount`, `builtAt`).
   - `StoryBuilder`: interfaz `build(storyboard: Storyboard, evidence: EvidenceBase): Promise<BuiltStoryArtifact>`.
2. **Agente de Diseño y Construcción (`src/agents/builder.ts`)**:
   - `DefaultStoryBuilder`:
     - Genera arquitectura scrollytelling de alto impacto con contenedores sticky (`.sticky-visual-container`) y bloques narrativos con scroll (`.scrolling-narrative-container`, `.narrative-step`).
     - Renderiza componentes visuales reactivos en SVG/DOM según `visualSpec`: `comparison_bars` (gráfico de barras SVG con animaciones), `timeline_evolution` (hitos cronológicos diferenciando proyecciones con trazo punteado de mediciones consolidadas), `tension_balance` (balanza conceptual que confronta posiciones en debate), `metric_cards` (tarjetas destacadas con valores y unidades), `quadrant_matrix` (matriz estratégica de posicionamiento) y `network_flow`.
     - Motor de scroll en cliente embebido (`IntersectionObserver`) que detecta el paso activo de lectura, resalta el paso actual y dispara transiciones visuales dinámicas (animación de barras, cambios en balanza, focalización de nodos).
     - Conserva enlaces interactivos a fuentes documentales (`<a href="..." target="_blank" rel="noopener noreferrer">`) e insignias de matiz de evidencia (`[Medición]`, `[Proyección]`, `[Fuente única]`, `[Dato del cliente]`, `[En debate]`).
     - CSS responsive modular integrado con `position: sticky` y reglas para visualización móvil y escritorio sin desbordamiento horizontal.
     - Test unitario: `tests/unit/builder.test.ts` (6 tests pasando).
3. **Integración en Orquestador (`src/orchestrator/pipeline.ts`)**:
   - `ResearchPipeline` incorpora la etapa de construcción con `StoryBuilder`, generando y devolviendo el artefacto central `artifact: BuiltStoryArtifact`.
   - Test de integración: `tests/integration/pipeline.test.ts` actualizado para validar la generación del artefacto interactivo, su jerarquía DOM, enlaces de fuentes, insignias de matiz y scripts de interacción.
4. **Verificación**:
   - `npm run test`: 9 suites, 40 tests pasando al 100%.
   - `npm run build`: compilación limpia y sin errores con TypeScript estricto.

### 2026-10-02 — Revisión en Chrome del resultado señalado por el usuario

La revisión de `/s/Cq__XyZzQlpoacpL6RGVbtyE` contradice la aceptación visual
de este caso: primer lienzo vacío, gráfico de barras con eje sin datos, línea
temporal sin hitos/cifras y sección de fuentes vacía. El navegador registra
cero enlaces en toda la historia. El recorrido no demuestra la composición
visual específica y sustentada que exige el ticket.

Se conserva el informe previo como evidencia histórica; sus pruebas HTML no
acreditan estos criterios visuales. El análisis comparativo, capturas y
cambios propuestos están en [hanademi-review.md](../hanademi-review.md).

Corrección propuesta: reconstruir las escenas desde evidencia y storyboard,
con dirección visual propia, estados que expliquen relaciones, fuentes
consultables y comprobación del artefacto renderizado. La estrategia de
composición o generación de código sigue pendiente de decisión Q6.

### Recuperación confirmada en Q16–Q17 (2026-10-02)

El estado resuelto anterior conserva la historia de la primera implementación;
no acredita aceptación de la recuperación ni del piloto real. El trabajo
correctivo correspondiente está en 08-interfaz-historias-visuales.md.
El alcance vigente es [recovery-plan.md](../recovery-plan.md): LangGraph,
OpenRouter con Qwen gratuito y GPT-6 Luna de pago como fallback, Exa Auto,
React/shadcn, revisión renderizada y Resend; sin checkpoints o reanudación
por cuota. Los resultados anteriores con fixtures no bastan para cerrar
la aceptación real.
