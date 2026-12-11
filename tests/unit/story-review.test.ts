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
import {
  normalizeStoryboardGrounding,
  sanitizeStoryboardSafely,
} from "../../src/orchestrator/story-review-validation.js";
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

  it("canonicalizes sourceUrls and prunes focusIds for trend_trajectory and comparative_matrix", () => {
    const sb = makeValidReviewStoryboard();
    sb.scenes.push(
      {
        id: "scene-trend",
        dimension: "Grid Trajectory",
        title: "Multi-year load trajectory",
        summary: "Observed load and projected range through 2030.",
        dimensionIds: ["consumo"],
        claimIds: ["c1"],
        beats: [
          {
            id: "beat-trend-1",
            lead: "Observed load rose steadily before diverging in projections.",
            body: "Verified measurements establish the baseline through 2025 before model projections diverge.",
            focusIds: ["s-national", "ann-2025", "callout-peak", "bad-id"],
            claimIds: ["c1"],
          },
        ],
        visual: {
          kind: "trend_trajectory",
          title: "Residential demand trajectory",
          subtitle: "Observed through 2025 vs. 2026 forecast",
          unit: "kWh",
          yMax: 60,
          splitYear: 2025,
          series: [
            {
              id: "s-national",
              label: "National average",
              tone: "primary",
              sourceUrl: "https://www.ree.es/consumo-2025/",
              points: [
                { year: 2024, value: 41.0, kind: "measurement" },
                { year: 2025, value: 42.5, kind: "measurement" },
                {
                  year: 2026,
                  value: 40.0,
                  low: 38.5,
                  high: 41.5,
                  kind: "projection",
                },
              ],
            },
          ],
          annotations: [
            {
              id: "ann-2025",
              year: 2025,
              value: 42.5,
              label: "2025 baseline",
              detail: "Observed national draw.",
            },
          ],
          calloutBox: {
            id: "callout-peak",
            label: "Peak shift",
            value: "18 kWh client",
            detail: "Household solar shifts midday load.",
            sourceUrl: "https://www.cnmc.es/proyeccion-2026/",
          },
        },
      },
      {
        id: "scene-matrix",
        dimension: "Regulatory Model",
        title: "Institutional framework comparison",
        summary: "Qualitative tradeoffs across tariff and grid access models.",
        dimensionIds: ["consumo"],
        claimIds: ["c1"],
        beats: [
          {
            id: "beat-matrix-1",
            lead: "Net-metering rules differ across frameworks.",
            body: "Permitting and settlement rules shape household incentives for rooftop solar adoption.",
            focusIds: ["row-metering", "ghost-row"],
            claimIds: ["c1"],
          },
        ],
        visual: {
          kind: "comparative_matrix",
          title: "Grid policy comparison",
          subtitle: "Institutional mechanisms compared across two models",
          leftColumn: "Model A",
          rightColumn: "Model B",
          rows: [
            {
              id: "row-metering",
              criterion: "Self-consumption settlement",
              left: {
                status: "advantage",
                tag: "Simplified net billing",
                detail: "Automatic monthly credit for exported kWh.",
              },
              right: {
                status: "tradeoff",
                tag: "Manual registration",
                detail: "Longer administrative onboarding window.",
              },
              sourceUrl: "https://www.ree.es/consumo-2025/",
            },
          ],
        },
      },
    );

    const normalized = normalizeStoryboardGrounding(
      sb,
      reviewEvidence,
      reviewBrief,
    );
    const trendScene = normalized.scenes.find((s) => s.id === "scene-trend");
    const matrixScene = normalized.scenes.find((s) => s.id === "scene-matrix");

    expect(trendScene?.beats[0].focusIds).toEqual([
      "s-national",
      "ann-2025",
      "callout-peak",
    ]);
    expect(matrixScene?.beats[0].focusIds).toEqual(["row-metering"]);

    if (trendScene?.visual?.kind === "trend_trajectory") {
      expect(trendScene.visual.series[0].sourceUrl).toBe(
        "https://ree.es/consumo-2025",
      );
      expect(trendScene.visual.calloutBox?.sourceUrl).toBe(
        "https://cnmc.es/proyeccion-2026",
      );
    } else {
      throw new Error("Expected trend_trajectory visual");
    }

    if (matrixScene?.visual?.kind === "comparative_matrix") {
      expect(matrixScene.visual.rows[0].sourceUrl).toBe(
        "https://ree.es/consumo-2025",
      );
    } else {
      throw new Error("Expected comparative_matrix visual");
    }

    const det = validateStoryboardDeterministically(
      normalized,
      reviewEvidence,
      reviewBrief,
    );
    expect(det.passed).toBe(true);
  });

  it("rejects mixed_visual_units and unknown_source_url on trend_trajectory and comparative_matrix, and safely degrades broken visuals", () => {
    const sb = makeValidReviewStoryboard();
    sb.scenes.push(
      {
        id: "scene-bad-trend",
        dimension: "Mixed Trend",
        title: "Mixed unit trajectory",
        summary: "Summary.",
        dimensionIds: ["consumo"],
        claimIds: ["c1"],
        beats: [
          {
            id: "b-trend",
            lead: "Lead.",
            body: "Clean editorial body.",
            focusIds: ["s-kwh", "s-pct"],
            claimIds: ["c1"],
          },
        ],
        visual: {
          kind: "trend_trajectory",
          title: "Mixed scale",
          subtitle: "Sub",
          unit: "kWh",
          yMax: 100,
          series: [
            {
              id: "s-kwh",
              label: "Grid Load (kWh)",
              tone: "primary",
              sourceUrl: "https://ree.es/consumo-2025",
              points: [
                { year: 2024, value: 40, kind: "measurement" },
                { year: 2025, value: 42.5, kind: "measurement" },
              ],
            },
            {
              id: "s-pct",
              label: "Solar Share (%)",
              tone: "contrast",
              sourceUrl: "https://invented.example/trend",
              points: [
                { year: 2024, value: 12, kind: "measurement" },
                { year: 2025, value: 14, kind: "measurement" },
              ],
            },
          ],
          calloutBox: {
            id: "cb-bad",
            label: "Bad source",
            value: "10 GW",
            detail: "Detail.",
            sourceUrl: "https://invented.example/callout",
          },
        },
      },
      {
        id: "scene-bad-matrix",
        dimension: "Bad Matrix",
        title: "Ungrounded matrix",
        summary: "Summary.",
        dimensionIds: ["consumo"],
        claimIds: ["c1"],
        beats: [
          {
            id: "b-matrix",
            lead: "Lead.",
            body: "Clean editorial body.",
            focusIds: ["r-bad"],
            claimIds: ["c1"],
          },
        ],
        visual: {
          kind: "comparative_matrix",
          title: "Policy matrix",
          subtitle: "Sub",
          leftColumn: "A",
          rightColumn: "B",
          rows: [
            {
              id: "r-bad",
              criterion: "Licensing",
              left: { status: "advantage", tag: "Fast", detail: "Detail A" },
              right: { status: "tradeoff", tag: "Slow", detail: "Detail B" },
              sourceUrl: "https://invented.example/matrix",
            },
          ],
        },
      },
    );

    const det = validateStoryboardDeterministically(
      sb,
      reviewEvidence,
      reviewBrief,
    );
    expect(det.passed).toBe(false);
    expect(
      det.issues.some(
        (i) =>
          i.sceneId === "scene-bad-trend" && i.code === "mixed_visual_units",
      ),
    ).toBe(true);
    expect(
      det.issues.some(
        (i) =>
          i.sceneId === "scene-bad-trend" && i.code === "unknown_source_url",
      ),
    ).toBe(true);
    expect(
      det.issues.some(
        (i) =>
          i.sceneId === "scene-bad-matrix" && i.code === "unknown_source_url",
      ),
    ).toBe(true);

    const { storyboard: sanitized, degradedSceneIds } =
      sanitizeStoryboardSafely(sb, reviewEvidence, reviewBrief);
    expect(degradedSceneIds).toContain("scene-bad-trend");
    expect(degradedSceneIds).toContain("scene-bad-matrix");
    const degradedMatrix = sanitized.scenes.find(
      (s) => s.id === "scene-bad-matrix",
    );
    expect(degradedMatrix?.visual).toBeUndefined();
    expect(degradedMatrix?.beats[0].focusIds).toEqual([]);
  });
});
