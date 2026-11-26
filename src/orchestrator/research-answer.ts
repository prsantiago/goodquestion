import type { Submission } from "../domain/brief.js";
import type {
  EvidenceBase,
  SourceReference,
  SourceVerification,
} from "../domain/evidence.js";
import type { ModelAdapter } from "../domain/model.js";
import type { ResearchPlan } from "../domain/plan.js";
import type { SearchTool } from "../domain/search.js";
import type { Storyboard } from "../domain/storyboard.js";
import { parseSubmission } from "./submission-parser.js";
import {
  buildPlanningPrompt,
  buildSynthesisPrompt,
  PlanningOutputSchema,
  SynthesisOutputSchema,
  type SynthesisOutput,
} from "./prompts.js";
import {
  verifySources,
  type VerifiedSynthesisResult,
} from "./source-verification.js";
import { generateStoryboard } from "./storytelling.js";

export type ActivePipelineStage =
  "planning" | "researching" | "synthesizing" | "storytelling";

export type PipelineStage =
  "queued" | ActivePipelineStage | "saving" | "completed" | "failed";

export interface ConsultedSourceDocument {
  url: string;
  title: string;
  fetchedAt: Date;
  publishedDate?: string;
}

export interface ResearchTrace {
  submission: string;
  brief?: Submission;
  plan?: ResearchPlan;
  sources?: SourceReference[];
  verification?: SourceVerification;
  storyboard?: Storyboard;
}

export interface ResearchAnswer {
  submission: string;
  brief: Submission;
  plan: ResearchPlan;
  documents: ConsultedSourceDocument[];
  evidence: EvidenceBase;
  grounding: SourceVerification;
  storyboard?: Storyboard;
}

export interface ResearchAnswerPipelineOptions {
  model: ModelAdapter;
  planningModel?: ModelAdapter;
  storytellingModel?: ModelAdapter;
  search: SearchTool;
}

export class ResearchAnswerPipeline {
  private readonly planningModel: ModelAdapter;
  private readonly researchModel: ModelAdapter;
  private readonly storytellingModel: ModelAdapter;

  constructor(private readonly options: ResearchAnswerPipelineOptions) {
    this.researchModel = options.model;
    this.planningModel = options.planningModel ?? options.model;
    this.storytellingModel = options.storytellingModel ?? options.model;
  }

  async run(
    submissionText: string,
    onStage?: (stage: ActivePipelineStage) => void,
    onTrace?: (trace: Partial<ResearchTrace>) => void,
  ): Promise<ResearchAnswer> {
    const brief = parseSubmission(submissionText);
    onTrace?.({ submission: submissionText, brief });

    onStage?.("planning");
    const planOutput = await this.planningModel.generateStructured(
      buildPlanningPrompt(brief),
      {
        schema: PlanningOutputSchema,
        schemaName: "ResearchPlan",
      },
    );
    const plan: ResearchPlan = {
      briefId: brief.id,
      coreQuestion: planOutput.coreQuestion,
      premiseAnalysis: planOutput.premiseAnalysis,
      dimensions: planOutput.dimensions,
      searchDirectives: planOutput.searchDirectives,
      plannedAt: new Date(),
    };
    onTrace?.({ plan });

    onStage?.("researching");
    const sources = await this.executeSearchDirectives(plan);
    onTrace?.({ sources });

    onStage?.("synthesizing");
    let verifiedResult: VerifiedSynthesisResult | undefined;
    const synthesisDraft = await this.researchModel.generateStructured(
      buildSynthesisPrompt(brief, plan, sources),
      {
        schema: SynthesisOutputSchema,
        schemaName: "EvidenceSynthesis",
        validate: (draft: SynthesisOutput) => {
          verifiedResult = verifySources(
            draft,
            sources,
            plan.dimensions,
            brief,
          );
        },
      },
    );

    const verified =
      verifiedResult ??
      verifySources(synthesisDraft, sources, plan.dimensions, brief);
    onTrace?.({ verification: verified.verification });

    const evidence: EvidenceBase = {
      title: synthesisDraft.title,
      plan,
      sources,
      claims: verified.claims,
      figures: verified.figures,
      disagreements: verified.disagreements,
      answer: verified.answer,
      clientEvidence: brief.clientEvidence,
      clientEvidenceEvaluation: synthesisDraft.clientEvidenceEvaluation,
      dimensionsCovered: verified.dimensionsCovered,
      unresolvedGaps: verified.unresolvedGaps,
      coverageSummary: {
        premiseVerdict: synthesisDraft.premiseVerdict,
        verdictRationale: synthesisDraft.verdictRationale,
      },
    };

    onStage?.("storytelling");
    const storyboard = await generateStoryboard(
      evidence,
      brief,
      this.storytellingModel,
    );
    onTrace?.({ storyboard });

    const documents: ConsultedSourceDocument[] = sources.map((s) => ({
      url: s.url,
      title: s.title,
      fetchedAt: s.accessedAt,
      publishedDate: s.publishedDate,
    }));

    return {
      submission: submissionText,
      brief,
      plan,
      documents,
      evidence,
      grounding: verified.verification,
      storyboard,
    };
  }

  private async executeSearchDirectives(
    plan: ResearchPlan,
  ): Promise<SourceReference[]> {
    const byUrl = new Map<string, SourceReference>();
    for (const directive of plan.searchDirectives) {
      const results = await this.options.search.search(directive.query, {
        maxResults: 5,
      });
      for (const item of results) {
        const existing = byUrl.get(item.url);
        const itemHighlights =
          item.highlights.length > 0
            ? item.highlights
            : item.snippet
              ? [item.snippet]
              : [];
        if (existing) {
          const merged = new Set([
            ...(existing.highlights ?? []),
            ...itemHighlights,
          ]);
          existing.highlights = [...merged];
        } else {
          byUrl.set(item.url, {
            url: item.url,
            title: item.title,
            domain: item.sourceDomain,
            authorOrOrg: item.author,
            publishedDate: item.publishedDate,
            accessedAt: new Date(),
            isPrimarySource: true,
            highlights: itemHighlights,
          });
        }
      }
    }
    return [...byUrl.values()];
  }
}
