import { z } from "zod";
import { ClientEvidenceSchema } from "./brief.js";
import { ResearchPlanSchema } from "./plan.js";

export const CLIENT_SOURCE_URL = "client:submission" as const;

export const PremiseVerdictSchema = z.enum(["confirmed", "refuted", "nuanced"]);

export type PremiseVerdict = z.infer<typeof PremiseVerdictSchema>;

export const EvidenceCategorySchema = z.enum([
  "measurement",
  "projection",
  "expert_consensus",
  "client_data",
  "disagreement",
]);

export type EvidenceCategory = z.infer<typeof EvidenceCategorySchema>;

export const FigureKindSchema = z.enum(["measurement", "projection"]);

export const FigureSchema = z.object({
  id: z.string().min(1),
  metricName: z.string().min(1),
  value: z.union([z.string(), z.number()]),
  unit: z.string().optional(),
  timeframe: z.string().optional(),
  kind: FigureKindSchema,
  isProjection: z.boolean(),
  isSingleSource: z.boolean(),
  sourceUrl: z.string().min(1),
  sourceName: z.string().min(1),
  quoteContext: z.string().optional(),
});

export type Figure = z.infer<typeof FigureSchema>;

export const CitationSchema = z.object({
  sourceUrl: z.string().min(1),
  quote: z.string().min(1),
});

export type Citation = z.infer<typeof CitationSchema>;

export const DisagreementSchema = z.object({
  id: z.string().min(1),
  topic: z.string().min(1),
  explanation: z.string().min(1),
  claimIds: z.array(z.string()),
  positionA: z.object({
    claim: z.string().min(1),
    sourceName: z.string().min(1),
    sourceUrl: z.string().min(1),
    figures: z.array(FigureSchema).optional(),
  }),
  positionB: z.object({
    claim: z.string().min(1),
    sourceName: z.string().min(1),
    sourceUrl: z.string().min(1),
    figures: z.array(FigureSchema).optional(),
  }),
  synthesisNotes: z.string(),
});

export type Disagreement = z.infer<typeof DisagreementSchema>;

export const SourceIndependenceSchema = z.enum([
  "independent_origins",
  "single_origin",
  "uncertain",
]);

export const ClaimSchema = z.object({
  id: z.string().min(1),
  dimensionId: z.string().min(1),
  statement: z.string().min(1),
  supportingSourceUrls: z.array(z.string().min(1)),
  citations: z.array(CitationSchema),
  figures: z.array(FigureSchema),
  category: EvidenceCategorySchema,
  isClientProvided: z.boolean(),
  isSingleSource: z.boolean(),
  sourceIndependence: SourceIndependenceSchema,
  confidence: z.enum(["high", "moderate", "limited"]),
});

export type Claim = z.infer<typeof ClaimSchema>;

export const SourceReferenceSchema = z.object({
  url: z.string().min(1),
  title: z.string().min(1),
  domain: z.string().min(1),
  authorOrOrg: z.string().optional(),
  publishedDate: z.string().optional(),
  accessedAt: z.date(),
  isPrimarySource: z.boolean(),
  highlights: z.array(z.string()).optional(),
});

export type SourceReference = z.infer<typeof SourceReferenceSchema>;

export const AnswerParagraphSchema = z.object({
  text: z.string().min(1),
  claimIds: z.array(z.string().min(1)).min(1),
});

export type AnswerParagraph = z.infer<typeof AnswerParagraphSchema>;

export const EvidenceBaseSchema = z.object({
  title: z.string().min(1),
  plan: ResearchPlanSchema,
  sources: z.array(SourceReferenceSchema),
  claims: z.array(ClaimSchema),
  figures: z.array(FigureSchema),
  disagreements: z.array(DisagreementSchema),
  answer: z.array(AnswerParagraphSchema),
  clientEvidence: z.array(ClientEvidenceSchema),
  clientEvidenceEvaluation: z.object({
    confirmedPoints: z.array(z.string()),
    contextualizedPoints: z.array(z.string()),
  }),
  dimensionsCovered: z.array(z.string()),
  unresolvedGaps: z.array(z.string()),
  coverageSummary: z.object({
    premiseVerdict: PremiseVerdictSchema,
    verdictRationale: z.string(),
  }),
});

export type EvidenceBase = z.infer<typeof EvidenceBaseSchema>;

export const DimensionCoverageSchema = z.object({
  dimensionId: z.string().min(1),
  status: z.enum(["covered", "partial", "missing"]),
  rationale: z.string(),
  gaps: z.array(z.string()),
});

export const SourceVerificationSchema = z.object({
  verified: z.boolean(),
  unresolvedGaps: z.array(z.string()),
  coverage: z.array(DimensionCoverageSchema),
  issues: z.array(z.string()),
});

export type SourceVerification = z.infer<typeof SourceVerificationSchema>;
