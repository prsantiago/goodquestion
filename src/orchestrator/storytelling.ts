import type { Submission } from "../domain/brief.js";
import type { EvidenceBase } from "../domain/evidence.js";
import type { ModelAdapter } from "../domain/model.js";
import {
  DraftStoryboardSchema,
  type Storyboard,
} from "../domain/storyboard.js";
import { buildStorytellingPrompt } from "./prompts.js";
import { normalizeStoryboardGrounding } from "./storyboard-grounding.js";

export async function generateStoryboard(
  evidence: EvidenceBase,
  submission: Submission | undefined,
  model: ModelAdapter,
  repairInstructions?: string[],
): Promise<Storyboard> {
  const draft = await model.generateStructured(
    buildStorytellingPrompt(evidence, submission, repairInstructions),
    {
      schema: DraftStoryboardSchema,
      schemaName: "Storyboard",
    },
  );
  return normalizeStoryboardGrounding(draft, evidence, submission);
}
