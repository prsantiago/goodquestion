import { describe, it, expect } from "vitest";
import { OpenRouterModel } from "../../src/adapters/llm/openrouter.js";
import type { Submission } from "../../src/domain/brief.js";
import type { EvidenceBase } from "../../src/domain/evidence.js";
import { generateStoryboard } from "../../src/orchestrator/storytelling.js";
import {
  normalizeStoryboardGrounding,
  validateStoryboardDeterministically,
} from "../../src/orchestrator/story-review-validation.js";
import type { Storyboard } from "../../src/domain/storyboard.js";

const sampleBrief: Submission = {
  id: "sub-1",
  rawText:
    "¿Cómo evoluciona el consumo eléctrico residencial? Audiencia: comité técnico.",
  primaryQuestion: "¿Cómo evoluciona el consumo eléctrico residencial?",
  backgroundContext: "",
  targetAudience: "comité técnico",
  clientEvidence: [
    {
      id: "ce-1",
      format: "key_values",
      rawSnippet: "Consumo propio: 18 kWh",
    },
  ],
  detectedPremises: [],
  createdAt: new Date("2026-11-14T10:00:00Z"),
};

const briefWithoutClientEvidence: Submission = {
  ...sampleBrief,
  id: "sub-no-client",
  clientEvidence: [],
};

const sampleEvidence: EvidenceBase = {
  title: "Consumo residencial en España",
  plan: {
    briefId: "sub-1",
    coreQuestion: "¿Cómo evoluciona el consumo eléctrico residencial?",
    premiseAnalysis: {
      statement: "El consumo sube de forma uniforme.",
      isQuestionable: true,
      counterHypothesis: "El autoconsumo modera la demanda.",
    },
    dimensions: [
      {
        id: "consumo",
        name: "Consumo observado",
        description: "Mediciones y proyecciones",
        keyQuestions: ["¿Cuál fue el consumo en 2025?"],
        premisePitfalls: [],
      },
    ],
    searchDirectives: [
      {
        id: "s1",
        dimensionId: "consumo",
        query: "consumo electrico residencial 2025",
        intent: "official_statistics",
        rationale: "Datos oficiales",
      },
    ],
    plannedAt: new Date("2026-11-14T10:00:00Z"),
  },
  sources: [
    {
      url: "https://ree.es/consumo-2025",
      title: "Informe REE 2025",
      domain: "ree.es",
      accessedAt: new Date("2026-11-14T10:01:00Z"),
      isPrimarySource: true,
      highlights: ["El consumo observado en 2025 fue 42,5 kWh."],
    },
  ],
  claims: [
    {
      id: "c1",
      dimensionId: "consumo",
      statement: "El consumo observado fue 42,5 kWh en 2025.",
      supportingSourceUrls: ["https://ree.es/consumo-2025"],
      citations: [
        {
          sourceUrl: "https://ree.es/consumo-2025",
          quote: "El consumo observado en 2025 fue 42,5 kWh.",
        },
      ],
      figures: [
        {
          id: "f1",
          metricName: "Consumo observado",
          value: 42.5,
          unit: "kWh",
          timeframe: "2025",
          kind: "measurement",
          isProjection: false,
          isSingleSource: true,
          sourceUrl: "https://ree.es/consumo-2025",
          sourceName: "REE",
        },
      ],
      category: "measurement",
      isClientProvided: false,
      isSingleSource: true,
      sourceIndependence: "single_origin",
      confidence: "high",
    },
  ],
  figures: [],
  disagreements: [],
  answer: [{ text: "El consumo fue 42,5 kWh.", claimIds: ["c1"] }],
  clientEvidence: sampleBrief.clientEvidence,
  clientEvidenceEvaluation: {
    confirmedPoints: [],
    contextualizedPoints: ["18 kWh es dato propio del cliente."],
  },
  dimensionsCovered: ["consumo"],
  unresolvedGaps: [],
  coverageSummary: {
    premiseVerdict: "nuanced",
    verdictRationale: "El autoconsumo modera la demanda.",
  },
};

const evidenceWithoutClient: EvidenceBase = {
  ...sampleEvidence,
  clientEvidence: [],
  clientEvidenceEvaluation: { confirmedPoints: [], contextualizedPoints: [] },
};

describe("Storytelling orchestrator", () => {
  it("genera Narrative y Storyboard y canonicaliza claimIds y sourceUrl válidos", async () => {
    const model = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async ({ schema }) => ({
        object: schema.parse({
          narrative: {
            title: "Evolución del consumo eléctrico",
            thesis: "La demanda residencial se modera.",
            executiveTakeaway: "En 2025 el consumo fue 42,5 kWh.",
            narrativeArc: "De la medición nacional al impacto del autoconsumo.",
            targetAudience: "comité técnico",
          },
          scenes: [
            {
              id: "scene-1",
              title: "Medición 2025",
              dimensionIds: ["consumo"],
              claimIds: ["C1", "[c1]"],
              paragraphs: [
                {
                  text: "El consumo observado en 2025 fue 42,5 kWh.",
                  claimIds: ["C1"],
                },
              ],
              takeaway: "Cifra observada en fuente única.",
              visual: {
                kind: "metric_grid",
                title: "Indicadores",
                metrics: [
                  {
                    label: "Consumo 2025",
                    value: "42.5",
                    unit: "kWh",
                    period: "2025",
                    figureKind: "measurement",
                    isSingleSource: true,
                    sourceUrl: "https://www.ree.es/consumo-2025/",
                    sourceTitle: "Informe REE 2025",
                  },
                ],
              },
            },
          ],
        }),
        inputTokens: 50,
        outputTokens: 80,
        costUsd: 0.001,
      }),
    });

    const storyboard = await generateStoryboard(
      sampleEvidence,
      sampleBrief,
      model,
    );

    expect(storyboard.narrative.title).toBe("Evolución del consumo eléctrico");
    expect(storyboard.scenes).toHaveLength(1);
    expect(storyboard.scenes[0].claimIds).toEqual(["c1"]);
    expect(storyboard.scenes[0].paragraphs[0].claimIds).toEqual(["c1"]);
    expect(storyboard.scenes[0].visual?.kind).toBe("metric_grid");
    if (storyboard.scenes[0].visual?.kind === "metric_grid") {
      expect(storyboard.scenes[0].visual.metrics[0].sourceUrl).toBe(
        "https://ree.es/consumo-2025",
      );
    }
  });

  it("no aborta con error en claimIds o sourceUrl desconocidos para que StoryReview los repare o degrade", async () => {
    const modelsTried: string[] = [];
    const model = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async ({ model: modelId, schema }) => {
        modelsTried.push(modelId);
        return {
          object: schema.parse({
            narrative: {
              title: "Evolución del consumo",
              thesis: "Tesis",
              executiveTakeaway: "Conclusión",
              narrativeArc: "Arco narrativo",
            },
            scenes: [
              {
                id: "scene-1",
                title: "Medición",
                dimensionIds: ["consumo"],
                claimIds: ["c-inventado"],
                paragraphs: [
                  {
                    text: "Dato principal.",
                    claimIds: ["c-inventado"],
                  },
                ],
                takeaway: "Resumen.",
                visual: {
                  kind: "metric_grid",
                  title: "Métricas",
                  metrics: [
                    {
                      label: "Consumo",
                      value: "42.5",
                      unit: "kWh",
                      period: "2025",
                      figureKind: "measurement",
                      isSingleSource: true,
                      sourceUrl: "https://inventada.example/bad",
                    },
                  ],
                },
              },
            ],
          }),
          inputTokens: 20,
          outputTokens: 30,
          costUsd: 0.001,
        };
      },
    });

    const storyboard = await generateStoryboard(
      sampleEvidence,
      sampleBrief,
      model,
    );

    expect(modelsTried).toHaveLength(1);
    expect(storyboard.scenes[0].claimIds).toEqual(["c-inventado"]);
    const det = validateStoryboardDeterministically(
      storyboard,
      sampleEvidence,
      sampleBrief,
    );
    expect(det.passed).toBe(false);
    const codes = new Set(det.issues.map((i) => i.code));
    expect(codes.has("unknown_claim_id")).toBe(true);
    expect(codes.has("unknown_source_url")).toBe(true);
  });

  it("detecta client:submission en visual sin reescritura silenciosa cuando no hay Evidencia del Cliente", () => {
    const fabricatedClientStoryboard: Storyboard = {
      narrative: {
        title: "Evolución del consumo",
        thesis: "Tesis",
        executiveTakeaway: "Conclusión",
        narrativeArc: "Arco",
      },
      scenes: [
        {
          id: "scene-1",
          title: "Medición",
          dimensionIds: ["consumo"],
          claimIds: ["c1"],
          paragraphs: [{ text: "Dato principal.", claimIds: ["c1"] }],
          takeaway: "Resumen.",
          visual: {
            kind: "metric_grid",
            title: "Métricas",
            metrics: [
              {
                label: "Consumo inventado cliente",
                value: "18",
                unit: "kWh",
                period: "2025",
                figureKind: "measurement",
                isSingleSource: true,
                sourceUrl: "client:submission",
              },
            ],
          },
        },
      ],
    };

    const normalized = normalizeStoryboardGrounding(
      fabricatedClientStoryboard,
      evidenceWithoutClient,
      briefWithoutClientEvidence,
    );
    const det = validateStoryboardDeterministically(
      normalized,
      evidenceWithoutClient,
      briefWithoutClientEvidence,
    );
    expect(det.passed).toBe(false);
    expect(det.issues.some((i) => i.code === "unknown_source_url")).toBe(true);
  });

  it("detecta dimensionIds desconocidos en Escenas mediante validación determinista", () => {
    const badDimensionStoryboard: Storyboard = {
      narrative: {
        title: "Evolución del consumo",
        thesis: "Tesis",
        executiveTakeaway: "Conclusión",
        narrativeArc: "Arco",
      },
      scenes: [
        {
          id: "scene-1",
          title: "Medición",
          dimensionIds: ["dimension-inexistente"],
          claimIds: ["c1"],
          paragraphs: [{ text: "Dato principal.", claimIds: ["c1"] }],
          takeaway: "Resumen.",
          visual: {
            kind: "metric_grid",
            title: "Métricas",
            metrics: [
              {
                label: "Consumo",
                value: "42.5",
                unit: "kWh",
                period: "2025",
                figureKind: "measurement",
                isSingleSource: true,
                sourceUrl: "https://ree.es/consumo-2025",
              },
            ],
          },
        },
      ],
    };

    const det = validateStoryboardDeterministically(
      badDimensionStoryboard,
      sampleEvidence,
      sampleBrief,
    );
    expect(det.passed).toBe(false);
    expect(det.issues.some((i) => i.code === "unknown_dimension_id")).toBe(
      true,
    );
  });
});
