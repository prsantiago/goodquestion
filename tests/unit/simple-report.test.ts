import { describe, it, expect } from "vitest";
import { SimpleReportPresenter } from "../../src/presentation/simple-report.js";
import type { EvidenceBase } from "../../src/domain/evidence.js";

describe("SimpleReportPresenter Seam", () => {
  const presenter = new SimpleReportPresenter();

  const mockEvidence: EvidenceBase = {
    plan: {
      briefId: "brief-01",
      coreQuestion:
        "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
      premiseAnalysis: {
        statement: "se está quedando atrás",
        isQuestionable: true,
        counterHypothesis:
          "Explorar si existen áreas de liderazgo en modelos abiertos.",
      },
      dimensions: [
        {
          id: "dim-capital",
          name: "Inversión de Capital",
          description: "Venture capital y capital corporativo.",
          keyQuestions: ["¿Cuál es la inversión privada en IA?"],
          premisePitfalls: [],
        },
      ],
      searchDirectives: [],
      plannedAt: new Date("2024-05-01"),
    },
    sources: [
      {
        url: "https://aiindex.stanford.edu/2024/investment",
        title: "Stanford HAI AI Index 2024",
        domain: "aiindex.stanford.edu",
        publishedDate: "2024-04-15",
        accessedAt: new Date("2024-05-01"),
        isPrimarySource: true,
      },
      {
        url: "https://gartner.com/projections/ai-2027",
        title: "Gartner AI Forecast 2027",
        domain: "gartner.com",
        publishedDate: "2024-02-10",
        accessedAt: new Date("2024-05-01"),
        isPrimarySource: false,
      },
    ],
    figures: [
      {
        id: "fig-1",
        metricName: "Inversión privada en IA (EE.UU.)",
        value: "$67.2B",
        unit: "USD",
        timeframe: "2023",
        isProjection: false,
        isSingleSource: false,
        sourceUrl: "https://aiindex.stanford.edu/2024/investment",
        sourceName: "aiindex.stanford.edu",
      },
      {
        id: "fig-2",
        metricName: "Gasto global proyectado en software IA",
        value: "$297B",
        unit: "USD",
        timeframe: "2027 (Proyección)",
        isProjection: true,
        isSingleSource: true,
        sourceUrl: "https://gartner.com/projections/ai-2027",
        sourceName: "gartner.com",
      },
    ],
    claims: [
      {
        id: "claim-1",
        dimensionId: "dim-capital",
        statement: "US private AI investment reached $67.2B in 2023.",
        supportingSourceUrls: ["https://aiindex.stanford.edu/2024/investment"],
        figures: [],
        category: "measurement",
        isClientProvided: false,
        confidence: "high",
      },
      {
        id: "claim-client",
        dimensionId: "dim-capital",
        statement: "Datos del cliente aportados: Inversión interna 500k",
        supportingSourceUrls: [],
        figures: [],
        category: "client_data",
        isClientProvided: true,
        confidence: "high",
      },
    ],
    disagreements: [
      {
        id: "dis-1",
        topic: "Inversión de capital vs Ecosistema abierto",
        positionA: {
          claim: "EE.UU. domina la inversión privada.",
          sourceName: "Stanford HAI",
          sourceUrl: "https://aiindex.stanford.edu/2024/investment",
        },
        positionB: {
          claim: "Europa lidera en modelos de pesos abiertos.",
          sourceName: "Hugging Face",
          sourceUrl: "https://huggingface.co/blog/eu-open-weights",
        },
        synthesisNotes:
          "La brecha en capital es real, pero no implica obsolescencia en modelos abiertos.",
      },
    ],
    clientEvidenceEvaluation: {
      confirmedPoints: [
        "Se incorporaron datos internos de inversión del cliente.",
      ],
      contextualizedPoints: ["Se contextualizó frente al mercado general."],
    },
    coverageSummary: {
      dimensionsCovered: ["Inversión de Capital"],
      unresolvedGaps: [],
      premiseVerdict: "nuanced",
      verdictRationale:
        "Existe una gran disparidad de capital privado, pero coexiste con fortalezas en talento y modelos abiertos.",
    },
  };

  it("renders an accessible HTML document with question, verdict, and rationale", () => {
    const html = presenter.render(mockEvidence);

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain(
      "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
    );
    expect(html).toContain("nuanced");
    expect(html).toContain("Existe una gran disparidad de capital privado");
  });

  it("contains active clickable hyperlinks to all source URLs", () => {
    const html = presenter.render(mockEvidence);

    expect(html).toContain(
      '<a href="https://aiindex.stanford.edu/2024/investment"',
    );
    expect(html).toContain('<a href="https://gartner.com/projections/ai-2027"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('target="_blank"');
  });

  it("distinguishes projections from empirical measurements and flags single-source figures", () => {
    const html = presenter.render(mockEvidence);

    expect(html).toContain("Proyección");
    expect(html).toContain("Medición");
    expect(html).toContain("Fuente única");
  });

  it("renders disagreements section and client evidence section", () => {
    const html = presenter.render(mockEvidence);

    expect(html).toContain("Inversión de capital vs Ecosistema abierto");
    expect(html).toContain("EE.UU. domina la inversión privada");
    expect(html).toContain("Europa lidera en modelos de pesos abiertos");
    expect(html).toContain("Evidencia del Cliente");
    expect(html).toContain("Datos del cliente aportados");
  });
});
