import { describe, it, expect } from "vitest";
import { DefaultStoryBuilder } from "../../src/agents/builder.js";
import type {
  Storyboard,
  SceneDefinition,
} from "../../src/domain/storyboard.js";
import type { EvidenceBase } from "../../src/domain/evidence.js";

describe("DefaultStoryBuilder (StoryBuilder Seam)", () => {
  const mockEvidence: EvidenceBase = {
    plan: {
      briefId: "brief-001",
      coreQuestion:
        "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
      premiseAnalysis: {
        statement:
          "La Unión Europea se está quedando atrás en IA frente a EE.UU. y China",
        isQuestionable: true,
        counterHypothesis:
          "La brecha es de capital de riesgo, no de talento ni modelos abiertos.",
      },
      dimensions: [
        {
          id: "dim-1",
          name: "Inversión de Capital",
          description: "Flujos de inversión privada",
          keyQuestions: [],
          premisePitfalls: [],
        },
      ],
      searchDirectives: [],
      plannedAt: new Date("2024-05-01"),
    },
    sources: [
      {
        url: "https://aiindex.stanford.edu/2024/investment",
        title: "Stanford HAI AI Index 2024",
        domain: "aiindex.stanford.edu",
        isPrimarySource: true,
        accessedAt: new Date("2024-05-01"),
      },
      {
        url: "https://gartner.com/forecasts/ai-2027",
        title: "Gartner Enterprise Forecast 2027",
        domain: "gartner.com",
        isPrimarySource: false,
        accessedAt: new Date("2024-05-01"),
      },
      {
        url: "https://oecd.ai/talent-migration-2024",
        title: "OECD AI Talent Observatory",
        domain: "oecd.ai",
        isPrimarySource: true,
        accessedAt: new Date("2024-05-01"),
      },
    ],
    figures: [
      {
        id: "fig-1",
        metricName: "Inversión privada EEUU en IA 2023",
        value: "$67.2B",
        unit: "USD",
        isProjection: false,
        isSingleSource: false,
        sourceUrl: "https://aiindex.stanford.edu/2024/investment",
        sourceName: "Stanford HAI",
      },
      {
        url: "https://aiindex.stanford.edu/2024/investment",
        id: "fig-2",
        metricName: "Inversión privada UE en IA 2023",
        value: "$11.0B",
        unit: "USD",
        isProjection: false,
        isSingleSource: false,
        sourceUrl: "https://aiindex.stanford.edu/2024/investment",
        sourceName: "Stanford HAI",
      },
      {
        id: "fig-3",
        metricName: "Gasto global proyectado IA 2027",
        value: "$297B",
        unit: "USD",
        isProjection: true,
        isSingleSource: true,
        sourceUrl: "https://gartner.com/forecasts/ai-2027",
        sourceName: "Gartner",
      },
      {
        id: "fig-4",
        metricName: "Investigadores de élite educados en UE",
        value: "32%",
        unit: "%",
        isProjection: false,
        isSingleSource: false,
        sourceUrl: "https://oecd.ai/talent-migration-2024",
        sourceName: "OECD AI",
      },
      {
        id: "fig-5",
        metricName: "Inversión semilla cartera propia 2022",
        value: "€1.2M",
        unit: "EUR",
        isProjection: false,
        isSingleSource: true,
        sourceUrl: "client:csv:row-1",
        sourceName: "Datos del cliente",
      },
    ],
    claims: [],
    disagreements: [
      {
        id: "dis-1",
        topic: "Modelos propietarios gigantes vs pesos abiertos eficientes",
        positionA: {
          claim:
            "Los modelos frontera requieren supercomputación inaccesible en Europa.",
          sourceName: "Analistas de Mercado EEUU",
          sourceUrl: "https://aiindex.stanford.edu/2024/investment",
        },
        positionB: {
          claim:
            "Laboratorios europeos demuestran que arquitecturas abiertas alcanzan paridad técnica con menor coste.",
          sourceName: "Consorcios Europeos de IA",
          sourceUrl: "https://oecd.ai/talent-migration-2024",
        },
        synthesisNotes:
          "Ambas posturas reflejan realidades complementarias según el caso de uso empresarial.",
      },
    ],
    clientEvidenceEvaluation: {
      confirmedPoints: ["€1.2M semilla en Europa con retención positiva"],
      contextualizedPoints: [],
    },
    coverageSummary: {
      dimensionsCovered: ["dim-1"],
      unresolvedGaps: [],
      premiseVerdict: "nuanced",
      verdictRationale:
        "Existe brecha de capital privado pero no de talento ni investigación.",
    },
  };

  const scenes: SceneDefinition[] = [
    {
      id: "scene-1",
      sceneNumber: 1,
      title: "El punto de partida: La percepción de rezago",
      sceneType: "hook",
      narrationParagraphs: [
        "La conversación pública suele simplificar la competencia reduciéndola a un único indicador financiero.",
      ],
      keyTakeaway:
        "La inversión privada no refleja toda la capacidad de innovación.",
      boundFigureIds: ["fig-1", "fig-2"],
      boundSourceUrls: ["https://aiindex.stanford.edu/2024/investment"],
      visualSpec: {
        visualType: "metric_cards",
        initialData: {
          metrics: [
            { label: "Inversión EEUU", value: "$67.2B" },
            { label: "Inversión UE", value: "$11.0B" },
          ],
        },
        scrollSteps: [
          {
            stepIndex: 0,
            triggerScrollRatio: 0.1,
            action: "highlight_comparison",
            highlightedFigureIds: ["fig-1", "fig-2"],
            visualDataPatch: { activeIndex: 0 },
            caption: "Contraste inicial de inversión.",
          },
        ],
        accessibleDescription:
          "Tarjetas métricas comparando inversión privada entre EEUU y UE.",
      },
      nuanceFlags: {
        containsProjections: false,
        containsSingleSource: false,
        containsClientData: false,
        containsDisagreement: false,
      },
    },
    {
      id: "scene-2",
      sceneNumber: 2,
      title: "Cuestionando la premisa: Comparativa de inversión",
      sceneType: "premise_challenge",
      narrationParagraphs: [
        "Al analizar la distribución de capital, la distancia es real pero no cuenta toda la historia.",
      ],
      keyTakeaway: "Brecha de 6x en capital riesgo privado.",
      boundFigureIds: ["fig-1", "fig-2"],
      boundSourceUrls: ["https://aiindex.stanford.edu/2024/investment"],
      visualSpec: {
        visualType: "comparison_bars",
        initialData: {
          categories: ["EEUU", "UE"],
          values: [67.2, 11.0],
          unit: "B$",
        },
        scrollSteps: [
          {
            stepIndex: 0,
            triggerScrollRatio: 0.2,
            action: "reveal_gap",
            highlightedFigureIds: ["fig-1", "fig-2"],
            visualDataPatch: { showDifference: true },
            caption: "Comparación en barras de la inversión privada 2023.",
          },
        ],
        accessibleDescription:
          "Gráfico de barras de inversión en IA por región.",
      },
      nuanceFlags: {
        containsProjections: false,
        containsSingleSource: false,
        containsClientData: false,
        containsDisagreement: false,
      },
    },
    {
      id: "scene-3",
      sceneNumber: 3,
      title: "Proyecciones y datos aportados",
      sceneType: "data_exploration",
      narrationParagraphs: [
        "Las proyecciones señalan un crecimiento acelerado del gasto global, mientras nuestros datos confirman actividad local.",
      ],
      keyTakeaway: "Distinción obligatoria entre proyección y medición.",
      boundFigureIds: ["fig-3", "fig-4", "fig-5"],
      boundSourceUrls: [
        "https://gartner.com/forecasts/ai-2027",
        "https://oecd.ai/talent-migration-2024",
        "client:csv:row-1",
      ],
      visualSpec: {
        visualType: "timeline_evolution",
        initialData: {
          series: [
            { name: "Talento educado", val: "32%", isProjection: false },
            { name: "Gasto global 2027", val: "$297B", isProjection: true },
          ],
        },
        scrollSteps: [
          {
            stepIndex: 0,
            triggerScrollRatio: 0.2,
            action: "highlight_projections",
            highlightedFigureIds: ["fig-3"],
            visualDataPatch: { highlight: "projection" },
            caption: "Estimación prospectiva a 2027.",
          },
          {
            stepIndex: 1,
            triggerScrollRatio: 0.6,
            action: "highlight_measurements",
            highlightedFigureIds: ["fig-4", "fig-5"],
            visualDataPatch: { highlight: "measurements" },
            caption: "Mediciones consolidadas y datos del cliente.",
          },
        ],
        accessibleDescription:
          "Línea temporal diferenciando mediciones empíricas de proyecciones.",
      },
      nuanceFlags: {
        containsProjections: true,
        containsSingleSource: true,
        containsClientData: true,
        containsDisagreement: false,
      },
    },
    {
      id: "scene-4",
      sceneNumber: 4,
      title: "Tensión en el debate: Modelos cerrados vs abiertos",
      sceneType: "disagreement",
      narrationParagraphs: [
        "Existe un desacuerdo manifiesto entre analistas sobre la necesidad de supercómputo.",
      ],
      keyTakeaway:
        "El debate enfrenta infraestructura propietaria contra eficiencia abierta.",
      boundFigureIds: [],
      boundSourceUrls: [
        "https://aiindex.stanford.edu/2024/investment",
        "https://oecd.ai/talent-migration-2024",
      ],
      visualSpec: {
        visualType: "tension_balance",
        initialData: {
          topic: "Modelos propietarios vs abiertos",
          sideA: { name: "Enfoque Propietario", claim: "Supercómputo masivo" },
          sideB: {
            name: "Enfoque Abierto",
            claim: "Eficiencia de pesos abiertos",
          },
        },
        scrollSteps: [
          {
            stepIndex: 0,
            triggerScrollRatio: 0.3,
            action: "shift_balance",
            highlightedFigureIds: [],
            visualDataPatch: { balance: "open_models" },
            caption: "Balanza conceptual del debate.",
          },
        ],
        accessibleDescription:
          "Balanza interactiva que confronta las dos posturas en conflicto.",
      },
      nuanceFlags: {
        containsProjections: false,
        containsSingleSource: false,
        containsClientData: false,
        containsDisagreement: true,
      },
    },
    {
      id: "scene-5",
      sceneNumber: 5,
      title: "Veredicto: Posicionamiento asimétrico",
      sceneType: "verdict",
      narrationParagraphs: [
        "La respuesta final ubica el ecosistema en un cuadrante estratégico diferenciado.",
      ],
      keyTakeaway:
        "Posición asimétrica con fortalezas claras en talento y modelos eficientes.",
      boundFigureIds: ["fig-4"],
      boundSourceUrls: ["https://oecd.ai/talent-migration-2024"],
      visualSpec: {
        visualType: "quadrant_matrix",
        initialData: {
          verdict: "nuanced",
          quadrants: ["Capital", "Talento"],
        },
        scrollSteps: [
          {
            stepIndex: 0,
            triggerScrollRatio: 0.3,
            action: "reveal_verdict",
            highlightedFigureIds: ["fig-4"],
            visualDataPatch: { activeQuadrant: "talent_niche" },
            caption: "Matriz estratégica final.",
          },
        ],
        accessibleDescription:
          "Matriz cuadrante que sitúa el resultado del análisis.",
      },
      nuanceFlags: {
        containsProjections: false,
        containsSingleSource: false,
        containsClientData: false,
        containsDisagreement: false,
      },
    },
  ];

  const mockStoryboard: Storyboard = {
    title: "GoodQuestion: Posicionamiento Asimétrico en IA",
    subtitle: "Análisis estratégico preparado para directores de innovación",
    question:
      "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
    targetAudience: "Directores de Innovación",
    narrativeArcSummary:
      "Un recorrido en cinco escenas que matiza la premisa inicial.",
    estimatedReadMinutes: 4,
    allCitations: mockEvidence.sources,
    scenes,
  };

  const builder = new DefaultStoryBuilder();

  it("builds a BuiltStoryArtifact with storyId, title, stats, and valid HTML", async () => {
    const artifact = await builder.build(mockStoryboard, mockEvidence);

    expect(artifact.storyId).toBeDefined();
    expect(artifact.storyId.length).toBeGreaterThan(10);
    expect(artifact.title).toBe(mockStoryboard.title);
    expect(artifact.stats.sceneCount).toBe(5);
    expect(artifact.stats.visualCount).toBe(5);
    expect(artifact.stats.citationCount).toBeGreaterThanOrEqual(3);
    expect(artifact.stats.builtAt).toBeInstanceOf(Date);

    expect(artifact.html).toContain("<!DOCTYPE html>");
    expect(artifact.html).toContain('<html lang="es">');
    expect(artifact.html).toContain(mockStoryboard.title);
    expect(artifact.html).toContain(mockStoryboard.question);
  });

  it("renders scrollytelling hierarchy: scenes, sticky visual containers, and narrative steps", async () => {
    const artifact = await builder.build(mockStoryboard, mockEvidence);

    // Story scenes
    expect(artifact.html).toContain('class="story-scene"');
    expect(artifact.html).toContain('data-scene="scene-1"');
    expect(artifact.html).toContain('data-scene="scene-2"');

    // Scrolly container
    expect(artifact.html).toContain('class="scrolly-container"');

    // Sticky graphic container and visual canvas
    expect(artifact.html).toContain('class="sticky-visual-container"');
    expect(artifact.html).toContain('class="visual-canvas"');
    expect(artifact.html).toContain('id="visual-scene-1"');
    expect(artifact.html).toContain('id="visual-scene-2"');

    // Scrolling narrative container and narrative steps with data-step
    expect(artifact.html).toContain('class="scrolling-narrative-container"');
    expect(artifact.html).toContain('class="narrative-step"');
    expect(artifact.html).toContain('data-step="0"');
    expect(artifact.html).toContain('data-action="reveal_gap"');
  });

  it("renders reactive visual components for comparison_bars, timeline_evolution, tension_balance, metric_cards, and quadrant_matrix", async () => {
    const artifact = await builder.build(mockStoryboard, mockEvidence);

    // metric_cards
    expect(artifact.html).toContain("visual-metric-cards");
    expect(artifact.html).toContain("$67.2B");
    expect(artifact.html).toContain("$11.0B");

    // comparison_bars (SVG with rects)
    expect(artifact.html).toContain("visual-comparison-bars");
    expect(artifact.html).toContain("<svg");
    expect(artifact.html).toContain('class="bar-rect"');

    // timeline_evolution (SVG with timeline elements)
    expect(artifact.html).toContain("visual-timeline");
    expect(artifact.html).toContain("Gasto global 2027");

    // tension_balance (visual balance scale)
    expect(artifact.html).toContain("visual-tension-balance");
    expect(artifact.html).toContain("Enfoque Propietario");
    expect(artifact.html).toContain("Enfoque Abierto");

    // quadrant_matrix
    expect(artifact.html).toContain("visual-quadrant-matrix");
  });

  it("displays clickable source hyperlinks and evidence nuance badges", async () => {
    const artifact = await builder.build(mockStoryboard, mockEvidence);

    // Hyperlinks to verified sources
    expect(artifact.html).toContain(
      'href="https://aiindex.stanford.edu/2024/investment"',
    );
    expect(artifact.html).toContain(
      'href="https://gartner.com/forecasts/ai-2027"',
    );
    expect(artifact.html).toContain(
      'href="https://oecd.ai/talent-migration-2024"',
    );
    expect(artifact.html).toContain('target="_blank"');
    expect(artifact.html).toContain('rel="noopener noreferrer"');

    // Nuance badges
    expect(artifact.html).toContain("badge-projection");
    expect(artifact.html).toContain("Proyección");
    expect(artifact.html).toContain("badge-single-source");
    expect(artifact.html).toContain("Fuente única");
    expect(artifact.html).toContain("badge-client-data");
    expect(artifact.html).toContain("Dato del cliente");
    expect(artifact.html).toContain("badge-disagreement");
    expect(artifact.html).toContain("En debate");
    expect(artifact.html).toContain("badge-measurement");
    expect(artifact.html).toContain("Medición");
  });

  it("embeds client-side IntersectionObserver scroll script for interactive visual state transitions", async () => {
    const artifact = await builder.build(mockStoryboard, mockEvidence);

    expect(artifact.html).toContain("<script>");
    expect(artifact.html).toContain("IntersectionObserver");
    expect(artifact.html).toContain(".narrative-step");
    expect(artifact.html).toContain("data-action");
    expect(artifact.assets?.jsInline).toBeDefined();
    expect(artifact.assets?.jsInline).toContain("IntersectionObserver");
  });

  it("embeds responsive CSS with position: sticky and media queries", async () => {
    const artifact = await builder.build(mockStoryboard, mockEvidence);

    expect(artifact.html).toContain("<style>");
    expect(artifact.html).toContain("position: sticky");
    expect(artifact.html).toContain("@media");
    expect(artifact.assets?.cssInline).toBeDefined();
    expect(artifact.assets?.cssInline).toContain("position: sticky");
  });
});
