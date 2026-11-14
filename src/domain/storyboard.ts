import { z } from "zod";
import type { IngestedBrief } from "./brief.js";
import {
  AnswerParagraphSchema,
  FigureKindSchema,
  type EvidenceBase,
} from "./evidence.js";

export const MetricGridItemSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
  unit: z.string().min(1),
  period: z.string().min(1),
  figureKind: FigureKindSchema,
  isSingleSource: z.boolean(),
  sourceUrl: z.string().min(1),
  sourceTitle: z.string().optional(),
});

export const BarComparisonItemSchema = z.object({
  label: z.string().min(1),
  value: z.number().finite(),
  displayValue: z.string().min(1),
  figureKind: FigureKindSchema,
  provenance: z.enum(["external", "client"]),
  sourceUrl: z.string().min(1),
});

export const TimelinePointSchema = z.object({
  period: z.string().min(1),
  value: z.number().finite(),
  displayValue: z.string().min(1),
  figureKind: FigureKindSchema,
  sourceUrl: z.string().min(1),
});

export const DisagreementPositionSchema = z.object({
  stance: z.string().min(1),
  summary: z.string().min(1),
  figureSummary: z.string().optional(),
  sourceUrl: z.string().min(1),
  sourceTitle: z.string().optional(),
});

export const VisualBlockSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("metric_grid"),
    title: z.string().min(1),
    metrics: z.array(MetricGridItemSchema).min(1),
  }),
  z.object({
    kind: z.literal("bar_comparison"),
    title: z.string().min(1),
    unit: z.string().min(1),
    items: z.array(BarComparisonItemSchema).min(1),
  }),
  z.object({
    kind: z.literal("timeline_evolution"),
    title: z.string().min(1),
    unit: z.string().min(1),
    points: z.array(TimelinePointSchema).min(1),
  }),
  z.object({
    kind: z.literal("disagreement_split"),
    title: z.string().min(1),
    topic: z.string().min(1),
    positionA: DisagreementPositionSchema,
    positionB: DisagreementPositionSchema,
  }),
]);

export type VisualBlock = z.infer<typeof VisualBlockSchema>;

export const SceneSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  paragraphs: z.array(AnswerParagraphSchema).min(1),
  takeaway: z.string().min(1),
  visualBlock: VisualBlockSchema,
});

export type Scene = z.infer<typeof SceneSchema>;

export const NarrativeSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().optional(),
  thesis: z.string().min(1),
  executiveConclusion: z.string().min(1),
  targetAudience: z.string().optional(),
});

export type Narrative = z.infer<typeof NarrativeSchema>;

export const StoryboardSchema = z.object({
  narrative: NarrativeSchema,
  scenes: z.array(SceneSchema).min(1),
});

export type Storyboard = z.infer<typeof StoryboardSchema>;

export interface StorytellingAgent {
  createStoryboard(
    evidence: EvidenceBase,
    brief?: IngestedBrief,
  ): Promise<Storyboard>;
  reviseStoryboard?(
    storyboard: Storyboard,
    evidence: EvidenceBase,
    revisions: import("./review.js").RevisionRequest[],
    brief?: IngestedBrief,
  ): Promise<Storyboard>;
}
