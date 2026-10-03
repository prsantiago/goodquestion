import { describe, it, expect } from "vitest";
import { DefaultStorytellingAgent } from "../../src/agents/storyteller.js";
import type { IngestedBrief } from "../../src/domain/brief.js";
import type {
  EvidenceBase,
  Figure,
  SourceReference,
} from "../../src/domain/evidence.js";

describe("StorytellingAgent", () => {
  const sources: SourceReference[] = [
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
    {
      url: "https://huggingface.co/blog/eu-open-weights",
      title: "Hugging Face Open Weights Benchmark",
      domain: "huggingface.co",
      isPrimarySource: true,
      accessedAt: new Date("2024-05-01"),
    },
  ];

  const figures: Figure[] = [
    {
      id: "fig-us-invest",
      metricName: "Inversión privada EEUU en IA 2023",
      value: "$67.2B",
      isProjection: false,
      isSingleSource: false,
      sourceUrl: "https://aiindex.stanford.edu/2024/investment",
      sourceName: "Stanford HAI",
    },
    {
      id: "fig-eu-invest",
      metricName: "Inversión privada UE en IA 2023",
      value: "$11.0B",
      isProjection: false,
      isSingleSource: false,
      sourceUrl: "https://aiindex.stanford.edu/2024/investment",
      sourceName: "Stanford HAI",
    },
    {
      id: "fig-gartner-proj",
      metricName: "Gasto global proyectado IA 2027",
      value: "$297B",
      isProjection: true,
      isSingleSource: true,
      sourceUrl: "https://gartner.com/forecasts/ai-2027",
      sourceName: "Gartner",
    },
    {
      id: "fig-oecd-talent",
      metricName: "Investigadores de élite educados en la UE",
      value: "32%",
      isProjection: false,
      isSingleSource: true,
      sourceUrl: "https://oecd.ai/talent-migration-2024",
      sourceName: "OECD",
    },
    {
      id: "fig-client-fund",
      metricName: "Inversión en Fondo DeepTech",
      value: "8000000",
      unit: "EUR",
      isProjection: false,
      isSingleSource: true,
      sourceUrl: "client:data",
      sourceName: "Cartera del cliente",
    },
  ];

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
          "La brecha existe principalmente en capital privado y cómputo masivo, pero Europa compite de cerca en talento investigador y lidera en modelos de pesos abiertos.",
      },
      dimensions: [
        {
          id: "dim-capital",
          name: "Inversión de Capital y Cómputo",
          description:
            "Flujos de inversión de riesgo y potencia instalada de clusters.",
          keyQuestions: ["¿Cuál es la brecha en inversión privada?"],
          premisePitfalls: [
            "Asumir que la inversión explica toda la competitividad.",
          ],
        },
        {
          id: "dim-talent",
          name: "Talento e Investigación",
          description:
            "Graduados, investigadores de élite y publicaciones científicas.",
          keyQuestions: ["¿Dónde se forman los principales investigadores?"],
          premisePitfalls: ["Ignorar la fuga de cerebros hacia EEUU."],
        },
        {
          id: "dim-openweights",
          name: "Modelos de Pesos Abiertos",
          description:
            "Desarrollo de modelos open source eficientes frente a modelos cerrados.",
          keyQuestions: [
            "¿Tienen ventaja competitiva los modelos abiertos europeos?",
          ],
          premisePitfalls: [],
        },
      ],
      searchDirectives: [],
      plannedAt: new Date("2024-05-01"),
    },
    sources,
    figures,
    claims: [
      {
        id: "claim-capital",
        dimensionId: "dim-capital",
        statement: "EEUU sextuplica la inversión privada de la UE en 2023.",
        supportingSourceUrls: ["https://aiindex.stanford.edu/2024/investment"],
        figures: [figures[0], figures[1]],
        category: "measurement",
        isClientProvided: false,
        confidence: "high",
      },
      {
        id: "claim-gartner",
        dimensionId: "dim-capital",
        statement: "El gasto global en IA alcanzará 297B para 2027.",
        supportingSourceUrls: ["https://gartner.com/forecasts/ai-2027"],
        figures: [figures[2]],
        category: "projection",
        isClientProvided: false,
        confidence: "moderate",
      },
      {
        id: "claim-talent",
        dimensionId: "dim-talent",
        statement:
          "La UE educa al 32% de los investigadores de élite mundial en IA.",
        supportingSourceUrls: ["https://oecd.ai/talent-migration-2024"],
        figures: [figures[3]],
        category: "measurement",
        isClientProvided: false,
        confidence: "high",
      },
      {
        id: "claim-client",
        dimensionId: "dim-capital",
        statement:
          "La cartera del cliente desplegó 8M€ en 2024 en DeepTech europeo.",
        supportingSourceUrls: ["client:data"],
        figures: [figures[4]],
        category: "client_data",
        isClientProvided: true,
        confidence: "high",
      },
    ],
    disagreements: [
      {
        id: "dis-models",
        topic:
          "Supremacía de modelos comerciales frontera vs eficiencia de pesos abiertos",
        positionA: {
          claim:
            "Los modelos frontera estadounidenses mantienen liderazgo insuperable gracias al cómputo masivo.",
          sourceName: "Stanford HAI",
          sourceUrl: "https://aiindex.stanford.edu/2024/investment",
        },
        positionB: {
          claim:
            "Laboratorios europeos como Mistral demuestran que modelos abiertos eficientes rivalizan en utilidad práctica.",
          sourceName: "Hugging Face",
          sourceUrl: "https://huggingface.co/blog/eu-open-weights",
        },
        synthesisNotes:
          "El volumen de inversión no determina por completo la utilidad y adopción real en empresas.",
      },
    ],
    clientEvidenceEvaluation: {
      confirmedPoints: [
        "La cartera del cliente muestra despliegue creciente en deeptech en fases semilla.",
      ],
      contextualizedPoints: [
        "Los 8M€ invertidos por el cliente complementan la tendencia de resiliencia europea.",
      ],
    },
    coverageSummary: {
      dimensionsCovered: ["dim-capital", "dim-talent", "dim-openweights"],
      unresolvedGaps: [],
      premiseVerdict: "nuanced",
      verdictRationale:
        "La premisa de retraso absoluto es engañosa: existe clara desventaja en capital financiero pero paridad o liderazgo en talento y modelos de pesos abiertos.",
    },
  };

  const mockBrief: IngestedBrief = {
    id: "brief-123",
    rawText:
      "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?...",
    primaryQuestion:
      "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
    backgroundContext:
      "Análisis estratégico para consejo asesor de innovación.",
    targetAudience: "Consejo Asesor de Innovación",
    geographicScope: "Unión Europea vs EE.UU. y China",
    clientEvidence: [
      {
        id: "cev-1",
        format: "csv",
        rawSnippet: "Año,Fondo,InversionEur\n2024,Fondo_DeepTech,8000000",
      },
    ],
    detectedPremises: ["La Unión Europea se está quedando atrás en IA"],
    createdAt: new Date("2024-05-01"),
  };

  const agent = new DefaultStorytellingAgent();

  it("creates a progressive narrative arc with structured scenes", async () => {
    const storyboard = await agent.createStoryboard(mockEvidence, mockBrief);

    expect(storyboard.title).toBeDefined();
    expect(storyboard.targetAudience).toBe("Consejo Asesor de Innovación");
    expect(storyboard.scenes.length).toBeGreaterThanOrEqual(4);
    expect(storyboard.estimatedReadMinutes).toBeGreaterThan(0);
    expect(storyboard.allCitations.length).toBeGreaterThanOrEqual(3);

    // Progressive arc check
    const sceneTypes = storyboard.scenes.map((s) => s.sceneType);
    expect(sceneTypes).toContain("hook");
    expect(sceneTypes).toContain("premise_challenge");
    expect(sceneTypes).toContain("data_exploration");
    expect(sceneTypes).toContain("disagreement");
    expect(sceneTypes).toContain("verdict");
  });

  it("nuances the premise according to evidence and multi-dimensional analysis", async () => {
    const storyboard = await agent.createStoryboard(mockEvidence, mockBrief);

    const challengeScene = storyboard.scenes.find(
      (s) => s.sceneType === "premise_challenge" || s.sceneType === "verdict",
    );
    expect(challengeScene).toBeDefined();
    const fullText = storyboard.scenes
      .flatMap((s) => s.narrationParagraphs)
      .join(" ");
    // Must acknowledge the premise but contrast it with dimensions
    expect(fullText.toLowerCase()).toMatch(/inversi[oó]n|capital/);
    expect(fullText.toLowerCase()).toMatch(/talento|investigador/);
    expect(fullText.toLowerCase()).toMatch(
      /matiz|desventaja|paridad|equilibrio/,
    );
  });

  it("binds every scene to valid figures and source URLs from EvidenceBase", async () => {
    const storyboard = await agent.createStoryboard(mockEvidence, mockBrief);

    const validFigureIds = new Set(mockEvidence.figures.map((f) => f.id));
    const validSourceUrls = new Set([
      ...mockEvidence.sources.map((s) => s.url),
      ...mockEvidence.figures.map((f) => f.sourceUrl),
    ]);

    for (const scene of storyboard.scenes) {
      for (const figId of scene.boundFigureIds) {
        expect(validFigureIds.has(figId)).toBe(true);
      }
      for (const url of scene.boundSourceUrls) {
        expect(validSourceUrls.has(url)).toBe(true);
      }
    }
  });

  it("enforces zero hallucination: all bound figures exist in EvidenceBase", async () => {
    const storyboard = await agent.createStoryboard(mockEvidence, mockBrief);

    const allBoundFigures = storyboard.scenes.flatMap((s) => s.boundFigureIds);
    expect(allBoundFigures.length).toBeGreaterThan(0);

    const evidenceFigIds = mockEvidence.figures.map((f) => f.id);
    for (const figId of allBoundFigures) {
      expect(evidenceFigIds).toContain(figId);
    }
  });

  it("preserves distinction flags: projections, single source, client data, and disagreements", async () => {
    const storyboard = await agent.createStoryboard(mockEvidence, mockBrief);

    // Scene with projections
    const projectionScene = storyboard.scenes.find(
      (s) => s.nuanceFlags.containsProjections,
    );
    expect(projectionScene).toBeDefined();
    expect(projectionScene?.boundFigureIds).toContain("fig-gartner-proj");

    // Scene with single-source metrics
    const singleSourceScene = storyboard.scenes.find(
      (s) => s.nuanceFlags.containsSingleSource,
    );
    expect(singleSourceScene).toBeDefined();

    // Scene with client data
    const clientDataScene = storyboard.scenes.find(
      (s) => s.nuanceFlags.containsClientData,
    );
    expect(clientDataScene).toBeDefined();
    expect(clientDataScene?.boundFigureIds).toContain("fig-client-fund");

    // Scene with disagreement
    const disagreementScene = storyboard.scenes.find(
      (s) =>
        s.sceneType === "disagreement" || s.nuanceFlags.containsDisagreement,
    );
    expect(disagreementScene).toBeDefined();
    expect(disagreementScene?.narrationParagraphs.join(" ")).toContain(
      "Mistral",
    );
  });

  it("generates visual specs with scroll steps and accessible descriptions", async () => {
    const storyboard = await agent.createStoryboard(mockEvidence, mockBrief);

    for (const scene of storyboard.scenes) {
      expect(scene.visualSpec).toBeDefined();
      expect(scene.visualSpec.visualType).toBeDefined();
      expect(scene.visualSpec.accessibleDescription.length).toBeGreaterThan(5);
      expect(Array.isArray(scene.visualSpec.scrollSteps)).toBe(true);
      for (const step of scene.visualSpec.scrollSteps) {
        expect(step.triggerScrollRatio).toBeGreaterThanOrEqual(0);
        expect(step.triggerScrollRatio).toBeLessThanOrEqual(1);
        expect(step.action).toBeDefined();
      }
    }
  });
});
