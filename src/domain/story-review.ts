import { z } from "zod";

export const StoryReviewIssueCodeSchema = z.enum([
  "unknown_dimension_id",
  "unknown_claim_id",
  "unknown_source_url",
  "empty_visual_items",
  "missing_unit",
  "mixed_visual_units",
  "invalid_waffle_bounds",
  "leaked_internal_metadata",
  "invalid_dimension_strip_link",
  "incomplete_tension_split",
  "missing_client_evidence",
  "missing_disagreement",
  "missing_visual_block",
]);

export type StoryReviewIssueCode = z.infer<typeof StoryReviewIssueCodeSchema>;

export const StoryReviewIssueSchema = z.object({
  sceneId: z.string().min(1).optional(),
  code: StoryReviewIssueCodeSchema,
  message: z.string().min(1),
});

export type StoryReviewIssue = z.infer<typeof StoryReviewIssueSchema>;

export const EditorialObservationCategorySchema = z.enum([
  "measurement_vs_projection",
  "tone_and_focus",
  "unsupported_extrapolation",
  "review_unavailable",
]);

export type EditorialObservationCategory = z.infer<
  typeof EditorialObservationCategorySchema
>;

export const EditorialObservationSchema = z.object({
  sceneId: z.string().min(1).optional(),
  category: EditorialObservationCategorySchema,
  severity: z.enum(["warning", "critical"]),
  message: z.string().min(1),
});

export type EditorialObservation = z.infer<typeof EditorialObservationSchema>;

export const EditorialReviewOutputSchema = z.object({
  passed: z.boolean(),
  observations: z.array(EditorialObservationSchema),
  repairInstructions: z.array(z.string().min(1)),
});

export type EditorialReviewOutput = z.infer<typeof EditorialReviewOutputSchema>;

export const StoryReviewSchema = z.object({
  passed: z.boolean(),
  deterministicPassed: z.boolean(),
  editorialPassed: z.boolean(),
  deterministicIssues: z.array(StoryReviewIssueSchema),
  editorialObservations: z.array(EditorialObservationSchema),
  repairInstructions: z.array(z.string().min(1)),
  repairAttempted: z.boolean(),
  degradedSceneIds: z.array(z.string().min(1)),
  reviewedAt: z.date(),
});

export type StoryReview = z.infer<typeof StoryReviewSchema>;
