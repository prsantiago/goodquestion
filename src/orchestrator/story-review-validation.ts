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
  detectMixedTrendUnits,
  detectMixedVisualUnits,
  isValidWaffleBounds,
  normalizeStoryboardGrounding,
  sanitizeStoryboardSafely,
} from "./storyboard-grounding.js";

export { normalizeStoryboardGrounding, sanitizeStoryboardSafely };

export interface DeterministicValidationResult {
  passed: boolean;
  issues: StoryReviewIssue[];
  repairInstructions: string[];
}

const LEAKED_METADATA_PATTERNS: RegExp[] = [
  /\b(?:isSingleSource|singleSource|sourceIndependence|isClientProvided|figureKind|claimIds?)\s*=/i,
  /\bclient:submission\b/i,
  /\(\s*c\d+\s*(?:,|\))/i,
  /\[\s*c\d+(?:\s*,\s*c\d+)*\s*\]/i,
];

function hasLeakedInternalMetadata(text: string): boolean {
  return LEAKED_METADATA_PATTERNS.some((pattern) => pattern.test(text));
}

function validateVisualBlock(
  sceneId: string,
  visual: VisualBlock | undefined,
  validSourceUrls: Set<string>,
  issues: StoryReviewIssue[],
): { hasClient: boolean; hasTensionSplit: boolean } {
  let hasClient = false;
  let hasTensionSplit = false;
  if (!visual) {
    issues.push({
      sceneId,
      code: "missing_visual_block",
      message: `Scene ${sceneId} has no visual block.`,
    });
    return { hasClient, hasTensionSplit };
  }

  const checkUrl = (rawUrl: string) => {
    const resolved = resolveSourceUrl(rawUrl, validSourceUrls);
    if (!resolved) {
      issues.push({
        sceneId,
        code: "unknown_source_url",
        message: `Visual block ${visual.kind} in ${sceneId} references an unknown sourceUrl: ${rawUrl}.`,
      });
    } else if (resolved === CLIENT_SOURCE_URL) {
      hasClient = true;
    }
  };

  switch (visual.kind) {
    case "magnitude_comparison":
      if (visual.items.length === 0) {
        issues.push({
          sceneId,
          code: "empty_visual_items",
          message: `Visual block magnitude_comparison in ${sceneId} has no items.`,
        });
      }
      if (!visual.unit.trim()) {
        issues.push({
          sceneId,
          code: "missing_unit",
          message: `Visual block magnitude_comparison in ${sceneId} is missing an explicit unit.`,
        });
      } else if (
        detectMixedVisualUnits(
          visual.unit,
          visual.items.map((item) => item.displayValue),
        )
      ) {
        issues.push({
          sceneId,
          code: "mixed_visual_units",
          message: `Visual block magnitude_comparison in ${sceneId} mixes incompatible units on one scale (declared unit: "${visual.unit}").`,
        });
      }
      for (const item of visual.items) {
        checkUrl(item.sourceUrl);
      }
      break;
    case "gap_bridge":
      if (visual.pairs.length === 0) {
        issues.push({
          sceneId,
          code: "empty_visual_items",
          message: `Visual block gap_bridge in ${sceneId} has no pairs.`,
        });
      }
      if (!visual.unit.trim()) {
        issues.push({
          sceneId,
          code: "missing_unit",
          message: `Visual block gap_bridge in ${sceneId} is missing an explicit unit.`,
        });
      } else if (
        detectMixedVisualUnits(
          visual.unit,
          visual.pairs.flatMap((pair) => [pair.leftDisplay, pair.rightDisplay]),
        )
      ) {
        issues.push({
          sceneId,
          code: "mixed_visual_units",
          message: `Visual block gap_bridge in ${sceneId} mixes incompatible units on one scale (declared unit: "${visual.unit}").`,
        });
      }
      for (const pair of visual.pairs) {
        checkUrl(pair.sourceUrl);
      }
      break;
    case "waffle_share":
      if (visual.views.length === 0) {
        issues.push({
          sceneId,
          code: "empty_visual_items",
          message: `Visual block waffle_share in ${sceneId} has no views.`,
        });
      }
      for (const view of visual.views) {
        if (!isValidWaffleBounds(view.primaryCount, view.secondaryCount)) {
          issues.push({
            sceneId,
            code: "invalid_waffle_bounds",
            message: `Visual block waffle_share view "${view.id}" in ${sceneId} has out-of-bounds counts (primaryCount=${view.primaryCount}, secondaryCount=${view.secondaryCount ?? 0}; must be non-negative integers summing to <= 100).`,
          });
        }
        checkUrl(view.sourceUrl);
      }
      for (const metric of visual.contextMetrics ?? []) {
        checkUrl(metric.sourceUrl);
      }
      break;
    case "trend_trajectory":
      if (
        visual.series.length === 0 ||
        visual.series.some((s) => s.points.length === 0)
      ) {
        issues.push({
          sceneId,
          code: "empty_visual_items",
          message: `Visual block trend_trajectory in ${sceneId} has no series or points.`,
        });
      }
      if (!visual.unit.trim()) {
        issues.push({
          sceneId,
          code: "missing_unit",
          message: `Visual block trend_trajectory in ${sceneId} is missing an explicit unit.`,
        });
      } else if (
        detectMixedTrendUnits(
          visual.unit,
          visual.series.map((s) => s.label),
          (visual.annotations ?? []).map((a) => a.label),
        )
      ) {
        issues.push({
          sceneId,
          code: "mixed_visual_units",
          message: `Visual block trend_trajectory in ${sceneId} mixes incompatible units on one scale (declared unit: "${visual.unit}").`,
        });
      }
      for (const series of visual.series) {
        checkUrl(series.sourceUrl);
      }
      if (visual.calloutBox) {
        checkUrl(visual.calloutBox.sourceUrl);
      }
      break;
    case "comparative_matrix":
      if (visual.rows.length === 0) {
        issues.push({
          sceneId,
          code: "empty_visual_items",
          message: `Visual block comparative_matrix in ${sceneId} has no rows.`,
        });
      }
      for (const row of visual.rows) {
        checkUrl(row.sourceUrl);
      }
      break;
    case "tension_split": {
      hasTensionSplit = true;
      const a = visual.sideA;
      const b = visual.sideB;
      const incomplete =
        !visual.axisLabel.trim() ||
        !visual.synthesisNote.trim() ||
        !a.stance.trim() ||
        !a.tagline.trim() ||
        !a.summary.trim() ||
        !a.quote.trim() ||
        !a.sourceUrl.trim() ||
        !b.stance.trim() ||
        !b.tagline.trim() ||
        !b.summary.trim() ||
        !b.quote.trim() ||
        !b.sourceUrl.trim();
      if (incomplete) {
        issues.push({
          sceneId,
          code: "incomplete_tension_split",
          message: `Visual block tension_split in ${sceneId} must populate both sides (stance, tagline, summary, quote, sourceUrl) plus axisLabel and synthesisNote.`,
        });
      }
      checkUrl(a.sourceUrl);
      checkUrl(b.sourceUrl);
      break;
    }
  }

  return { hasClient, hasTensionSplit };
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
  let hasTensionSplitInStoryboard = false;

  const sceneIds = new Set(storyboard.scenes.map((s) => s.id));
  for (const item of storyboard.brief.dimensionStrip) {
    if (!sceneIds.has(item.sceneId)) {
      issues.push({
        code: "invalid_dimension_strip_link",
        message: `Brief dimensionStrip references a nonexistent sceneId: ${item.sceneId}.`,
      });
    }
  }

  const briefTexts = [
    storyboard.brief.headline,
    storyboard.brief.dek,
    storyboard.brief.executiveSummary,
    storyboard.brief.premiseVerdict.statusLabel,
    storyboard.brief.premiseVerdict.adjustedLens,
  ];
  if (briefTexts.some(hasLeakedInternalMetadata)) {
    issues.push({
      code: "leaked_internal_metadata",
      message:
        "StoryBrief prose leaks internal grounding metadata (such as claim IDs, singleSource flags, or client:submission).",
    });
  }

  for (const scene of storyboard.scenes) {
    for (const dimId of scene.dimensionIds) {
      if (!validDimensionIds.has(dimId)) {
        issues.push({
          sceneId: scene.id,
          code: "unknown_dimension_id",
          message: `Scene ${scene.id} references an unknown dimensionId: ${dimId}.`,
        });
      }
    }

    for (const id of scene.claimIds) {
      const canonical = claimIdMap.get(normalizeClaimKey(id));
      if (!canonical) {
        issues.push({
          sceneId: scene.id,
          code: "unknown_claim_id",
          message: `Scene ${scene.id} references an unknown claimId: ${id}.`,
        });
      } else if (clientClaimIds.has(canonical)) {
        hasClientInStoryboard = true;
      }
    }

    const sceneProse = [
      scene.title,
      scene.summary,
      ...scene.beats.flatMap((b) => [b.lead, b.body]),
    ];
    if (sceneProse.some(hasLeakedInternalMetadata)) {
      issues.push({
        sceneId: scene.id,
        code: "leaked_internal_metadata",
        message: `Scene ${scene.id} leaks internal grounding metadata in reader-facing prose.`,
      });
    }

    for (const beat of scene.beats) {
      for (const id of beat.claimIds) {
        const canonical = claimIdMap.get(normalizeClaimKey(id));
        if (!canonical) {
          issues.push({
            sceneId: scene.id,
            code: "unknown_claim_id",
            message: `Beat ${beat.id} in ${scene.id} references an unknown claimId: ${id}.`,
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
    if (visualCheck.hasTensionSplit) hasTensionSplitInStoryboard = true;
  }

  if (hasClientEvidence(submission, evidence) && !hasClientInStoryboard) {
    issues.push({
      code: "missing_client_evidence",
      message:
        "ClientEvidence is present in EvidenceBase but not represented in any Scene.",
    });
  }

  if (evidence.disagreements.length > 0 && !hasTensionSplitInStoryboard) {
    issues.push({
      code: "incomplete_tension_split",
      message:
        "Disagreements exist in EvidenceBase but are not represented in a tension_split visual block.",
    });
  }

  return {
    passed: issues.length === 0,
    issues,
    repairInstructions: [...new Set(issues.map((i) => i.message))],
  };
}
