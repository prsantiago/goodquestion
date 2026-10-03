import { describe, it, expect } from "vitest";
import { DefaultResearchAgent } from "../../src/agents/researcher.js";
import {
  MockSearchTool,
  MockPageFetcher,
} from "../../src/adapters/search/mock-search.js";
import type { ResearchPlan } from "../../src/domain/plan.js";
import type { ClientEvidenceData } from "../../src/domain/brief.js";

describe("ResearchAgent Seam", () => {
  const plan: ResearchPlan = {
    briefId: "brief-ai-eu-us",
    coreQuestion:
      "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
    premiseAnalysis: {
      statement: "se está quedando atrás",
      isQuestionable: true,
      counterHypothesis:
        "Examinar si la conclusión se sostiene o si existen áreas de liderazgo en modelos abiertos o talento.",
    },
    dimensions: [
      {
        id: "dim-capital",
        name: "Inversión de Capital",
        description: "Venture capital y capital corporativo.",
        keyQuestions: ["¿Cuál es la inversión privada en IA?"],
        premisePitfalls: ["Asumir que el capital total lo explica todo."],
      },
      {
        id: "dim-talent",
        name: "Talento e Investigación",
        description: "Investigadores de primer nivel y publicaciones.",
        keyQuestions: ["¿Dónde se forman los mejores investigadores?"],
        premisePitfalls: [
          "Confundir origen de formación con sede de la empresa.",
        ],
      },
      {
        id: "dim-open-source",
        name: "Ecosistema Open Source y Modelos",
        description: "Pesos abiertos y alternativas industriales.",
        keyQuestions: ["¿Lidera Europa en modelos abiertos?"],
        premisePitfalls: ["Ignorar Mistral y modelos abiertos."],
      },
    ],
    searchDirectives: [
      {
        id: "dir-1",
        dimensionId: "dim-capital",
        query: "AI private investment United States China European Union 2023",
        intent: "official_statistics",
        rationale: "Obtain investment data.",
      },
      {
        id: "dir-2",
        dimensionId: "dim-talent",
        query: "AI top tier researchers migration Europe OECD report",
        intent: "academic_paper",
        rationale: "Understand talent flows.",
      },
      {
        id: "dir-3",
        dimensionId: "dim-open-source",
        query:
          "European open source AI foundation models Mistral HuggingFace adoption",
        intent: "contrarian_view",
        rationale:
          "Test counter-hypothesis of European strength in open models.",
      },
    ],
    plannedAt: new Date(),
  };

  const searchTool = new MockSearchTool([
    {
      queryPattern: /investment|capital/i,
      results: [
        {
          title: "Stanford HAI AI Index 2024",
          url: "https://aiindex.stanford.edu/2024/investment",
          snippet:
            "US private AI investment reached $67.2B in 2023. European Union invested $11.0B, and China $7.8B.",
          sourceDomain: "aiindex.stanford.edu",
          publishedDate: "2024-04-15",
        },
        {
          title: "Gartner AI Spending Projection 2027",
          url: "https://gartner.com/projections/ai-2027",
          snippet:
            "Worldwide AI software spending is projected to reach $297B by 2027, with Europe capturing 22% of enterprise spend.",
          sourceDomain: "gartner.com",
          publishedDate: "2024-02-10",
        },
      ],
    },
    {
      queryPattern: /talent|researchers/i,
      results: [
        {
          title: "OECD AI Talent and Migration Observatory",
          url: "https://oecd.ai/talent-migration-2024",
          snippet:
            "European institutions educated 32% of top-tier AI researchers worldwide, but 48% migrated to US labs.",
          sourceDomain: "oecd.ai",
          publishedDate: "2024-03-01",
        },
      ],
    },
    {
      queryPattern: /open source|mistral|counter-hypothesis|contrarian/i,
      results: [
        {
          title: "Hugging Face Open LLM Leaderboard Study",
          url: "https://huggingface.co/blog/eu-open-weights",
          snippet:
            "European teams, notably Mistral AI (France), produced 4 of the top 10 open-weight models worldwide in 2023-2024.",
          sourceDomain: "huggingface.co",
          publishedDate: "2024-05-12",
        },
      ],
    },
  ]);

  const pageFetcher = new MockPageFetcher(
    new Map([
      [
        "https://aiindex.stanford.edu/2024/investment",
        {
          url: "https://aiindex.stanford.edu/2024/investment",
          title: "Stanford HAI AI Index 2024",
          content:
            "Empirical measurement: US private investment $67.2B in 2023. European Union was $11.0B.",
          fetchedAt: new Date(),
          httpStatus: 200,
        },
      ],
      [
        "https://gartner.com/projections/ai-2027",
        {
          url: "https://gartner.com/projections/ai-2027",
          title: "Gartner AI Spending Projection 2027",
          content:
            "Forecast projection: Global AI spending projected to grow to $297B by 2027.",
          fetchedAt: new Date(),
          httpStatus: 200,
        },
      ],
      [
        "https://oecd.ai/talent-migration-2024",
        {
          url: "https://oecd.ai/talent-migration-2024",
          title: "OECD AI Talent",
          content:
            "Europe educates 32% of elite researchers, though migration to the US remains high.",
          fetchedAt: new Date(),
          httpStatus: 200,
        },
      ],
      [
        "https://huggingface.co/blog/eu-open-weights",
        {
          url: "https://huggingface.co/blog/eu-open-weights",
          title: "Hugging Face Open LLM Study",
          content:
            "Mistral and European contributors produce leading open-weight architectures, rivaling US closed frontier models.",
          fetchedAt: new Date(),
          httpStatus: 200,
        },
      ],
    ]),
  );

  const researcher = new DefaultResearchAgent();

  it("gathers verified figures and source references from search results and pages", async () => {
    const evidence = await researcher.executeResearch(
      plan,
      searchTool,
      pageFetcher,
    );

    expect(evidence.sources.length).toBeGreaterThanOrEqual(3);
    expect(evidence.figures.length).toBeGreaterThanOrEqual(2);

    const investmentFig = evidence.figures.find(
      (f) =>
        f.metricName.includes("Inversión") ||
        f.metricName.includes("investment"),
    );
    expect(investmentFig).toBeDefined();
    expect(investmentFig?.sourceUrl).toContain("stanford.edu");
  });

  it("distinguishes projections from empirical measurements", async () => {
    const evidence = await researcher.executeResearch(
      plan,
      searchTool,
      pageFetcher,
    );

    const projectionFig = evidence.figures.find((f) => f.isProjection === true);
    const measurementFig = evidence.figures.find(
      (f) => f.isProjection === false,
    );

    expect(projectionFig).toBeDefined();
    expect(projectionFig?.sourceUrl).toContain("gartner.com");

    expect(measurementFig).toBeDefined();
    expect(measurementFig?.sourceUrl).toContain("stanford.edu");
  });

  it("flags figures derived from a single source", async () => {
    const evidence = await researcher.executeResearch(
      plan,
      searchTool,
      pageFetcher,
    );

    // Gartner projection figure is only reported by Gartner in our fixtures
    const singleSourceFig = evidence.figures.find((f) =>
      f.sourceUrl.includes("gartner.com"),
    );
    expect(singleSourceFig?.isSingleSource).toBe(true);
  });

  it("identifies disagreements between conflicting perspectives", async () => {
    const evidence = await researcher.executeResearch(
      plan,
      searchTool,
      pageFetcher,
    );

    expect(evidence.disagreements.length).toBeGreaterThanOrEqual(1);
    const disagreement = evidence.disagreements[0];
    expect(disagreement.positionA.claim).toBeDefined();
    expect(disagreement.positionB.claim).toBeDefined();
  });

  it("preserves client evidence and links it with client_data provenance", async () => {
    const clientEvidence: ClientEvidenceData[] = [
      {
        id: "client-ev-1",
        format: "csv",
        rawSnippet: "Region,NuestraInversion\nEuropa,500000",
        parsedHeaders: ["Region", "NuestraInversion"],
        parsedRows: [["Europa", "500000"]],
        description: "Datos propios de inversión interna",
      },
    ];

    const evidence = await researcher.executeResearch(
      plan,
      searchTool,
      pageFetcher,
      clientEvidence,
    );

    const clientClaim = evidence.claims.find(
      (c) => c.isClientProvided === true,
    );
    expect(clientClaim).toBeDefined();
    expect(clientClaim?.category).toBe("client_data");
    expect(
      evidence.clientEvidenceEvaluation.confirmedPoints.length,
    ).toBeGreaterThan(0);
  });

  it("evaluates dimension coverage and provides a nuanced premise verdict", async () => {
    const evidence = await researcher.executeResearch(
      plan,
      searchTool,
      pageFetcher,
    );

    expect(
      evidence.coverageSummary.dimensionsCovered.length,
    ).toBeGreaterThanOrEqual(2);
    expect(["nuanced", "refuted"]).toContain(
      evidence.coverageSummary.premiseVerdict,
    );
    expect(evidence.coverageSummary.verdictRationale.length).toBeGreaterThan(
      20,
    );
  });
});
