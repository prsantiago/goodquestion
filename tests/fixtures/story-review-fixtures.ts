import type { Submission } from "../../src/domain/brief.js";
import type { EvidenceBase } from "../../src/domain/evidence.js";
import type { Storyboard } from "../../src/domain/storyboard.js";

export const reviewBriefText = [
  "¿Cómo evoluciona el consumo eléctrico residencial en España?",
  "Audiencia: comité técnico",
  "Cliente: consumo propio 18 kWh.",
].join("\n");

export const reviewBrief: Submission = {
  id: "sub-review-1",
  rawText: reviewBriefText,
  primaryQuestion: "¿Cómo evoluciona el consumo eléctrico residencial?",
  backgroundContext: "",
  targetAudience: "comité técnico",
  clientEvidence: [
    { id: "ce-1", format: "key_values", rawSnippet: "Consumo propio: 18 kWh" },
  ],
  detectedPremises: [],
  createdAt: new Date("2026-11-26T10:00:00Z"),
};

export const reviewPlanPayload = {
  coreQuestion: "¿Cómo evoluciona el consumo eléctrico residencial?",
  premiseAnalysis: {
    statement: "El consumo sube siempre.",
    isQuestionable: true,
    counterHypothesis: "El autoconsumo modera la demanda.",
  },
  dimensions: [
    {
      id: "consumo",
      name: "Consumo residencial",
      description: "Medición y proyección",
      keyQuestions: ["¿Cuál fue el consumo en 2025?"],
      premisePitfalls: [],
    },
  ],
  searchDirectives: [
    {
      id: "s1",
      dimensionId: "consumo",
      query: "consumo residencial españa 2025",
      intent: "official_statistics" as const,
      rationale: "Datos oficiales",
    },
  ],
};

export const reviewSynthesisPayload = {
  title: "Consumo eléctrico residencial",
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
          metricName: "Consumo 2025",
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
      statement: "El cliente aporta 18 kWh propios.",
      supportingSourceUrls: ["client:submission"],
      citations: [
        { sourceUrl: "client:submission", quote: "Consumo propio: 18 kWh" },
      ],
      figures: [],
      category: "client_data" as const,
      confidence: "moderate" as const,
    },
  ],
  disagreements: [],
  answer: [
    {
      text: "El consumo observado fue 42,5 kWh frente a 18 kWh del cliente.",
      claimIds: ["c1", "c2"],
    },
  ],
  clientEvidenceEvaluation: {
    confirmedPoints: [],
    contextualizedPoints: ["18 kWh es dato propio del cliente."],
  },
  unresolvedGaps: [],
  premiseVerdict: "nuanced" as const,
  verdictRationale: "El autoconsumo modera la demanda.",
};

export const reviewEvidence: EvidenceBase = {
  title: "Consumo eléctrico residencial",
  plan: {
    briefId: "sub-review-1",
    ...reviewPlanPayload,
    plannedAt: new Date("2026-11-26T10:00:00Z"),
  },
  sources: [
    {
      url: "https://ree.es/consumo-2025",
      title: "Informe REE 2025",
      domain: "ree.es",
      accessedAt: new Date("2026-11-26T10:01:00Z"),
      isPrimarySource: true,
      highlights: ["El consumo observado en 2025 fue 42,5 kWh."],
    },
    {
      url: "https://cnmc.es/proyeccion-2026",
      title: "CNMC Proyección 2026",
      domain: "cnmc.es",
      accessedAt: new Date("2026-11-26T10:01:00Z"),
      isPrimarySource: true,
      highlights: ["La proyección para 2026 estima 40,0 kWh."],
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
      topic: "Trayectoria de demanda en 2026",
      explanation: "REE y CNMC discrepan sobre el ritmo de ajuste.",
      claimIds: ["c1"],
      positionA: {
        claim: "Descenso hacia 40,0 kWh en 2026.",
        sourceName: "CNMC",
        sourceUrl: "https://cnmc.es/proyeccion-2026",
      },
      positionB: {
        claim: "Estabilidad en 42,5 kWh.",
        sourceName: "REE",
        sourceUrl: "https://ree.es/consumo-2025",
      },
      synthesisNotes: "Depende del ritmo de autoconsumo.",
    },
  ],
  answer: reviewSynthesisPayload.answer,
  clientEvidence: reviewBrief.clientEvidence,
  clientEvidenceEvaluation: reviewSynthesisPayload.clientEvidenceEvaluation,
  dimensionsCovered: ["consumo"],
  unresolvedGaps: [],
  coverageSummary: {
    premiseVerdict: "nuanced",
    verdictRationale: "El autoconsumo modera la demanda.",
  },
};

export const baseReviewNarrative = {
  title: "Consumo eléctrico residencial",
  thesis: "El autoconsumo modera la demanda.",
  executiveTakeaway: "42,5 kWh frente a 18 kWh del cliente.",
  narrativeArc: "De la medición al contraste con el cliente y desacuerdos.",
  targetAudience: "comité técnico",
};

export function makeValidReviewStoryboard(): Storyboard {
  return {
    narrative: { ...baseReviewNarrative },
    scenes: [
      {
        id: "scene-1",
        title: "Comparativa con cliente",
        dimensionIds: ["consumo"],
        claimIds: ["c1", "c2"],
        paragraphs: [
          {
            text: "La media fue 42,5 kWh frente a 18 kWh del cliente.",
            claimIds: ["c1", "c2"],
          },
        ],
        takeaway: "El cliente consume menos de la mitad.",
        visual: {
          kind: "bar_comparison",
          title: "Media vs cliente",
          unit: "kWh",
          items: [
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
          ],
        },
      },
      {
        id: "scene-2",
        title: "Desacuerdo 2026",
        dimensionIds: ["consumo"],
        claimIds: ["c1"],
        paragraphs: [
          { text: "CNMC y REE discrepan sobre 2026.", claimIds: ["c1"] },
        ],
        takeaway: "Persisten dos escenarios.",
        visual: {
          kind: "disagreement_split",
          title: "Escenarios 2026",
          topic: "Trayectoria de demanda en 2026",
          positionA: {
            stance: "Descenso",
            summary: "Estima 40,0 kWh.",
            sourceUrl: "https://cnmc.es/proyeccion-2026",
          },
          positionB: {
            stance: "Estabilidad",
            summary: "Mantiene 42,5 kWh.",
            sourceUrl: "https://ree.es/consumo-2025",
          },
        },
      },
    ],
  };
}
