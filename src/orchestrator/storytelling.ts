import type { Submission } from "../domain/brief.js";
import { CLIENT_SOURCE_URL, type EvidenceBase } from "../domain/evidence.js";
import type { ModelAdapter } from "../domain/model.js";
import {
  StoryboardSchema,
  type Storyboard,
  type VisualBlock,
} from "../domain/storyboard.js";
import { buildStorytellingPrompt } from "./prompts.js";

function collectVisualBlockSourceUrls(block: VisualBlock): string[] {
  switch (block.kind) {
    case "metric_grid":
      return block.metrics.map((m) => m.sourceUrl);
    case "bar_comparison":
      return block.items.map((item) => item.sourceUrl);
    case "timeline_evolution":
      return block.points.map((p) => p.sourceUrl);
    case "disagreement_split":
      return [block.positionA.sourceUrl, block.positionB.sourceUrl];
  }
}

export function validateStoryboardGrounding(
  storyboard: Storyboard,
  evidence: EvidenceBase,
  submission?: Submission,
): void {
  const validClaimIds = new Set(evidence.claims.map((c) => c.id));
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
      for (const claimId of paragraph.claimIds) {
        if (!validClaimIds.has(claimId)) {
          errors.push(
            `Scene ${scene.id} references unknown claimId: ${claimId}`,
          );
        }
      }
    }

    for (const sourceUrl of collectVisualBlockSourceUrls(scene.visualBlock)) {
      if (!validSourceUrls.has(sourceUrl)) {
        errors.push(
          `Scene ${scene.id} VisualBlock references unknown sourceUrl: ${sourceUrl}`,
        );
      }
    }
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
