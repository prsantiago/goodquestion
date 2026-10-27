# Handoff para Sesión de Grilling: Auditoría de Ticket 06 y Estrategia de Tickets 07 a 10

**Fecha:** 2026-10-03  
**Destinatario:** Sesión de Grilling interactiva (`/grill-me` con la skill `grilling`)  
**Contexto de partida:**  
- **Ticket 06 estabilizado y testeado:** Se resolvió el desbordamiento de contexto en el encargo multidimensional `ede4fc20` mediante arquitectura de síntesis por lotes Map-Reduce (`MAX_DEFAULT_BATCH_DOCS = 6`), observabilidad estructurada en terminal en tiempo real y reintento resiliente ante `HTTP 429`.  
- **Suite de pruebas:** 110 pruebas unitarias e integradas pasando en 21 archivos (`npm test`), verificación de tipos estricta (`npm run typecheck`) y formato verificado (`npm run format`).  
- **Consenso previo en Grilling:** **Opción A** (Separación por capas comprobables: motor/infraestructura determinista primero, luego agentes generativos y pruebas en vivo).

---

## 1. Auditoría Técnica de los Cambios en Ticket 06

Esta sección detalla los cambios realizados para que el usuario pueda interrogar y poner a prueba la solidez del motor de investigación actual.

```mermaid
flowchart TD
    subgraph Ticket06 [Ticket 06: Pipeline de Investigación por Lotes]
        A["Encargo (Brief)"] --> B["planning (Plan de Investigación)"]
        B --> C["consult (Exa Search & Page Fetcher)"]
        C --> D{"¿Documentos > 6?"}
        D -- "No (≤ 6 docs)" --> E["Síntesis Directa en 1 paso"]
        D -- "Sí (> 6 docs)" --> F["Partición en Lotes por Dimensión (Map)"]
        F --> G["Extracción de Afirmaciones y Cifras (max 5/lote)"]
        G --> H["Re-indexación Global de Claims (c1, c2...)"]
        H --> I["Síntesis Global de Narrativa (Reduce)"]
        E --> J["verify (Auditoría de Respaldo y Cobertura)"]
        I --> J
        J --> K["Evidencia Estructurada (EvidenceBase)"]
    end
```

### 1.1. Diagnóstico del fallo terminal original (`ede4fc20`)
1. **El síntoma:**  
   `All authorized models failed (inclusionai/ling-3.1-flash: HTTP_400, stealth/space-bunny-alpha: INVALID_SCHEMA); no research response was generated`
2. **La causa física:**  
   Un encargo amplio (e-waste, México, nanotecnología, IA, logística) produjo 8 dimensiones y 20 directivas de búsqueda en Exa, descargando **81 documentos** (~5,48 MB de texto). El nodo `synthesize` inyectaba todos los documentos en un solo prompt hacia OpenRouter (~983.000 caracteres, **273.373 tokens**).
3. **El límite del modelo:**  
   `inclusionai/ling-3.1-flash` (proveedor Novita) tiene un límite rígido de contexto de 262.144 tokens. A partir de 76 documentos, la API rechaza de inmediato con `HTTP 400` (`context_length_exceeded`). El fallback `space-bunny-alpha` colapsaba con `INVALID_SCHEMA` al procesar >230k tokens en un solo bloque JSON.
4. **Ceguera operativa:**  
   Durante los más de 4 minutos de ejecución, el servidor permanecía mudo en `stdout`/`stderr`.

### 1.2. Solución implementada: Map-Reduce por Dimensiones
1. **Lotes controlados (`maxBatchDocs = 6`, configurable):**
   - Si el total de documentos es ≤ 6, se mantiene la síntesis directa en un solo paso (100 % de compatibilidad con pruebas unitarias rápidas existentes).
   - Si supera 6 documentos, se agrupan los documentos por dimensión en lotes de máximo 6 documentos.
2. **Fase Map (Extracción específica por dimensión):**
   - El prompt instruye al modelo a extraer entre 2 y 5 afirmaciones rigurosas para **esa dimensión específica**.
   - Cada llamada consume solo ~18.000–25.000 tokens (menos del 10 % del límite del modelo), evitando cualquier riesgo de desbordamiento de contexto o truncamiento por `maxTokens: 12000`.
3. **Re-indexación global y citas intactas:**
   - Las afirmaciones se re-numeran secuencialmente a nivel global (`c1`, `c2`, ... `cN`), asociando sus `passageId`s (`p0`, `p1`...) con la URL exacta consultada.
   - `resolvePassages` y `verifyEvidence` copian el texto exacto desde el documento original, manteniendo la regla de que el modelo nunca parafrasea una cita.
4. **Fase Reduce (Integración de narrativa):**
   - Recibe la lista condensada de afirmaciones ya verificadas (~3.000–5.000 tokens).
   - Genera el título informativo, párrafos explicativos con `claimIds`, y desacuerdos globales.
5. **Observabilidad en tiempo real:**
   - Trazas estructuradas con marcas de tiempo ISO en consola:
     `[PLAN]`, `[RESEARCH]`, `[SEARCH i/N]`, `[FETCH]`, `[SYNTHESIS]`, `[SYNTHESIS-BATCH i/N]`, `[SYNTHESIS-REDUCE]`, `[VERIFY]`, `[JOB]`, `[LLM]`, `[LLM-429]`, `[LLM-ERROR]`.
6. **Resiliencia ante límites de tasa (`HTTP 429`):**
   - OpenRouter incluye reintento automático con *exponential backoff* (1.5s, 3s) antes de saltar al modelo fallback.

### 1.3. Preguntas de Grilling para someter a prueba el Ticket 06
- *G6.1 (Tratamiento de documentos gigantes):* `documentaryPassages` recorta los primeros 12.000 caracteres de cada documento. Si un informe de 100 páginas tiene la cifra clave en la página 80, ¿cómo la descubrimos sin desbordar el contexto?
- *G6.2 (Contradicciones entre lotes):* Si el Lote 1 extrae una cifra (ej. 1,3 millones de toneladas en 2021) y el Lote 2 extrae otra contradictoria de otra fuente (ej. 800.000 toneladas), ¿el Reduce detecta el desacuerdo o lo aplana?
- *G6.3 (Tiempos acumulados):* En un encargo de 80 documentos particionado en 14 lotes, si cada llamada toma 3–4 segundos, ¿estamos dispuestos a asumir una latencia de ~45–60 segundos en la etapa de síntesis a cambio de cero desbordamientos?
- *G6.4 (Validación de citas en lote):* ¿Qué ocurre si un lote extrae 0 afirmaciones porque los 6 documentos de esa dimensión eran ruido publicitario o bloqueos 403? ¿Cómo se transfiere esa laguna al reporte final?

---

## 2. Mapa de los Tickets Pendientes (07 al 10)

```mermaid
flowchart LR
    T06["06: Investigación Real (Batch/Map-Reduce)"] --> T07["07: Narrativa & Storyboard"]
    T07 --> T08["08: Historia Visual & Scroll"]
    T08 --> T09["09: DoubleCheck Multimodal"]
    T09 --> T10["10: Persistencia, Resend & Piloto"]
```

---

## 3. Análisis Detallado de Cada Ticket Pendiente

### Ticket 07: Del encargo a una respuesta narrada con storyboard (`07-investigacion-narrativa-langgraph.md`)

- **Objetivo:** Tomar el `ResearchAnswer` (con sus afirmaciones, mediciones, proyecciones y desacuerdos) y transformarlo en una `Narrativa` argumental articulada y un `Storyboard` interno estructurado en escenas.
- **Riesgo crítico:** 
  - Reducción simplista: Que el storyteller comprima una investigación rica y compleja en un relato genérico o infantil.
  - Alucinación editorial: Que al intentar redactar prosa fluida se introduzcan cifras o conclusiones no respaldadas en la `EvidenceBase`.
  - Estructura rígida: Caer en la tentación de forzar "siempre 5 escenas" o "introducción, nudo, desenlace" estándar.
- **Estrategia Opción A (Capas comprobables):**
  - **Subticket 07a (Contratos y validación determinista del Storyboard):**
    - Definir esquemas Zod estrictos para `Scene`, `VisualIntent`, `NarrativeBlock`.
    - Validador que verifique que cada escena referencia `claimIds` reales de la evidencia y declara su intención visual (ej. `metric_callout`, `time_series`, `geographic_contrast`, `disagreement_split`).
  - **Subticket 07b (Agente Storyteller y orquestación):**
    - Prompts estructurados para `inclusionai/ling-3.1-flash` con fallback.
    - Integración en LangGraph como nodo posterior a `verify`.
    - Demostración con encargo real y prueba de que ninguna afirmación de la narrativa carece de cita.
- **Preguntas de Grilling para Ticket 07:**
  - *G7.1:* ¿Cómo decide el agente cuántas escenas componen la historia sin imponer cuotas mínimas ni máximas?
  - *G7.2:* Si la investigación detectó un desacuerdo frontal entre dos fuentes (ej. viabilidad económica), ¿cómo se obliga al Storyboard a reflejar la tensión en lugar de tomar partido?
  - *G7.3:* ¿El Storyboard se le muestra al usuario o es un artefacto exclusivamente interno para el constructor visual? (Criterio del ticket: artefacto interno).

---

### Ticket 08: Del encargo a una Historia Visual específica que evoluciona con el scroll (`08-interfaz-historias-visuales.md`)

- **Objetivo:** Construir la `BuiltStoryArtifact`, una experiencia web reactiva basada en scrollytelling donde el texto acompaña la transformación de visuales interactivos.
- **Riesgo crítico (La Gran Decisión Arquitectónica):**
  - *Opción Generación de Código TSX Libre:* El LLM genera código React completo para cada historia. **Riesgo:** Fallos de sintaxis, imports inexistentes, tiempo de compilación con esbuild/Vite, vulnerabilidades XSS.
  - *Opción Runtime React Declarativo (DSL de Escenas):* El Storyboard genera especificaciones ricas (tipo Vega-Lite / react-spring / Framer Motion / shadcn) que un runtime determinista monta y transiciona al hacer scroll. **Riesgo:** Menor libertad visual extrema si el catálogo de visuales es estrecho.
  - *Opción Híbrida (Recomendada en Hanademi):* Componentes visuales base de alta fidelidad (mapas, métricas comparadas, flujos de material, barras acumuladas) articulados por una máquina de estados de scroll con propiedades dinámicas generadas por el agente.
- **Estrategia Opción A (Capas comprobables):**
  - **Subticket 08a (Runtime de Scrollytelling y Componentes Visuales React):**
    - Infraestructura base de scroll (`IntersectionObserver` / scroll-driven steps) que soporte avance y retroceso conservando coherencia.
    - Componentes visuales responsivos desktop/móvil con soporte para `prefers-reduced-motion`.
  - **Subticket 08b (Agente Builder y Ensamblador del Artefacto):**
    - Traducción del Storyboard en la configuración visual interactiva final.
    - Compilación determinista del bundle web y verificación de enlaces a fuentes funcionales.
- **Preguntas de Grilling para Ticket 08:**
  - *G8.1:* ¿Cómo garantizamos que recorrer el scroll hacia atrás regrese la visualización a su estado anterior de forma limpia y sin parpadeos?
  - *G8.2:* Si una historia visual contiene gráficos de datos, ¿de dónde salen los ejes, unidades y escalas? ¿Coinciden al 100 % con las cifras de la investigación?
  - *G8.3:* ¿Qué ocurre en pantallas móviles con visuales complejos? ¿El texto aplasta al gráfico o se adapta la jerarquía visual?

---

### Ticket 09: Del encargo a una Historia Visual revisada y corregida (`09-double-check-renderizado.md`)

- **Objetivo:** Agente revisor que inspecciona el artefacto construido tanto a nivel textual/evidencia como a nivel **visual renderizado** (mediante capturas de pantalla de estados clave), emitiendo correcciones dirigidas al Storyteller o al Builder.
- **Riesgo crítico:**
  - Requisito explícito de la especificación: *"No sustituir revisión visual por búsqueda de fragmentos HTML."* Exige análisis multimodal (visión).
  - ¿Soportan los modelos autorizados (`inclusionai/ling-3.1-flash` o `stealth/space-bunny-alpha`) entrada de imágenes?
  - Bucle de corrección descontrolado: Si el revisor siempre encuentra detalles cosméticos, puede atrapar el pipeline en un ciclo infinito de re-construcción.
- **Estrategia Opción A (Capas comprobables):**
  - **Subticket 09a (Harness de Renderizado Headless y Capturas):**
    - Servicio local con Playwright o Puppeteer que carga el artefacto web, simula los pasos de scroll y captura PNGs en viewport desktop (1280x800) y móvil (375x667).
  - **Subticket 09b (Agente DoubleCheck y Ciclo de Corrección):**
    - Ingesta de capturas + texto de evidencia.
    - Formulación de corrección estructurada: `{ agent: 'storyteller' | 'builder', sceneId, flaw, suggestedFix }`.
    - Límite de 1 ciclo de corrección (máximo 2 pasadas) sin reabrir investigación y sin intervención humana.
- **Preguntas de Grilling para Ticket 09:**
  - *G9.1:* Si `inclusionai/ling-3.1-flash` no soporta visión directa de forma fiable en OpenRouter, ¿cuál es el modelo de visión autorizado por el usuario para esta etapa?
  - *G9.2:* Si DoubleCheck emite una corrección a diseño (ej. "el contraste entre texto y fondo en la escena 3 es ilegible"), ¿cómo aplica el Builder ese cambio sin romper el resto de la historia?
  - *G9.3:* ¿Por qué la regla del dominio prohíbe tajantemente volver a investigar durante el DoubleCheck?

---

### Ticket 10: Del encargo asíncrono a la historia revisada por enlace y email (`10-publicacion-aceptacion-real.md`)

- **Objetivo:** Entrega desacoplada: el usuario envía el encargo, puede cerrar el navegador, y el sistema completa la investigación, narrativa, diseño y revisión, persistiendo el artefacto final y notificando por email con un enlace único criptográfico.
- **Riesgo crítico:**
  - No romper la simplicidad de la entrada web: no añadir formularios de login, campos de correo ni pantallas de espera en el cliente.
  - Persistencia duradera: que el enlace funcione días después y tras reiniciar el servidor, con encabezados `noindex, nofollow`.
  - Prueba de fuego: Demostración final con el **Piloto Geopolítico (UE / EE.UU. / China)** en vivo.
- **Estrategia Opción A (Capas comprobables):**
  - **Subticket 10a (Persistencia de Historias, Rutas Públicas y Transporte Resend):**
    - Publicación bajo `/s/:slug` (o `/story/:hash`) con entropía de 24+ bytes.
    - Persistencia en disco/SQLite de los artefactos completados.
    - Transporte Resend con destinatario fijo (`FIXED_RECIPIENT_EMAIL`).
  - **Subticket 10b (Aceptación del Piloto Real y Documentación de Cierre):**
    - Ejecución completa del encargo piloto de la spec.
    - Verificación cruzada de adaptabilidad con una pregunta de otro tema.
    - Cierre definitivo del hito MVP.
- **Preguntas de Grilling para Ticket 10:**
  - *G10.1:* ¿Cómo garantizamos que el envío del email ocurra ÚNICAMENTE cuando el artefacto ya fue verificado y está 100 % disponible en su URL?
  - *G10.2:* ¿Qué sucede si la API de Resend falla (ej. error 500 o clave inválida)? ¿Se pierde el artefacto o permanece accesible en el servidor?
  - *G10.3:* ¿Qué garantiza que los motores de búsqueda no indexen la historia terminada?

---

## 4. Guía Táctica para la Sesión de Grilling

Para aprovechar al máximo el grill con la skill `grilling`, el interrogador (humano o agente en modo grill) debe enfocarse en los siguientes 3 ejes de ataque:

1. **Ataque a la Fragilidad Operativa:** "¿Por qué no fallará esto en producción cuando la red vaya lenta o OpenRouter devuelva errores intermitentes?"
2. **Ataque a la Pureza del Dominio:** "¿Estamos respetando cada término de `GLOSSARY.md` y cada principio del `spec.md` (no mocks en producción, distinciones de evidencia, no intervención humana por historia)?"
3. **Ataque a la Ambigüedad de los Tickets:** "¿Tiene cada subticket un criterio de demostración falsable y comprobable en una sola sentada de desarrollo?"
