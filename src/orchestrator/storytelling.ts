import type { Submission } from "../domain/brief.js";
import { CLIENT_SOURCE_URL, type EvidenceBase } from "../domain/evidence.js";
import type { ModelAdapter } from "../domain/model.js";
import {
  StoryboardSchema,
  type Storyboard,
  type VisualBlock,
} from "../domain/storyboard.js";
import { buildStorytellingPrompt } from "./prompts.js";
import { resolveSourceUrl } from "./source-verification.js";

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
  const normalizeClaimKey = (id: string) =>
    id
      .trim()
      .replace(/^\[|\]$/g, "")
      .toLowerCase();
  const claimIdMap = new Map<string, string>();
  for (const c of evidence.claims) {
    claimIdMap.set(normalizeClaimKey(c.id), c.id);
    for (const f of c.figures) {
      if (!claimIdMap.has(normalizeClaimKey(f.id))) {
        claimIdMap.set(normalizeClaimKey(f.id), c.id);
      }
    }
  }
  const validSourceUrls = new Set(evidence.sources.map((s) => s.url));
  const hasClientEvidence =
    (submission?.clientEvidence.length ?? 0) > 0 ||
    evidence.claims.some(
      (c) =>
        c.isClientProvided ||
        c.supportingSourceUrls.includes(CLIENT_SOURCE_URL),
    );
  if (hasClientEvidence) {
    validSourceUrls.add(CLIENT_SOURCE_URL);
  }

  const errors: string[] = [];
  for (const scene of storyboard.scenes) {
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

    const sceneClaimIds = new Set(scene.paragraphs.flatMap((p) => p.claimIds));
    const fallbackSceneUrl =
      evidence.claims
        .find((c) => sceneClaimIds.has(c.id))
        ?.supportingSourceUrls.find((u) => validSourceUrls.has(u)) ??
      evidence.sources[0]?.url;

    rewriteVisualBlockUrls(scene.visualBlock, (rawUrl) => {
      if (
        !hasClientEvidence &&
        rawUrl.trim() === CLIENT_SOURCE_URL &&
        fallbackSceneUrl
      ) {
        return fallbackSceneUrl;
      }
      const resolved = resolveSourceUrl(rawUrl, validSourceUrls);
      if (!resolved) {
        errors.push(
          `Scene ${scene.id} VisualBlock references unknown sourceUrl: ${rawUrl}`,
        );
        return rawUrl;
      }
      return resolved;
    });
  }

  if (errors.length > 0) {
    throw new Error(
      `Storyboard grounding rejected output: ${errors.join("; ")}`,
    );
  }
}

export async function generateStoryboard(
  evidence: EvidenceBase,
  submission: Submission | undefined,
  model: ModelAdapter,
): Promise<Storyboard> {
  return model.generateStructured(
    buildStorytellingPrompt(evidence, submission),
    {
      schema: StoryboardSchema,
      schemaName: "Storyboard",
      validate: (draft) =>
        validateStoryboardGrounding(draft, evidence, submission),
    },
  );
}
