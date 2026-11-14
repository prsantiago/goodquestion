import { describe, it, expect } from "vitest";
import { OpenRouterModel } from "../../src/adapters/llm/openrouter.js";
import type { Submission } from "../../src/domain/brief.js";
import type { EvidenceBase } from "../../src/domain/evidence.js";
import { generateStoryboard } from "../../src/orchestrator/storytelling.js";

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
  clientEvidenceEvaluation: {
    confirmedPoints: [],
    contextualizedPoints: ["18 kWh es dato propio del cliente."],
  },
  dimensionsCovered: ["consumo"],
  unresolvedGaps: [],
  coverageSummary: {
    dimensionsCovered: ["consumo"],
    unresolvedGaps: [],
    premiseVerdict: "nuanced",
    verdictRationale: "El autoconsumo modera la demanda.",
  },
};

describe("Storytelling orchestrator", () => {
  it("genera Narrative y Storyboard vinculados a claimIds y sourceUrl reales", async () => {
    const model = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async ({ schema }) => ({
        object: schema.parse({
          narrative: {
            title: "Evolución del consumo eléctrico",
            thesis: "La demanda residencial se modera.",
            executiveConclusion: "En 2025 el consumo fue 42,5 kWh.",
            targetAudience: "comité técnico",
          },
          scenes: [
            {
              id: "scene-1",
              title: "Medición 2025",
              paragraphs: [
                {
                  text: "El consumo observado en 2025 fue 42,5 kWh.",
                  claimIds: ["c1"],
                },
              ],
              takeaway: "Cifra observada en fuente única.",
              visualBlock: {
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
                    sourceUrl: "https://ree.es/consumo-2025",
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
    expect(storyboard.scenes[0].visualBlock.kind).toBe("metric_grid");
  });

  it("rechaza claimIds o sourceUrl inventados y activa el fallback del modelo", async () => {
    const modelsTried: string[] = [];
    const model = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async ({ model: modelId, schema }) => {
        modelsTried.push(modelId);
        const bad = modelsTried.length === 1;
        return {
          object: schema.parse({
            narrative: {
              title: "Evolución del consumo",
              thesis: "Tesis",
              executiveConclusion: "Conclusión",
            },
            scenes: [
              {
                id: "scene-1",
                title: "Medición",
                paragraphs: [
                  {
                    text: "Dato principal.",
                    claimIds: [bad ? "c-inventado" : "c1"],
                  },
                ],
                takeaway: "Resumen.",
                visualBlock: {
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
                      sourceUrl: bad
                        ? "https://inventada.example/bad"
                        : "https://ree.es/consumo-2025",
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

    expect(modelsTried).toEqual([
      "inclusionai/ling-3.1-flash",
      "stealth/space-bunny-alpha",
    ]);
    expect(storyboard.scenes[0].paragraphs[0].claimIds).toEqual(["c1"]);
  });
});
