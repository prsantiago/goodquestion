import { z } from "zod";
import { FigureKindSchema, PremiseVerdictSchema } from "./evidence.js";

export const VisualToneSchema = z.enum(["primary", "contrast", "neutral"]);
export type VisualTone = z.infer<typeof VisualToneSchema>;

export const DimensionToneSchema = z.enum([
  "primary",
  "contrast",
  "mixed",
  "caution",
]);
export type DimensionTone = z.infer<typeof DimensionToneSchema>;

export const DimensionStripItemSchema = z.object({
  sceneId: z.string().min(1),
  dimension: z.string().min(1),
  badgeLabel: z.string().min(1),
  tone: DimensionToneSchema,
  summary: z.string().min(1),
});
export type DimensionStripItem = z.infer<typeof DimensionStripItemSchema>;

export const StoryBriefSchema = z.object({
  headline: z.string().min(1),
  dek: z.string().min(1),
  premiseVerdict: z.object({
    status: PremiseVerdictSchema,
    statusLabel: z.string().min(1),
    originalPremise: z.string().min(1),
    adjustedLens: z.string().min(1),
  }),
  executiveSummary: z.string().min(1),
  dimensionStrip: z.array(DimensionStripItemSchema).min(1),
});
export type StoryBrief = z.infer<typeof StoryBriefSchema>;

export const NarrativeBeatSchema = z.object({
  id: z.string().min(1),
  lead: z.string().min(1),
  body: z.string().min(1),
  focusIds: z.array(z.string()),
  claimIds: z.array(z.string().min(1)).min(1),
});
export type NarrativeBeat = z.infer<typeof NarrativeBeatSchema>;

export const MagnitudeComparisonItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  group: z.enum(["measured", "planned"]),
  value: z.number().finite(),
  displayValue: z.string().min(1),
  period: z.string().min(1),
  figureKind: FigureKindSchema,
  tone: VisualToneSchema,
  sourceUrl: z.string().min(1),
  note: z.string().optional(),
});
export type MagnitudeComparisonItem = z.infer<
  typeof MagnitudeComparisonItemSchema
>;

export const MagnitudeComparisonBlockSchema = z.object({
  kind: z.literal("magnitude_comparison"),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  unit: z.string().min(1),
  calloutBadge: z.string().optional(),
  footnote: z.string().optional(),
  items: z.array(MagnitudeComparisonItemSchema).min(1),
});
export type MagnitudeComparisonBlock = z.infer<
  typeof MagnitudeComparisonBlockSchema
>;

export const TensionSideSchema = z.object({
  id: z.string().min(1),
  stance: z.string().min(1),
  tagline: z.string().min(1),
  summary: z.string().min(1),
  anchorFigure: z.string().optional(),
  supportingPoints: z.array(z.string().min(1)),
  quote: z.string().min(1),
  sourceUrl: z.string().min(1),
});
export type TensionSide = z.infer<typeof TensionSideSchema>;

export const TensionSplitBlockSchema = z.object({
  kind: z.literal("tension_split"),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  axisLabel: z.string().min(1),
  synthesisNote: z.string().min(1),
  sideA: TensionSideSchema,
  sideB: TensionSideSchema,
});
export type TensionSplitBlock = z.infer<typeof TensionSplitBlockSchema>;

export const GapBridgePairSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  category: z.enum(["realized", "pledged"]),
  leftLabel: z.string().min(1),
  leftValue: z.number().finite(),
  leftDisplay: z.string().min(1),
  rightLabel: z.string().min(1),
  rightValue: z.number().finite(),
  rightDisplay: z.string().min(1),
  deltaLabel: z.string().min(1),
  figureKind: FigureKindSchema,
  sourceUrl: z.string().min(1),
  note: z.string().optional(),
});
export type GapBridgePair = z.infer<typeof GapBridgePairSchema>;

export const GapBridgeBlockSchema = z.object({
  kind: z.literal("gap_bridge"),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  unit: z.string().min(1),
  domainMax: z.number().finite().positive(),
  footnote: z.string().optional(),
  pairs: z.array(GapBridgePairSchema).min(1),
});
export type GapBridgeBlock = z.infer<typeof GapBridgeBlockSchema>;

export const WaffleShareViewSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  primaryCount: z.number().int().min(0).max(100),
  primaryLabel: z.string().min(1),
  secondaryCount: z.number().int().min(0).max(100).optional(),
  secondaryLabel: z.string().min(1).optional(),
  remainderLabel: z.string().min(1),
  calloutStat: z.string().min(1),
  calloutNote: z.string().min(1),
  sourceUrl: z.string().min(1),
});
export type WaffleShareView = z.infer<typeof WaffleShareViewSchema>;

export const WaffleContextMetricSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
  tone: VisualToneSchema,
  sourceUrl: z.string().min(1),
});
export type WaffleContextMetric = z.infer<typeof WaffleContextMetricSchema>;

export const WaffleShareBlockSchema = z.object({
  kind: z.literal("waffle_share"),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  footnote: z.string().optional(),
  views: z.array(WaffleShareViewSchema).min(1),
  contextMetrics: z.array(WaffleContextMetricSchema).optional(),
});
export type WaffleShareBlock = z.infer<typeof WaffleShareBlockSchema>;

export const TrendTrajectoryPointSchema = z.object({
  year: z.number().finite(),
  value: z.number().finite(),
  low: z.number().finite().optional(),
  high: z.number().finite().optional(),
  kind: FigureKindSchema,
});
export type TrendTrajectoryPoint = z.infer<typeof TrendTrajectoryPointSchema>;

export const TrendTrajectorySeriesSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  tone: VisualToneSchema,
  sourceUrl: z.string().min(1),
  points: z.array(TrendTrajectoryPointSchema).min(2),
});
export type TrendTrajectorySeries = z.infer<typeof TrendTrajectorySeriesSchema>;

export const TrendTrajectoryAnnotationSchema = z.object({
  id: z.string().min(1),
  year: z.number().finite(),
  value: z.number().finite(),
  label: z.string().min(1),
  detail: z.string().min(1),
});
export type TrendTrajectoryAnnotation = z.infer<
  typeof TrendTrajectoryAnnotationSchema
>;

export const TrendTrajectoryCalloutBoxSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  value: z.string().min(1),
  detail: z.string().min(1),
  sourceUrl: z.string().min(1),
});
export type TrendTrajectoryCalloutBox = z.infer<
  typeof TrendTrajectoryCalloutBoxSchema
>;

export const TrendTrajectoryBlockSchema = z.object({
  kind: z.literal("trend_trajectory"),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  unit: z.string().min(1),
  yMax: z.number().finite().positive(),
  splitYear: z.number().finite().optional(),
  footnote: z.string().optional(),
  series: z.array(TrendTrajectorySeriesSchema).min(1),
  annotations: z.array(TrendTrajectoryAnnotationSchema).optional(),
  calloutBox: TrendTrajectoryCalloutBoxSchema.optional(),
});
export type TrendTrajectoryBlock = z.infer<typeof TrendTrajectoryBlockSchema>;

export const MatrixStatusSchema = z.enum(["advantage", "tradeoff", "neutral"]);
export type MatrixStatus = z.infer<typeof MatrixStatusSchema>;

export const ComparativeMatrixCellSchema = z.object({
  status: MatrixStatusSchema,
  tag: z.string().min(1),
  detail: z.string().min(1),
});
export type ComparativeMatrixCell = z.infer<typeof ComparativeMatrixCellSchema>;

export const ComparativeMatrixRowSchema = z.object({
  id: z.string().min(1),
  criterion: z.string().min(1),
  left: ComparativeMatrixCellSchema,
  right: ComparativeMatrixCellSchema,
  sourceUrl: z.string().min(1),
});
export type ComparativeMatrixRow = z.infer<typeof ComparativeMatrixRowSchema>;

export const ComparativeMatrixBlockSchema = z.object({
  kind: z.literal("comparative_matrix"),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  leftColumn: z.string().min(1),
  rightColumn: z.string().min(1),
  footnote: z.string().optional(),
  rows: z.array(ComparativeMatrixRowSchema).min(1),
});
export type ComparativeMatrixBlock = z.infer<
  typeof ComparativeMatrixBlockSchema
>;

export const VisualBlockSchema = z.discriminatedUnion("kind", [
  MagnitudeComparisonBlockSchema,
  GapBridgeBlockSchema,
  WaffleShareBlockSchema,
  TrendTrajectoryBlockSchema,
  ComparativeMatrixBlockSchema,
  TensionSplitBlockSchema,
]);
export type VisualBlock = z.infer<typeof VisualBlockSchema>;

export const SceneSchema = z.object({
  id: z.string().min(1),
  dimension: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  dimensionIds: z.array(z.string().min(1)),
  claimIds: z.array(z.string().min(1)).min(1),
  beats: z.array(NarrativeBeatSchema).min(1),
  visual: VisualBlockSchema.optional(),
});
export type Scene = z.infer<typeof SceneSchema>;

export const DraftSceneSchema = SceneSchema.extend({
  visual: VisualBlockSchema,
});

export const StoryboardSchema = z.object({
  brief: StoryBriefSchema,
  scenes: z.array(SceneSchema).min(1),
});

export const DraftStoryboardSchema = z.object({
  brief: StoryBriefSchema,
  scenes: z.array(DraftSceneSchema).min(1),
});

export type Storyboard = z.infer<typeof StoryboardSchema>;
