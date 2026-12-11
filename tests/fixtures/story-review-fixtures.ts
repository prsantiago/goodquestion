import type { Submission } from "../../src/domain/brief.js";
import type { EvidenceBase } from "../../src/domain/evidence.js";
import type { StoryBrief, Storyboard } from "../../src/domain/storyboard.js";

export const reviewBriefText = [
  "How is residential electricity consumption evolving?",
  "Audience: technical committee",
  "Client: own household usage 18 kWh.",
].join("\n");

export const reviewBrief: Submission = {
  id: "sub-review-1",
  rawText: reviewBriefText,
  primaryQuestion: "How is residential electricity consumption evolving?",
  backgroundContext: "",
  targetAudience: "technical committee",
  clientEvidence: [
    { id: "ce-1", format: "key_values", rawSnippet: "Own usage: 18 kWh" },
  ],
  detectedPremises: [],
  createdAt: new Date("2026-11-26T10:00:00Z"),
};

export const reviewPlanPayload = {
  coreQuestion: "How is residential electricity consumption evolving?",
  premiseAnalysis: {
    statement: "Residential electricity demand always rises.",
    isQuestionable: true,
    counterHypothesis: "Self-consumption moderates net grid demand.",
  },
  dimensions: [
    {
      id: "consumo",
      name: "Residential consumption",
      description: "Measured draw and near-term outlook",
      keyQuestions: ["What was observed consumption in 2025?"],
      premisePitfalls: [],
    },
  ],
  searchDirectives: [
    {
      id: "s1",
      dimensionId: "consumo",
      query: "residential electricity consumption 2025",
      intent: "official_statistics" as const,
      rationale: "Official operator statistics",
    },
  ],
};

export const reviewSynthesisPayload = {
  title: "Residential Electricity Consumption",
  claims: [
    {
      id: "c1",
      dimensionId: "consumo",
      statement: "Observed national consumption was 42.5 kWh in 2025.",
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
          kind: "measurement" as const,
          sourceUrl: "https://ree.es/consumo-2025",
          sourceName: "REE",
        },
      ],
      category: "measurement" as const,
      confidence: "high" as const,
    },
    {
      id: "c2",
      dimensionId: "consumo",
      statement: "The client submitted 18 kWh of household usage.",
      supportingSourceUrls: ["client:submission"],
      citations: [
        { sourceUrl: "client:submission", quote: "Own usage: 18 kWh" },
      ],
      figures: [],
      category: "client_data" as const,
      confidence: "moderate" as const,
    },
  ],
  disagreements: [],
  answer: [
    {
      text: "Observed consumption was 42.5 kWh compared with 18 kWh from the client.",
      claimIds: ["c1", "c2"],
    },
  ],
  clientEvidenceEvaluation: {
    confirmedPoints: [],
    contextualizedPoints: ["18 kWh is client-submitted household data."],
  },
  unresolvedGaps: [],
  premiseVerdict: "nuanced" as const,
  verdictRationale: "Self-consumption moderates net grid demand.",
};

export const reviewEvidence: EvidenceBase = {
  title: "Residential Electricity Consumption",
  plan: {
    briefId: "sub-review-1",
    ...reviewPlanPayload,
    plannedAt: new Date("2026-11-26T10:00:00Z"),
  },
  sources: [
    {
      url: "https://ree.es/consumo-2025",
      title: "REE Report 2025",
      domain: "ree.es",
      accessedAt: new Date("2026-11-26T10:01:00Z"),
      isPrimarySource: true,
      highlights: ["Observed consumption in 2025 was 42.5 kWh."],
    },
    {
      url: "https://cnmc.es/proyeccion-2026",
      title: "CNMC 2026 Projection",
      domain: "cnmc.es",
      accessedAt: new Date("2026-11-26T10:01:00Z"),
      isPrimarySource: true,
      highlights: ["The 2026 projection estimates 40.0 kWh."],
    },
  ],
  claims: [
    {
      ...reviewSynthesisPayload.claims[0],
      figures: [
        {
          ...reviewSynthesisPayload.claims[0].figures[0],
          isProjection: false,
          isSingleSource: true,
        },
      ],
      isClientProvided: false,
      isSingleSource: true,
      sourceIndependence: "single_origin",
    },
    {
      ...reviewSynthesisPayload.claims[1],
      isClientProvided: true,
      isSingleSource: true,
      sourceIndependence: "single_origin",
    },
  ],
  figures: [],
  disagreements: [
    {
      id: "d1",
      topic: "2026 demand trajectory",
      explanation: "REE and CNMC disagree on the pace of adjustment.",
      claimIds: ["c1"],
      positionA: {
        claim: "Decline toward 40.0 kWh in 2026.",
        sourceName: "CNMC",
        sourceUrl: "https://cnmc.es/proyeccion-2026",
      },
      positionB: {
        claim: "Stability around 42.5 kWh.",
        sourceName: "REE",
        sourceUrl: "https://ree.es/consumo-2025",
      },
      synthesisNotes: "Depends on rooftop solar adoption.",
    },
  ],
  answer: reviewSynthesisPayload.answer,
  clientEvidence: reviewBrief.clientEvidence,
  clientEvidenceEvaluation: reviewSynthesisPayload.clientEvidenceEvaluation,
  dimensionsCovered: ["consumo"],
  unresolvedGaps: [],
  coverageSummary: {
    premiseVerdict: "nuanced",
    verdictRationale: "Self-consumption moderates net grid demand.",
  },
};

export const baseReviewBrief: StoryBrief = {
  headline: "Self-consumption moderates residential grid demand",
  dek: "National usage averaged 42.5 kWh in 2025 while submitted household load stayed at 18 kWh.",
  premiseVerdict: {
    status: "nuanced",
    statusLabel: "Premise qualified",
    originalPremise: "Residential electricity demand always rises.",
    adjustedLens:
      "Distributed solar trims net grid draw even as electrification expands.",
  },
  executiveSummary:
    "Observed residential demand stood at 42.5 kWh in 2025 compared with 18 kWh in client data. Regulators and grid operators remain split on whether 2026 demand declines or holds steady.",
  dimensionStrip: [
    {
      sceneId: "scene-1",
      dimension: "Grid Demand",
      badgeLabel: "2.4x gap",
      tone: "primary",
      summary: "National average vs. client baseline",
    },
    {
      sceneId: "scene-2",
      dimension: "2026 Outlook",
      badgeLabel: "Split view",
      tone: "caution",
      summary: "Divergent institutional forecasts",
    },
  ],
};

export function makeValidReviewStoryboard(): Storyboard {
  return {
    brief: structuredClone(baseReviewBrief),
    scenes: [
      {
        id: "scene-1",
        dimension: "Grid Demand",
        title: "National baseline versus client consumption",
        summary:
          "Comparing verified 2025 operator data with submitted household usage.",
        dimensionIds: ["consumo"],
        claimIds: ["c1", "c2"],
        beats: [
          {
            id: "beat-1-1",
            lead: "National average demand reached 42.5 kWh in 2025.",
            body: "Operator measurements place national residential consumption at 42.5 kWh, more than double the 18 kWh baseline submitted by the client.",
            focusIds: ["ree-2025", "client-2025"],
            claimIds: ["c1", "c2"],
          },
        ],
        visual: {
          kind: "magnitude_comparison",
          title: "National average vs. client baseline",
          subtitle: "Observed 2025 residential electricity usage",
          unit: "kWh",
          calloutBadge: "2.4x national vs. client",
          footnote: "Measured values shown solid.",
          items: [
            {
              id: "ree-2025",
              label: "REE national average",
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
          ],
        },
      },
      {
        id: "scene-2",
        dimension: "2026 Outlook",
        title: "Divergent forecasts for 2026 demand",
        summary:
          "Regulator and operator hold contrasting views on next year's load.",
        dimensionIds: ["consumo"],
        claimIds: ["c1"],
        beats: [
          {
            id: "beat-2-1",
            lead: "Two credible institutions disagree on 2026 direction.",
            body: "CNMC models a decline toward 40.0 kWh as rooftop adoption rises, whereas REE projects stability around 42.5 kWh.",
            focusIds: ["side-a", "side-b"],
            claimIds: ["c1"],
          },
        ],
        visual: {
          kind: "tension_split",
          title: "2026 demand scenarios",
          subtitle: "Regulator vs. system operator outlooks",
          axisLabel: "Demand trajectory",
          synthesisNote: "Outcome depends on rooftop solar deployment speed.",
          sideA: {
            id: "side-a",
            stance: "Gradual decline",
            tagline: "Solar self-consumption trims net demand",
            summary: "Projects residential load dropping to 40.0 kWh in 2026.",
            anchorFigure: "40.0 kWh",
            supportingPoints: ["Faster rooftop solar rollout"],
            quote: "The 2026 projection estimates 40.0 kWh.",
            sourceUrl: "https://cnmc.es/proyeccion-2026",
          },
          sideB: {
            id: "side-b",
            stance: "Flat demand",
            tagline: "Electrification offsets efficiency gains",
            summary:
              "Maintains the 42.5 kWh residential baseline through 2026.",
            anchorFigure: "42.5 kWh",
            supportingPoints: ["Steady baseline consumption"],
            quote: "Observed consumption in 2025 was 42.5 kWh.",
            sourceUrl: "https://ree.es/consumo-2025",
          },
        },
      },
    ],
  };
}
