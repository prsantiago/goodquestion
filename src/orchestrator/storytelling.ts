import type { Submission } from "../domain/brief.js";
import { CLIENT_SOURCE_URL, type EvidenceBase } from "../domain/evidence.js";
import type { ModelAdapter } from "../domain/model.js";
import {
  DraftStoryboardSchema,
  type Storyboard,
  type VisualBlock,
} from "../domain/storyboard.js";
import { buildStorytellingPrompt } from "./prompts.js";
import {
  buildClaimIdMap,
  hasClientEvidence,
  normalizeClaimKey,
  resolveSourceUrl,
} from "./source-verification.js";

export class StorytellingGroundingError extends Error {
  constructor(
    message: string,
    readonly issues: string[],
  ) {
    super(message);
    this.name = "StorytellingGroundingError";
  }
}

function rewriteVisualBlockUrls(
  block: VisualBlock,
  rewrite: (url: string) => string,
): void {
  switch (block.kind) {
    case "metric_grid":
      for (const m of block.metrics) m.sourceUrl = rewrite(m.sourceUrl);
      break;
    case "bar_comparison":
      for (const item of block.items) item.sourceUrl = rewrite(item.sourceUrl);
      break;
    case "timeline_evolution":
      for (const p of block.points) p.sourceUrl = rewrite(p.sourceUrl);
      break;
    case "disagreement_split":
      block.positionA.sourceUrl = rewrite(block.positionA.sourceUrl);
      block.positionB.sourceUrl = rewrite(block.positionB.sourceUrl);
      break;
  }
}

export function validateStoryboardGrounding(
  storyboard: Storyboard,
  evidence: EvidenceBase,
  submission?: Submission,
): void {
  const claimIdMap = buildClaimIdMap(evidence.claims);
  const validDimensionIds = new Set(evidence.plan.dimensions.map((d) => d.id));
  const validSourceUrls = new Set(evidence.sources.map((s) => s.url));
  if (hasClientEvidence(submission, evidence)) {
    validSourceUrls.add(CLIENT_SOURCE_URL);
  }

  const errors: string[] = [];
  for (const scene of storyboard.scenes) {
    for (const dimId of scene.dimensionIds) {
      if (!validDimensionIds.has(dimId)) {
        errors.push(
          `Scene ${scene.id} references unknown dimensionId: ${dimId}`,
        );
      }
    }

    const resolvedSceneClaimIds: string[] = [];
    for (const claimId of scene.claimIds) {
      const canonical = claimIdMap.get(normalizeClaimKey(claimId));
      if (!canonical) {
        errors.push(`Scene ${scene.id} references unknown claimId: ${claimId}`);
      } else {
        resolvedSceneClaimIds.push(canonical);
      }
    }
    if (resolvedSceneClaimIds.length === scene.claimIds.length) {
      scene.claimIds = [...new Set(resolvedSceneClaimIds)];
    }

    for (const paragraph of scene.paragraphs) {
      const resolvedIds: string[] = [];
      for (const claimId of paragraph.claimIds) {
        const canonical = claimIdMap.get(normalizeClaimKey(claimId));
        if (!canonical) {
          errors.push(
            `Scene ${scene.id} references unknown claimId: ${claimId}`,
          );
        } else {
          resolvedIds.push(canonical);
        }
      }
      if (resolvedIds.length === paragraph.claimIds.length) {
        paragraph.claimIds = [...new Set(resolvedIds)];
      }
    }

    if (scene.visual) {
      rewriteVisualBlockUrls(scene.visual, (rawUrl) => {
        const resolved = resolveSourceUrl(rawUrl, validSourceUrls);
        if (!resolved) {
          errors.push(
            `Scene ${scene.id} visual references unknown sourceUrl: ${rawUrl}`,
          );
          return rawUrl;
        }
        return resolved;
      });
    }
  }

  if (errors.length > 0) {
    throw new StorytellingGroundingError(
      `Storyboard grounding rejected output: ${errors.join("; ")}`,
      errors,
    );
  }
}

export async function generateStoryboard(
  evidence: EvidenceBase,
  submission: Submission | undefined,
  model: ModelAdapter,
  repairInstructions?: string[],
): Promise<Storyboard> {
  return model.generateStructured(
    buildStorytellingPrompt(evidence, submission, repairInstructions),
    {
      schema: DraftStoryboardSchema,
      schemaName: "Storyboard",
      validate: (draft) =>
        validateStoryboardGrounding(draft, evidence, submission),
    },
  );
}
