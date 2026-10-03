import type { IngestedBrief } from "./brief.js";
import type { EvidenceBase, SourceReference } from "./evidence.js";

export type SceneType =
  | "hook"
  | "premise_challenge"
  | "data_exploration"
  | "disagreement"
  | "synthesis"
  | "verdict";

export type VisualType =
  | "comparison_bars"
  | "metric_cards"
  | "timeline_evolution"
  | "tension_balance"
  | "quadrant_matrix"
  | "network_flow"
  | "source_drawer";

export interface VisualStateStep {
  stepIndex: number;
  triggerScrollRatio: number; // 0.0 to 1.0 within scene
  action: string;
  highlightedFigureIds: string[];
  visualDataPatch: Record<string, unknown>;
  caption?: string;
}

export interface VisualSpec {
  visualType: VisualType;
  initialData: Record<string, unknown>;
  scrollSteps: VisualStateStep[];
  accessibleDescription: string;
}

export interface SceneDefinition {
  id: string;
  sceneNumber: number;
  title: string;
  sceneType: SceneType;
  narrationParagraphs: string[];
  keyTakeaway: string;
  boundFigureIds: string[];
  boundSourceUrls: string[];
  visualSpec: VisualSpec;
  nuanceFlags: {
    containsProjections: boolean;
    containsSingleSource: boolean;
    containsClientData: boolean;
    containsDisagreement: boolean;
  };
}

export interface Storyboard {
  title: string;
  subtitle: string;
  question: string;
  targetAudience: string;
  narrativeArcSummary: string;
  scenes: SceneDefinition[];
  allCitations: SourceReference[];
  estimatedReadMinutes: number;
}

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
