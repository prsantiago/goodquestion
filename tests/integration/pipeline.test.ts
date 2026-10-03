import { describe, it, expect, vi } from "vitest";

import { ResearchPipeline } from "../../src/orchestrator/pipeline.js";
import {
  MockSearchTool,
  MockPageFetcher,
} from "../../src/adapters/search/mock-search.js";
import type { RawSubmission } from "../../src/domain/brief.js";

describe("Research Pipeline Integration (End-to-End Tracer Bullet)", () => {
  const searchTool = new MockSearchTool([
    {
      queryPattern: /investment|capital|venture|data report/i,
      results: [
        {
          title: "Stanford HAI AI Index Report 2024: Capital Flows",
          url: "https://aiindex.stanford.edu/2024/investment",
          snippet:
            "US private AI investment reached $67.2B in 2023, while the European Union recorded $11.0B and China $7.8B.",
          sourceDomain: "aiindex.stanford.edu",
          publishedDate: "2024-04-15",
        },
        {
          title: "Gartner Enterprise AI Forecast 2027",
          url: "https://gartner.com/forecasts/ai-2027",
          snippet:
            "Worldwide AI spending is projected to reach $297B by 2027, with Europe capturing 22% of total enterprise adoption.",
          sourceDomain: "gartner.com",
          publishedDate: "2024-02-10",
        },
      ],
    },
    {
      queryPattern: /talent|migration|academic|peer reviewed/i,
      results: [
        {
          title: "OECD AI Talent and Human Capital Observatory",
          url: "https://oecd.ai/talent-migration-2024",
          snippet:
            "European institutions educated 32% of elite global AI researchers, although 48% migrated to US technology firms.",
          sourceDomain: "oecd.ai",
          publishedDate: "2024-03-01",
        },
      ],
    },
    {
      queryPattern:
        /contrarian|debate|strengths|counterarguments|open weights|mistral/i,
      results: [
        {
          title: "Hugging Face & CNRS Open Weights Benchmark",
          url: "https://huggingface.co/blog/eu-open-weights",
          snippet:
            "European AI labs like Mistral AI lead in open-weight models, rivaling proprietary US frontier architectures with superior efficiency.",
          sourceDomain: "huggingface.co",
          publishedDate: "2024-05-12",
        },
      ],
    },
    {
      queryPattern: /benchmark|cost comparison|client/i,
      results: [
        {
          title: "European AI Startup Benchmark Report",
          url: "https://stateofeuropeantech.com/2024",
          snippet:
            "European early-stage AI funding rounds averaged $3.5M in 2023, showing resilience despite macroeconomic headwinds.",
          sourceDomain: "stateofeuropeantech.com",
          publishedDate: "2024-01-20",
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
          title: "Stanford HAI AI Index Report 2024",
          content:
            "Measured empirical figures: US private AI investment reached $67.2B in 2023. European Union invested $11.0B.",
          fetchedAt: new Date(),
          httpStatus: 200,
        },
      ],
      [
        "https://gartner.com/forecasts/ai-2027",
        {
          url: "https://gartner.com/forecasts/ai-2027",
          title: "Gartner Enterprise AI Forecast 2027",
          content:
            "Projection analysis: Global spending projected to reach $297B by 2027.",
          fetchedAt: new Date(),
          httpStatus: 200,
        },
      ],
      [
        "https://oecd.ai/talent-migration-2024",
        {
          url: "https://oecd.ai/talent-migration-2024",
          title: "OECD AI Talent",
          content: "Europe educates 32% of top-tier AI researchers worldwide.",
          fetchedAt: new Date(),
          httpStatus: 200,
        },
      ],
      [
        "https://huggingface.co/blog/eu-open-weights",
        {
          url: "https://huggingface.co/blog/eu-open-weights",
          title: "Open Weights Benchmark",
          content:
            "Open-weight foundation models produced in Europe demonstrate frontier performance.",
          fetchedAt: new Date(),
          httpStatus: 200,
        },
      ],
      [
        "https://stateofeuropeantech.com/2024",
        {
          url: "https://stateofeuropeantech.com/2024",
          title: "State of European Tech",
          content:
            "Early stage startups show strong retention and growing unit economics.",
          fetchedAt: new Date(),
          httpStatus: 200,
        },
      ],
    ]),
  );

  const pipeline = new ResearchPipeline({
    searchTool,
    pageFetcher,
  });

  it("runs end-to-end pipeline: Brief -> Plan -> Search -> EvidenceBase -> Simple HTML Report", async () => {
    const rawSubmission: RawSubmission = {
      rawText: `¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?

Queremos presentar este análisis al consejo asesor de innovación para orientar nuestra estrategia de inversión y alianzas tecnológicas.
Audiencia: Consejo Asesor de Innovación y Directores de Estrategia.
Ámbito geográfico: Unión Europea, Estados Unidos y China.
Periodo: 2021 a 2024.

Datos propios de nuestra cartera de inversiones piloto en IA en Europa:
Año,Fondo,InversionEur,Participadas
2022,Fondo_Semilla,1200000,4
2023,Fondo_Crecimiento,4500000,3
2024,Fondo_DeepTech,8000000,2

¿Está justificado el pesimismo general sobre la posición europea o existen nichos competitivos relevantes?`,
    };

    const result = await pipeline.run(rawSubmission);

    // 1. Brief Verification
    expect(result.brief.primaryQuestion).toBe(
      "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
    );
    expect(result.brief.targetAudience).toContain(
      "Consejo Asesor de Innovación",
    );
    expect(result.brief.geographicScope).toContain("Unión Europea");
    expect(result.brief.clientEvidence).toHaveLength(1);
    expect(result.brief.clientEvidence[0].format).toBe("csv");
    expect(result.brief.clientEvidence[0].parsedRows).toHaveLength(3);

    // 2. Plan Verification
    expect(result.plan.premiseAnalysis.isQuestionable).toBe(true);
    expect(result.plan.premiseAnalysis.counterHypothesis).toBeDefined();
    expect(result.plan.dimensions.length).toBeGreaterThanOrEqual(3);
    expect(
      result.plan.searchDirectives.some((d) => d.intent === "contrarian_view"),
    ).toBe(true);
    expect(
      result.plan.searchDirectives.some(
        (d) => d.intent === "client_data_verification",
      ),
    ).toBe(true);

    // 3. EvidenceBase Verification
    expect(result.evidence.sources.length).toBeGreaterThanOrEqual(3);
    expect(result.evidence.figures.length).toBeGreaterThanOrEqual(2);

    // Projections vs measurements verified
    const projectionFig = result.evidence.figures.find(
      (f) => f.isProjection === true,
    );
    const measurementFig = result.evidence.figures.find(
      (f) => f.isProjection === false,
    );
    expect(projectionFig).toBeDefined();
    expect(measurementFig).toBeDefined();

    // Disagreement captured
    expect(result.evidence.disagreements.length).toBeGreaterThanOrEqual(1);

    // Client evidence preserved
    const clientClaim = result.evidence.claims.find((c) => c.isClientProvided);
    expect(clientClaim).toBeDefined();
    expect(
      result.evidence.clientEvidenceEvaluation.confirmedPoints.length,
    ).toBeGreaterThan(0);

    // Premise verdict nuanced
    expect(result.evidence.coverageSummary.premiseVerdict).toBe("nuanced");

    // 4. HTML Report Verification
    expect(result.htmlReport).toContain("<!DOCTYPE html>");
    expect(result.htmlReport).toContain(
      "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
    );
    expect(result.htmlReport).toContain(
      '<a href="https://aiindex.stanford.edu/2024/investment"',
    );
    expect(result.htmlReport).toContain(
      '<a href="https://gartner.com/forecasts/ai-2027"',
    );
    expect(result.htmlReport).toContain("Proyección");
    expect(result.htmlReport).toContain("Medición");
    expect(result.htmlReport).toContain("Evidencia del Cliente");

    // 5. Ticket 02 Storyboard Verification
    expect(result.storyboard).toBeDefined();
    expect(result.storyboard.scenes.length).toBeGreaterThanOrEqual(4);
    expect(result.storyboard.targetAudience).toContain(
      "Consejo Asesor de Innovación",
    );
    expect(result.storyboard.narrativeArcSummary).toBeDefined();

    // Scene progression
    const sceneTypes = result.storyboard.scenes.map((s) => s.sceneType);
    expect(sceneTypes).toContain("hook");
    expect(sceneTypes).toContain("premise_challenge");
    expect(sceneTypes).toContain("data_exploration");
    expect(sceneTypes).toContain("disagreement");
    expect(sceneTypes).toContain("verdict");

    // Zero hallucination check on pipeline result
    const evidenceFigIds = new Set(result.evidence.figures.map((f) => f.id));
    for (const scene of result.storyboard.scenes) {
      for (const figId of scene.boundFigureIds) {
        expect(evidenceFigIds.has(figId)).toBe(true);
      }
    }

    // Nuance flags preserved
    expect(
      result.storyboard.scenes.some((s) => s.nuanceFlags.containsProjections),
    ).toBe(true);
    expect(
      result.storyboard.scenes.some((s) => s.nuanceFlags.containsDisagreement),
    ).toBe(true);

    // 6. Ticket 02 Narrative HTML Report Verification
    expect(result.narrativeHtml).toBeDefined();
    expect(result.narrativeHtml).toContain("<!DOCTYPE html>");
    expect(result.narrativeHtml).toContain(
      "Informe Narrativo &amp; Storyboard",
    );
    expect(result.narrativeHtml).toContain("Escena 1");
    expect(result.narrativeHtml).toContain("Gancho Narrativo");
    expect(result.narrativeHtml).toContain("Proyección");
    expect(result.narrativeHtml).toContain("En debate");
    expect(result.narrativeHtml).toContain(
      'href="https://aiindex.stanford.edu/2024/investment"',
    );
    expect(result.narrativeHtml).toContain(
      'href="https://gartner.com/forecasts/ai-2027"',
    );

    // 7. Ticket 03 Scrollytelling BuiltStoryArtifact Verification
    expect(result.artifact).toBeDefined();
    expect(result.artifact.storyId).toBeDefined();
    expect(result.artifact.title).toBe(result.storyboard.title);
    expect(result.artifact.stats.sceneCount).toBe(
      result.storyboard.scenes.length,
    );
    expect(result.artifact.stats.citationCount).toBeGreaterThanOrEqual(3);

    // Scrollytelling DOM hierarchy
    expect(result.artifact.html).toContain('class="story-scene"');
    expect(result.artifact.html).toContain('class="scrolly-container"');
    expect(result.artifact.html).toContain('class="sticky-visual-container"');
    expect(result.artifact.html).toContain('class="visual-canvas"');
    expect(result.artifact.html).toContain(
      'class="scrolling-narrative-container"',
    );
    expect(result.artifact.html).toContain('class="narrative-step"');
    expect(result.artifact.html).toContain("data-step=");
    expect(result.artifact.html).toContain("data-action=");

    // Reactive visual components rendered
    expect(result.artifact.html).toContain("visual-metric-cards");
    expect(result.artifact.html).toContain("visual-comparison-bars");
    expect(result.artifact.html).toContain("visual-timeline");

    // Nuance badges & source links preserved
    expect(result.artifact.html).toContain("badge-projection");
    expect(result.artifact.html).toContain("badge-measurement");
    expect(result.artifact.html).toContain('target="_blank"');
    expect(result.artifact.html).toContain('rel="noopener noreferrer"');

    // Client-side scroll observer script embedded
    expect(result.artifact.html).toContain("IntersectionObserver");
    expect(result.artifact.assets?.jsInline).toContain("IntersectionObserver");
    expect(result.artifact.assets?.cssInline).toContain("position: sticky");

    // 8. Ticket 04 Double Check Verification
    expect(result.doubleCheckReport).toBeDefined();
    expect(result.doubleCheckReport.passed).toBe(true);
    expect(result.doubleCheckReport.score).toBe(100);
    expect(result.reviewHistory.length).toBeGreaterThanOrEqual(1);
    expect(result.reviewHistory[result.reviewHistory.length - 1].passed).toBe(
      true,
    );
  });

  it("runs integrated check with visible defect, repairing and delivering verified final artifact", async () => {
    let callCount = 0;
    const defaultStoryteller = new (
      await import("../../src/agents/storyteller.js")
    ).DefaultStorytellingAgent();

    // Custom storyteller that injects an intentional defect on initial draft
    const flawedStoryteller = {
      async createStoryboard(evidence: any, brief: any) {
        callCount++;
        const sb = await defaultStoryteller.createStoryboard(evidence, brief);
        // Inject defect: unbacked figure in first scene
        return {
          ...sb,
          scenes: sb.scenes.map((s, idx) =>
            idx === 0
              ? {
                  ...s,
                  boundFigureIds: [
                    ...s.boundFigureIds,
                    "unbacked-defect-fig-404",
                  ],
                }
              : s,
          ),
        };
      },
      async reviseStoryboard(
        storyboard: any,
        evidence: any,
        revisions: any,
        brief: any,
      ) {
        return defaultStoryteller.reviseStoryboard(
          storyboard,
          evidence,
          revisions,
          brief,
        );
      },
    };

    const searchSpy = vi.spyOn(searchTool, "search");
    const fetchSpy = vi.spyOn(pageFetcher, "fetchPage");
    searchSpy.mockClear();
    fetchSpy.mockClear();

    const defectPipeline = new ResearchPipeline({
      searchTool,
      pageFetcher,
      storyteller: flawedStoryteller as any,
    });

    const rawSubmission: RawSubmission = {
      rawText:
        "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
    };

    const result = await defectPipeline.run(rawSubmission);

    // Initial review caught the injected defect
    expect(result.reviewHistory.length).toBeGreaterThanOrEqual(2);
    expect(result.reviewHistory[0].passed).toBe(false);
    expect(
      result.reviewHistory[0].revisions.some((r) =>
        r.finding.includes("unbacked-defect-fig-404"),
      ),
    ).toBe(true);

    // Repaired result passed double check
    expect(result.doubleCheckReport.passed).toBe(true);
    expect(result.doubleCheckReport.score).toBe(100);

    // Delivered artifact does not contain the defect
    expect(result.storyboard.scenes[0].boundFigureIds).not.toContain(
      "unbacked-defect-fig-404",
    );
    expect(result.artifact.html).not.toContain("unbacked-defect-fig-404");

    // Rule: Double check never touches search tools or fetchers after initial research
    // Verify search & fetch were only called during the initial research phase, not during double check
    const callsDuringResearch = result.plan.searchDirectives.length;
    expect(searchSpy.mock.calls.length).toBeLessThanOrEqual(
      callsDuringResearch,
    );
  });
});
