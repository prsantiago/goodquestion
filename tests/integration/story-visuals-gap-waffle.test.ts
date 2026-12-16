import { describe, it, expect } from "vitest";
import { OpenRouterModel } from "../../src/adapters/llm/openrouter.js";
import { ExaResearchTool } from "../../src/adapters/search/exa.js";
import { startTestApp, submitAndWait } from "./helpers.js";

describe("HTTP /r/:jobId rendering of gap_bridge and waffle_share visual blocks", () => {
  const brief =
    "How do realized capital flows compare against pledges and cohort shares?";

  it("renders gap_bridge and waffle_share end-to-end at /r/:jobId with Variant C styling, print rules, and hydration data", async () => {
    const app = await startTestApp({
      tools: () =>
        new ExaResearchTool({
          apiKey: "test-exa",
          fetchFn: async () =>
            new Response(
              JSON.stringify({
                results: [
                  {
                    url: "https://example.org/capital-2025",
                    title: "Capital Flows Report 2025",
                    publishedDate: "2025-10-01",
                    highlights: [
                      "Observed private deployment reached $11B in Cohort A versus $67B in Cohort B.",
                      "Cohort A holds 34% of specialist headcount, with 12% transitioning.",
                    ],
                  },
                  {
                    url: "https://example.org/pledges-2026",
                    title: "Multi-Year Pledges Outlook",
                    publishedDate: "2025-12-01",
                    highlights: [
                      "Announced multi-year pledges span $200B in Cohort A and $500B in Cohort B.",
                    ],
                  },
                ],
                costDollars: { total: 0.004 },
              }),
            ),
        }),
      model: () =>
        new OpenRouterModel({
          apiKey: "test-or",
          generateObjectFn: async ({ schema, options }) => {
            if (options.schemaName === "ResearchPlan") {
              return {
                object: schema.parse({
                  coreQuestion: brief,
                  premiseAnalysis: {
                    statement: "Pledges match realized deployment.",
                    isQuestionable: true,
                    counterHypothesis:
                      "Realized deployment lags announced multi-year pledges.",
                  },
                  dimensions: [
                    {
                      id: "capital",
                      name: "Capital Gap",
                      description: "Realized vs. pledged capital",
                      keyQuestions: ["How wide is the deployment gap?"],
                      premisePitfalls: [],
                    },
                    {
                      id: "composition",
                      name: "Cohort Share",
                      description: "Proportional specialist distribution",
                      keyQuestions: ["How are specialists distributed?"],
                      premisePitfalls: [],
                    },
                  ],
                  searchDirectives: [
                    {
                      id: "s1",
                      dimensionId: "capital",
                      query: "capital deployment pledges 2025",
                      intent: "official_statistics",
                      rationale: "Primary statistics",
                    },
                  ],
                }),
                inputTokens: 10,
                outputTokens: 20,
                costUsd: 0.001,
              };
            }
            if (options.schemaName === "StoryReview") {
              return {
                object: schema.parse({
                  passed: true,
                  observations: [],
                  repairInstructions: [],
                }),
                inputTokens: 10,
                outputTokens: 10,
                costUsd: 0.001,
              };
            }
            if (options.schemaName === "EvidenceSynthesis") {
              return {
                object: schema.parse({
                  title: "Capital Gaps and Specialist Composition",
                  claims: [
                    {
                      id: "c1",
                      dimensionId: "capital",
                      statement:
                        "Observed deployment stood at $11B in Cohort A versus $67B in Cohort B.",
                      supportingSourceUrls: [
                        "https://example.org/capital-2025",
                      ],
                      citations: [
                        {
                          sourceUrl: "https://example.org/capital-2025",
                          quote:
                            "Observed private deployment reached $11B in Cohort A versus $67B in Cohort B.",
                        },
                      ],
                      figures: [
                        {
                          id: "f1",
                          metricName: "Cohort A deployment",
                          value: 11,
                          unit: "USD billions",
                          timeframe: "2025",
                          kind: "measurement",
                          sourceUrl: "https://example.org/capital-2025",
                          sourceName: "Capital Flows Report 2025",
                        },
                      ],
                      category: "measurement",
                      confidence: "high",
                    },
                    {
                      id: "c2",
                      dimensionId: "composition",
                      statement:
                        "Cohort A accounts for 34% of specialist headcount with 12% transitioning.",
                      supportingSourceUrls: [
                        "https://example.org/capital-2025",
                      ],
                      citations: [
                        {
                          sourceUrl: "https://example.org/capital-2025",
                          quote:
                            "Cohort A holds 34% of specialist headcount, with 12% transitioning.",
                        },
                      ],
                      figures: [],
                      category: "measurement",
                      confidence: "high",
                    },
                  ],
                  disagreements: [],
                  answer: [
                    {
                      text: "Observed capital deployment trails multi-year pledges while specialist share concentrates in Cohort A.",
                      claimIds: ["c1", "c2"],
                    },
                  ],
                  clientEvidenceEvaluation: {
                    confirmedPoints: [],
                    contextualizedPoints: [],
                  },
                  unresolvedGaps: [],
                  premiseVerdict: "nuanced",
                  verdictRationale:
                    "Realized flows lag headline multi-year commitments.",
                }),
                inputTokens: 20,
                outputTokens: 30,
                costUsd: 0.002,
              };
            }
            return {
              object: schema.parse({
                brief: {
                  headline:
                    "Realized capital trails announced multi-year pledges",
                  dek: "Observed deployment reveals a six-fold gap while specialist share stays concentrated.",
                  premiseVerdict: {
                    status: "nuanced",
                    statusLabel: "Premise qualified",
                    originalPremise: "Pledges match realized deployment.",
                    adjustedLens:
                      "Realized deployment lags announced multi-year commitments.",
                  },
                  executiveSummary:
                    "Private deployment reached $11B in Cohort A against $67B in Cohort B, while multi-year pledges span $200B to $500B. Specialist concentration remains skewed across cohorts.",
                  dimensionStrip: [
                    {
                      sceneId: "scene-gap",
                      dimension: "Capital Gap",
                      badgeLabel: "6.1x span",
                      tone: "contrast",
                      summary: "Realized vs. pledged capital",
                    },
                    {
                      sceneId: "scene-waffle",
                      dimension: "Cohort Share",
                      badgeLabel: "34% share",
                      tone: "primary",
                      summary: "Specialist distribution per 100",
                    },
                  ],
                },
                scenes: [
                  {
                    id: "scene-gap",
                    dimension: "Capital Gap",
                    title: "Realized deployment versus multi-year pledges",
                    summary:
                      "Comparing observed flows against headline pledges.",
                    dimensionIds: ["capital"],
                    claimIds: ["c1"],
                    beats: [
                      {
                        id: "beat-gap-1",
                        lead: "Observed private deployment shows a 6.1x gap.",
                        body: "Cohort A deployed $11B against $67B in Cohort B during 2025, establishing a wide realized baseline before multi-year pledges materialize.",
                        focusIds: ["pair-realized"],
                        claimIds: ["c1"],
                      },
                    ],
                    visual: {
                      kind: "gap_bridge",
                      title: "Realized flows vs. multi-year pledges",
                      subtitle: "Single-unit USD billions scale",
                      unit: "USD billions",
                      domainMax: 540,
                      footnote:
                        "Solid markers show realized flows; hollow markers show pledges.",
                      pairs: [
                        {
                          id: "pair-realized",
                          label: "Annual private deployment",
                          category: "realized",
                          leftLabel: "Cohort A",
                          leftValue: 11,
                          leftDisplay: "$11B",
                          rightLabel: "Cohort B",
                          rightValue: 67,
                          rightDisplay: "$67B",
                          deltaLabel: "6.1x gap",
                          figureKind: "measurement",
                          sourceUrl: "https://example.org/capital-2025",
                        },
                        {
                          id: "pair-pledged",
                          label: "Multi-year infrastructure pledges",
                          category: "pledged",
                          leftLabel: "Cohort A",
                          leftValue: 200,
                          leftDisplay: "$200B",
                          rightLabel: "Cohort B",
                          rightValue: 500,
                          rightDisplay: "$500B",
                          deltaLabel: "+$300B",
                          figureKind: "projection",
                          sourceUrl: "https://example.org/pledges-2026",
                        },
                      ],
                    },
                  },
                  {
                    id: "scene-waffle",
                    dimension: "Cohort Share",
                    title: "Proportional specialist concentration",
                    summary: "Share of specialists out of 100 across cohorts.",
                    dimensionIds: ["composition"],
                    claimIds: ["c2"],
                    beats: [
                      {
                        id: "beat-waffle-1",
                        lead: "Cohort A accounts for 34 out of every 100 specialists.",
                        body: "Another 12 specialists per 100 are actively transitioning across cohorts, leaving 54 in other sectors.",
                        focusIds: ["view-cohort-a"],
                        claimIds: ["c2"],
                      },
                    ],
                    visual: {
                      kind: "waffle_share",
                      title: "Specialist distribution per 100",
                      subtitle: "Active and transitioning shares",
                      footnote: "Each cell equals 1 percentage point.",
                      views: [
                        {
                          id: "view-cohort-a",
                          title: "Cohort A",
                          subtitle: "Share of specialists in Cohort A",
                          primaryCount: 34,
                          primaryLabel: "Cohort A (34%)",
                          secondaryCount: 12,
                          secondaryLabel: "Transitioning (12%)",
                          remainderLabel: "Other cohorts (54%)",
                          calloutStat: "34%",
                          calloutNote:
                            "One third of specialists sit inside Cohort A.",
                          sourceUrl: "https://example.org/capital-2025",
                        },
                      ],
                      contextMetrics: [
                        {
                          label: "Net retention",
                          value: "89%",
                          tone: "primary",
                          sourceUrl: "https://example.org/capital-2025",
                        },
                      ],
                    },
                  },
                ],
              }),
              inputTokens: 25,
              outputTokens: 35,
              costUsd: 0.003,
            };
          },
        }),
    });

    try {
      const { jobId, job } = await submitAndWait(app.baseUrl, brief);
      expect(job.status).toBe("completed");

      const res = await fetch(`${app.baseUrl}/r/${jobId}`);
      expect(res.status).toBe(200);
      expect(res.headers.get("x-robots-tag")).toBe("noindex, nofollow");
      const html = await res.text();

      expect(html).toContain('data-visual-kind="gap_bridge"');
      expect(html).toContain('data-visual-kind="waffle_share"');
      expect(html).toContain("Scale: USD billions");
      expect(html).toContain("6.1x gap");
      expect(html).toContain('stroke-dasharray="5 4"');
      expect(html).toContain("34%");
      expect(html).toContain("Net retention");
      expect(html).toContain(".pv-waffle-layout");
      expect(html).toContain(".pv-dot-hollow");
      expect(html).toContain("@media print");
      const cellRects =
        html.match(/<rect\s[^>]*width="19"\s+height="19"/g) ?? [];
      expect(cellRects).toHaveLength(100);
    } finally {
      await app.close();
    }
  });
});
