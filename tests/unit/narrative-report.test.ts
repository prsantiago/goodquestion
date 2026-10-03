import { describe, it, expect } from "vitest";
import { NarrativeReportPresenter } from "../../src/presentation/narrative-report.js";
import type { Storyboard } from "../../src/domain/storyboard.js";
import type { EvidenceBase } from "../../src/domain/evidence.js";

describe("NarrativeReportPresenter", () => {
  const mockEvidence: EvidenceBase = {
    plan: {
      briefId: "brief-123",
      coreQuestion:
        "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
      premiseAnalysis: {
        statement:
          "La Unión Europea se está quedando atrás en IA frente a EE.UU. y China",
        isQuestionable: true,
        counterHypothesis:
          "La brecha es principalmente de capital privado, no de talento ni modelos abiertos.",
      },
      dimensions: [
        {
          id: "dim-1",
          name: "Inversión de Capital",
          description: "Flujos de inversión",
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
    ],
    figures: [
      {
        id: "fig-1",
        metricName: "Inversión privada EEUU en IA 2023",
        value: "$67.2B",
        isProjection: false,
        isSingleSource: false,
        sourceUrl: "https://aiindex.stanford.edu/2024/investment",
        sourceName: "Stanford HAI",
      },
      {
        id: "fig-2",
        metricName: "Gasto global proyectado IA 2027",
        value: "$297B",
        isProjection: true,
        isSingleSource: true,
        sourceUrl: "https://gartner.com/forecasts/ai-2027",
        sourceName: "Gartner",
      },
    ],
    claims: [],
    disagreements: [],
    clientEvidenceEvaluation: {
      confirmedPoints: [],
      contextualizedPoints: [],
    },
    coverageSummary: {
      dimensionsCovered: ["dim-1"],
      unresolvedGaps: [],
      premiseVerdict: "nuanced",
      verdictRationale: "Matiz confirmado por la evidencia.",
    },
  };

  const mockStoryboard: Storyboard = {
    title: "GoodQuestion: Posicionamiento Asimétrico en IA",
    subtitle: "Análisis estratégico preparado para Consejo de Innovación",
    question:
      "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
    targetAudience: "Consejo de Innovación",
    narrativeArcSummary:
      "Un recorrido argumental en varias escenas que matiza la premisa inicial.",
    estimatedReadMinutes: 3,
    allCitations: mockEvidence.sources,
    scenes: [
      {
        id: "scene-1",
        sceneNumber: 1,
        title: "El punto de partida: La percepción de rezago",
        sceneType: "hook",
        narrationParagraphs: [
          "La conversación pública suele centrarse casi exclusivamente en la brecha financiera.",
        ],
        keyTakeaway:
          "El debate inicial se reduce a un único indicador financiero.",
        boundFigureIds: ["fig-1"],
        boundSourceUrls: ["https://aiindex.stanford.edu/2024/investment"],
        visualSpec: {
          visualType: "metric_cards",
          initialData: {},
          scrollSteps: [],
          accessibleDescription: "Métricas de partida.",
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
        title: "Exploración dimensional: Proyecciones a futuro",
        sceneType: "data_exploration",
        narrationParagraphs: [
          "Es fundamental distinguir el gasto futuro estimado de las inversiones empíricas presentes.",
        ],
        keyTakeaway:
          "Las proyecciones señalan un crecimiento acelerado del gasto global.",
        boundFigureIds: ["fig-2"],
        boundSourceUrls: ["https://gartner.com/forecasts/ai-2027"],
        visualSpec: {
          visualType: "timeline_evolution",
          initialData: {},
          scrollSteps: [],
          accessibleDescription: "Evolución proyectada.",
        },
        nuanceFlags: {
          containsProjections: true,
          containsSingleSource: true,
          containsClientData: false,
          containsDisagreement: false,
        },
      },
      {
        id: "scene-3",
        sceneNumber: 3,
        title: "Debate en modelos frontera",
        sceneType: "disagreement",
        narrationParagraphs: [
          "Existe tensión entre expertos sobre modelos abiertos vs cerrados.",
        ],
        keyTakeaway:
          "La eficiencia de modelos abiertos rivaliza con gigantes comerciales.",
        boundFigureIds: [],
        boundSourceUrls: ["https://aiindex.stanford.edu/2024/investment"],
        visualSpec: {
          visualType: "tension_balance",
          initialData: {},
          scrollSteps: [],
          accessibleDescription: "Balanza de posiciones.",
        },
        nuanceFlags: {
          containsProjections: false,
          containsSingleSource: false,
          containsClientData: false,
          containsDisagreement: true,
        },
      },
    ],
  };

  const presenter = new NarrativeReportPresenter();

  it("renders a valid HTML document with narrative title, subtitle, and question", () => {
    const html = presenter.render(mockStoryboard, mockEvidence);

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain('<html lang="es">');
    expect(html).toContain("GoodQuestion: Posicionamiento Asimétrico en IA");
    expect(html).toContain("Consejo de Innovación");
    expect(html).toContain(
      "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
    );
  });

  it("renders scenes with narration, takeaways, and visual hooks", () => {
    const html = presenter.render(mockStoryboard, mockEvidence);

    expect(html).toContain("El punto de partida: La percepción de rezago");
    expect(html).toContain(
      "La conversación pública suele centrarse casi exclusivamente en la brecha financiera.",
    );
    expect(html).toContain(
      "El debate inicial se reduce a un único indicador financiero.",
    );
    expect(html).toContain("Métricas de partida");
  });

  it("renders nuance badges for projections, single-source, and disagreements", () => {
    const html = presenter.render(mockStoryboard, mockEvidence);

    expect(html).toContain("Proyección");
    expect(html).toContain("Fuente única");
    expect(html).toContain("En debate");
  });

  it("renders clickable links to verified sources for bound figures and citations", () => {
    const html = presenter.render(mockStoryboard, mockEvidence);

    expect(html).toContain(
      'href="https://aiindex.stanford.edu/2024/investment"',
    );
    expect(html).toContain('href="https://gartner.com/forecasts/ai-2027"');
    expect(html).toContain("Stanford HAI AI Index 2024");
    expect(html).toContain("$67.2B");
    expect(html).toContain("$297B");
  });
});
