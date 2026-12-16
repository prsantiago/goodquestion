import type { Submission } from "../domain/brief.js";
import { CLIENT_SOURCE_URL, type EvidenceBase } from "../domain/evidence.js";
import type { Scene, Storyboard } from "../domain/storyboard.js";
import {
  buildClaimIdMap,
  hasClientEvidence,
  normalizeClaimKey,
  resolveSourceUrl,
} from "./source-verification.js";
import {
  detectMixedTrendUnits,
  detectMixedVisualUnits,
  isCompleteTensionSplit,
  isValidWaffleBounds,
  mapVisualBlockUrls,
  sanitizeVisualBlock,
  visualItemIds,
} from "./visual-grounding.js";

export {
  detectMixedTrendUnits,
  detectMixedVisualUnits,
  isCompleteTensionSplit,
  isValidWaffleBounds,
  visualItemIds,
};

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
      .filter((c) => c.supportingSourceUrls.includes(CLIENT_SOURCE_URL))
      .map((c) => c.id),
  );
  return {
    claimIdMap: buildClaimIdMap(evidence.claims),
    validDimensionIds: new Set(evidence.plan.dimensions.map((d) => d.id)),
    validSourceUrls,
    clientClaimIds,
  };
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
    scenes: storyboard.scenes.map((scene) => {
      const normalizedVisual = scene.visual
        ? mapVisualBlockUrls(scene.visual, canonicalizeUrl)
        : undefined;
      const validIds = visualItemIds(normalizedVisual);
      return {
        ...scene,
        claimIds: normalizeClaimIds(scene.claimIds, claimIdMap),
        beats: scene.beats.map((beat) => ({
          ...beat,
          focusIds: beat.focusIds.filter((id) => validIds.has(id)),
          claimIds: normalizeClaimIds(beat.claimIds, claimIdMap),
        })),
        visual: normalizedVisual,
      };
    }),
  };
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
    const validVisualIds = visualItemIds(visual);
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
    const beatFallback = initialSceneClaims.ids[0] ?? sceneFallbackClaimId;
    const beats = scene.beats.map((beat) => {
      const filtered = filterClaimIds(beat.claimIds, beatFallback);
      if (filtered.stripped) claimsStripped = true;
      return {
        ...beat,
        focusIds: beat.focusIds.filter((id) => validVisualIds.has(id)),
        claimIds: filtered.ids,
      };
    });

    const resolvedSceneClaimIds =
      initialSceneClaims.ids.length > 0
        ? initialSceneClaims.ids
        : [
            ...(beats[0]?.claimIds[0]
              ? [beats[0].claimIds[0]]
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
      beats,
      visual,
    };
  });

  const validSceneIds = new Set(scenes.map((s) => s.id));
  const fallbackSceneId = scenes[0]?.id;
  const dimensionStrip = storyboard.brief.dimensionStrip.map((item) =>
    validSceneIds.has(item.sceneId) || !fallbackSceneId
      ? item
      : { ...item, sceneId: fallbackSceneId },
  );

  return {
    storyboard: {
      ...storyboard,
      brief: { ...storyboard.brief, dimensionStrip },
      scenes,
    },
    degradedSceneIds,
  };
}
