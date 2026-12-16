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
  baseReviewBrief,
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
              title: "REE Report 2025",
              publishedDate: "2025-11-01",
              highlights: ["Observed consumption in 2025 was 42.5 kWh."],
            },
          ],
          costDollars: { total: 0.005 },
        }),
      );
    },
  });
}

const okMeta = { inputTokens: 15, outputTokens: 20, costUsd: 0.001 };

const singleSceneBrief = {
  ...baseReviewBrief,
  dimensionStrip: [baseReviewBrief.dimensionStrip[0]],
};

describe("StoryReview integration in ResearchAnswerPipeline & createResearchApp", () => {
  it("exposes reviewing stage, runs a single repair pass with repairInstructions, and never repeats Exa searches", async () => {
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
              brief: {
                ...singleSceneBrief,
                headline: isRepair
                  ? "Repaired residential demand briefing"
                  : "Initial draft briefing",
              },
              scenes: [
                {
                  id: "scene-1",
                  dimension: "Grid Demand",
                  title: "Observed consumption",
                  summary: "Comparing operator measurements with client data.",
                  dimensionIds: ["consumo"],
                  claimIds: isRepair ? ["c1", "c2"] : ["c1"],
                  beats: [
                    {
                      id: "b-1",
                      lead: "National usage reached 42.5 kWh.",
                      body: isRepair
                        ? "Observed demand reached 42.5 kWh compared with 18 kWh from the client."
                        : "Observed demand reached 42.5 kWh.",
                      focusIds: isRepair
                        ? ["ree-2025", "client-2025"]
                        : ["ree-2025"],
                      claimIds: isRepair ? ["c1", "c2"] : ["c1"],
                    },
                  ],
                  visual: {
                    kind: "magnitude_comparison",
                    title: "Consumption comparison",
                    subtitle: "2025 residential usage",
                    unit: "kWh",
                    items: isRepair
                      ? [
                          {
                            id: "ree-2025",
                            label: "REE average",
                            group: "measured",
                            value: 42.5,
                            displayValue: "42.5 kWh",
                            period: "2025",
                            figureKind: "measurement",
                            tone: "primary",
                            sourceUrl: "https://ree.es/consumo-2025",
                          },
                          {
                            id: "client-2025",
                            label: "Client household",
                            group: "measured",
                            value: 18,
                            displayValue: "18 kWh",
                            period: "2025",
                            figureKind: "measurement",
                            tone: "contrast",
                            sourceUrl: "client:submission",
                          },
                        ]
                      : [
                          {
                            id: "ree-2025",
                            label: "REE average",
                            group: "measured",
                            value: 42.5,
                            displayValue: "42.5 kWh",
                            period: "2025",
                            figureKind: "measurement",
                            tone: "primary",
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
                        "Missing comparison with client-submitted 18 kWh.",
                    },
                  ],
                  repairInstructions: [
                    "Include ClientEvidence (18 kWh) in scene-1.",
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
    expect(storytellingPrompts[1]).toContain("REPAIR INSTRUCTIONS");
    expect(storytellingPrompts[1]).toContain(
      "Include ClientEvidence (18 kWh) in scene-1.",
    );
    expect(answer.storyReview?.passed).toBe(true);
    expect(answer.storyReview?.repairAttempted).toBe(true);
    expect(answer.storyboard?.brief.headline).toBe(
      "Repaired residential demand briefing",
    );
  });

  it("degrades only the broken visual block when defects persist after repair and publishes 200 OK at /r/:jobId", async () => {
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
                  brief: {
                    ...baseReviewBrief,
                    headline: "Briefing with degraded visual",
                    dimensionStrip: [
                      {
                        sceneId: "scene-defective",
                        dimension: "Mixed Units",
                        badgeLabel: "Degraded",
                        tone: "caution",
                        summary: "Unit mismatch",
                      },
                      {
                        sceneId: "scene-healthy",
                        dimension: "Verified Baseline",
                        badgeLabel: "42.5 kWh",
                        tone: "primary",
                        summary: "Healthy visual",
                      },
                    ],
                  },
                  scenes: [
                    {
                      id: "scene-defective",
                      dimension: "Mixed Units",
                      title: "Scene with missing unit",
                      summary: "Narrative beats remain intact.",
                      dimensionIds: ["consumo"],
                      claimIds: ["c1", "c2"],
                      beats: [
                        {
                          id: "b-1",
                          lead: "Grounded beat survives degradation.",
                          body: "Observed demand stood at 42.5 kWh compared with 18 kWh from the client.",
                          focusIds: ["ree-2025"],
                          claimIds: ["c1", "c2"],
                        },
                      ],
                      visual: {
                        kind: "magnitude_comparison",
                        title: "Unitless broken chart",
                        subtitle: "Sub",
                        unit: "   ",
                        items: [
                          {
                            id: "ree-2025",
                            label: "REE average",
                            group: "measured",
                            value: 42.5,
                            displayValue: "42.5 kWh",
                            period: "2025",
                            figureKind: "measurement",
                            tone: "primary",
                            sourceUrl: "https://ree.es/consumo-2025",
                          },
                        ],
                      },
                    },
                    {
                      id: "scene-healthy",
                      dimension: "Verified Baseline",
                      title: "Scene with valid visual",
                      summary: "Verified operator baseline.",
                      dimensionIds: ["consumo"],
                      claimIds: ["c1"],
                      beats: [
                        {
                          id: "b-2",
                          lead: "Official baseline is 42.5 kWh.",
                          body: "Official REE records confirm 42.5 kWh average consumption.",
                          focusIds: ["ree-ok"],
                          claimIds: ["c1"],
                        },
                      ],
                      visual: {
                        kind: "magnitude_comparison",
                        title: "Verified indicators",
                        subtitle: "2025 baseline",
                        unit: "kWh",
                        items: [
                          {
                            id: "ree-ok",
                            label: "REE average",
                            group: "measured",
                            value: 42.5,
                            displayValue: "42.5 kWh",
                            period: "2025",
                            figureKind: "measurement",
                            tone: "primary",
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
                    message: "Clarify direct comparability.",
                  },
                ],
                repairInstructions: [
                  "Define an explicit unit in scene-defective.",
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
      expect(html).toContain("Briefing with degraded visual");
      expect(html).toContain(
        "Observed demand stood at 42.5 kWh compared with 18 kWh from the client.",
      );
      expect(html).toContain("Verified indicators");
      expect(html).not.toContain("Unitless broken chart");
    } finally {
      await app.close();
    }
  });

  it("sanitizes unknown claimIds and sourceUrls safely without failing with 502", async () => {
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
                  brief: {
                    ...baseReviewBrief,
                    headline: "Briefing with broken grounding",
                    dimensionStrip: [
                      {
                        sceneId: "scene-ungrounded",
                        dimension: "Grid Demand",
                        badgeLabel: "Check",
                        tone: "caution",
                        summary: "Ungrounded references",
                      },
                    ],
                  },
                  scenes: [
                    {
                      id: "scene-ungrounded",
                      dimension: "Grid Demand",
                      title: "Scene with invented references",
                      summary: "Must sanitize safely.",
                      dimensionIds: ["consumo"],
                      claimIds: ["c-invented"],
                      beats: [
                        {
                          id: "b-1",
                          lead: "Beat with invented claim.",
                          body: "This beat references an invented claim that must be sanitized.",
                          focusIds: ["bad-item"],
                          claimIds: ["c-invented"],
                        },
                      ],
                      visual: {
                        kind: "magnitude_comparison",
                        title: "Invented URL chart",
                        subtitle: "Sub",
                        unit: "kWh",
                        items: [
                          {
                            id: "bad-item",
                            label: "Invented metric",
                            group: "measured",
                            value: 99,
                            displayValue: "99 kWh",
                            period: "2025",
                            figureKind: "measurement",
                            tone: "primary",
                            sourceUrl: "https://invented.example/bad",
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
      expect(storytellingPrompts[1]).toContain("REPAIR INSTRUCTIONS");
      expect(storytellingPrompts[1]).toContain("c-invented");
      expect(storytellingPrompts[1]).toContain("https://invented.example/bad");

      const result = job.result as {
        storyReview: StoryReview;
        storyboard: {
          scenes: {
            id: string;
            claimIds: string[];
            beats: { claimIds: string[]; focusIds: string[] }[];
            visual?: unknown;
          }[];
        };
      };
      expect(result.storyReview.repairAttempted).toBe(true);
      expect(result.storyReview.deterministicPassed).toBe(false);
      expect(result.storyReview.degradedSceneIds).toEqual(["scene-ungrounded"]);
      expect(result.storyboard.scenes[0].visual).toBeUndefined();
      expect(result.storyboard.scenes[0].claimIds).toEqual(["c1"]);
      expect(result.storyboard.scenes[0].beats[0].claimIds).toEqual(["c1"]);
      expect(result.storyboard.scenes[0].beats[0].focusIds).toEqual([]);
      expect(StoryboardSchema.safeParse(result.storyboard).success).toBe(true);

      const pageRes = await fetch(`${app.baseUrl}/r/${jobId}`);
      expect(pageRes.status).toBe(200);
    } finally {
      await app.close();
    }
  });
});
