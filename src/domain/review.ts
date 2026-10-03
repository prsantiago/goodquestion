import type { BuiltStoryArtifact, StoryBuilder } from "./artifact.js";
import type { EvidenceBase } from "./evidence.js";
import type { Storyboard, StorytellingAgent } from "./storyboard.js";

export type RevisionTarget = "storytelling" | "design";

export type RevisionIssueType =
  | "unbacked_figure"
  | "factual_inaccuracy"
  | "missing_nuance_badge"
  | "tone_or_premise_misalignment"
  | "scroll_trigger_mismatch"
  | "missing_visual_canvas"
  | "broken_citation_link"
  | "visual_contrast_or_overflow";

export interface RevisionRequest {
  target: RevisionTarget;
  sceneId?: string;
  issueType: RevisionIssueType;
  finding: string;
  requiredAction: string;
  details?: Record<string, unknown>;
}

export interface DoubleCheckReport {
  passed: boolean;
  score: number; // 0 to 100
  revisions: RevisionRequest[];
  summary: string;
  reviewedAt: Date;
}

export interface DoubleCheckRepairResult {
  finalStoryboard: Storyboard;
  finalArtifact: BuiltStoryArtifact;
  reviewHistory: DoubleCheckReport[];
}

export interface DoubleCheckAgent {
  review(
    storyboard: Storyboard,
    artifact: BuiltStoryArtifact,
    evidence: EvidenceBase,
  ): Promise<DoubleCheckReport>;

  reviewAndRepair(
    storyboard: Storyboard,
    artifact: BuiltStoryArtifact,
    evidence: EvidenceBase,
    storyteller: StorytellingAgent,
    builder: StoryBuilder,
  ): Promise<DoubleCheckRepairResult>;
}
