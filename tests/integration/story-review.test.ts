import { describe, it, expect } from "vitest";
import { OpenRouterModel } from "../../src/adapters/llm/openrouter.js";
import { ExaResearchTool } from "../../src/adapters/search/exa.js";
import type { StoryReview } from "../../src/domain/story-review.js";
import { StoryboardSchema } from "../../src/domain/storyboard.js";
import {
  ResearchAnswerPipeline,
  type ActivePipelineStage,
} from "../../src/orchestrator/research-answer.js";
import {
  reviewBriefText,
  reviewPlanPayload,
  reviewSynthesisPayload,
} from "../fixtures/story-review-fixtures.js";
import { startTestApp, submitAndWait } from "./helpers.js";

function makeExaTool(counter: { calls: number }) {
  return new ExaResearchTool({
    apiKey: "test-exa",
    fetchFn: async () => {
      counter.calls += 1;
      return new Response(
        JSON.stringify({
          results: [
            {
              url: "https://ree.es/consumo-2025",
              title: "Informe REE 2025",
              publishedDate: "2025-11-01",
              highlights: ["El consumo observado en 2025 fue 42,5 kWh."],
            },
          ],
          costDollars: { total: 0.005 },
        }),
      );
    },
  });
}

const okMeta = { inputTokens: 15, outputTokens: 20, costUsd: 0.001 };

describe("StoryReview integration in ResearchAnswerPipeline & createResearchApp", () => {
  it("expone la etapa reviewing, ejecuta una única pasada de reparación con repairInstructions y no repite búsquedas en Exa", async () => {
    const exaCounter = { calls: 0 };
    const stages: ActivePipelineStage[] = [];
    const storytellingPrompts: string[] = [];
    let reviewCalls = 0;

    const model = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async ({ messages, schema, options }) => {
        if (options.schemaName === "ResearchPlan") {
          return { object: schema.parse(reviewPlanPayload), ...okMeta };
        }
        if (options.schemaName === "EvidenceSynthesis") {
          return { object: schema.parse(reviewSynthesisPayload), ...okMeta };
        }
        if (options.schemaName === "Storyboard") {
          storytellingPrompts.push(messages.map((m) => m.content).join("\n"));
          const isRepair = storytellingPrompts.length > 1;
          return {
            object: schema.parse({
              narrative: {
                title: isRepair
                  ? "Consumo residencial reparado"
                  : "Borrador inicial",
                thesis: "El autoconsumo modera la demanda.",
                executiveTakeaway: "42,5 kWh frente a 18 kWh del cliente.",
                narrativeArc: "De la medición al dato del cliente.",
              },
              scenes: [
                {
                  id: "scene-1",
                  title: "Consumo observado",
                  dimensionIds: ["consumo"],
                  claimIds: isRepair ? ["c1", "c2"] : ["c1"],
                  paragraphs: [
                    {
                      text: isRepair
                        ? "El consumo medido fue 42,5 kWh frente a 18 kWh del cliente."
                        : "El consumo fue 42,5 kWh.",
                      claimIds: isRepair ? ["c1", "c2"] : ["c1"],
                    },
                  ],
                  takeaway: "Contraste verificado.",
                  visual: {
                    kind: "bar_comparison",
                    title: "Comparativa",
                    unit: "kWh",
                    items: isRepair
                      ? [
                          {
                            label: "Media REE",
                            value: 42.5,
                            displayValue: "42,5 kWh",
                            figureKind: "measurement",
                            provenance: "external",
                            sourceUrl: "https://ree.es/consumo-2025",
                          },
                          {
                            label: "Cliente",
                            value: 18,
                            displayValue: "18 kWh",
                            figureKind: "measurement",
                            provenance: "client",
                            sourceUrl: "client:submission",
                          },
                        ]
                      : [
                          {
                            label: "Media REE",
                            value: 42.5,
                            displayValue: "42,5 kWh",
                            figureKind: "measurement",
                            provenance: "external",
                            sourceUrl: "https://ree.es/consumo-2025",
                          },
                        ],
                  },
                },
              ],
            }),
            ...okMeta,
          };
        }

        reviewCalls += 1;
        return {
          object: schema.parse(
            reviewCalls === 1
              ? {
                  passed: false,
                  observations: [
                    {
                      sceneId: "scene-1",
                      category: "tone_and_focus",
                      severity: "critical",
                      message:
                        "Falta contrastar el dato de 18 kWh del cliente.",
                    },
                  ],
                  repairInstructions: [
                    "Incorporar la Evidencia del Cliente (18 kWh) en scene-1.",
                  ],
                }
              : { passed: true, observations: [], repairInstructions: [] },
          ),
          ...okMeta,
        };
      },
    });

    const pipeline = new ResearchAnswerPipeline({
      model,
      search: makeExaTool(exaCounter),
    });
    const answer = await pipeline.run(reviewBriefText, (stage) =>
      stages.push(stage),
    );

    expect(stages).toEqual([
      "planning",
      "researching",
      "synthesizing",
      "storytelling",
      "reviewing",
    ]);
    expect(exaCounter.calls).toBe(1);
    expect(storytellingPrompts).toHaveLength(2);
    expect(storytellingPrompts[1]).toContain("INSTRUCCIONES DE REPARACIÓN");
    expect(storytellingPrompts[1]).toContain(
      "Incorporar la Evidencia del Cliente (18 kWh) en scene-1.",
    );
    expect(answer.storyReview?.passed).toBe(true);
    expect(answer.storyReview?.repairAttempted).toBe(true);
    expect(answer.storyboard?.narrative.title).toBe(
      "Consumo residencial reparado",
    );
  });

  it("nunca falla con 502 si persisten defectos tras la reparación: degrada el bloque visual afectado, conserva StoryReview y publica 200 OK en /r/:jobId", async () => {
    const exaCounter = { calls: 0 };
    let storytellingCalls = 0;

    const app = await startTestApp({
      tools: () => makeExaTool(exaCounter),
      model: () =>
        new OpenRouterModel({
          apiKey: "test-or",
          generateObjectFn: async ({ schema, options }) => {
            if (options.schemaName === "ResearchPlan") {
              return { object: schema.parse(reviewPlanPayload), ...okMeta };
            }
            if (options.schemaName === "EvidenceSynthesis") {
              return {
                object: schema.parse(reviewSynthesisPayload),
                ...okMeta,
              };
            }
            if (options.schemaName === "Storyboard") {
              storytellingCalls += 1;
              return {
                object: schema.parse({
                  narrative: {
                    title: "Historia con bloque degradado",
                    thesis: "El autoconsumo modera la demanda.",
                    executiveTakeaway: "42,5 kWh medidos en 2025.",
                    narrativeArc: "De la medición nacional al autoconsumo.",
                  },
                  scenes: [
                    {
                      id: "scene-defective",
                      title: "Escena con visual sin unidad",
                      dimensionIds: ["consumo"],
                      claimIds: ["c1", "c2"],
                      paragraphs: [
                        {
                          text: "Párrafo respaldado: 42,5 kWh frente a 18 kWh del cliente.",
                          claimIds: ["c1", "c2"],
                        },
                      ],
                      takeaway: "Los párrafos narrativos permanecen intactos.",
                      visual: {
                        kind: "bar_comparison",
                        title: "Bloque sin unidad",
                        unit: "   ",
                        items: [
                          {
                            label: "Media REE",
                            value: 42.5,
                            displayValue: "42,5 kWh",
                            figureKind: "measurement",
                            provenance: "external",
                            sourceUrl: "https://ree.es/consumo-2025",
                          },
                        ],
                      },
                    },
                    {
                      id: "scene-healthy",
                      title: "Escena con visual sano",
                      dimensionIds: ["consumo"],
                      claimIds: ["c1"],
                      paragraphs: [
                        {
                          text: "La medición oficial de REE es 42,5 kWh.",
                          claimIds: ["c1"],
                        },
                      ],
                      takeaway: "Dato verificado con unidad.",
                      visual: {
                        kind: "metric_grid",
                        title: "Indicadores verificados",
                        metrics: [
                          {
                            label: "Consumo REE",
                            value: "42,5",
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
                }),
                ...okMeta,
              };
            }

            return {
              object: schema.parse({
                passed: false,
                observations: [
                  {
                    sceneId: "scene-defective",
                    category: "unsupported_extrapolation",
                    severity: "warning",
                    message: "Conviene matizar la comparabilidad directa.",
                  },
                ],
                repairInstructions: [
                  "Definir unidad válida en scene-defective.",
                ],
              }),
              ...okMeta,
            };
          },
        }),
    });

    try {
      const { jobId, job } = await submitAndWait(app.baseUrl, reviewBriefText);
      expect(job.status).toBe("completed");
      expect(exaCounter.calls).toBe(1);
      expect(storytellingCalls).toBe(2);

      const result = job.result as {
        storyReview: StoryReview;
        storyboard: { scenes: { id: string; visual?: unknown }[] };
      };
      expect(result.storyReview.repairAttempted).toBe(true);
      expect(result.storyReview.passed).toBe(false);
      expect(result.storyReview.degradedSceneIds).toEqual(["scene-defective"]);
      expect(result.storyReview.editorialObservations).toHaveLength(1);
      expect(result.storyboard.scenes[0].visual).toBeUndefined();
      expect(result.storyboard.scenes[1].visual).toBeDefined();

      const pageRes = await fetch(`${app.baseUrl}/r/${jobId}`);
      expect(pageRes.status).toBe(200);
      expect(pageRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");
      const html = await pageRes.text();
      expect(html).toContain("Historia con bloque degradado");
      expect(html).toContain(
        "Párrafo respaldado: 42,5 kWh frente a 18 kWh del cliente.",
      );
      expect(html).toContain("Indicadores verificados");
      expect(html).not.toContain("Bloque sin unidad");
    } finally {
      await app.close();
    }
  });

  it("no aborta con 502 ante claimId o sourceUrl desconocidos en el borrador inicial: repara en StoryReview y publica 200 OK con claimIds válidos si el defecto persiste", async () => {
    const exaCounter = { calls: 0 };
    const storytellingPrompts: string[] = [];

    const app = await startTestApp({
      tools: () => makeExaTool(exaCounter),
      model: () =>
        new OpenRouterModel({
          apiKey: "test-or",
          generateObjectFn: async ({ messages, schema, options }) => {
            if (options.schemaName === "ResearchPlan") {
              return { object: schema.parse(reviewPlanPayload), ...okMeta };
            }
            if (options.schemaName === "EvidenceSynthesis") {
              return {
                object: schema.parse(reviewSynthesisPayload),
                ...okMeta,
              };
            }
            if (options.schemaName === "Storyboard") {
              storytellingPrompts.push(
                messages.map((m) => m.content).join("\n"),
              );
              return {
                object: schema.parse({
                  narrative: {
                    title: "Historia con grounding defectuoso",
                    thesis: "El autoconsumo modera la demanda.",
                    executiveTakeaway: "42,5 kWh medidos en 2025.",
                    narrativeArc: "De la medición nacional al autoconsumo.",
                  },
                  scenes: [
                    {
                      id: "scene-ungrounded",
                      title: "Escena con referencias inventadas",
                      dimensionIds: ["consumo"],
                      claimIds: ["c-inventado"],
                      paragraphs: [
                        {
                          text: "Párrafo con referencia inventada que debe sanearse.",
                          claimIds: ["c-inventado"],
                        },
                      ],
                      takeaway: "Debe degradarse sin abortar con 502.",
                      visual: {
                        kind: "metric_grid",
                        title: "Bloque con URL inventada",
                        metrics: [
                          {
                            label: "Dato inventado",
                            value: "99",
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
                ...okMeta,
              };
            }

            return {
              object: schema.parse({
                passed: true,
                observations: [],
                repairInstructions: [],
              }),
              ...okMeta,
            };
          },
        }),
    });

    try {
      const { jobId, job } = await submitAndWait(app.baseUrl, reviewBriefText);
      expect(job.status).toBe("completed");
      expect(exaCounter.calls).toBe(1);
      expect(storytellingPrompts).toHaveLength(2);
      expect(storytellingPrompts[1]).toContain("INSTRUCCIONES DE REPARACIÓN");
      expect(storytellingPrompts[1]).toContain("c-inventado");
      expect(storytellingPrompts[1]).toContain("https://inventada.example/bad");

      const result = job.result as {
        storyReview: StoryReview;
        storyboard: {
          scenes: {
            id: string;
            claimIds: string[];
            paragraphs: { claimIds: string[] }[];
            visual?: unknown;
          }[];
        };
      };
      expect(result.storyReview.repairAttempted).toBe(true);
      expect(result.storyReview.deterministicPassed).toBe(false);
      expect(result.storyReview.degradedSceneIds).toEqual(["scene-ungrounded"]);
      expect(result.storyboard.scenes[0].visual).toBeUndefined();
      expect(result.storyboard.scenes[0].claimIds).toEqual(["c1"]);
      expect(result.storyboard.scenes[0].paragraphs[0].claimIds).toEqual([
        "c1",
      ]);
      expect(StoryboardSchema.safeParse(result.storyboard).success).toBe(true);

      const pageRes = await fetch(`${app.baseUrl}/r/${jobId}`);
      expect(pageRes.status).toBe(200);
    } finally {
      await app.close();
    }
  });
});
