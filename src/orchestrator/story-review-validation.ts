import type { Submission } from "../domain/brief.js";
import { CLIENT_SOURCE_URL, type EvidenceBase } from "../domain/evidence.js";
import type { StoryReviewIssue } from "../domain/story-review.js";
import type { Scene, Storyboard, VisualBlock } from "../domain/storyboard.js";
import {
  buildClaimIdMap,
  hasClientEvidence,
  normalizeClaimKey,
  resolveSourceUrl,
} from "./source-verification.js";

export interface DeterministicValidationResult {
  passed: boolean;
  issues: StoryReviewIssue[];
  repairInstructions: string[];
}

function buildValidSourceUrls(
  evidence: EvidenceBase,
  submission?: Submission,
): Set<string> {
  const urls = new Set(evidence.sources.map((s) => s.url));
  if (hasClientEvidence(submission, evidence)) {
    urls.add(CLIENT_SOURCE_URL);
  }
  return urls;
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
  const claimIdMap = buildClaimIdMap(evidence.claims);
  const validSourceUrls = buildValidSourceUrls(evidence, submission);
  const clientClaimIds = new Set(
    evidence.claims
      .filter(
        (c) =>
          c.isClientProvided ||
          c.supportingSourceUrls.includes(CLIENT_SOURCE_URL),
      )
      .map((c) => c.id),
  );

  const issues: StoryReviewIssue[] = [];
  let hasClientInStoryboard = false;
  let hasDisagreementInStoryboard = false;

  for (const scene of storyboard.scenes) {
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

function sanitizeVisualBlock(
  visual: VisualBlock | undefined,
  validSourceUrls: Set<string>,
): { visual: VisualBlock | undefined; degraded: boolean } {
  if (!visual) return { visual: undefined, degraded: false };

  switch (visual.kind) {
    case "metric_grid": {
      const valid = visual.metrics.flatMap((m) => {
        const resolved = resolveSourceUrl(m.sourceUrl, validSourceUrls);
        if (!m.unit.trim() || !resolved) return [];
        return [{ ...m, unit: m.unit.trim(), sourceUrl: resolved }];
      });
      if (valid.length === 0) return { visual: undefined, degraded: true };
      const degraded = valid.length < visual.metrics.length;
      return { visual: { ...visual, metrics: valid }, degraded };
    }
    case "bar_comparison": {
      if (!visual.unit.trim()) return { visual: undefined, degraded: true };
      const valid = visual.items.flatMap((item) => {
        const resolved = resolveSourceUrl(item.sourceUrl, validSourceUrls);
        if (!resolved) return [];
        return [{ ...item, sourceUrl: resolved }];
      });
      if (valid.length === 0) return { visual: undefined, degraded: true };
      const degraded = valid.length < visual.items.length;
      return {
        visual: { ...visual, unit: visual.unit.trim(), items: valid },
        degraded,
      };
    }
    case "timeline_evolution": {
      if (!visual.unit.trim()) return { visual: undefined, degraded: true };
      const valid = visual.points.flatMap((pt) => {
        const resolved = resolveSourceUrl(pt.sourceUrl, validSourceUrls);
        if (!resolved) return [];
        return [{ ...pt, sourceUrl: resolved }];
      });
      if (valid.length === 0) return { visual: undefined, degraded: true };
      const degraded = valid.length < visual.points.length;
      return {
        visual: { ...visual, unit: visual.unit.trim(), points: valid },
        degraded,
      };
    }
    case "disagreement_split": {
      const a = visual.positionA;
      const b = visual.positionB;
      const urlA = resolveSourceUrl(a.sourceUrl, validSourceUrls);
      const urlB = resolveSourceUrl(b.sourceUrl, validSourceUrls);
      const valid =
        Boolean(visual.topic.trim()) &&
        Boolean(a.stance.trim()) &&
        Boolean(a.summary.trim()) &&
        Boolean(b.stance.trim()) &&
        Boolean(b.summary.trim()) &&
        urlA !== null &&
        urlB !== null;
      if (!valid) return { visual: undefined, degraded: true };
      return {
        visual: {
          ...visual,
          positionA: { ...a, sourceUrl: urlA },
          positionB: { ...b, sourceUrl: urlB },
        },
        degraded: false,
      };
    }
  }
}

export function sanitizeStoryboardSafely(
  storyboard: Storyboard,
  evidence: EvidenceBase,
  submission?: Submission,
): { storyboard: Storyboard; degradedSceneIds: string[] } {
  const claimIdMap = buildClaimIdMap(evidence.claims);
  const validSourceUrls = buildValidSourceUrls(evidence, submission);
  const degradedSceneIds: string[] = [];

  const filterClaimIds = (
    ids: string[],
  ): { ids: string[]; stripped: boolean } => {
    const valid = [
      ...new Set(
        ids
          .map((id) => claimIdMap.get(normalizeClaimKey(id)))
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    return { ids: valid, stripped: valid.length < ids.length };
  };

  const scenes: Scene[] = storyboard.scenes.map((scene) => {
    const { visual, degraded: visualDegraded } = sanitizeVisualBlock(
      scene.visual,
      validSourceUrls,
    );
    const sceneClaims = filterClaimIds(scene.claimIds);
    let claimsStripped = sceneClaims.stripped;
    const paragraphs = scene.paragraphs.map((p) => {
      const filtered = filterClaimIds(p.claimIds);
      if (filtered.stripped) claimsStripped = true;
      return { ...p, claimIds: filtered.ids };
    });
    if (visualDegraded || claimsStripped) {
      degradedSceneIds.push(scene.id);
    }
    return {
      ...scene,
      claimIds: sceneClaims.ids,
      paragraphs,
      visual,
    };
  });

  return {
    storyboard: { ...storyboard, scenes },
    degradedSceneIds,
  };
}
