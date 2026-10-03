import type { IngestedBrief } from "./brief.js";

export type SearchIntent =
  | "primary_source"
  | "official_statistics"
  | "academic_paper"
  | "corporate_filing"
  | "contrarian_view"
  | "client_data_verification";

export interface ResearchPlanDimension {
  id: string;
  name: string;
  description: string;
  keyQuestions: string[];
  premisePitfalls: string[];
}

export interface SearchDirective {
  id: string;
  dimensionId: string;
  query: string;
  intent: SearchIntent;
  rationale: string;
}

export interface ResearchPlan {
  briefId: string;
  coreQuestion: string;
  premiseAnalysis: {
    statement: string;
    isQuestionable: boolean;
    counterHypothesis: string;
  };
  dimensions: ResearchPlanDimension[];
  searchDirectives: SearchDirective[];
  plannedAt: Date;
}

export interface PlanningAgent {
  createPlan(brief: IngestedBrief): Promise<ResearchPlan>;
}
