import type { Submission } from "../domain/brief.js";
import type { EvidenceBase } from "../domain/evidence.js";
import type { ModelAdapter } from "../domain/model.js";
import {
  EditorialReviewOutputSchema,
  type EditorialObservation,
  type EditorialReviewOutput,
  type StoryReview,
} from "../domain/story-review.js";
import type { Storyboard } from "../domain/storyboard.js";
import { generateStoryboard } from "./storytelling.js";
import { buildStoryReviewPrompt } from "./story-review-prompts.js";
import {
  sanitizeStoryboardSafely,
  validateStoryboardDeterministically,
  type DeterministicValidationResult,
} from "./story-review-validation.js";

export {
  validateStoryboardDeterministically,
  type DeterministicValidationResult,
};

export interface StoryReviewOptions {
  reviewModel: ModelAdapter;
  storytellingModel: ModelAdapter;
}

export interface StoryReviewResult {
  storyboard: Storyboard;
  review: StoryReview;
}

interface ReviewEvaluation {
  det: DeterministicValidationResult;
  editorial: EditorialReviewOutput;
  editorialUnavailable: boolean;
  repairInstructions: string[];
}

async function runEditorialReview(
  storyboard: Storyboard,
  evidence: EvidenceBase,
  submission: Submission | undefined,
  reviewModel: ModelAdapter,
): Promise<{ output: EditorialReviewOutput; unavailable: boolean }> {
  try {
    const output = await reviewModel.generateStructured(
      buildStoryReviewPrompt(storyboard, evidence, submission),
      {
        schema: EditorialReviewOutputSchema,
        schemaName: "StoryReview",
      },
    );
    return { output, unavailable: false };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.error(
      `[${new Date().toISOString()}] [STORY-REVIEW] Revisión editorial no disponible: ${reason}`,
    );
    const observation: EditorialObservation = {
      category: "review_unavailable",
      severity: "warning",
      message: `La revisión editorial automática no pudo completarse: ${reason}`,
    };
    return {
      output: {
        passed: false,
        observations: [observation],
        repairInstructions: [],
      },
      unavailable: true,
    };
  }
}

async function evaluateStoryboard(
  storyboard: Storyboard,
  evidence: EvidenceBase,
  submission: Submission | undefined,
  reviewModel: ModelAdapter,
): Promise<ReviewEvaluation> {
  const det = validateStoryboardDeterministically(
    storyboard,
    evidence,
    submission,
  );
  const { output: editorial, unavailable: editorialUnavailable } =
    await runEditorialReview(storyboard, evidence, submission, reviewModel);
  const repairInstructions = [
    ...new Set([...det.repairInstructions, ...editorial.repairInstructions]),
  ];
  return { det, editorial, editorialUnavailable, repairInstructions };
}

export async function reviewStory(
  initialStoryboard: Storyboard,
  evidence: EvidenceBase,
  submission: Submission | undefined,
  options: StoryReviewOptions,
): Promise<StoryReviewResult> {
  let currentStoryboard = initialStoryboard;
  let evaluation = await evaluateStoryboard(
    currentStoryboard,
    evidence,
    submission,
    options.reviewModel,
  );

  let repairAttempted = false;
  const needsRepair =
    !evaluation.det.passed ||
    (!evaluation.editorial.passed && !evaluation.editorialUnavailable);

  if (needsRepair) {
    repairAttempted = true;
    const instructionsForRepair =
      evaluation.repairInstructions.length > 0
        ? evaluation.repairInstructions
        : evaluation.editorial.observations.map((o) => o.message);
    try {
      currentStoryboard = await generateStoryboard(
        evidence,
        submission,
        options.storytellingModel,
        instructionsForRepair,
      );
      evaluation = await evaluateStoryboard(
        currentStoryboard,
        evidence,
        submission,
        options.reviewModel,
      );
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      console.error(
        `[${new Date().toISOString()}] [STORY-REVIEW] Pasada de reparación en Storytelling falló: ${reason}`,
      );
      evaluation.editorial.observations.push({
        category: "review_unavailable",
        severity: "warning",
        message: `La pasada de reparación en Storytelling no pudo completarse: ${reason}`,
      });
    }
  }

  let degradedSceneIds: string[] = [];
  if (!evaluation.det.passed) {
    const sanitized = sanitizeStoryboardSafely(
      currentStoryboard,
      evidence,
      submission,
    );
    currentStoryboard = sanitized.storyboard;
    degradedSceneIds = sanitized.degradedSceneIds;
  }

  const review: StoryReview = {
    passed: evaluation.det.passed && evaluation.editorial.passed,
    deterministicPassed: evaluation.det.passed,
    editorialPassed: evaluation.editorial.passed,
    deterministicIssues: evaluation.det.issues,
    editorialObservations: evaluation.editorial.observations,
    repairInstructions: evaluation.repairInstructions,
    repairAttempted,
    degradedSceneIds,
    reviewedAt: new Date(),
  };

  return { storyboard: currentStoryboard, review };
}
