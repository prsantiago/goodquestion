import type { ClientEvidenceData } from "./brief.js";
import type { ResearchPlan } from "./plan.js";
import type { PageFetcher, SearchTool } from "./search.js";

export type EvidenceCategory =
  | "measurement"
  | "projection"
  | "expert_consensus"
  | "client_data"
  | "disagreement";

export interface Figure {
  id: string;
  metricName: string;
  value: string | number;
  unit?: string;
  timeframe?: string;
  kind: "measurement" | "projection";
  isProjection: boolean;
  isSingleSource: boolean;
  sourceUrl: string;
  sourceName: string;
  quoteContext?: string;
}

export interface Disagreement {
  id: string;
  topic: string;
  positionA: {
    claim: string;
    sourceName: string;
    sourceUrl: string;
    figures?: Figure[];
  };
  positionB: {
    claim: string;
    sourceName: string;
    sourceUrl: string;
    figures?: Figure[];
  };
  synthesisNotes: string;
}

export interface Claim {
  id: string;
  dimensionId: string;
  statement: string;
  supportingSourceUrls: string[];
  figures: Figure[];
  category: EvidenceCategory;
  isClientProvided: boolean;
  confidence: "high" | "moderate" | "limited";
}

export interface SourceReference {
  url: string;
  title: string;
  domain: string;
  authorOrOrg?: string;
  publishedDate?: string;
  accessedAt: Date;
  isPrimarySource: boolean;
}

export interface EvidenceBase {
  plan: ResearchPlan;
  sources: SourceReference[];
  claims: Claim[];
  figures: Figure[];
  disagreements: Disagreement[];
  clientEvidenceEvaluation: {
    confirmedPoints: string[];
    contextualizedPoints: string[];
  };
  coverageSummary: {
    dimensionsCovered: string[];
    unresolvedGaps: string[];
    premiseVerdict: "confirmed" | "refuted" | "nuanced";
    verdictRationale: string;
  };
}

export interface ResearchAgent {
  executeResearch(
    plan: ResearchPlan,
    searchTool: SearchTool,
    fetcher: PageFetcher,
    clientEvidence?: ClientEvidenceData[],
  ): Promise<EvidenceBase>;
}
