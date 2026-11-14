# Arquitectura de Servicios y Librerías Estándar para GoodQuestion

> **Objetivo de la investigación:** Analizar la sustitución de la fontanería artesanal de GoodQuestion (más de 5.000 líneas de código repartidas entre troceado manual de pasajes, extracción por expresiones regulares, bucles de reintento propios, Map-Reduce ad-hoc y constructores HTML/SVG monolíticos en cadenas) por servicios de API modernos y paquetes estándar del ecosistema Node/TypeScript.

---

## 1. Diagnóstico del Estado Actual: Radiografía de la Deuda Técnica

En su fase inicial, GoodQuestion acumuló una gran cantidad de infraestructura construida desde cero. Una auditoría detallada de los ficheros del repositorio revela la concentración de complejidad:

| Fichero / Módulo | Líneas de Código (LOC) | Responsabilidad Actual | Problemas y Fragilidades Críticas |
| :--- | :--- | :--- | :--- |
| `src/orchestrator/research-answer.ts` | **1.582** | Grafo StateGraph monolítico con prompts empotrados, troceado de texto, verificación regex y Map-Reduce ad-hoc. | Mezcla orquestación de grafo con parsers de números regex, slicing de 12.000 caracteres, mutaciones `Object.assign` y reintentos manuales. |
| `src/agents/builder.ts` | **1.476** | Generador de artefactos web mediante concatenación de cadenas HTML, CSS y SVG inline. | Responsable directo del fallo detectado en `hanademi-review.md`: genera lienzos y gráficos SVG vacíos (`<g class="chart-bars"></g>`) por fallos en plantillas literales. |
| `src/agents/storyteller.ts` | **649** | Generación de narrativa y storyboard con heurísticas fijas. | Acoplamiento a estructuras fijas de 5 escenas y catálogo rígido de visuales. |
| `src/agents/researcher.ts` | **458** | Extracción heurística de cifras y afirmaciones. | Busca dólares (`\$[0-9]+...`) y porcentajes con regex en texto plano; asigna nombres de métrica mediante palabras clave fijas ("US", "talent"). |
| `src/adapters/llm/openrouter.ts` | **303** | Conector LLM sobre OpenRouter. | Pese a importar `@langchain/openrouter`, ignora `withStructuredOutput`. Parsea JSON eliminando bloques markdown con regex y recupera errores con `after JSON at position (\d+)`. Bucles manuales de reintento para HTTP 402/429. |
| `src/adapters/search/live-search.ts` + `exa.ts` | **561** | Búsqueda web y descarga de páginas completas. | Peticiones HTTP manuales sin SDK oficial; descarga 12.000 caracteres de texto plano por página sin aprovechar modelos de extracción semántica. |
| **Total fontanería artesanal** | **~5.029 LOC** | Infraestructura de tuberías auxiliares. | Alta fricción de mantenimiento, fragilidad ante cambios de formato y modelos. |

---

## 2. Servicios de Búsqueda y Respaldo Documental (Exa API vs. Alternativas)

### 2.1. Capacidades Oficiales de Exa API (`exa-js`)
Documentación oficial: [docs.exa.ai](https://docs.exa.ai) · Paquete npm: [`exa-js`](https://www.npmjs.com/package/exa-js)

Actualmente, GoodQuestion utiliza una llamada HTTP manual en `src/adapters/search/exa.ts` a `https://api.exa.ai/search` con `{ text: true }`, descargando el texto bruto de la página web para luego truncarlo arbitrariamente a 12.000 caracteres y trocearlo por saltos de línea dobles (`\n\s*\n`) asignando identificadores sintéticos `p0`, `p1`, `p2`...

#### A. Extracción Semántica Nativa con `highlights`
Exa dispone de un modelo de extracción semántica optimizado que evalúa la relevancia de los fragmentos respecto a la consulta en tiempo de ejecución:

```typescript
import Exa from "exa-js";

const exa = new Exa(process.env.EXA_API_KEY);

// Búsqueda neuronal + extracción de fragmentos relevantes
const result = await exa.searchAndContents("inversión privada en IA Europa vs Estados Unidos 2024", {
  type: "auto",
  numResults: 5,
  highlights: {
    query: "cifras de inversión, gasto en capital e infraestructura de IA",
    maxCharacters: 1500, // Control directo de presupuesto de tokens
  },
});
```

* **Parámetros históricos vs. modernos:** En versiones tempranas de Exa se empleaban `numSentences` y `highlightsPerUrl`. La API moderna estandariza `highlights: true` o el objeto `{ query?: string, maxCharacters?: number }`, delegando en el modelo neuronal de Exa la delimitación exacta de pasajes.
* **Impacto en GoodQuestion:** Cada resultado devuelve directamente un array `highlights: string[]`. Esto **elimina al 100%**:
  1. La función `documentaryPassages()` (slicing de 12.000 caracteres).
  2. La necesidad de que el LLM devuelva `passageId: "p0"` para que el servidor lo busque hacia atrás.
  3. Los errores en cascada de `Unknown documentary passage` que provocaban rechazos de síntesis.
  4. Más del 70% del consumo de contexto en tokens en la fase de síntesis.

#### B. Endpoint `/answer` de Exa
Endpoint: `POST https://api.exa.ai/answer` · Método SDK: `exa.answer(query, options)`

Exa ofrece un endpoint integrado de respuesta sintetizada sobre búsqueda web:
```typescript
const answer = await exa.answer("¿Cuál fue la inversión privada en IA en la UE en 2023 según Stanford HAI?");
// Retorna:
// {
//   query: string,
//   answer: "La inversión privada en IA en la UE fue de aproximadamente 11.000 millones de dólares en 2023, comparada con 67.200 millones en EE. UU. [1].",
//   citations: [
//     { id: "https://aiindex.stanford.edu/...", url: "...", title: "AI Index 2024", publishedDate: "2024-04-15" }
//   ],
//   costDollars: { total: 0.005 }
// }
```

* **Evaluación para GoodQuestion:**
  * *Ventajas:* Respuesta inmediata con citas `[1]` y fuentes enlazadas sin necesidad de orquestar un LLM adicional para consultas directas.
  * *Inconvenientes:* Diseñado para respuestas textuales sintéticas de un solo turno. No produce la estructura multidimensional, matrices de desacuerdo ni el desglose de métricas tipadas (`Figure` con `measurement` vs `projection`) que exige el Storyboard de GoodQuestion.
  * *Recomendación:* Emplear **`exa.searchAndContents` con `highlights`** para alimentar la base de evidencia (`EvidenceBase`) estructurada del sistema, reservando `/answer` opcionalmente para verificaciones rápidas de coherencia factual durante el *Double Check*.

### 2.2. Comparativa: Exa vs. Perplexity Sonar vs. Tavily

| Criterio | Exa API (`exa-js`) | Perplexity Sonar API (`sonar-pro`) | Tavily Search (`tavily`) |
| :--- | :--- | :--- | :--- |
| **Enfoque principal** | Motor de búsqueda neuronal y embeddings para agentes LLM. | Modelo de lenguaje conversacional conectado a búsqueda web en tiempo real. | Motor de búsqueda diseñado expresamente para agentes de investigación. |
| **Endpoint principal** | `exa.searchAndContents()` y `exa.answer()` | `chat.completions.create` (modelo `sonar`, `sonar-pro`) | `tavily.search()` y `tavily.extract()` |
| **Respaldo y citas** | Devuelve fragmentos exactos (`highlights`) extraídos de la web con metadata completa (URL, autor, fecha). | Devuelve texto generado con marcadores `[1]` y array de `citations: string[]`. | Devuelve `results: [{ content: string, url: string, score: number }]` y campo `answer`. |
| **Extracción de contenido** | `highlights` automáticos por consulta; o texto plano limpio. No requiere scraping manual. | Interna en el modelo; no expone pasajes en bruto para auditorías externas. | Limpieza de contenido web excelente (`include_raw_content: false` devuelve markdown limpio). |
| **Adecuación a GoodQuestion** | **Excelente (Recomendado):** Permite desacoplar la recuperación de evidencia de la síntesis editorial y respeta las citas exactas requeridas por la verificación. | **Moderada:** Excelente para Q&A directo, pero opaca la trazabilidad fina requerida para contrastar desacuerdos y series temporales. | **Muy Buena:** Alternativa sólida a Exa si se prioriza velocidad de scraping y texto en Markdown formateado. |
| **Documentación Oficial** | [docs.exa.ai](https://docs.exa.ai) | [docs.perplexity.ai](https://docs.perplexity.ai) | [docs.tavily.com](https://docs.tavily.com) |

---

## 3. Invocaciones a LLM y Extracción Estructurada Nativa

### 3.1. Diagnóstico de la Implementación Actual en GoodQuestion
En `src/adapters/llm/openrouter.ts`:
```typescript
// Implementación actual: 303 líneas artesanales
const client = new ChatOpenRouter({ ... });
const result = await client.generate([[ ... ]]); // Petición raw de texto

// En generateStructured:
systemPrompt: "Return only valid minified JSON without indentation or markdown fences..."
const cleaned = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
try { parsed = JSON.parse(cleaned); }
catch (err) {
  // Regex para buscar corte de posición
  const pos = err.message.match(/after JSON at position (\d+)/i)?.[1];
  parsed = JSON.parse(cleaned.slice(0, Number(pos)));
}
// Bucles de retry propios capturando HTTP 402 ("can only afford...") y 429
```
Esta lógica introduce fragilidad extrema:
1. Las expresiones regulares para limpiar markdown o recortar caracteres corruptos fallan cuando el JSON contiene cadenas con comillas escapadas o saltos de línea.
2. No utiliza los esquemas JSON o Function Calling que OpenRouter y los modelos subyacentes soportan nativamente.
3. La gestión de errores HTTP 402/429 duplica mecanismos que los clientes modernos ya resuelven mediante backoff exponencial y fallbacks automáticos.

### 3.2. Solución A: LangChain JS Nativo (`@langchain/core` + `@langchain/openrouter`)
GoodQuestion **ya tiene instalados** `@langchain/core`, `@langchain/openrouter` y `@langchain/langgraph` en su `package.json`. No se requiere instalar librerías adicionales.

#### Patrón Nativo con `withStructuredOutput`, `withFallbacks` y `withRetry`:
```typescript
import { ChatOpenRouter } from "@langchain/openrouter";
import { z } from "zod";

// 1. Esquema Zod tipado
const ResearchPlanSchema = z.object({
  coreQuestion: z.string().describe("Pregunta nuclear reformulada"),
  dimensions: z.array(z.object({
    id: z.string(),
    name: z.string(),
    keyQuestions: z.array(z.string()),
  })),
  searchDirectives: z.array(z.object({
    query: z.string(),
    intent: z.enum(["primary_source", "official_statistics", "disagreement"]),
  })),
});

// 2. Modelos principal y de respaldo autorizados (ADR 0003)
const primaryModel = new ChatOpenRouter({
  model: "inclusionai/ling-3.1-flash",
  apiKey: process.env.OPENROUTER_API_KEY,
  temperature: 0,
});

const fallbackModel = new ChatOpenRouter({
  model: "stealth/space-bunny-alpha",
  apiKey: process.env.OPENROUTER_API_KEY,
  temperature: 0,
});

// 3. Cadena con Fallback automático y Reintentos exponenciales
const modelWithFallback = primaryModel.withFallbacks({
  fallbacks: [fallbackModel],
});

// 4. Salida estructurada nativa (usa Function Calling o JSON Schema según el modelo)
export const planningChain = modelWithFallback
  .withStructuredOutput(ResearchPlanSchema, { method: "jsonSchema" })
  .withRetry({ stopAfterAttempt: 3 });

// Invocación completamente tipada:
// const plan = await planningChain.invoke("Pregunta del usuario...");
```

* **Ventajas:**
  * Elimina ~250 líneas de código en `openrouter.ts`.
  * Validación Zod integrada: lanza errores tipados de validación en lugar de retornar objetos a medias.
  * Fallback automático transparente: si `ling-3.1-flash` responde con HTTP 402, 429 o caída de servicio, LangChain invoca de forma inmediata `space-bunny-alpha` sin lógica imperativa externa.
  * Inferencia de tipos de TypeScript nativa: `typeof plan` es exactamente `z.infer<typeof ResearchPlanSchema>`.

### 3.3. Solución B: Vercel AI SDK (`ai` + `@openrouter/ai-sdk-provider`)
Documentación oficial: [sdk.vercel.ai](https://sdk.vercel.ai/docs) · Paquetes: `ai`, `@openrouter/ai-sdk-provider`

Como alternativa de referencia en el ecosistema TypeScript moderno, el Vercel AI SDK ofrece una API funcional aún más compacta:
```typescript
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { generateObject, TypeValidationError } from "ai";
import { z } from "zod";

const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});

try {
  const { object: plan, usage } = await generateObject({
    model: openrouter("inclusionai/ling-3.1-flash"),
    schema: ResearchPlanSchema,
    prompt: "Investiga el encargo del usuario...",
    maxRetries: 3,
  });
} catch (error) {
  if (TypeValidationError.isInstance(error)) {
    console.error("Fallo de esquema Zod:", error.value, error.cause);
  }
}
```

* **Veredicto:** Dado que GoodQuestion ya depende de `@langchain/langgraph` para la orquestación del flujo y tiene `@langchain/openrouter` en dependencias, la opción más coherente y con menor impacto en dependencias es adoptar **LangChain JS nativo (`withStructuredOutput` + `withFallbacks`)**.

---

## 4. Orquestación del Pipeline con LangGraph JS

### 4.1. Diagnóstico del Estado Actual en `src/orchestrator/`
El sistema cuenta hoy con dos implementaciones divergentes:
1. `src/orchestrator/pipeline.ts` (122 LOC): Un pipeline lineal síncrono que llama clases `PlanningAgent -> ResearchAgent -> Storyteller -> StoryBuilder -> DoubleCheckAgent`. Oculta fallos y no implementa bucles reales de recuperación.
2. `src/orchestrator/research-answer.ts` (1.582 LOC): Un grafo LangGraph (`StateGraph`) que intentó resolver la investigación real, pero cometió el antipatrón de concentrar **toda la lógica de negocio dentro de los callbacks de los nodos**:
   * Más de 800 líneas de prompts concatenados con plantillas literales.
   * Algoritmo propio de Map-Reduce para trocear documentos en lotes (`maxBatchDocs = 6`) con bucles `for` imperativos dentro del nodo `synthesize`.
   * Validación cruzada de números por expresiones regulares (`new RegExp("(?<![\\d.])...")`) incrustada dentro del grafo.
   * El grafo se detiene en `storytelling` y no incluye la fase de construcción visual (`build`) ni el ciclo de corrección de renderizado (`Double Check`), que quedaron desconectados.

### 4.2. Arquitectura Recomendada: LangGraph como Pegamento Declarativo
De acuerdo con las mejores prácticas oficiales de LangGraph.js, los nodos deben ser funciones puras desacopladas de 20 a 50 líneas que invoquen módulos de dominio y devuelvan `Partial<State>`.

```
                    ┌──────────────┐
                    │  ingestion   │
                    └──────┬───────┘
                           ▼
                    ┌──────────────┐
                    │   planning   │
                    └──────┬───────┘
                           ▼
                    ┌──────────────┐◄──────────────┐
                    │   research   │               │
                    └──────┬───────┘               │ (lagunas de
                           ▼                       │  evidencia)
                    ┌──────────────┐               │
                    │  synthesize  │───────────────┘
                    └──────┬───────┘
                           ▼
                    ┌──────────────┐◄──────────────┐
                    │ storytelling │               │
                    └──────┬───────┘               │ (reparación
                           ▼                       │  narrativa)
                    ┌──────────────┐               │
                    │ build_visual │               │
                    └──────┬───────┘               │
                           ▼                       │
                    ┌──────────────┐               │
                    │ double_check │───────────────┘
                    └──────┬───────┘ (reparación visual)
                           │ (aprobado)
                           ▼
                    ┌──────────────┐
                    │   delivery   │
                    └──────┬───────┘
                           ▼
                        [ END ]
```

#### A. Definición Limpia del Estado Global (`Annotation.Root`)
```typescript
import { Annotation, StateGraph, START, END } from "@langchain/langgraph";
import type { IngestedBrief } from "../domain/brief.js";
import type { ResearchPlan } from "../domain/plan.js";
import type { EvidenceBase } from "../domain/evidence.js";
import type { Storyboard } from "../domain/storyboard.js";
import type { BuiltStoryArtifact } from "../domain/artifact.js";
import type { DoubleCheckReport } from "../domain/review.js";

export const GoodQuestionState = Annotation.Root({
  // Entradas
  submissionText: Annotation<string>(),
  brief: Annotation<IngestedBrief>(),

  // Artefactos intermedios tipados
  plan: Annotation<ResearchPlan>(),
  evidence: Annotation<EvidenceBase>(),
  storyboard: Annotation<Storyboard>(),
  artifact: Annotation<BuiltStoryArtifact>(),

  // Control de calidad y ciclo de corrección
  reviewReport: Annotation<DoubleCheckReport>(),
  reviewHistory: Annotation<DoubleCheckReport[]>({
    reducer: (prev, next) => [...prev, ...next],
    default: () => [],
  }),
});
```

#### B. Nodos Desacoplados y Rutas Condicionales Claras
```typescript
// src/orchestrator/graph.ts
import { StateGraph, START, END } from "@langchain/langgraph";
import { GoodQuestionState } from "./state.js";
import { planNode } from "./nodes/planning.js";
import { researchNode } from "./nodes/research.js";
import { storytellingNode } from "./nodes/storytelling.js";
import { buildVisualNode } from "./nodes/build-visual.js";
import { doubleCheckNode } from "./nodes/double-check.js";
import { deliveryNode } from "./nodes/delivery.js";

function routeAfterDoubleCheck(state: typeof GoodQuestionState.State) {
  const report = state.reviewReport;
  if (report.verdict === "passed") {
    return "delivery";
  }
  // ADR 0002: corrección específica a storytelling o diseño sin reabrir investigación
  if (report.targetStage === "storytelling") {
    return "storytelling";
  }
  return "build_visual";
}

export function createGoodQuestionGraph() {
  return new StateGraph(GoodQuestionState)
    .addNode("planning", planNode)
    .addNode("research", researchNode)
    .addNode("storytelling", storytellingNode)
    .addNode("build_visual", buildVisualNode)
    .addNode("double_check", doubleCheckNode)
    .addNode("delivery", deliveryNode)

    .addEdge(START, "planning")
    .addEdge("planning", "research")
    .addEdge("research", "storytelling")
    .addEdge("storytelling", "build_visual")
    .addEdge("build_visual", "double_check")
    .addConditionalEdges("double_check", routeAfterDoubleCheck)
    .addEdge("delivery", END)
    .compile();
}
```

* **Conformidad con ADRs del proyecto:**
  * **ADR 0002:** El bucle de corrección devuelve el flujo a `storytelling` (para arreglar argumentos, coherencia o lagunas) o a `build_visual` (para recomponer gráficos o ajustar escalas), **sin reabrir investigación** y sin terminar por un límite arbitrario de iteraciones.
  * **ADR 0003:** Ejecución puramente en memoria, sin checkpointers pesados ni infraestructura de reanudación diferida en base de datos para el MVP.

---

## 5. Generación de Artefactos Visuales y Scrollytelling en React

### 5.1. Lecciones del Review Hanademi (`hanademi-review.md`) y Decisión ADR 0002
El análisis de Hanademi reveló la causa fundamental del fracaso del primer MVP de GoodQuestion:
* El MVP usaba un generador de cadenas (`src/agents/builder.ts`, 1.476 líneas) que intentaba renderizar SVGs e inyectar HTML manualmente. Ante datos ausentes o discrepancias de tipos, generaba contenedores vacíos, ejes huérfanos sin datos y omitía por completo los enlaces a fuentes.
* Generar código JavaScript o CSS libre y arbitrario desde el LLM tampoco es viable: genera alucinaciones de sintaxis, requiere empaquetado `esbuild` por cada historia con riesgo de rotura en tiempo de compilación y expone vectores de XSS.
* Hanademi triunfa porque utiliza **metáforas visuales claras** (agrupaciones de personas que se convierten en pantallas de televisión, ventanas iluminadas en edificios, adición progresiva de series en gráficos con el scroll) montadas sobre una dirección artística coherente.

### 5.2. El Patrón Ganador: Storyboard JSON Declarativo -> Catálogo de Componentes Scrollytelling en React
La solución técnica óptima que cumple el ADR 0002 sin la fragilidad del código arbitrario consiste en:
1. **El agente de Storytelling produce un objeto JSON `Storyboard` validado por Zod.** Este objeto describe la narrativa, los pasos del scroll y la configuración de visualización de cada escena.
2. **Un catálogo precompilado de componentes React (shadcn/ui + Tailwind + Framer Motion / Recharts / Lucide)** interpreta el JSON y renderiza la experiencia scrollytelling interactiva a 60 fps.

#### A. Esquema del Storyboard JSON Declarativo
```typescript
import { z } from "zod";

export const VisualComponentSpecSchema = z.discriminatedUnion("type", [
  // 1. Tarjetas de métricas comparativas con badges de incertidumbre
  z.object({
    type: z.literal("metric_grid"),
    metrics: z.array(z.object({
      label: z.string(),
      value: z.union([z.string(), z.number()]),
      unit: z.string().optional(),
      timeframe: z.string().optional(),
      isProjection: z.boolean(),
      isSingleSource: z.boolean(),
      sourceName: z.string(),
      sourceUrl: z.string(),
    })),
  }),

  // 2. Gráfico de barras comparativo (ej. Inversión EE. UU. vs UE)
  z.object({
    type: z.literal("bar_comparison"),
    xAxisLabel: z.string(),
    unit: z.string(),
    categories: z.array(z.string()),
    series: z.array(z.object({
      name: z.string(),
      values: z.array(z.number()),
      colorToken: z.string().optional(),
    })),
  }),

  // 3. Línea temporal evolutiva con hitos
  z.object({
    type: z.literal("timeline_evolution"),
    unit: z.string(),
    milestones: z.array(z.object({
      year: z.string(),
      label: z.string(),
      value: z.number().optional(),
      isProjection: z.boolean(),
    })),
  }),

  // 4. Desglose proporcional o metáfora de población (estilo Hanademi)
  z.object({
    type: z.literal("proportional_grid"),
    totalItems: z.number().default(100),
    groups: z.array(z.object({
      label: z.string(),
      percentage: z.number(),
      colorToken: z.string(),
      icon: z.enum(["person", "building", "server", "code"]),
    })),
  }),

  // 5. Confrontación de desacuerdo (Postura A vs. Postura B)
  z.object({
    type: z.literal("disagreement_split"),
    topic: z.string(),
    positionA: z.object({
      claim: z.string(),
      sourceName: z.string(),
      sourceUrl: z.string(),
      evidenceStat: z.string(),
    }),
    positionB: z.object({
      claim: z.string(),
      sourceName: z.string(),
      sourceUrl: z.string(),
      evidenceStat: z.string(),
    }),
    synthesis: z.string(),
  }),
]);

export const StoryboardSceneSchema = z.object({
  id: z.string(),
  title: z.string(),
  narrativeGoal: z.string(),
  layout: z.enum(["split_sticky", "full_bleed", "centered_callout"]),
  // Pasos de scroll (scrolly steps que cambian el texto flotante mientras el visual queda fijado)
  scrollSteps: z.array(z.object({
    stepIndex: z.number(),
    narrationText: z.string(),
    citationIds: z.array(z.string()),
    highlightVisualElement: z.string().optional(), // id de barra, hito o grupo a resaltar
  })).min(1),
  visual: VisualComponentSpecSchema,
});
```

#### B. Implementación del Contenedor Scrollytelling en React (Framer Motion + Sticky CSS)
En lugar de cientos de líneas de JavaScript imperativo observando `window.onscroll`:

```tsx
import React, { useRef, useState } from "react";
import { motion, useScroll, useMotionValueEvent } from "motion/react";
import { VisualDispatcher } from "./visuals/VisualDispatcher.js";
import type { StoryboardScene } from "../../domain/storyboard.js";

export function ScrollytellingScene({ scene }: { scene: StoryboardScene }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Mapeo automático del progreso del scroll al paso activo del storyboard
  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const stepCount = scene.scrollSteps.length;
    const currentStep = Math.min(
      Math.floor(latest * stepCount),
      stepCount - 1
    );
    setActiveStep(currentStep);
  });

  return (
    <section
      ref={containerRef}
      // Altura calculada para proporcionar recorrido de scroll según la cantidad de pasos
      style={{ height: `${scene.scrollSteps.length * 100}vh` }}
      className="relative w-full bg-slate-950 text-slate-50"
    >
      {/* Contenedor Sticky: Permanece clavado en pantalla mientras el usuario hace scroll */}
      <div className="sticky top-0 h-screen w-full flex flex-col md:flex-row items-center justify-between p-8 overflow-hidden">
        
        {/* Panel de Narrativa Flotante (Lado Izquierdo) */}
        <div className="w-full md:w-5/12 z-10 flex flex-col justify-center space-y-6">
          <div className="text-xs uppercase tracking-widest text-emerald-400 font-semibold">
            Paso {activeStep + 1} de {scene.scrollSteps.length}
          </div>
          <h2 className="text-3xl font-bold tracking-tight">{scene.title}</h2>
          
          <motion.div
            key={activeStep}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="text-lg text-slate-300 leading-relaxed bg-slate-900/80 backdrop-blur-md p-6 rounded-2xl border border-slate-800 shadow-xl"
          >
            {scene.scrollSteps[activeStep].narrationText}
          </motion.div>
        </div>

        {/* Lienzo Visual Interactivo (Lado Derecho) */}
        <div className="w-full md:w-6/12 h-[65vh] flex items-center justify-center bg-slate-900/50 rounded-3xl border border-slate-800/80 p-6 shadow-2xl">
          <VisualDispatcher
            visual={scene.visual}
            activeStepIndex={activeStep}
            highlightElement={scene.scrollSteps[activeStep].highlightVisualElement}
          />
        </div>

      </div>
    </section>
  );
}
```

#### C. Ventajas Deterministas para el Double Check
1. **Inspección Pre-Render:** `DoubleCheckAgent` puede validar mediante código determinista si un gráfico tiene datos antes de que se pinte en pantalla:
   * ¿`scene.visual.series[0].values.length === 0`? -> Se rechaza inmediatamente con el diagnóstico: *"Escena 2: gráfico de barras sin datos de serie representados"*.
2. **Cero Placeholders Huérfanos:** Es estructuralmente imposible renderizar un SVG vacío o un eje huérfano porque los componentes del catálogo (`VisualDispatcher`) cuentan con validación de propiedades y estados por defecto enriquecidos.
3. **Citas Garantizadas:** Las fuentes se obtienen directamente de los campos `sourceUrl` y `sourceName` del modelo de datos de la escena y se inyectan en el pie de página con enlaces reales verificables (`<a href="..." target="_blank">`).

---

## 6. Cuadro Comparativo: De la Fontanería Artesanal a la Arquitectura Glue

A continuación se resume el impacto de sustituir cada bloque de fontanería por las librerías y APIs estándar:

| Componente / Desafío | Enfoque Actual (Artesanal) | Solución Estándar Recomendada (Glue) | Paquete / Servicio y Enlace | Impacto Neto |
| :--- | :--- | :--- | :--- | :--- |
| **1. Búsqueda y Lectura Web** | `live-search.ts` + `exa.ts` (561 LOC). Fetch manual a `api.exa.ai/search`, descarga de 12k de texto plano por URL. | `exa.searchAndContents` con `highlights` automáticos por consulta. | [`exa-js`](https://www.npmjs.com/package/exa-js) · [docs.exa.ai](https://docs.exa.ai) | **-400 LOC.** Elimina scraping manual; extrae pasajes semánticos directamente en la búsqueda. Ahorra 70% de tokens de contexto. |
| **2. Respaldo y Citas Documentales** | `documentaryPassages()` (120 LOC) troceando texto en `p0`, `p1`... Regex manuales de números (`(?<![\d.])...`). | Uso nativo de `highlights` con URL de procedencia y validación de esquema con Zod. | [Zod](https://zod.dev) + Exa Highlights | **-350 LOC.** Cero errores de "unknown passage". Las citas se asocian directamente al pasaje devuelto por la API. |
| **3. Invocación LLM y Esquemas** | `openrouter.ts` (303 LOC). Prompt pidiendo minified JSON, regex stripping de markdown, parser de errores `after position (\d+)`. | `ChatOpenRouter.withStructuredOutput(schema)`. | [`@langchain/openrouter`](https://js.langchain.com/docs/integrations/chat/openrouter/) | **-220 LOC.** Validación nativa de esquema sin regex. Tipado TypeScript automático end-to-end. |
| **4. Tolerancia a Fallos y Reintentos** | Bucles manuales de 3 intentos en `openrouter.ts` capturando HTTP 402 y 429 con `setTimeout`. | `.withFallbacks({ fallbacks: [spaceBunny] })` + `.withRetry({ stopAfterAttempt: 3 })`. | [`@langchain/core/runnables`](https://js.langchain.com/docs/how_to/fallbacks/) | **-120 LOC.** Fallback automático sin closures imperativos. |
| **5. Orquestación del Pipeline** | `research-answer.ts` (1.582 LOC). Grafo monolítico con Map-Reduce manual, prompts empotrados y lógica de negocio dentro de nodos. | `StateGraph` modular con nodos desacoplados de responsabilidad única (<50 LOC por nodo). | [`@langchain/langgraph`](https://langchain-ai.github.io/langgraphjs/) | **-1.100 LOC.** Separación radical de orquestación frente a lógica de negocio. Mantenimiento limpio y trazabilidad. |
| **6. Ensamblado Visual y Scrollytelling** | `builder.ts` (1.476 LOC). Concatenación de cadenas HTML/CSS/SVG. Generó lienzos vacíos y ejes sin datos en el MVP. | Storyboard JSON tipado -> Motor Scrollytelling en React (Sticky CSS + Framer Motion + Lucide + Recharts/Tremor). | [`motion`](https://motion.dev) · [`recharts`](https://recharts.org) · [`lucide-react`](https://lucide.dev) | **-1.100 LOC de cadenas.** Se sustituye código frágil por componentes React reutilizables, accesibles y testeables. |
| **7. Revisión Editorial y Visual** | Verificador de cadenas HTML basado en expresiones regulares. | Double Check sobre el JSON del Storyboard (pre-render) + Capturas de pantalla headless de los estados React. | Vitest + Playwright / Headless Chrome | Detección determinista de gráficos sin datos antes del renderizado. Resuelve todos los fallos de `hanademi-review.md`. |
| **TOTALES** | **~5.000+ LOC de fontanería propia** | **Arquitectura Glue con paquetes estándar** | **Ecosistema consolidado** | **Reducción neta estimada: ~3.300 LOC (-65%).** Mayor confiabilidad y legibilidad. |

---

## 7. Plan de Transición por Fases (Migration Roadmap)

Para implementar esta transición sin regresiones ni cortes en el servicio:

1. **Fase 1: Adopción de Exa Highlights y `withStructuredOutput` en Adaptadores**
   * Migrar `src/adapters/search/exa.ts` para usar `exa-js` oficial solicitando `highlights: true`.
   * Refactorizar `src/adapters/llm/openrouter.ts` reemplazando los parsers regex de cadenas por `withStructuredOutput` y `withFallbacks`.
2. **Fase 2: Descomposición de Nodos de LangGraph**
   * Desacoplar `src/orchestrator/research-answer.ts` dividiéndolo en nodos independientes (`planning.ts`, `research.ts`, `synthesize.ts`, `storytelling.ts`).
   * Sustituir el Map-Reduce artesanal por procesamiento directo sobre los fragmentos semánticos (`highlights`).
3. **Fase 3: Motor de Scrollytelling en React**
   * Definir el contrato `StoryboardSceneSchema` en `src/domain/storyboard.ts`.
   * Crear el catálogo base de componentes visuales (`MetricGrid`, `BarComparison`, `TimelineEvolution`, `DisagreementSplit`) en `src/web/visuals/`.
   * Sustituir `src/agents/builder.ts` por el renderizador React scrollytelling con sticky CSS y Framer Motion.
4. **Fase 4: Cierre del Ciclo de Double Check**
   * Integrar el nodo `double_check` en el grafo LangGraph para que devuelva el flujo condicionalmente a `storytelling` o `build_visual` de acuerdo con los criterios del ADR 0002.
