import { describe, expect, it } from "vitest";
import { DefaultStoryBuilder } from "../../src/agents/builder.js";
import { DefaultDoubleCheckAgent } from "../../src/agents/doublecheck.js";
import { DefaultStorytellingAgent } from "../../src/agents/storyteller.js";
import type { BuiltStoryArtifact } from "../../src/domain/artifact.js";
import type { EvidenceBase, Figure } from "../../src/domain/evidence.js";
import type { Storyboard } from "../../src/domain/storyboard.js";
import { StoryJobRunner } from "../../src/index.js";
import { AsyncStoryRunner } from "../../src/server/runner.js";
import { InMemoryJobStore } from "../../src/adapters/storage/job-store.js";
import { MockEmailTransport } from "../../src/adapters/email/index.js";
import { ResearchPipeline } from "../../src/orchestrator/pipeline.js";
import {
  MockPageFetcher,
  MockSearchTool,
} from "../../src/adapters/search/mock-search.js";

describe("DoubleCheck Multi-Iteration Repair & Seams Alignment", () => {
  const mockEvidence: EvidenceBase = {
    plan: {
      briefId: "brief-test",
      coreQuestion: "¿Por qué la IA europea compite con modelos abiertos?",
      premiseAnalysis: {
        statement: "Europa se queda atrás",
        isQuestionable: true,
        counterHypothesis: "Europa lidera en talento y modelos eficientes",
      },
      dimensions: [
        {
          id: "dim-1",
          name: "Talento",
          description: "",
          keyQuestions: [],
          premisePitfalls: [],
        },
      ],
      searchDirectives: [],
      plannedAt: new Date(),
    },
    sources: [
      {
        url: "https://oecd.ai/talent-2024",
        title: "OECD AI Talent Report",
        domain: "oecd.ai",
        accessedAt: new Date(),
        isPrimarySource: true,
      },
    ],
    claims: [],
    figures: [
      {
        id: "fig-talent-1",
        metricName: "Investigadores de élite formados en Europa",
        value: "32%",
        unit: "%",
        timeframe: "2024",
        kind: "measurement",
        isProjection: false,
        isSingleSource: true,
        sourceUrl: "https://oecd.ai/talent-2024",
        sourceName: "OECD AI",
      },
      {
        id: "fig-proj-1",
        metricName: "Gasto global proyectado",
        value: "$297B",
        unit: "USD",
        timeframe: "2027 (Proyección)",
        kind: "projection",
        isProjection: true,
        isSingleSource: true,
        sourceUrl: "https://oecd.ai/talent-2024",
        sourceName: "OECD AI",
      },
    ],
    disagreements: [],
    clientEvidenceEvaluation: { confirmedPoints: [], contextualizedPoints: [] },
    coverageSummary: {
      dimensionsCovered: ["Talento"],
      unresolvedGaps: [],
      premiseVerdict: "nuanced",
      verdictRationale:
        "Existe liderazgo en talento aunque menor capital de riesgo.",
    },
  };

  it("runs multi-iteration repair loop until clean approval and delegates to StorytellingAgent.reviseStoryboard", async () => {
    const storyteller = new DefaultStorytellingAgent();
    const builder = new DefaultStoryBuilder();
    const doubleCheck = new DefaultDoubleCheckAgent({ maxRepairIterations: 3 });

    const storyboard = await storyteller.createStoryboard(mockEvidence);
    const artifact = await builder.build(storyboard, mockEvidence);

    // Intentionally introduce multiple defects across storytelling:
    // 1. Unbacked figure reference
    // 2. Tainted nuance badge
    const defectiveStoryboard: Storyboard = {
      ...storyboard,
      scenes: storyboard.scenes.map((s, idx) => {
        if (idx === 0) {
          return {
            ...s,
            boundFigureIds: [...s.boundFigureIds, "hallucinated-figure-xyz"],
          };
        }
        if (s.boundFigureIds.includes("fig-proj-1")) {
          return {
            ...s,
            nuanceFlags: {
              ...s.nuanceFlags,
              containsProjections: false,
            },
          };
        }
        return s;
      }),
    };

    const defectiveArtifact = await builder.build(
      defectiveStoryboard,
      mockEvidence,
    );

    // Run reviewAndRepair
    const repairResult = await doubleCheck.reviewAndRepair(
      defectiveStoryboard,
      defectiveArtifact,
      mockEvidence,
      storyteller,
      builder,
    );

    expect(repairResult.reviewHistory.length).toBeGreaterThanOrEqual(2);
    expect(repairResult.reviewHistory[0].passed).toBe(false);
    expect(
      repairResult.reviewHistory[repairResult.reviewHistory.length - 1].passed,
    ).toBe(true);

    // Unbacked figure removed
    const scene1 = repairResult.finalStoryboard.scenes[0];
    expect(scene1.boundFigureIds).not.toContain("hallucinated-figure-xyz");

    // Missing projection badge repaired
    const sceneWithProj = repairResult.finalStoryboard.scenes.find((s) =>
      s.boundFigureIds.includes("fig-proj-1"),
    );
    expect(sceneWithProj?.nuanceFlags.containsProjections).toBe(true);
  });

  it("ensures DefaultStoryBuilder generates a 144-bit base64url unguessable storyId (24 chars)", async () => {
    const storyteller = new DefaultStorytellingAgent();
    const builder = new DefaultStoryBuilder();

    const storyboard = await storyteller.createStoryboard(mockEvidence);
    const artifact = await builder.build(storyboard, mockEvidence);

    expect(artifact.storyId).toBeDefined();
    // 18 bytes base64url = 24 chars matching URL-safe characters
    expect(artifact.storyId.length).toBe(24);
    expect(artifact.storyId).toMatch(/^[A-Za-z0-9_-]{24}$/);
  });

  it("verifies StoryJobRunner alias is exported and functional in server runner and index", async () => {
    expect(StoryJobRunner).toBeDefined();
    expect(StoryJobRunner).toBe(AsyncStoryRunner);

    const store = new InMemoryJobStore();
    const emailTransport = new MockEmailTransport();
    const pipeline = new ResearchPipeline({
      searchTool: new MockSearchTool(),
      pageFetcher: new MockPageFetcher(),
    });

    const runner = new StoryJobRunner({
      store,
      emailTransport,
      pipeline,
      config: {
        port: 3000,
        host: "localhost",
        baseUrl: "http://localhost:3000",
        deliveryEmail: "test@goodquestion.ai",
      },
    });

    const job = await runner.enqueue("¿Pregunta de prueba?");
    expect(job.id).toBeDefined();
    expect(job.id.length).toBe(24);
  });

  it("aligns Figure interface with GLOSSARY explicitly checking kind attribute", () => {
    const measurementFig: Figure = {
      id: "fig-1",
      metricName: "Tasa observada",
      value: 45,
      kind: "measurement",
      isProjection: false,
      isSingleSource: true,
      sourceUrl: "https://source.org",
      sourceName: "Source Org",
    };

    const projectionFig: Figure = {
      id: "fig-2",
      metricName: "Previsión a 2030",
      value: 120,
      kind: "projection",
      isProjection: true,
      isSingleSource: true,
      sourceUrl: "https://source.org",
      sourceName: "Source Org",
    };

    expect(measurementFig.kind).toBe("measurement");
    expect(projectionFig.kind).toBe("projection");
  });
});
