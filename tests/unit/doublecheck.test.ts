import { describe, it, expect } from "vitest";
import { DefaultDoubleCheckAgent } from "../../src/agents/doublecheck.js";
import { DefaultStorytellingAgent } from "../../src/agents/storyteller.js";
import { DefaultStoryBuilder } from "../../src/agents/builder.js";
import type {
  EvidenceBase,
  Figure,
  SourceReference,
} from "../../src/domain/evidence.js";
import type {
  Storyboard,
  SceneDefinition,
} from "../../src/domain/storyboard.js";
import type { BuiltStoryArtifact } from "../../src/domain/artifact.js";

describe("DoubleCheckAgent (Review and Repair Loop)", () => {
  const mockEvidence: EvidenceBase = {
    plan: {
      briefId: "brief-1",
      coreQuestion: "¿Por qué la UE se queda atrás en IA?",
      premiseAnalysis: {
        statement: "La UE se queda atrás en IA",
        isQuestionable: true,
        counterHypothesis: "La UE lidera en talento y modelos eficientes",
      },
      dimensions: [
        {
          id: "dim-1",
          name: "Capital",
          description: "Inversión privada",
          keyQuestions: ["¿Cuánto capital?"],
          premisePitfalls: ["Solo mirar capital"],
        },
      ],
      searchDirectives: [],
      plannedAt: new Date(),
    },
    sources: [
      {
        url: "https://stanford.edu/ai-index",
        title: "Stanford AI Index",
        domain: "stanford.edu",
        accessedAt: new Date(),
        isPrimarySource: true,
      },
      {
        url: "https://gartner.com/forecast",
        title: "Gartner Forecast",
        domain: "gartner.com",
        accessedAt: new Date(),
        isPrimarySource: false,
      },
    ],
    claims: [],
    figures: [
      {
        id: "fig-1",
        metricName: "Inversión Privada",
        value: "11.0B",
        unit: "USD",
        isProjection: false,
        isSingleSource: false,
        sourceUrl: "https://stanford.edu/ai-index",
        sourceName: "Stanford AI Index",
      },
      {
        id: "fig-2",
        metricName: "Gasto Proyectado en IA",
        value: "297B",
        unit: "USD",
        isProjection: true,
        isSingleSource: true,
        sourceUrl: "https://gartner.com/forecast",
        sourceName: "Gartner Forecast",
      },
    ],
    disagreements: [],
    clientEvidenceEvaluation: {
      confirmedPoints: [],
      contextualizedPoints: [],
    },
    coverageSummary: {
      dimensionsCovered: ["dim-1"],
      unresolvedGaps: [],
      premiseVerdict: "nuanced",
      verdictRationale: "El rezago es solo financiero, no de talento",
    },
  };

  const storyteller = new DefaultStorytellingAgent();
  const builder = new DefaultStoryBuilder();
  const doubleCheck = new DefaultDoubleCheckAgent();

  it("approves a clean storyboard and built artifact with 100% score", async () => {
    const storyboard = await storyteller.createStoryboard(mockEvidence);
    const artifact = await builder.build(storyboard, mockEvidence);

    const report = await doubleCheck.review(storyboard, artifact, mockEvidence);

    expect(report.passed).toBe(true);
    expect(report.score).toBe(100);
    expect(report.revisions).toHaveLength(0);
    expect(report.summary).toMatch(/aprobad[oa]/i);
  });

  describe("Storytelling fidelity checks", () => {
    it("detects unbacked figures not present in evidence base", async () => {
      const storyboard = await storyteller.createStoryboard(mockEvidence);
      const artifact = await builder.build(storyboard, mockEvidence);

      // Inject unbacked figure ID in scene 1
      const taintedStoryboard: Storyboard = {
        ...storyboard,
        scenes: storyboard.scenes.map((s, idx) =>
          idx === 0
            ? {
                ...s,
                boundFigureIds: [...s.boundFigureIds, "hallucinated-fig-999"],
              }
            : s,
        ),
      };

      const report = await doubleCheck.review(
        taintedStoryboard,
        artifact,
        mockEvidence,
      );

      expect(report.passed).toBe(false);
      expect(report.score).toBeLessThan(100);
      const revision = report.revisions.find(
        (r) => r.issueType === "unbacked_figure",
      );
      expect(revision).toBeDefined();
      expect(revision?.target).toBe("storytelling");
      expect(revision?.finding).toContain("hallucinated-fig-999");
    });

    it("detects missing nuance badge when scene contains projections or single sources", async () => {
      const storyboard = await storyteller.createStoryboard(mockEvidence);
      const artifact = await builder.build(storyboard, mockEvidence);

      // Find scene with projection fig-2 and clear nuance flag
      const taintedStoryboard: Storyboard = {
        ...storyboard,
        scenes: storyboard.scenes.map((s) => {
          if (s.boundFigureIds.includes("fig-2")) {
            return {
              ...s,
              nuanceFlags: {
                ...s.nuanceFlags,
                containsProjections: false,
                containsSingleSource: false,
              },
            };
          }
          return s;
        }),
      };

      const report = await doubleCheck.review(
        taintedStoryboard,
        artifact,
        mockEvidence,
      );

      expect(report.passed).toBe(false);
      const revision = report.revisions.find(
        (r) => r.issueType === "missing_nuance_badge",
      );
      expect(revision).toBeDefined();
      expect(revision?.target).toBe("storytelling");
      expect(revision?.finding).toMatch(/proyecci[oó]n|fuente [uú]nica/i);
    });

    it("detects premise misalignment when evidence nuanced premise but storyboard omits premise challenge", async () => {
      const storyboard = await storyteller.createStoryboard(mockEvidence);
      const artifact = await builder.build(storyboard, mockEvidence);

      // Remove premise_challenge scene
      const taintedStoryboard: Storyboard = {
        ...storyboard,
        scenes: storyboard.scenes.filter(
          (s) => s.sceneType !== "premise_challenge",
        ),
      };

      const report = await doubleCheck.review(
        taintedStoryboard,
        artifact,
        mockEvidence,
      );

      expect(report.passed).toBe(false);
      const revision = report.revisions.find(
        (r) => r.issueType === "tone_or_premise_misalignment",
      );
      expect(revision).toBeDefined();
      expect(revision?.target).toBe("storytelling");
    });
  });

  describe("Design and scroll integrity checks", () => {
    it("detects missing visual canvas in artifact HTML", async () => {
      const storyboard = await storyteller.createStoryboard(mockEvidence);
      const artifact = await builder.build(storyboard, mockEvidence);

      // Remove a visual canvas from HTML
      const sceneIdToCorrupt = storyboard.scenes[0].id;
      const taintedHtml = artifact.html.replace(
        `id="visual-${sceneIdToCorrupt}"`,
        'id="corrupted"',
      );
      const taintedArtifact: BuiltStoryArtifact = {
        ...artifact,
        html: taintedHtml,
      };

      const report = await doubleCheck.review(
        storyboard,
        taintedArtifact,
        mockEvidence,
      );

      expect(report.passed).toBe(false);
      const revision = report.revisions.find(
        (r) => r.issueType === "missing_visual_canvas",
      );
      expect(revision).toBeDefined();
      expect(revision?.target).toBe("design");
      expect(revision?.sceneId).toBe(sceneIdToCorrupt);
    });

    it("detects missing or broken scroll triggers in artifact HTML", async () => {
      const storyboard = await storyteller.createStoryboard(mockEvidence);
      const artifact = await builder.build(storyboard, mockEvidence);

      // Remove data-trigger-ratio and data-step from steps
      const taintedHtml = artifact.html.replace(
        /data-trigger-ratio="[0-9.]+"/g,
        "",
      );
      const taintedArtifact: BuiltStoryArtifact = {
        ...artifact,
        html: taintedHtml,
      };

      const report = await doubleCheck.review(
        storyboard,
        taintedArtifact,
        mockEvidence,
      );

      expect(report.passed).toBe(false);
      const revision = report.revisions.find(
        (r) => r.issueType === "scroll_trigger_mismatch",
      );
      expect(revision).toBeDefined();
      expect(revision?.target).toBe("design");
    });

    it("detects broken or missing citation links in artifact HTML", async () => {
      const storyboard = await storyteller.createStoryboard(mockEvidence);
      const artifact = await builder.build(storyboard, mockEvidence);

      // Replace source citation href with '#' or empty
      const taintedHtml = artifact.html.replace(
        'href="https://stanford.edu/ai-index"',
        'href="#"',
      );
      const taintedArtifact: BuiltStoryArtifact = {
        ...artifact,
        html: taintedHtml,
      };

      const report = await doubleCheck.review(
        storyboard,
        taintedArtifact,
        mockEvidence,
      );

      expect(report.passed).toBe(false);
      const revision = report.revisions.find(
        (r) => r.issueType === "broken_citation_link",
      );
      expect(revision).toBeDefined();
      expect(revision?.target).toBe("design");
    });
  });

  describe("Boundary isolation rule", () => {
    it("never touches SearchTool or PageFetcher (strictly bounded pre-delivery review)", () => {
      // The DoubleCheckAgent does not take searchTool or pageFetcher in its constructor or review methods
      const agentKeys = Object.keys(doubleCheck);
      expect(agentKeys).not.toContain("searchTool");
      expect(agentKeys).not.toContain("pageFetcher");

      // Verify interface signature accepts only (storyboard, artifact, evidence)
      expect(doubleCheck.review.length).toBe(3);
    });
  });

  describe("reviewAndRepair loop", () => {
    it("repairs storytelling flaws (missing nuance badge) and yields clean final artifact", async () => {
      const storyboard = await storyteller.createStoryboard(mockEvidence);
      const artifact = await builder.build(storyboard, mockEvidence);

      // Intentionally taint nuance flag in storyboard
      const flawedStoryboard: Storyboard = {
        ...storyboard,
        scenes: storyboard.scenes.map((s) => {
          if (s.boundFigureIds.includes("fig-2")) {
            return {
              ...s,
              nuanceFlags: {
                ...s.nuanceFlags,
                containsProjections: false,
                containsSingleSource: false,
              },
            };
          }
          return s;
        }),
      };
      // Rebuild artifact with flawed storyboard so HTML also misses badges
      const flawedArtifact = await builder.build(
        flawedStoryboard,
        mockEvidence,
      );

      const result = await doubleCheck.reviewAndRepair(
        flawedStoryboard,
        flawedArtifact,
        mockEvidence,
        storyteller,
        builder,
      );

      expect(result.reviewHistory.length).toBeGreaterThanOrEqual(2);
      expect(result.reviewHistory[0].passed).toBe(false);
      expect(result.reviewHistory[result.reviewHistory.length - 1].passed).toBe(
        true,
      );

      // Check repaired storyboard
      const repairedScene = result.finalStoryboard.scenes.find((s) =>
        s.boundFigureIds.includes("fig-2"),
      );
      expect(repairedScene?.nuanceFlags.containsProjections).toBe(true);
      expect(repairedScene?.nuanceFlags.containsSingleSource).toBe(true);

      // Check repaired artifact contains badges
      expect(result.finalArtifact.html).toContain("badge-projection");
      expect(result.finalArtifact.html).toContain("badge-single-source");
    });

    it("repairs design flaws (broken citation link / missing canvas) and yields clean final artifact", async () => {
      const storyboard = await storyteller.createStoryboard(mockEvidence);
      const validArtifact = await builder.build(storyboard, mockEvidence);

      // Taint HTML with broken citation link and missing canvas
      const flawedHtml = validArtifact.html
        .replace('href="https://stanford.edu/ai-index"', 'href="#"')
        .replace(`id="visual-${storyboard.scenes[0].id}"`, 'id="broken"');

      const flawedArtifact: BuiltStoryArtifact = {
        ...validArtifact,
        html: flawedHtml,
      };

      const result = await doubleCheck.reviewAndRepair(
        storyboard,
        flawedArtifact,
        mockEvidence,
        storyteller,
        builder,
      );

      expect(result.reviewHistory.length).toBeGreaterThanOrEqual(2);
      expect(result.reviewHistory[0].passed).toBe(false);
      expect(result.reviewHistory[result.reviewHistory.length - 1].passed).toBe(
        true,
      );

      // Verified final artifact has valid link and canvas
      expect(result.finalArtifact.html).toContain(
        'href="https://stanford.edu/ai-index"',
      );
      expect(result.finalArtifact.html).toContain(
        `id="visual-${storyboard.scenes[0].id}"`,
      );
    });
  });
});
