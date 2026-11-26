import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { join } from "node:path";
import {
  ResearchAnswerPipeline,
  type PipelineStage,
  type ResearchAnswer,
  type ResearchTrace,
} from "../orchestrator/research-answer.js";
import type {
  OpenRouterModel,
  ModelMetric,
} from "../adapters/llm/openrouter.js";
import type { ExaResearchTool, ToolMetric } from "../adapters/search/exa.js";

export interface ResearchMetrics {
  models: ModelMetric[];
  tools: ToolMetric[];
  durationMs: number;
  knownCostUsd: number;
  costComplete: boolean;
}
export interface ResearchJob {
  jobId: string;
  storyUrl: string;
  status: PipelineStage;
  result?: ResearchAnswer;
  error?: string;
  research?: ResearchTrace;
  metrics?: ResearchMetrics;
}
export interface ResearchJobOptions {
  model: () => OpenRouterModel;
  planningModel?: () => OpenRouterModel;
  storytellingModel?: () => OpenRouterModel;
  reviewModel?: () => OpenRouterModel;
  tools: () => ExaResearchTool;
  evidenceDir: string;
}
interface JobPipelineDeps {
  model: OpenRouterModel;
  planningModel: OpenRouterModel;
  storytellingModel: OpenRouterModel;
  reviewModel: OpenRouterModel;
  search: ExaResearchTool;
}

/** Runs once; files retain terminal evidence and never resume execution. */
export class ResearchJobs {
  private readonly jobs = new Map<string, ResearchJob>();
  constructor(private readonly options: ResearchJobOptions) {}

  submit(text: string): { jobId: string; status: "queued"; storyUrl: string } {
    // Validate live service configuration before accepting the Encargo.
    const model = this.options.model();
    const storytellingModel = this.options.storytellingModel?.() ?? model;
    const deps: JobPipelineDeps = {
      model,
      planningModel: this.options.planningModel?.() ?? model,
      storytellingModel,
      reviewModel: this.options.reviewModel?.() ?? storytellingModel,
      search: this.options.tools(),
    };
    const jobId = randomBytes(24).toString("hex");
    const storyUrl = `/r/${jobId}`;
    const job: ResearchJob = {
      jobId,
      storyUrl,
      status: "queued",
      research: { submission: text },
    };
    this.jobs.set(job.jobId, job);
    console.log(
      `[${new Date().toISOString()}] [JOB ${job.jobId}] [SUBMITTED] Encargo recibido (${text.length} caracteres): "${text.slice(0, 80).replace(/\n/g, " ")}..."`,
    );
    void this.execute(job, text, deps);
    return { jobId, status: "queued", storyUrl };
  }

  async get(jobId: string): Promise<ResearchJob | undefined> {
    if (!/^[a-f0-9]{48}$/.test(jobId)) return undefined;
    const current = this.jobs.get(jobId);
    if (current) return current;
    try {
      return JSON.parse(
        await readFile(join(this.options.evidenceDir, `${jobId}.json`), "utf8"),
      ) as ResearchJob;
    } catch {
      return undefined;
    }
  }

  private async execute(
    job: ResearchJob,
    text: string,
    deps: JobPipelineDeps,
  ): Promise<void> {
    const started = Date.now();
    let terminalStatus: "completed" | "failed" = "failed";
    try {
      const pipeline = new ResearchAnswerPipeline(deps);
      job.result = await pipeline.run(
        text,
        (stage) => {
          job.status = stage;
          console.log(
            `[${new Date().toISOString()}] [JOB ${job.jobId}] [STAGE] ${stage}`,
          );
        },
        (trace) => {
          job.research = { ...job.research!, ...trace };
        },
      );
      terminalStatus = "completed";
      job.status = "completed";
      console.log(
        `[${new Date().toISOString()}] [JOB ${job.jobId}] [COMPLETED] Investigación completada en ${((Date.now() - started) / 1000).toFixed(1)}s (Afirmaciones: ${job.result.evidence.claims.length})`,
      );
    } catch (err) {
      terminalStatus = "failed";
      job.status = "failed";
      job.error =
        err instanceof Error ? err.message : "La investigación falló.";
      console.error(
        `[${new Date().toISOString()}] [JOB ${job.jobId}] [FAILED] Error: ${job.error}`,
      );
    }
    const models = [
      ...new Set([
        deps.model,
        deps.planningModel,
        deps.storytellingModel,
        deps.reviewModel,
      ]),
    ].flatMap((m) => m.metrics);
    const entries = [...models, ...deps.search.metrics];
    job.metrics = {
      models,
      tools: deps.search.metrics,
      durationMs: Date.now() - started,
      knownCostUsd: entries.reduce((sum, e) => sum + (e.costUsd ?? 0), 0),
      costComplete: entries.every((e) => e.costUsd !== null),
    };
    job.status = "saving";
    try {
      await mkdir(this.options.evidenceDir, { recursive: true });
      const path = join(this.options.evidenceDir, `${job.jobId}.json`);
      await writeFile(
        path + ".tmp",
        JSON.stringify({ ...job, status: terminalStatus }, null, 2),
        { mode: 0o600 },
      );
      await rename(path + ".tmp", path);
      job.status = terminalStatus;
    } catch {
      job.status = "failed";
      job.error = "No se pudo conservar la evidencia de la investigación.";
    }
  }
}
