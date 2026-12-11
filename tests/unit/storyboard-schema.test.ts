import { describe, it, expect } from "vitest";
import { BuiltStoryArtifactSchema } from "../../src/domain/artifact.js";
import { PremiseVerdictSchema } from "../../src/domain/evidence.js";
import {
  DimensionToneSchema,
  NarrativeBeatSchema,
  StoryBriefSchema,
  StoryboardSchema,
  VisualBlockSchema,
  VisualToneSchema,
} from "../../src/domain/storyboard.js";

describe("Storyboard, VisualBlock & BuiltStoryArtifact domain schemas", () => {
  it("exports shared PremiseVerdictSchema and validates a clean-break Storyboard with magnitude_comparison and tension_split", () => {
    expect(PremiseVerdictSchema.safeParse("nuanced").success).toBe(true);
    expect(PremiseVerdictSchema.safeParse("invalid").success).toBe(false);
    expect(VisualToneSchema.safeParse("primary").success).toBe(true);
    expect(DimensionToneSchema.safeParse("caution").success).toBe(true);

    const validStoryboard = {
      brief: {
        headline:
          "Residential power demand stabilizes as self-consumption grows",
        dek: "Measured grid draw fell below expectations while rooftop solar shifted peak load.",
        premiseVerdict: {
          status: "nuanced",
          statusLabel: "Premise qualified",
          originalPremise:
            "Residential electricity demand rises uniformly every year.",
          adjustedLens:
            "Gross usage is steady, but net grid draw is moderated by distributed solar.",
        },
        executiveSummary:
          "Observed grid consumption averaged 42.5 kWh in 2025, while the submitted household recorded 18 kWh. Forecasters disagree on whether 2026 net demand drops further or holds flat.",
        dimensionStrip: [
          {
            sceneId: "scene-1",
            dimension: "Grid Demand",
            badgeLabel: "2.4x gap",
            tone: "primary",
            summary: "National grid draw vs. client baseline",
          },
          {
            sceneId: "scene-2",
            dimension: "2026 Outlook",
            badgeLabel: "Split forecast",
            tone: "caution",
            summary: "Regulator and operator diverge on trajectory",
          },
        ],
      },
      scenes: [
        {
          id: "scene-1",
          dimension: "Grid Demand",
          title: "Observed grid consumption versus client baseline",
          summary:
            "Comparing verified national measurements against submitted household usage.",
          dimensionIds: ["consumo"],
          claimIds: ["c1", "c2"],
          beats: [
            {
              id: "beat-1-1",
              lead: "National grid draw averaged 42.5 kWh in 2025.",
              body: "Official operator records establish a baseline of 42.5 kWh across residential connections during 2025, setting the benchmark for evaluating individual household load.",
              focusIds: ["national-2025"],
              claimIds: ["c1"],
            },
            {
              id: "beat-1-2",
              lead: "Client-submitted usage sits at less than half the national figure.",
              body: "The household baseline of 18 kWh highlights how on-site generation reduces net grid reliance relative to the broader residential average.",
              focusIds: ["client-2025"],
              claimIds: ["c2"],
            },
          ],
          visual: {
            kind: "magnitude_comparison",
            title: "Residential electricity consumption",
            subtitle: "Measured 2025 baselines and 2026 planned forecast",
            unit: "kWh",
            calloutBadge: "2.4x national vs. client",
            footnote: "Measured values shown solid; projections shown hatched.",
            items: [
              {
                id: "national-2025",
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
                note: "Self-reported household figure",
              },
              {
                id: "forecast-2026",
                label: "Projected national",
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
          id: "scene-2",
          dimension: "2026 Outlook",
          title: "Competing views on 2026 net demand",
          summary:
            "Where the regulator and grid operator diverge on near-term consumption.",
          dimensionIds: ["consumo"],
          claimIds: ["c1"],
          beats: [
            {
              id: "beat-2-1",
              lead: "Forecasters split between gradual decline and flat load.",
              body: "The regulator expects rooftop adoption to pull net demand down to 40.0 kWh, while the system operator models flat residential draw through 2026.",
              focusIds: ["side-a", "side-b"],
              claimIds: ["c1"],
            },
          ],
          visual: {
            kind: "tension_split",
            title: "2026 demand trajectory debate",
            subtitle: "Two institutional readings of residential load",
            axisLabel: "Demand direction",
            synthesisNote:
              "Outcome hinges on the pace of residential solar installations.",
            sideA: {
              id: "side-a",
              stance: "Gradual decline",
              tagline: "Self-consumption trims net grid draw",
              summary:
                "Models a 5.9% reduction to 40.0 kWh as distributed generation expands.",
              anchorFigure: "40.0 kWh",
              supportingPoints: [
                "Accelerating rooftop adoption",
                "Lower midday grid draw",
              ],
              quote: "Projected 2026 residential demand falls to 40.0 kWh.",
              sourceUrl: "https://cnmc.es/proyeccion-2026",
            },
            sideB: {
              id: "side-b",
              stance: "Stable demand",
              tagline: "Electrification offsets solar savings",
              summary:
                "Maintains the 42.5 kWh baseline as heat pumps and EVs add load.",
              anchorFigure: "42.5 kWh",
              supportingPoints: [
                "Growing residential electrification",
                "Evening peak persistence",
              ],
              quote: "Observed 2025 consumption stood at 42.5 kWh.",
              sourceUrl: "https://ree.es/consumo-2025",
            },
          },
        },
      ],
    };

    expect(StoryBriefSchema.safeParse(validStoryboard.brief).success).toBe(
      true,
    );
    expect(
      NarrativeBeatSchema.safeParse(validStoryboard.scenes[0].beats[0]).success,
    ).toBe(true);
    expect(StoryboardSchema.safeParse(validStoryboard).success).toBe(true);
  });

  it("rejects legacy MVP visual kinds and incomplete blocks", () => {
    for (const legacyKind of [
      "metric_grid",
      "bar_comparison",
      "timeline_evolution",
      "disagreement_split",
      "pie_chart",
    ]) {
      expect(
        VisualBlockSchema.safeParse({
          kind: legacyKind,
          title: "Legacy block",
        }).success,
      ).toBe(false);
    }

    expect(
      VisualBlockSchema.safeParse({
        kind: "magnitude_comparison",
        title: "Missing unit",
        subtitle: "Sub",
        unit: "",
        items: [],
      }).success,
    ).toBe(false);
  });

  it("validates domain-agnostic gap_bridge and waffle_share visual blocks", () => {
    const gapBridge = {
      kind: "gap_bridge",
      title: "Committed vs. realized capital",
      subtitle: "Measured allocations alongside multi-year pledges",
      unit: "USD billions",
      domainMax: 540,
      footnote:
        "Solid endpoints indicate measurements; hollow indicate pledges.",
      pairs: [
        {
          id: "pair-1",
          label: "Annual private deployment",
          category: "realized",
          leftLabel: "Benchmark A",
          leftValue: 11,
          leftDisplay: "$11B",
          rightLabel: "Benchmark B",
          rightValue: 67,
          rightDisplay: "$67B",
          deltaLabel: "6.1x gap",
          figureKind: "measurement",
          sourceUrl: "https://ree.es/consumo-2025",
          note: "Observed 2025 totals",
        },
        {
          id: "pair-2",
          label: "Multi-year infrastructure pledges",
          category: "pledged",
          leftLabel: "Benchmark A",
          leftValue: 200,
          leftDisplay: "$200B",
          rightLabel: "Benchmark B",
          rightValue: 500,
          rightDisplay: "$500B",
          deltaLabel: "+$300B",
          figureKind: "projection",
          sourceUrl: "https://cnmc.es/proyeccion-2026",
        },
      ],
    };

    const waffleShare = {
      kind: "waffle_share",
      title: "Workforce composition across cohorts",
      subtitle: "Share of specialists out of 100",
      footnote: "Each square represents 1 percentage point.",
      views: [
        {
          id: "view-primary",
          title: "Primary cohort",
          subtitle: "Share of specialists in primary cohort",
          primaryCount: 38,
          primaryLabel: "Primary cohort (38%)",
          secondaryCount: 14,
          secondaryLabel: "Adjacent mobility (14%)",
          remainderLabel: "Other cohorts (48%)",
          calloutStat: "38%",
          calloutNote:
            "Nearly two in five specialists work in the primary cohort.",
          sourceUrl: "https://ree.es/consumo-2025",
        },
      ],
      contextMetrics: [
        {
          label: "Annual net inflow",
          value: "+4.2%",
          tone: "primary",
          sourceUrl: "https://ree.es/consumo-2025",
        },
      ],
    };

    expect(VisualBlockSchema.safeParse(gapBridge).success).toBe(true);
    expect(VisualBlockSchema.safeParse(waffleShare).success).toBe(true);

    // Rejects non-positive domainMax on gap_bridge
    expect(
      VisualBlockSchema.safeParse({ ...gapBridge, domainMax: 0 }).success,
    ).toBe(false);
    // Rejects out-of-range integer counts on waffle_share
    expect(
      VisualBlockSchema.safeParse({
        ...waffleShare,
        views: [{ ...waffleShare.views[0], primaryCount: 101 }],
      }).success,
    ).toBe(false);
    expect(
      VisualBlockSchema.safeParse({
        ...waffleShare,
        views: [{ ...waffleShare.views[0], primaryCount: -1 }],
      }).success,
    ).toBe(false);
  });

  it("validates domain-agnostic trend_trajectory and comparative_matrix blocks and rejects region-specific legacy fields", () => {
    const validTrend = {
      kind: "trend_trajectory",
      title: "Data-center share of electricity demand",
      subtitle: "Observed through 2024 vs. 2030 projections",
      unit: "% of total electricity",
      yMax: 15,
      splitYear: 2024,
      footnote: "Sources: IEA and national grid operators.",
      series: [
        {
          id: "series-a",
          label: "Region A",
          tone: "primary",
          sourceUrl: "https://example.org/energy-2025",
          points: [
            { year: 2019, value: 2.0, kind: "measurement" },
            { year: 2024, value: 4.0, kind: "measurement" },
            {
              year: 2030,
              value: 12.4,
              low: 11.8,
              high: 13.0,
              kind: "projection",
            },
          ],
        },
        {
          id: "series-b",
          label: "Region B",
          tone: "contrast",
          sourceUrl: "https://example.org/energy-2025",
          points: [
            { year: 2019, value: 1.7, kind: "measurement" },
            { year: 2024, value: 2.2, kind: "measurement" },
            { year: 2030, value: 4.5, low: 4.0, high: 5.0, kind: "projection" },
          ],
        },
      ],
      annotations: [
        {
          id: "ann-2024",
          year: 2024,
          value: 4.0,
          label: "2024 measured",
          detail: "Observed baseline before projected surge.",
        },
      ],
      calloutBox: {
        id: "callout-grid",
        label: "Grid bottleneck",
        value: "1.4 GW shortfall",
        detail: "Permitting delays constrain near-term capacity.",
        sourceUrl: "https://example.org/grid-2025",
      },
    };
    expect(VisualBlockSchema.safeParse(validTrend).success).toBe(true);

    // Rejects prototype region-specific trend series without tone
    expect(
      VisualBlockSchema.safeParse({
        ...validTrend,
        series: [
          {
            id: "series-legacy",
            label: "US",
            region: "us",
            sourceUrl: "https://example.org/energy-2025",
            points: [
              { year: 2024, value: 4.0, kind: "measurement" },
              { year: 2030, value: 12.4, kind: "projection" },
            ],
          },
        ],
      }).success,
    ).toBe(false);

    const validMatrix = {
      kind: "comparative_matrix",
      title: "Regulatory & institutional comparison",
      subtitle: "Qualitative assessment across key policy criteria",
      leftColumn: "Model A",
      rightColumn: "Model B",
      footnote: "Sources: Regulatory filings (2025).",
      rows: [
        {
          id: "row-permitting",
          criterion: "Permitting speed",
          left: {
            status: "advantage",
            tag: "Fast-track approvals",
            detail: "Average 9-month review cycle for new capacity.",
          },
          right: {
            status: "tradeoff",
            tag: "Multi-tier review",
            detail: "Requires regional and federal sign-off.",
          },
          sourceUrl: "https://example.org/policy-2025",
        },
        {
          id: "row-standards",
          criterion: "Interoperability standards",
          left: {
            status: "neutral",
            tag: "Voluntary industry specs",
            detail: "Relies on consortium-led APIs.",
          },
          right: {
            status: "advantage",
            tag: "Harmonized framework",
            detail: "Mandates portable open standards across operators.",
          },
          sourceUrl: "https://example.org/policy-2025",
        },
      ],
    };
    expect(VisualBlockSchema.safeParse(validMatrix).success).toBe(true);

    // Rejects prototype EU/US domain-leaked matrix rows
    expect(
      VisualBlockSchema.safeParse({
        kind: "comparative_matrix",
        title: "Leaky matrix",
        subtitle: "Sub",
        leftColumn: "US",
        rightColumn: "EU",
        rows: [
          {
            id: "r1",
            criterion: "Policy",
            usStatus: "advantage",
            usTag: "Fast",
            usDetail: "Detail",
            euStatus: "tradeoff",
            euTag: "Slow",
            euDetail: "Detail",
            sourceUrl: "https://example.org/policy-2025",
          },
        ],
      }).success,
    ).toBe(false);
  });

  it("validates BuiltStoryArtifactSchema as a pure domain schema", () => {
    const parsed = BuiltStoryArtifactSchema.safeParse({
      storyId: "story-1",
      title: "Visual Story",
      html: "<main>Content</main>",
      stats: {
        sceneCount: 2,
        visualCount: 2,
        citationCount: 4,
        builtAt: new Date("2026-11-14T10:00:00Z"),
      },
    });
    expect(parsed.success).toBe(true);
  });
});
