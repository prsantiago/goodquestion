import { describe, it, expect } from "vitest";
import { OpenRouterModel } from "../../src/adapters/llm/openrouter.js";
import {
  StoryboardSchema,
  type Storyboard,
} from "../../src/domain/storyboard.js";
import { StoryReviewSchema } from "../../src/domain/story-review.js";
import {
  reviewStory,
  validateStoryboardDeterministically,
} from "../../src/orchestrator/story-review.js";
import { sanitizeStoryboardSafely } from "../../src/orchestrator/story-review-validation.js";
import {
  baseReviewBrief,
  makeValidReviewStoryboard,
  reviewBrief,
  reviewEvidence,
} from "../fixtures/story-review-fixtures.js";

describe("StoryReview domain schema", () => {
  it("validates a StoryReview result with new deterministic issue codes and editorial observations", () => {
    const parsed = StoryReviewSchema.safeParse({
      passed: false,
      deterministicPassed: false,
      editorialPassed: false,
      deterministicIssues: [
        {
          sceneId: "scene-1",
          code: "mixed_visual_units",
          message: "Scene scene-1 mixes incompatible units.",
        },
        {
          sceneId: "scene-1",
          code: "leaked_internal_metadata",
          message: "Scene scene-1 leaks internal claim metadata in prose.",
        },
      ],
      editorialObservations: [
        {
          sceneId: "scene-1",
          category: "measurement_vs_projection",
          severity: "critical",
          message: "Presents a 2026 projection as an observed measurement.",
        },
      ],
      repairInstructions: ["Use a single unit across all items in scene-1."],
      repairAttempted: true,
      degradedSceneIds: ["scene-1"],
      reviewedAt: new Date("2026-11-26T12:00:00Z"),
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects unknown issue codes or editorial categories", () => {
    const parsed = StoryReviewSchema.safeParse({
      passed: true,
      deterministicPassed: true,
      editorialPassed: true,
      deterministicIssues: [{ code: "invalid_code", message: "Invalid" }],
      editorialObservations: [],
      repairInstructions: [],
      repairAttempted: false,
      degradedSceneIds: [],
      reviewedAt: new Date("2026-11-26T12:00:00Z"),
    });
    expect(parsed.success).toBe(false);
  });
});

describe("validateStoryboardDeterministically", () => {
  it("passes a clean Storyboard with valid links, single-unit visuals, ClientEvidence, and tension_split", () => {
    const result = validateStoryboardDeterministically(
      makeValidReviewStoryboard(),
      reviewEvidence,
      reviewBrief,
    );
    expect(result.passed).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it("rejects mixed_visual_units, leaked_internal_metadata, invalid_dimension_strip_link, unknown_claim_id, unknown_source_url, missing_unit, and incomplete_tension_split", () => {
    const defective: Storyboard = {
      brief: {
        ...structuredClone(baseReviewBrief),
        executiveSummary:
          "Observed demand was 42.5 kWh (c1, measurement, singleSource=true).",
        dimensionStrip: [
          {
            sceneId: "scene-missing",
            dimension: "Broken Link",
            badgeLabel: "Invalid",
            tone: "caution",
            summary: "Points to nonexistent scene",
          },
        ],
      },
      scenes: [
        {
          id: "scene-mixed",
          dimension: "Mixed Units",
          title: "Mixed units scene",
          summary: "Summary",
          dimensionIds: ["consumo"],
          claimIds: ["c-missing"],
          beats: [
            {
              id: "b-1",
              lead: "Lead",
              body: "Demand hit 42.5 kWh [c1] per client:submission.",
              focusIds: ["m1"],
              claimIds: ["c-missing"],
            },
          ],
          visual: {
            kind: "magnitude_comparison",
            title: "Mixed chart",
            subtitle: "Sub",
            unit: "kWh",
            items: [
              {
                id: "m1",
                label: "Usage",
                group: "measured",
                value: 42.5,
                displayValue: "42.5 kWh",
                period: "2025",
                figureKind: "measurement",
                tone: "primary",
                sourceUrl: "https://ree.es/consumo-2025",
              },
              {
                id: "m2",
                label: "Share",
                group: "measured",
                value: 14,
                displayValue: "14%",
                period: "2025",
                figureKind: "measurement",
                tone: "contrast",
                sourceUrl: "https://invented.example/bad",
              },
            ],
          },
        },
        {
          id: "scene-no-unit",
          dimension: "No Unit",
          title: "Missing unit",
          summary: "Summary",
          dimensionIds: ["consumo"],
          claimIds: ["c1"],
          beats: [
            {
              id: "b-2",
              lead: "Lead",
              body: "Clean narrative body.",
              focusIds: [],
              claimIds: ["c1"],
            },
          ],
          visual: {
            kind: "magnitude_comparison",
            title: "No unit chart",
            subtitle: "Sub",
            unit: "   ",
            items: [],
          },
        },
        {
          id: "scene-bad-tension",
          dimension: "Tension",
          title: "Incomplete tension",
          summary: "Summary",
          dimensionIds: ["consumo"],
          claimIds: ["c1"],
          beats: [
            {
              id: "b-3",
              lead: "Lead",
              body: "Clean narrative body.",
              focusIds: ["a"],
              claimIds: ["c1"],
            },
          ],
          visual: {
            kind: "tension_split",
            title: "Debate",
            subtitle: "Sub",
            axisLabel: "Axis",
            synthesisNote: "Note",
            sideA: {
              id: "a",
              stance: "   ",
              tagline: "Tag A",
              summary: "Summary A",
              supportingPoints: ["Point A"],
              quote: "Quote A",
              sourceUrl: "https://ree.es/consumo-2025",
            },
            sideB: {
              id: "b",
              stance: "Stance B",
              tagline: "Tag B",
              summary: "   ",
              supportingPoints: ["Point B"],
              quote: "Quote B",
              sourceUrl: "https://cnmc.es/proyeccion-2026",
            },
          },
        },
      ],
    };

    const result = validateStoryboardDeterministically(
      defective,
      reviewEvidence,
      reviewBrief,
    );
    expect(result.passed).toBe(false);
    const codes = new Set(result.issues.map((i) => i.code));
    expect(codes.has("invalid_dimension_strip_link")).toBe(true);
    expect(codes.has("leaked_internal_metadata")).toBe(true);
    expect(codes.has("mixed_visual_units")).toBe(true);
    expect(codes.has("unknown_claim_id")).toBe(true);
    expect(codes.has("unknown_source_url")).toBe(true);
    expect(codes.has("empty_visual_items")).toBe(true);
    expect(codes.has("missing_unit")).toBe(true);
    expect(codes.has("incomplete_tension_split")).toBe(true);
    expect(result.repairInstructions.length).toBeGreaterThan(0);
  });

  it("rejects missing ClientEvidence and missing tension_split (incomplete_tension_split) when EvidenceBase has Disagreements", () => {
    const omitting: Storyboard = {
      brief: {
        ...structuredClone(baseReviewBrief),
        dimensionStrip: [
          {
            sceneId: "scene-only-external",
            dimension: "Grid Demand",
            badgeLabel: "42.5 kWh",
            tone: "primary",
            summary: "External only",
          },
        ],
      },
      scenes: [
        {
          id: "scene-only-external",
          dimension: "Grid Demand",
          title: "External baseline only",
          summary: "Summary",
          dimensionIds: ["consumo"],
          claimIds: ["c1"],
          beats: [
            {
              id: "b-1",
              lead: "National usage reached 42.5 kWh.",
              body: "Observed demand stood at 42.5 kWh across residential connections.",
              focusIds: ["ree-2025"],
              claimIds: ["c1"],
            },
          ],
          visual: {
            kind: "magnitude_comparison",
            title: "Demand",
            subtitle: "Sub",
            unit: "kWh",
            items: [
              {
                id: "ree-2025",
                label: "National average",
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
    };

    const result = validateStoryboardDeterministically(
      omitting,
      reviewEvidence,
      reviewBrief,
    );
    const codes = new Set(result.issues.map((i) => i.code));
    expect(codes.has("missing_client_evidence")).toBe(true);
    expect(codes.has("incomplete_tension_split")).toBe(true);
  });
});

describe("reviewStory: editorial review, single repair pass, and safe degradation", () => {
  it("runs a single repair pass in Storytelling with repairInstructions on editorial issues", async () => {
    let reviewCalls = 0;
    const storytellingPrompts: string[] = [];
    const reviewModel = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async ({ schema }) => {
        reviewCalls += 1;
        return {
          object: schema.parse(
            reviewCalls === 1
              ? {
                  passed: false,
                  observations: [
                    {
                      sceneId: "scene-2",
                      category: "measurement_vs_projection",
                      severity: "critical",
                      message: "Confuses 2026 projection with measurement.",
                    },
                  ],
                  repairInstructions: [
                    "Clarify in scene-2 that 40.0 kWh is a 2026 projection.",
                  ],
                }
              : { passed: true, observations: [], repairInstructions: [] },
          ),
          inputTokens: 20,
          outputTokens: 15,
          costUsd: 0.001,
        };
      },
    });
    const storytellingModel = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async ({ messages, schema }) => {
        storytellingPrompts.push(messages.map((m) => m.content).join("\n"));
        const repaired = makeValidReviewStoryboard();
        repaired.scenes[1].summary = "Projected 2026 scenarios compared.";
        return {
          object: schema.parse(repaired),
          inputTokens: 30,
          outputTokens: 40,
          costUsd: 0.001,
        };
      },
    });

    const result = await reviewStory(
      makeValidReviewStoryboard(),
      reviewEvidence,
      reviewBrief,
      { reviewModel, storytellingModel },
    );

    expect(result.review.passed).toBe(true);
    expect(result.review.repairAttempted).toBe(true);
    expect(storytellingPrompts).toHaveLength(1);
    expect(storytellingPrompts[0]).toContain(
      "Clarify in scene-2 that 40.0 kWh is a 2026 projection.",
    );
  });

  it("degrades only the broken visual block and preserves grounded beats when defects persist after repair", async () => {
    const defective = makeValidReviewStoryboard();
    defective.scenes[0].visual = {
      kind: "magnitude_comparison",
      title: "Mixed unit chart",
      subtitle: "Sub",
      unit: "kWh",
      items: [
        {
          id: "ree-2025",
          label: "REE",
          group: "measured",
          value: 42.5,
          displayValue: "42.5 kWh",
          period: "2025",
          figureKind: "measurement",
          tone: "primary",
          sourceUrl: "https://ree.es/consumo-2025",
        },
        {
          id: "share-2025",
          label: "Share",
          group: "measured",
          value: 14,
          displayValue: "14%",
          period: "2025",
          figureKind: "measurement",
          tone: "contrast",
          sourceUrl: "https://ree.es/consumo-2025",
        },
      ],
    };

    const reviewModel = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async ({ schema }) => ({
        object: schema.parse({
          passed: false,
          observations: [
            {
              sceneId: "scene-1",
              category: "tone_and_focus",
              severity: "warning",
              message: "Sharpen technical focus.",
            },
          ],
          repairInstructions: ["Use a single unit in scene-1."],
        }),
        inputTokens: 15,
        outputTokens: 15,
        costUsd: 0.001,
      }),
    });
    const storytellingModel = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async ({ schema }) => ({
        object: schema.parse(defective),
        inputTokens: 20,
        outputTokens: 20,
        costUsd: 0.001,
      }),
    });

    const result = await reviewStory(defective, reviewEvidence, reviewBrief, {
      reviewModel,
      storytellingModel,
    });

    expect(result.review.repairAttempted).toBe(true);
    expect(result.review.degradedSceneIds).toEqual(["scene-1"]);
    expect(result.storyboard.scenes[0].visual).toBeUndefined();
    expect(result.storyboard.scenes[0].beats[0].focusIds).toEqual([]);
    expect(result.storyboard.scenes[0].beats[0].body).toBe(
      defective.scenes[0].beats[0].body,
    );
    expect(result.storyboard.scenes[1].visual?.kind).toBe("tension_split");
    expect(result.review.editorialObservations).toHaveLength(1);
  });

  it("never throws when editorial review fails and transparently records editorialPassed=false", async () => {
    const failingModel = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async () => {
        throw new Error("Upstream timeout");
      },
    });

    const result = await reviewStory(
      makeValidReviewStoryboard(),
      reviewEvidence,
      reviewBrief,
      { reviewModel: failingModel, storytellingModel: failingModel },
    );

    expect(result.review.deterministicPassed).toBe(true);
    expect(result.review.editorialPassed).toBe(false);
    expect(result.review.repairAttempted).toBe(false);
    expect(result.review.editorialObservations[0]?.category).toBe(
      "review_unavailable",
    );
  });

  it("sanitizeStoryboardSafely repairs broken dimensionStrip links, prunes focusIds, and emits a schema-valid Storyboard", () => {
    const broken = makeValidReviewStoryboard();
    broken.brief.dimensionStrip = [
      {
        sceneId: "missing-scene",
        dimension: "Broken",
        badgeLabel: "Bad",
        tone: "caution",
        summary: "Invalid link",
      },
    ];
    broken.scenes[0].dimensionIds = ["dim-missing"];
    broken.scenes[0].claimIds = ["c-invented"];
    broken.scenes[0].beats = [
      {
        id: "b-1",
        lead: "Lead",
        body: "Beat with invented claim.",
        focusIds: ["nonexistent-id"],
        claimIds: ["c-invented"],
      },
    ];

    const { storyboard, degradedSceneIds } = sanitizeStoryboardSafely(
      broken,
      reviewEvidence,
      reviewBrief,
    );

    expect(degradedSceneIds).toEqual(["scene-1"]);
    expect(storyboard.scenes[0].dimensionIds).toEqual([]);
    expect(storyboard.scenes[0].claimIds).toEqual(["c1"]);
    expect(storyboard.scenes[0].beats[0].claimIds).toEqual(["c1"]);
    expect(storyboard.scenes[0].beats[0].focusIds).toEqual([]);
    expect(storyboard.brief.dimensionStrip[0].sceneId).toBe("scene-1");
    expect(StoryboardSchema.safeParse(storyboard).success).toBe(true);
  });
});
