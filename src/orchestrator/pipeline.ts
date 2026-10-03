import { DefaultStoryBuilder } from "../agents/builder.js";
import { DefaultDoubleCheckAgent } from "../agents/doublecheck.js";
import { DefaultInputParser } from "../agents/parser.js";
import { DefaultPlanningAgent } from "../agents/planner.js";
import { DefaultResearchAgent } from "../agents/researcher.js";
import { DefaultStorytellingAgent } from "../agents/storyteller.js";
import type { BuiltStoryArtifact, StoryBuilder } from "../domain/artifact.js";
import type {
  IngestedBrief,
  InputParser,
  RawSubmission,
} from "../domain/brief.js";
import type { EvidenceBase, ResearchAgent } from "../domain/evidence.js";
import type { PlanningAgent, ResearchPlan } from "../domain/plan.js";
import type { DoubleCheckAgent, DoubleCheckReport } from "../domain/review.js";
import type { PageFetcher, SearchTool } from "../domain/search.js";
import type { Storyboard, StorytellingAgent } from "../domain/storyboard.js";
import type { ModelAdapter } from "../domain/model.js";
import { NarrativeReportPresenter } from "../presentation/narrative-report.js";
import { SimpleReportPresenter } from "../presentation/simple-report.js";

export interface ResearchPipelineOptions {
  model?: ModelAdapter;
  parser?: InputParser;
  planner?: PlanningAgent;
  researcher?: ResearchAgent;
  storyteller?: StorytellingAgent;
  builder?: StoryBuilder;
  doubleCheck?: DoubleCheckAgent;
  searchTool: SearchTool;
  pageFetcher: PageFetcher;
  presenter?: SimpleReportPresenter;
  narrativePresenter?: NarrativeReportPresenter;
}

export interface ResearchPipelineResult {
  brief: IngestedBrief;
  plan: ResearchPlan;
  evidence: EvidenceBase;
  storyboard: Storyboard;
  artifact: BuiltStoryArtifact;
  doubleCheckReport: DoubleCheckReport;
  reviewHistory: DoubleCheckReport[];
  htmlReport: string;
  narrativeHtml: string;
}

export class ResearchPipeline {
  private parser: InputParser;
  private planner: PlanningAgent;
  private researcher: ResearchAgent;
  private storyteller: StorytellingAgent;
  private builder: StoryBuilder;
  private doubleCheck: DoubleCheckAgent;
  private searchTool: SearchTool;
  private pageFetcher: PageFetcher;
  private presenter: SimpleReportPresenter;
  private narrativePresenter: NarrativeReportPresenter;

  constructor(options: ResearchPipelineOptions) {
    this.parser = options.parser ?? new DefaultInputParser();
    this.planner = options.planner ?? new DefaultPlanningAgent(options.model);
    this.researcher =
      options.researcher ?? new DefaultResearchAgent(options.model);
    this.storyteller =
      options.storyteller ?? new DefaultStorytellingAgent(options.model);
    this.builder = options.builder ?? new DefaultStoryBuilder();
    this.doubleCheck = options.doubleCheck ?? new DefaultDoubleCheckAgent();
    this.searchTool = options.searchTool;
    this.pageFetcher = options.pageFetcher;
    this.presenter = options.presenter ?? new SimpleReportPresenter();
    this.narrativePresenter =
      options.narrativePresenter ?? new NarrativeReportPresenter();
  }

  async run(submission: RawSubmission): Promise<ResearchPipelineResult> {
    const brief = await this.parser.parse(submission);
    const plan = await this.planner.createPlan(brief);
    const evidence = await this.researcher.executeResearch(
      plan,
      this.searchTool,
      this.pageFetcher,
      brief.clientEvidence,
    );
    const htmlReport = this.presenter.render(evidence);
    const initialStoryboard = await this.storyteller.createStoryboard(
      evidence,
      brief,
    );
    const initialArtifact = await this.builder.build(
      initialStoryboard,
      evidence,
    );

    const { finalStoryboard, finalArtifact, reviewHistory } =
      await this.doubleCheck.reviewAndRepair(
        initialStoryboard,
        initialArtifact,
        evidence,
        this.storyteller,
        this.builder,
      );

    const narrativeHtml = this.narrativePresenter.render(
      finalStoryboard,
      evidence,
    );
    const doubleCheckReport = reviewHistory[reviewHistory.length - 1];

    return {
      brief,
      plan,
      evidence,
      storyboard: finalStoryboard,
      artifact: finalArtifact,
      doubleCheckReport,
      reviewHistory,
      htmlReport,
      narrativeHtml,
    };
  }
}
