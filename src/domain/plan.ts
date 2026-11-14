import { z } from "zod";
import type { IngestedBrief } from "./brief.js";

export const SearchIntentSchema = z.enum([
  "primary_source",
  "official_statistics",
  "academic_paper",
  "corporate_filing",
  "contrarian_view",
  "client_data_verification",
]);

export type SearchIntent = z.infer<typeof SearchIntentSchema>;

export const DimensionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  keyQuestions: z.array(z.string()),
  premisePitfalls: z.array(z.string()),
});

export type Dimension = z.infer<typeof DimensionSchema>;
export type ResearchPlanDimension = Dimension;

export const SearchDirectiveSchema = z.object({
  id: z.string().min(1),
  dimensionId: z.string().min(1),
  query: z.string().min(1),
  intent: SearchIntentSchema,
  rationale: z.string().min(1),
});

export type SearchDirective = z.infer<typeof SearchDirectiveSchema>;

export const PremiseAnalysisSchema = z.object({
  statement: z.string(),
  isQuestionable: z.boolean(),
  counterHypothesis: z.string(),
});

export const ResearchPlanSchema = z.object({
  briefId: z.string().min(1),
  coreQuestion: z.string().min(1),
  premiseAnalysis: PremiseAnalysisSchema,
  dimensions: z.array(DimensionSchema).min(1),
  searchDirectives: z.array(SearchDirectiveSchema).min(1),
  plannedAt: z.date(),
});

export type ResearchPlan = z.infer<typeof ResearchPlanSchema>;

export interface PlanningAgent {
  createPlan(brief: IngestedBrief): Promise<ResearchPlan>;
}
