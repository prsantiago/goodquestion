import type { EvidenceBase } from "./evidence.js";
import type { Storyboard } from "./storyboard.js";

export interface BuiltStoryArtifact {
  storyId: string;
  title: string;
  html: string;
  assets?: {
    cssInline?: string;
    jsInline?: string;
  };
  stats: {
    sceneCount: number;
    visualCount: number;
    citationCount: number;
    builtAt: Date;
  };
}

export interface StoryBuilder {
  build(
    storyboard: Storyboard,
    evidence: EvidenceBase,
  ): Promise<BuiltStoryArtifact>;
  reviseArtifact?(
    storyboard: Storyboard,
    artifact: BuiltStoryArtifact,
    evidence: EvidenceBase,
    revisions: import("./review.js").RevisionRequest[],
  ): Promise<BuiltStoryArtifact>;
}
