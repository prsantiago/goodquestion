import type { Submission } from "../domain/brief.js";
import { CLIENT_SOURCE_URL, type EvidenceBase } from "../domain/evidence.js";
import type { StoryReviewIssue } from "../domain/story-review.js";
import type { Storyboard, VisualBlock } from "../domain/storyboard.js";
import {
  hasClientEvidence,
  normalizeClaimKey,
  resolveSourceUrl,
} from "./source-verification.js";
import {
  buildGroundingContext,
  normalizeStoryboardGrounding,
  sanitizeStoryboardSafely,
} from "./storyboard-grounding.js";

export { normalizeStoryboardGrounding, sanitizeStoryboardSafely };

export interface DeterministicValidationResult {
  passed: boolean;
  issues: StoryReviewIssue[];
  repairInstructions: string[];
}

function validateVisualBlock(
  sceneId: string,
  visual: VisualBlock | undefined,
  validSourceUrls: Set<string>,
  issues: StoryReviewIssue[],
): { hasClient: boolean; hasDisagreement: boolean } {
  let hasClient = false;
  let hasDisagreement = false;
  if (!visual) {
    issues.push({
      sceneId,
      code: "missing_visual_block",
      message: `La escena ${sceneId} no tiene bloque visual.`,
    });
    return { hasClient, hasDisagreement };
  }

  const checkUrl = (rawUrl: string) => {
    const resolved = resolveSourceUrl(rawUrl, validSourceUrls);
    if (!resolved) {
      issues.push({
        sceneId,
        code: "unknown_source_url",
        message: `El bloque ${visual.kind} de ${sceneId} referencia una sourceUrl no válida: ${rawUrl}.`,
      });
    } else if (resolved === CLIENT_SOURCE_URL) {
      hasClient = true;
    }
  };

  switch (visual.kind) {
    case "metric_grid":
      if (visual.metrics.length === 0) {
        issues.push({
          sceneId,
          code: "empty_visual_items",
          message: `El bloque metric_grid de ${sceneId} no tiene métricas.`,
        });
      }
      for (const m of visual.metrics) {
        if (!m.unit.trim()) {
          issues.push({
            sceneId,
            code: "missing_unit",
            message: `Una métrica de ${sceneId} ("${m.label}") carece de unidad definida.`,
          });
        }
        checkUrl(m.sourceUrl);
      }
      break;
    case "bar_comparison":
      if (visual.items.length === 0) {
        issues.push({
          sceneId,
          code: "empty_visual_items",
          message: `El bloque bar_comparison de ${sceneId} no tiene elementos.`,
        });
      }
      if (!visual.unit.trim()) {
        issues.push({
          sceneId,
          code: "missing_unit",
          message: `El bloque bar_comparison de ${sceneId} carece de unidad definida.`,
        });
      }
      for (const item of visual.items) {
        if (item.provenance === "client") hasClient = true;
        checkUrl(item.sourceUrl);
      }
      break;
    case "timeline_evolution":
      if (visual.points.length === 0) {
        issues.push({
          sceneId,
          code: "empty_visual_items",
          message: `El bloque timeline_evolution de ${sceneId} no tiene puntos temporales.`,
        });
      }
      if (!visual.unit.trim()) {
        issues.push({
          sceneId,
          code: "missing_unit",
          message: `El bloque timeline_evolution de ${sceneId} carece de unidad definida.`,
        });
      }
      for (const pt of visual.points) {
        checkUrl(pt.sourceUrl);
      }
      break;
    case "disagreement_split": {
      hasDisagreement = true;
      const a = visual.positionA;
      const b = visual.positionB;
      const incomplete =
        !visual.topic.trim() ||
        !a.stance.trim() ||
        !a.summary.trim() ||
        !a.sourceUrl.trim() ||
        !b.stance.trim() ||
        !b.summary.trim() ||
        !b.sourceUrl.trim();
      if (incomplete) {
        issues.push({
          sceneId,
          code: "incomplete_disagreement_split",
          message: `El bloque disagreement_split de ${sceneId} debe tener ambas posiciones completas (postura, resumen y fuente).`,
        });
      }
      checkUrl(a.sourceUrl);
      checkUrl(b.sourceUrl);
      break;
    }
  }

  return { hasClient, hasDisagreement };
}

export function validateStoryboardDeterministically(
  storyboard: Storyboard,
  evidence: EvidenceBase,
  submission?: Submission,
): DeterministicValidationResult {
  const { claimIdMap, validDimensionIds, validSourceUrls, clientClaimIds } =
    buildGroundingContext(evidence, submission);

  const issues: StoryReviewIssue[] = [];
  let hasClientInStoryboard = false;
  let hasDisagreementInStoryboard = false;

  for (const scene of storyboard.scenes) {
    for (const dimId of scene.dimensionIds) {
      if (!validDimensionIds.has(dimId)) {
        issues.push({
          sceneId: scene.id,
          code: "unknown_dimension_id",
          message: `La escena ${scene.id} referencia una dimensionId inexistente: ${dimId}.`,
        });
      }
    }

    for (const id of scene.claimIds) {
      const canonical = claimIdMap.get(normalizeClaimKey(id));
      if (!canonical) {
        issues.push({
          sceneId: scene.id,
          code: "unknown_claim_id",
          message: `La escena ${scene.id} referencia un claimId inexistente: ${id}.`,
        });
      } else if (clientClaimIds.has(canonical)) {
        hasClientInStoryboard = true;
      }
    }

    for (const para of scene.paragraphs) {
      for (const id of para.claimIds) {
        const canonical = claimIdMap.get(normalizeClaimKey(id));
        if (!canonical) {
          issues.push({
            sceneId: scene.id,
            code: "unknown_claim_id",
            message: `Un párrafo de ${scene.id} referencia un claimId inexistente: ${id}.`,
          });
        } else if (clientClaimIds.has(canonical)) {
          hasClientInStoryboard = true;
        }
      }
    }

    const visualCheck = validateVisualBlock(
      scene.id,
      scene.visual,
      validSourceUrls,
      issues,
    );
    if (visualCheck.hasClient) hasClientInStoryboard = true;
    if (visualCheck.hasDisagreement) hasDisagreementInStoryboard = true;
  }

  if (hasClientEvidence(submission, evidence) && !hasClientInStoryboard) {
    issues.push({
      code: "missing_client_evidence",
      message:
        "La Evidencia del Cliente está presente en la Evidencia pero no aparece representada en ninguna Escena.",
    });
  }

  if (evidence.disagreements.length > 0 && !hasDisagreementInStoryboard) {
    issues.push({
      code: "missing_disagreement",
      message:
        "Existen Desacuerdos en la Evidencia que no están representados en un bloque disagreement_split.",
    });
  }

  return {
    passed: issues.length === 0,
    issues,
    repairInstructions: [...new Set(issues.map((i) => i.message))],
  };
}
