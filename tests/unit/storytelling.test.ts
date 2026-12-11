import { describe, it, expect } from "vitest";
import { OpenRouterModel } from "../../src/adapters/llm/openrouter.js";
import type { Submission } from "../../src/domain/brief.js";
import type { EvidenceBase } from "../../src/domain/evidence.js";
import type { Storyboard } from "../../src/domain/storyboard.js";
import { generateStoryboard } from "../../src/orchestrator/storytelling.js";
import { buildStorytellingPrompt } from "../../src/orchestrator/prompts.js";
import {
  normalizeStoryboardGrounding,
  validateStoryboardDeterministically,
} from "../../src/orchestrator/story-review-validation.js";
import { baseReviewBrief } from "../fixtures/story-review-fixtures.js";

const sampleBrief: Submission = {
  id: "sub-1",
  rawText:
    "How is residential electricity consumption evolving? Audience: technical committee.",
  primaryQuestion: "How is residential electricity consumption evolving?",
  backgroundContext: "",
  targetAudience: "technical committee",
  clientEvidence: [
    {
      id: "ce-1",
      format: "key_values",
      rawSnippet: "Own usage: 18 kWh",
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
  title: "Residential Electricity Consumption",
  plan: {
    briefId: "sub-1",
    coreQuestion: "How is residential electricity consumption evolving?",
    premiseAnalysis: {
      statement: "Demand rises uniformly.",
      isQuestionable: true,
      counterHypothesis: "Self-consumption moderates net demand.",
    },
    dimensions: [
      {
        id: "consumo",
        name: "Observed consumption",
        description: "Measurements and projections",
        keyQuestions: ["What was consumption in 2025?"],
        premisePitfalls: [],
      },
    ],
    searchDirectives: [
      {
        id: "s1",
        dimensionId: "consumo",
        query: "residential electricity consumption 2025",
        intent: "official_statistics",
        rationale: "Official statistics",
      },
    ],
    plannedAt: new Date("2026-11-14T10:00:00Z"),
  },
  sources: [
    {
      url: "https://ree.es/consumo-2025",
      title: "REE Report 2025",
      domain: "ree.es",
      accessedAt: new Date("2026-11-14T10:01:00Z"),
      isPrimarySource: true,
      highlights: ["Observed consumption in 2025 was 42.5 kWh."],
    },
  ],
  claims: [
    {
      id: "c1",
      dimensionId: "consumo",
      statement: "Observed consumption was 42.5 kWh in 2025.",
      supportingSourceUrls: ["https://ree.es/consumo-2025"],
      citations: [
        {
          sourceUrl: "https://ree.es/consumo-2025",
          quote: "Observed consumption in 2025 was 42.5 kWh.",
        },
      ],
      figures: [
        {
          id: "f1",
          metricName: "Observed consumption",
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
  answer: [{ text: "Observed consumption was 42.5 kWh.", claimIds: ["c1"] }],
  clientEvidence: sampleBrief.clientEvidence,
  clientEvidenceEvaluation: {
    confirmedPoints: [],
    contextualizedPoints: ["18 kWh is client-submitted data."],
  },
  dimensionsCovered: ["consumo"],
  unresolvedGaps: [],
  coverageSummary: {
    premiseVerdict: "nuanced",
    verdictRationale: "Self-consumption moderates net demand.",
  },
};

const evidenceWithoutClient: EvidenceBase = {
  ...sampleEvidence,
  clientEvidence: [],
  clientEvidenceEvaluation: { confirmedPoints: [], contextualizedPoints: [] },
};

const singleSceneBrief = {
  ...baseReviewBrief,
  dimensionStrip: [baseReviewBrief.dimensionStrip[0]],
};

describe("Storytelling orchestrator", () => {
  it("generates Storyboard, canonicalizes claimIds and sourceUrls, and prunes invalid focusIds", async () => {
    const model = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async ({ schema }) => ({
        object: schema.parse({
          brief: singleSceneBrief,
          scenes: [
            {
              id: "scene-1",
              dimension: "Grid Demand",
              title: "Observed 2025 demand",
              summary: "Verified national baseline.",
              dimensionIds: ["consumo"],
              claimIds: ["C1", "[c1]"],
              beats: [
                {
                  id: "beat-1",
                  lead: "National usage averaged 42.5 kWh in 2025.",
                  body: "Verified operator measurements show an average residential draw of 42.5 kWh across the network in 2025.",
                  focusIds: ["ree-2025", "nonexistent-item"],
                  claimIds: ["C1"],
                },
              ],
              visual: {
                kind: "magnitude_comparison",
                title: "Observed demand",
                subtitle: "2025 national average",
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
                    sourceUrl: "https://www.ree.es/consumo-2025/",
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

    expect(storyboard.brief.headline).toBe(singleSceneBrief.headline);
    expect(storyboard.scenes).toHaveLength(1);
    expect(storyboard.scenes[0].claimIds).toEqual(["c1"]);
    expect(storyboard.scenes[0].beats[0].claimIds).toEqual(["c1"]);
    expect(storyboard.scenes[0].beats[0].focusIds).toEqual(["ree-2025"]);
    expect(storyboard.scenes[0].visual?.kind).toBe("magnitude_comparison");
    if (storyboard.scenes[0].visual?.kind === "magnitude_comparison") {
      expect(storyboard.scenes[0].visual.items[0].sourceUrl).toBe(
        "https://ree.es/consumo-2025",
      );
    }
  });

  it("defers unknown claimIds and sourceUrls to StoryReview without throwing in storytelling", async () => {
    const modelsTried: string[] = [];
    const model = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async ({ model: modelId, schema }) => {
        modelsTried.push(modelId);
        return {
          object: schema.parse({
            brief: singleSceneBrief,
            scenes: [
              {
                id: "scene-1",
                dimension: "Grid Demand",
                title: "Observed demand",
                summary: "Summary.",
                dimensionIds: ["consumo"],
                claimIds: ["c-invented"],
                beats: [
                  {
                    id: "beat-1",
                    lead: "Headline finding.",
                    body: "Clean narrative body without internal metadata.",
                    focusIds: ["item-1"],
                    claimIds: ["c-invented"],
                  },
                ],
                visual: {
                  kind: "magnitude_comparison",
                  title: "Demand",
                  subtitle: "Sub",
                  unit: "kWh",
                  items: [
                    {
                      id: "item-1",
                      label: "Demand",
                      group: "measured",
                      value: 42.5,
                      displayValue: "42.5 kWh",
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
    expect(storyboard.scenes[0].claimIds).toEqual(["c-invented"]);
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

  it("rejects fabricated client:submission URL when no ClientEvidence exists", () => {
    const fabricatedClientStoryboard: Storyboard = {
      brief: singleSceneBrief,
      scenes: [
        {
          id: "scene-1",
          dimension: "Grid Demand",
          title: "Observed demand",
          summary: "Summary.",
          dimensionIds: ["consumo"],
          claimIds: ["c1"],
          beats: [
            {
              id: "beat-1",
              lead: "Finding.",
              body: "Clean narrative prose.",
              focusIds: ["item-1"],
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
                id: "item-1",
                label: "Fabricated client",
                group: "measured",
                value: 18,
                displayValue: "18 kWh",
                period: "2025",
                figureKind: "measurement",
                tone: "contrast",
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

  it("detects unknown dimensionIds via deterministic validation", () => {
    const badDimensionStoryboard: Storyboard = {
      brief: singleSceneBrief,
      scenes: [
        {
          id: "scene-1",
          dimension: "Grid Demand",
          title: "Observed demand",
          summary: "Summary.",
          dimensionIds: ["nonexistent-dimension"],
          claimIds: ["c1"],
          beats: [
            {
              id: "beat-1",
              lead: "Finding.",
              body: "Clean narrative prose.",
              focusIds: ["item-1"],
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
                id: "item-1",
                label: "National",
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

  it("documents gap_bridge and waffle_share in buildStorytellingPrompt and normalizes their URLs and focusIds", () => {
    const prompt = buildStorytellingPrompt(sampleEvidence, sampleBrief);
    expect(prompt).toContain("gap_bridge");
    expect(prompt).toContain("waffle_share");

    const storyboard: Storyboard = {
      brief: {
        ...baseReviewBrief,
        dimensionStrip: [
          { ...baseReviewBrief.dimensionStrip[0], sceneId: "scene-gap" },
          { ...baseReviewBrief.dimensionStrip[1], sceneId: "scene-waffle" },
        ],
      },
      scenes: [
        {
          id: "scene-gap",
          dimension: "Grid Demand",
          title: "Observed vs. target demand gap",
          summary: "Summary.",
          dimensionIds: ["consumo"],
          claimIds: ["c1"],
          beats: [
            {
              id: "beat-gap",
              lead: "Lead.",
              body: "Clean analytical prose.",
              focusIds: ["pair-1", "invalid-pair"],
              claimIds: ["c1"],
            },
          ],
          visual: {
            kind: "gap_bridge",
            title: "Demand gap",
            subtitle: "Baseline vs. target",
            unit: "kWh",
            domainMax: 60,
            pairs: [
              {
                id: "pair-1",
                label: "Residential average",
                category: "realized",
                leftLabel: "Client",
                leftValue: 18,
                leftDisplay: "18 kWh",
                rightLabel: "National",
                rightValue: 42.5,
                rightDisplay: "42.5 kWh",
                deltaLabel: "+24.5 kWh",
                figureKind: "measurement",
                sourceUrl: "https://www.ree.es/consumo-2025/",
              },
            ],
          },
        },
        {
          id: "scene-waffle",
          dimension: "Composition",
          title: "Share of self-consuming households",
          summary: "Summary.",
          dimensionIds: ["consumo"],
          claimIds: ["c1"],
          beats: [
            {
              id: "beat-waffle",
              lead: "Lead.",
              body: "Clean analytical prose.",
              focusIds: ["view-1", "missing-view"],
              claimIds: ["c1"],
            },
          ],
          visual: {
            kind: "waffle_share",
            title: "Household share",
            subtitle: "Out of 100 households",
            views: [
              {
                id: "view-1",
                title: "Solar adopters",
                subtitle: "Households with rooftop panels",
                primaryCount: 28,
                primaryLabel: "Active solar (28%)",
                secondaryCount: 12,
                secondaryLabel: "Planned installs (12%)",
                remainderLabel: "Grid only (60%)",
                calloutStat: "28%",
                calloutNote: "Nearly three in ten households generate power.",
                sourceUrl: "https://www.ree.es/consumo-2025/",
              },
            ],
            contextMetrics: [
              {
                label: "Client usage",
                value: "18 kWh",
                tone: "contrast",
                sourceUrl: "https://www.ree.es/consumo-2025/",
              },
            ],
          },
        },
      ],
    };

    const normalized = normalizeStoryboardGrounding(
      storyboard,
      sampleEvidence,
      sampleBrief,
    );

    expect(normalized.scenes[0].beats[0].focusIds).toEqual(["pair-1"]);
    if (normalized.scenes[0].visual?.kind === "gap_bridge") {
      expect(normalized.scenes[0].visual.pairs[0].sourceUrl).toBe(
        "https://ree.es/consumo-2025",
      );
    }
    expect(normalized.scenes[1].beats[0].focusIds).toEqual(["view-1"]);
    if (normalized.scenes[1].visual?.kind === "waffle_share") {
      expect(normalized.scenes[1].visual.views[0].sourceUrl).toBe(
        "https://ree.es/consumo-2025",
      );
      expect(normalized.scenes[1].visual.contextMetrics?.[0].sourceUrl).toBe(
        "https://ree.es/consumo-2025",
      );
    }
  });

  it("documents trend_trajectory and comparative_matrix selection rules in the Storytelling prompt", () => {
    const prompt = buildStorytellingPrompt(sampleEvidence, sampleBrief);
    expect(prompt).toContain("trend_trajectory");
    expect(prompt).toContain("comparative_matrix");
    expect(prompt).toMatch(/qualitative|policy/i);
  });
});
