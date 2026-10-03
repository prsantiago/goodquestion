import type { BuiltStoryArtifact, StoryBuilder } from "../domain/artifact.js";
import type { EvidenceBase } from "../domain/evidence.js";
import type {
  DoubleCheckAgent,
  DoubleCheckReport,
  DoubleCheckRepairResult,
  RevisionRequest,
} from "../domain/review.js";
import type { Storyboard, StorytellingAgent } from "../domain/storyboard.js";
import { DefaultStorytellingAgent } from "./storyteller.js";

export class DefaultDoubleCheckAgent implements DoubleCheckAgent {
  private maxRepairIterations: number;

  constructor(options?: { maxRepairIterations?: number }) {
    this.maxRepairIterations = options?.maxRepairIterations ?? 3;
  }
  async review(
    storyboard: Storyboard,
    artifact: BuiltStoryArtifact,
    evidence: EvidenceBase,
  ): Promise<DoubleCheckReport> {
    const revisions: RevisionRequest[] = [];
    const validFigureIds = new Set(evidence.figures.map((f) => f.id));
    const figuresMap = new Map(evidence.figures.map((f) => [f.id, f]));

    // 1. Storytelling checks
    for (const scene of storyboard.scenes) {
      // Check 1.1: Unbacked figures
      for (const figId of scene.boundFigureIds) {
        if (!validFigureIds.has(figId)) {
          revisions.push({
            target: "storytelling",
            sceneId: scene.id,
            issueType: "unbacked_figure",
            finding: `La escena "${scene.title}" vincula la cifra no respaldada "${figId}" que no existe en EvidenceBase.`,
            requiredAction: `Eliminar la referencia "${figId}" o sustituirla por una cifra existente en la evidencia.`,
            details: { sceneId: scene.id, figureId: figId },
          });
        }
      }

      // Check 1.2: Missing nuance badges in storyboard
      const boundFigures = scene.boundFigureIds
        .map((id) => figuresMap.get(id))
        .filter((f): f is NonNullable<typeof f> => Boolean(f));

      const hasProjection = boundFigures.some((f) => f.isProjection);
      const hasSingleSource = boundFigures.some((f) => f.isSingleSource);
      const hasClientData = boundFigures.some((f) =>
        f.sourceUrl.startsWith("client:"),
      );

      if (hasProjection && !scene.nuanceFlags.containsProjections) {
        revisions.push({
          target: "storytelling",
          sceneId: scene.id,
          issueType: "missing_nuance_badge",
          finding: `La escena "${scene.title}" contiene cifras de proyección pero nuanceFlags.containsProjections es falso.`,
          requiredAction: `Activar containsProjections en nuanceFlags de la escena.`,
          details: { sceneId: scene.id, nuance: "containsProjections" },
        });
      }

      if (hasSingleSource && !scene.nuanceFlags.containsSingleSource) {
        revisions.push({
          target: "storytelling",
          sceneId: scene.id,
          issueType: "missing_nuance_badge",
          finding: `La escena "${scene.title}" contiene cifras de fuente única pero nuanceFlags.containsSingleSource es falso.`,
          requiredAction: `Activar containsSingleSource en nuanceFlags de la escena.`,
          details: { sceneId: scene.id, nuance: "containsSingleSource" },
        });
      }

      if (hasClientData && !scene.nuanceFlags.containsClientData) {
        revisions.push({
          target: "storytelling",
          sceneId: scene.id,
          issueType: "missing_nuance_badge",
          finding: `La escena "${scene.title}" contiene datos del cliente pero nuanceFlags.containsClientData es falso.`,
          requiredAction: `Activar containsClientData en nuanceFlags de la escena.`,
          details: { sceneId: scene.id, nuance: "containsClientData" },
        });
      }
    }

    // Check 1.3: Premise / Tone alignment
    const premiseVerdict = evidence.coverageSummary.premiseVerdict;
    if (premiseVerdict === "nuanced" || premiseVerdict === "refuted") {
      const hasPremiseChallenge = storyboard.scenes.some(
        (s) => s.sceneType === "premise_challenge",
      );
      if (!hasPremiseChallenge) {
        revisions.push({
          target: "storytelling",
          issueType: "tone_or_premise_misalignment",
          finding: `La evidencia califica la premisa como "${premiseVerdict}", pero el storyboard carece de una escena 'premise_challenge' que la examine críticamente.`,
          requiredAction: `Añadir una escena con sceneType 'premise_challenge' orientada a matizar la premisa original.`,
        });
      }
    }

    // 2. Design and artifact checks
    for (const scene of storyboard.scenes) {
      // Check 2.1: Missing visual canvas
      const expectedCanvasId = `id="visual-${scene.id}"`;
      if (!artifact.html.includes(expectedCanvasId)) {
        revisions.push({
          target: "design",
          sceneId: scene.id,
          issueType: "missing_visual_canvas",
          finding: `El artefacto HTML no contiene el contenedor de lienzo visual esperado "${expectedCanvasId}" para la escena "${scene.id}".`,
          requiredAction: `Reconstruir la escena asegurando la inclusión de <div class="visual-canvas" ${expectedCanvasId}>.`,
          details: { sceneId: scene.id },
        });
      }
    }

    // Check 2.2: Scroll triggers
    if (
      !artifact.html.includes("data-trigger-ratio=") ||
      artifact.html.includes('data-trigger-ratio=""') ||
      !artifact.html.includes("data-step=")
    ) {
      revisions.push({
        target: "design",
        issueType: "scroll_trigger_mismatch",
        finding: `El artefacto HTML contiene pasos narrativos con atributos de activación de scroll faltantes o vacíos (data-trigger-ratio / data-step).`,
        requiredAction: `Garantizar que todos los elementos .narrative-step tengan data-step y data-trigger-ratio numéricos.`,
      });
    }

    // Check 2.3: Citation links
    if (
      artifact.html.includes('href="#"') ||
      artifact.html.includes('href=""') ||
      artifact.html.includes('href="javascript:')
    ) {
      revisions.push({
        target: "design",
        issueType: "broken_citation_link",
        finding: `El artefacto HTML contiene enlaces de citación rotos o vacíos (p. ej., href="#" o href="").`,
        requiredAction: `Asegurar que cada enlace de fuente apunte a una URL verificada de la evidencia.`,
      });
    }

    const passed = revisions.length === 0;
    const score = passed ? 100 : Math.max(0, 100 - revisions.length * 20);
    const summary = passed
      ? "Double check completado con éxito: presentación aprobada sin defectos de fidelidad ni diseño."
      : `Double check detectó ${revisions.length} problema(s) que requieren corrección.`;

    return {
      passed,
      score,
      revisions,
      summary,
      reviewedAt: new Date(),
    };
  }

  async reviewAndRepair(
    storyboard: Storyboard,
    artifact: BuiltStoryArtifact,
    evidence: EvidenceBase,
    storyteller: StorytellingAgent,
    builder: StoryBuilder,
  ): Promise<DoubleCheckRepairResult> {
    let currentStoryboard = storyboard;
    let currentArtifact = artifact;
    const reviewHistory: DoubleCheckReport[] = [];

    for (
      let iteration = 0;
      iteration <= this.maxRepairIterations;
      iteration++
    ) {
      const report = await this.review(
        currentStoryboard,
        currentArtifact,
        evidence,
      );
      reviewHistory.push(report);

      if (report.passed) {
        break;
      }

      if (iteration === this.maxRepairIterations) {
        break;
      }

      const storytellingRevisions = report.revisions.filter(
        (r) => r.target === "storytelling",
      );
      const designRevisions = report.revisions.filter(
        (r) => r.target === "design",
      );

      // 1. Repair storytelling if needed - delegating directly to StorytellingAgent
      if (storytellingRevisions.length > 0) {
        if (typeof storyteller.reviseStoryboard === "function") {
          currentStoryboard = await storyteller.reviseStoryboard(
            currentStoryboard,
            evidence,
            storytellingRevisions,
          );
        } else {
          currentStoryboard =
            await new DefaultStorytellingAgent().reviseStoryboard(
              currentStoryboard,
              evidence,
              storytellingRevisions,
            );
        }
      }

      // 2. Repair design / rebuild artifact
      if (designRevisions.length > 0 || storytellingRevisions.length > 0) {
        if (typeof builder.reviseArtifact === "function") {
          currentArtifact = await builder.reviseArtifact(
            currentStoryboard,
            currentArtifact,
            evidence,
            designRevisions,
          );
        } else {
          currentArtifact = await builder.build(currentStoryboard, evidence);
        }
      }
    }

    return {
      finalStoryboard: currentStoryboard,
      finalArtifact: currentArtifact,
      reviewHistory,
    };
  }
}
