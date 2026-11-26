import type { Submission } from "../domain/brief.js";
import { CLIENT_SOURCE_URL, type EvidenceBase } from "../domain/evidence.js";
import type { Scene, Storyboard, VisualBlock } from "../domain/storyboard.js";
import {
  buildClaimIdMap,
  hasClientEvidence,
  normalizeClaimKey,
  resolveSourceUrl,
} from "./source-verification.js";

export interface GroundingContext {
  claimIdMap: Map<string, string>;
  validDimensionIds: Set<string>;
  validSourceUrls: Set<string>;
  clientClaimIds: Set<string>;
}

export function buildGroundingContext(
  evidence: EvidenceBase,
  submission?: Submission,
): GroundingContext {
  const validSourceUrls = new Set(evidence.sources.map((s) => s.url));
  if (hasClientEvidence(submission, evidence)) {
    validSourceUrls.add(CLIENT_SOURCE_URL);
  }
  const clientClaimIds = new Set(
    evidence.claims
      .filter(
        (c) =>
          c.isClientProvided ||
          c.supportingSourceUrls.includes(CLIENT_SOURCE_URL),
      )
      .map((c) => c.id),
  );
  return {
    claimIdMap: buildClaimIdMap(evidence.claims),
    validDimensionIds: new Set(evidence.plan.dimensions.map((d) => d.id)),
    validSourceUrls,
    clientClaimIds,
  };
}

function mapVisualBlockUrls(
  visual: VisualBlock,
  mapUrl: (url: string) => string,
): VisualBlock {
  switch (visual.kind) {
    case "metric_grid":
      return {
        ...visual,
        metrics: visual.metrics.map((m) => ({
          ...m,
          sourceUrl: mapUrl(m.sourceUrl),
        })),
      };
    case "bar_comparison":
      return {
        ...visual,
        items: visual.items.map((item) => ({
          ...item,
          sourceUrl: mapUrl(item.sourceUrl),
        })),
      };
    case "timeline_evolution":
      return {
        ...visual,
        points: visual.points.map((pt) => ({
          ...pt,
          sourceUrl: mapUrl(pt.sourceUrl),
        })),
      };
    case "disagreement_split":
      return {
        ...visual,
        positionA: {
          ...visual.positionA,
          sourceUrl: mapUrl(visual.positionA.sourceUrl),
        },
        positionB: {
          ...visual.positionB,
          sourceUrl: mapUrl(visual.positionB.sourceUrl),
        },
      };
  }
}

function normalizeClaimIds(
  ids: string[],
  claimIdMap: Map<string, string>,
): string[] {
  return [
    ...new Set(ids.map((id) => claimIdMap.get(normalizeClaimKey(id)) ?? id)),
  ];
}

export function normalizeStoryboardGrounding(
  storyboard: Storyboard,
  evidence: EvidenceBase,
  submission?: Submission,
): Storyboard {
  const { claimIdMap, validSourceUrls } = buildGroundingContext(
    evidence,
    submission,
  );
  const canonicalizeUrl = (rawUrl: string): string =>
    resolveSourceUrl(rawUrl, validSourceUrls) ?? rawUrl;

  return {
    ...storyboard,
    scenes: storyboard.scenes.map((scene) => ({
      ...scene,
      claimIds: normalizeClaimIds(scene.claimIds, claimIdMap),
      paragraphs: scene.paragraphs.map((p) => ({
        ...p,
        claimIds: normalizeClaimIds(p.claimIds, claimIdMap),
      })),
      visual: scene.visual
        ? mapVisualBlockUrls(scene.visual, canonicalizeUrl)
        : undefined,
    })),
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
      return {
        visual: { ...visual, metrics: valid },
        degraded: valid.length < visual.metrics.length,
      };
    }
    case "bar_comparison": {
      if (!visual.unit.trim()) return { visual: undefined, degraded: true };
      const valid = visual.items.flatMap((item) => {
        const resolved = resolveSourceUrl(item.sourceUrl, validSourceUrls);
        return resolved ? [{ ...item, sourceUrl: resolved }] : [];
      });
      if (valid.length === 0) return { visual: undefined, degraded: true };
      return {
        visual: { ...visual, unit: visual.unit.trim(), items: valid },
        degraded: valid.length < visual.items.length,
      };
    }
    case "timeline_evolution": {
      if (!visual.unit.trim()) return { visual: undefined, degraded: true };
      const valid = visual.points.flatMap((pt) => {
        const resolved = resolveSourceUrl(pt.sourceUrl, validSourceUrls);
        return resolved ? [{ ...pt, sourceUrl: resolved }] : [];
      });
      if (valid.length === 0) return { visual: undefined, degraded: true };
      return {
        visual: { ...visual, unit: visual.unit.trim(), points: valid },
        degraded: valid.length < visual.points.length,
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
  const { claimIdMap, validDimensionIds, validSourceUrls } =
    buildGroundingContext(evidence, submission);
  const degradedSceneIds: string[] = [];

  const filterClaimIds = (
    ids: string[],
    fallbackClaimId: string | undefined,
  ): { ids: string[]; stripped: boolean } => {
    const valid = [
      ...new Set(
        ids
          .map((id) => claimIdMap.get(normalizeClaimKey(id)))
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    const stripped = ids.some((id) => !claimIdMap.has(normalizeClaimKey(id)));
    if (valid.length === 0 && fallbackClaimId) {
      return { ids: [fallbackClaimId], stripped: true };
    }
    return { ids: valid, stripped };
  };

  const scenes: Scene[] = storyboard.scenes.map((scene) => {
    const { visual, degraded: visualDegraded } = sanitizeVisualBlock(
      scene.visual,
      validSourceUrls,
    );
    const validDimensions = [
      ...new Set(
        scene.dimensionIds.filter((dimId) => validDimensionIds.has(dimId)),
      ),
    ];
    const dimensionsStripped = scene.dimensionIds.some(
      (dimId) => !validDimensionIds.has(dimId),
    );
    const sceneFallbackClaimId =
      evidence.claims.find((c) => validDimensions.includes(c.dimensionId))
        ?.id ?? evidence.claims[0]?.id;

    const initialSceneClaims = filterClaimIds(scene.claimIds, undefined);
    let claimsStripped = initialSceneClaims.stripped;
    const paraFallback = initialSceneClaims.ids[0] ?? sceneFallbackClaimId;
    const paragraphs = scene.paragraphs.map((p) => {
      const filtered = filterClaimIds(p.claimIds, paraFallback);
      if (filtered.stripped) claimsStripped = true;
      return { ...p, claimIds: filtered.ids };
    });

    const resolvedSceneClaimIds =
      initialSceneClaims.ids.length > 0
        ? initialSceneClaims.ids
        : [
            ...(paragraphs[0]?.claimIds[0]
              ? [paragraphs[0].claimIds[0]]
              : sceneFallbackClaimId
                ? [sceneFallbackClaimId]
                : []),
          ];
    if (
      initialSceneClaims.ids.length === 0 &&
      resolvedSceneClaimIds.length > 0
    ) {
      claimsStripped = true;
    }

    if (visualDegraded || claimsStripped || dimensionsStripped) {
      degradedSceneIds.push(scene.id);
    }
    return {
      ...scene,
      dimensionIds: validDimensions,
      claimIds: resolvedSceneClaimIds,
      paragraphs,
      visual,
    };
  });

  return {
    storyboard: { ...storyboard, scenes },
    degradedSceneIds,
  };
}
