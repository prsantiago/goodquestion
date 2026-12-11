import { describe, it, expect } from "vitest";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  DEFAULT_MODELS,
  OpenRouterModel,
} from "../../src/adapters/llm/openrouter.js";
import { ExaResearchTool } from "../../src/adapters/search/exa.js";
import { startTestApp, submitAndWait } from "./helpers.js";

describe("Hydrated Variant C BuiltStoryArtifact at /r/:jobId", () => {
  const brief = [
    "How is residential electricity consumption evolving?",
    "Audience: technical committee",
    "Client: own household usage 18 kWh.",
  ].join("\n");

  it("renders English Variant C SSR + hydration bundle, escapes </script>, renders magnitude_comparison and tension_split, and omits all LLM telemetry", async () => {
    const app = await startTestApp({
      tools: () =>
        new ExaResearchTool({
          apiKey: "test-exa",
          fetchFn: async () =>
            new Response(
              JSON.stringify({
                results: [
                  {
                    url: "https://ree.es/consumo-2025",
                    title: "REE Report 2025",
                    publishedDate: "2025-11-01",
                    highlights: ["Observed consumption in 2025 was 42.5 kWh."],
                  },
                  {
                    url: "https://cnmc.es/proyeccion-2026",
                    title: "CNMC 2026 Projection",
                    publishedDate: "2025-12-01",
                    highlights: [
                      "The 2026 projection estimates 40.0 kWh </script><script>alert(1)</script>.",
                    ],
                  },
                ],
                costDollars: { total: 0.005 },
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
                  coreQuestion:
                    "How is residential electricity consumption evolving?",
                  premiseAnalysis: {
                    statement: "Demand rises every year.",
                    isQuestionable: true,
                    counterHypothesis: "Self-consumption moderates net load.",
                  },
                  dimensions: [
                    {
                      id: "consumo",
                      name: "Residential consumption",
                      description: "Measured draw and 2026 outlook",
                      keyQuestions: ["How does 2025 compare to 2026?"],
                      premisePitfalls: [],
                    },
                  ],
                  searchDirectives: [
                    {
                      id: "s1",
                      dimensionId: "consumo",
                      query: "residential electricity consumption 2025",
                      intent: "official_statistics",
                      rationale: "Official operator data",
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
                inputTokens: 15,
                outputTokens: 15,
                costUsd: 0.001,
              };
            }
            if (options.schemaName === "EvidenceSynthesis") {
              return {
                object: schema.parse({
                  title: "Residential Electricity Consumption",
                  claims: [
                    {
                      id: "c1",
                      dimensionId: "consumo",
                      statement:
                        "Observed national consumption was 42.5 kWh in 2025.",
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
                          metricName: "2025 Consumption",
                          value: 42.5,
                          unit: "kWh",
                          timeframe: "2025",
                          kind: "measurement",
                          sourceUrl: "https://ree.es/consumo-2025",
                          sourceName: "REE",
                        },
                      ],
                      category: "measurement",
                      confidence: "high",
                    },
                    {
                      id: "c2",
                      dimensionId: "consumo",
                      statement: "The client submitted 18 kWh of usage.",
                      supportingSourceUrls: ["client:submission"],
                      citations: [
                        {
                          sourceUrl: "client:submission",
                          quote: "Client: own household usage 18 kWh.",
                        },
                      ],
                      figures: [],
                      category: "client_data",
                      confidence: "moderate",
                    },
                  ],
                  disagreements: [
                    {
                      id: "d1",
                      topic: "2026 demand trajectory",
                      explanation: "CNMC and REE diverge on 2026 load.",
                      claimIds: ["c1"],
                      positionA: {
                        claim: "Decline toward 40.0 kWh.",
                        sourceName: "CNMC",
                        sourceUrl: "https://cnmc.es/proyeccion-2026",
                      },
                      positionB: {
                        claim: "Stability at 42.5 kWh.",
                        sourceName: "REE",
                        sourceUrl: "https://ree.es/consumo-2025",
                      },
                      synthesisNotes: "Depends on rooftop adoption.",
                    },
                  ],
                  answer: [
                    {
                      text: "Observed consumption was 42.5 kWh versus 18 kWh from the client.",
                      claimIds: ["c1", "c2"],
                    },
                  ],
                  clientEvidenceEvaluation: {
                    confirmedPoints: [
                      "18 kWh is consistent with rooftop self-consumption.",
                    ],
                    contextualizedPoints: [
                      "Observed national average stands at 42.5 kWh.",
                    ],
                  },
                  unresolvedGaps: ["Regional breakdown is not yet available."],
                  premiseVerdict: "nuanced",
                  verdictRationale: "Self-consumption moderates net grid draw.",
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
                    "Residential grid demand stabilizes as self-consumption grows",
                  dek: "Measured 2025 consumption averaged 42.5 kWh while client load held at 18 kWh.",
                  premiseVerdict: {
                    status: "nuanced",
                    statusLabel: "Premise qualified",
                    originalPremise: "Demand rises every year.",
                    adjustedLens: "Self-consumption moderates net grid demand.",
                  },
                  executiveSummary:
                    "National residential consumption averaged 42.5 kWh in 2025 compared with 18 kWh in client data. Forecasters split on whether 2026 net demand declines or stays flat.",
                  dimensionStrip: [
                    {
                      sceneId: "scene-magnitude",
                      dimension: "Grid Demand",
                      badgeLabel: "2.4x gap",
                      tone: "primary",
                      summary: "National baseline vs. client household",
                    },
                    {
                      sceneId: "scene-tension",
                      dimension: "2026 Outlook",
                      badgeLabel: "Split forecast",
                      tone: "caution",
                      summary: "Regulator vs. grid operator",
                    },
                    {
                      sceneId: "scene-trend",
                      dimension: "Multi-Year Load",
                      badgeLabel: "2024–2030",
                      tone: "primary",
                      summary: "Observed load vs. projected range",
                    },
                    {
                      sceneId: "scene-matrix",
                      dimension: "Grid Policy",
                      badgeLabel: "2 models",
                      tone: "mixed",
                      summary: "Tariff and permitting tradeoffs",
                    },
                  ],
                },
                scenes: [
                  {
                    id: "scene-magnitude",
                    dimension: "Grid Demand",
                    title: "Observed 2025 draw and 2026 projection",
                    summary:
                      "Comparing verified 2025 baselines with the 2026 regulatory forecast.",
                    dimensionIds: ["consumo"],
                    claimIds: ["c1", "c2"],
                    beats: [
                      {
                        id: "beat-1",
                        lead: "National usage averaged 42.5 kWh in 2025.",
                        body: "Verified operator measurements show an average residential draw of 42.5 kWh in 2025, while the client household logged 18 kWh.",
                        focusIds: ["ree-2025", "client-2025"],
                        claimIds: ["c1", "c2"],
                      },
                    ],
                    visual: {
                      kind: "magnitude_comparison",
                      title: "Residential electricity consumption",
                      subtitle: "Observed 2025 draw and 2026 forecast",
                      unit: "kWh",
                      calloutBadge: "2.4x national vs. client",
                      footnote:
                        "Measured values solid; projections hatched </script>.",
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
                        {
                          id: "cnmc-2026",
                          label: "2026 forecast",
                          group: "planned",
                          value: 40,
                          displayValue: "40.0 kWh",
                          period: "2026",
                          figureKind: "projection",
                          tone: "neutral",
                          sourceUrl: "https://cnmc.es/proyeccion-2026",
                        },
                      ],
                    },
                  },
                  {
                    id: "scene-tension",
                    dimension: "2026 Outlook",
                    title: "Competing institutional forecasts for 2026",
                    summary: "Where CNMC and REE diverge on near-term load.",
                    dimensionIds: ["consumo"],
                    claimIds: ["c1"],
                    beats: [
                      {
                        id: "beat-2",
                        lead: "Forecasts split between gradual decline and flat load.",
                        body: "CNMC expects rooftop solar to pull net draw down to 40.0 kWh, whereas REE projects flat residential demand.",
                        focusIds: ["side-a", "side-b"],
                        claimIds: ["c1"],
                      },
                    ],
                    visual: {
                      kind: "tension_split",
                      title: "2026 demand trajectory",
                      subtitle:
                        "Two institutional readings of residential load",
                      axisLabel: "Demand direction",
                      synthesisNote:
                        "Outcome hinges on rooftop solar deployment pace.",
                      sideA: {
                        id: "side-a",
                        stance: "Gradual decline",
                        tagline: "Self-consumption trims net draw",
                        summary: "Projects 40.0 kWh in 2026.",
                        anchorFigure: "40.0 kWh",
                        supportingPoints: ["Expanding rooftop generation"],
                        quote: "The 2026 projection estimates 40.0 kWh.",
                        sourceUrl: "https://cnmc.es/proyeccion-2026",
                      },
                      sideB: {
                        id: "side-b",
                        stance: "Flat demand",
                        tagline: "Electrification offsets solar",
                        summary: "Holds 42.5 kWh baseline.",
                        anchorFigure: "42.5 kWh",
                        supportingPoints: ["Steady evening peaks"],
                        quote: "Observed consumption in 2025 was 42.5 kWh.",
                        sourceUrl: "https://ree.es/consumo-2025",
                      },
                    },
                  },
                  {
                    id: "scene-trend",
                    dimension: "Multi-Year Load",
                    title: "Observed grid draw and projected range",
                    summary:
                      "Tracking historical residential consumption into 2026 uncertainty bands.",
                    dimensionIds: ["consumo"],
                    claimIds: ["c1"],
                    beats: [
                      {
                        id: "beat-3",
                        lead: "Observed load peaked in 2025 before forecast ranges widen.",
                        body: "Historical grid measurements rose modestly through 2025 while 2026 models incorporate solar adoption uncertainty.",
                        focusIds: ["s-grid", "callout-solar"],
                        claimIds: ["c1"],
                      },
                    ],
                    visual: {
                      kind: "trend_trajectory",
                      title: "Residential demand trajectory",
                      subtitle: "Measured through 2025 vs. 2026 projection",
                      unit: "kWh",
                      yMax: 60,
                      splitYear: 2025,
                      series: [
                        {
                          id: "s-grid",
                          label: "National grid",
                          tone: "primary",
                          sourceUrl: "https://ree.es/consumo-2025",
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
                      calloutBox: {
                        id: "callout-solar",
                        label: "Household benchmark",
                        value: "18 kWh",
                        detail: "Submitted household draw with rooftop solar.",
                        sourceUrl: "client:submission",
                      },
                    },
                  },
                  {
                    id: "scene-matrix",
                    dimension: "Grid Policy",
                    title: "Regulatory model comparison",
                    summary:
                      "Qualitative tradeoffs across grid settlement frameworks.",
                    dimensionIds: ["consumo"],
                    claimIds: ["c1"],
                    beats: [
                      {
                        id: "beat-4",
                        lead: "Settlement frameworks balance speed against oversight.",
                        body: "Automatic net billing lowers friction for residential solar while multi-tier approvals prioritize grid stability.",
                        focusIds: ["row-settlement"],
                        claimIds: ["c1"],
                      },
                    ],
                    visual: {
                      kind: "comparative_matrix",
                      title: "Grid policy framework comparison",
                      subtitle: "Two institutional settlement models",
                      leftColumn: "Automated Net Billing",
                      rightColumn: "Managed Dispatch",
                      rows: [
                        {
                          id: "row-settlement",
                          criterion: "Export settlement",
                          left: {
                            status: "advantage",
                            tag: "Instant credit",
                            detail: "Monthly offset on residential bills.",
                          },
                          right: {
                            status: "tradeoff",
                            tag: "Scheduled review",
                            detail:
                              "Quarterly settlement with grid-fee adjustments.",
                          },
                          sourceUrl: "https://cnmc.es/proyeccion-2026",
                        },
                      ],
                    },
                  },
                ],
              }),
              inputTokens: 30,
              outputTokens: 40,
              costUsd: 0.003,
            };
          },
        }),
    });

    try {
      const { jobId, job } = await submitAndWait(app.baseUrl, brief);
      expect(job.status).toBe("completed");

      const pageRes = await fetch(`${app.baseUrl}/r/${jobId}`);
      expect(pageRes.status).toBe(200);
      expect(pageRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");
      const html = await pageRes.text();

      // Document shell, fonts, hydration & safe </script> escaping
      expect(html).toContain('<html lang="en">');
      expect(html).toContain("Source Serif 4");
      expect(html).toContain("IBM Plex Sans");
      expect(html).toContain('<script src="/assets/client.js" defer></script>');
      expect(html).toContain(
        '<script id="gq-story-data" type="application/json">',
      );
      expect(html).not.toContain("</script><script>alert(1)</script>");

      // Variant C layout invariants
      expect(html).toContain("align-items: stretch");
      expect(html).toContain("position: sticky");
      expect(html).toContain("@media (max-width: 959px)");
      expect(html).toContain("@media print");

      // Executive Brief & scrollytelling scenes
      expect(html).toContain(
        "Residential grid demand stabilizes as self-consumption grows",
      );
      expect(html).toContain("Premise qualified");
      expect(html).toContain('data-visual-kind="magnitude_comparison"');
      expect(html).toContain('data-visual-kind="tension_split"');
      expect(html).toContain('data-visual-kind="trend_trajectory"');
      expect(html).toContain('data-visual-kind="comparative_matrix"');
      expect(html).toContain('stroke-dasharray="4 2"');
      expect(html).toContain('stroke-dasharray="6 4"');
      expect(html).toContain("Automated Net Billing");
      expect(html).toContain("pv-scrub-readout");
      expect(html).toContain("pv-matrix-row");
      expect(html).toContain("Inspect quote");
      expect(html).not.toContain('class="citation"');

      // Client Evidence Comparison + 2-column Sources & Unresolved Gaps ledger
      expect(html).toContain("Client Evidence Comparison");
      expect(html).toContain(
        "18 kWh is consistent with rooftop self-consumption.",
      );
      expect(html).toContain("Sources consulted (2)");
      expect(html).toContain("Unresolved gaps (1)");
      expect(html).toContain("Regional breakdown is not yet available.");
      expect(html).toContain('href="https://ree.es/consumo-2025"');
      expect(html).toContain('href="https://cnmc.es/proyeccion-2026"');

      // Explicitly ZERO LLM execution telemetry in HTML
      expect(html).not.toContain(DEFAULT_MODELS[0]);
      expect(html).not.toContain("costUsd");
      expect(html).not.toContain("inputTokens");
      expect(html).not.toContain("Ejecución");

      // Metrics ARE still retained in saved server JSON
      const persisted = JSON.parse(
        await readFile(join(app.evidenceDir, `${jobId}.json`), "utf8"),
      ) as { metrics?: { models: unknown[]; knownCostUsd: number } };
      expect(persisted.metrics?.models.length).toBeGreaterThan(0);
    } finally {
      await app.close();
    }
  });
});
