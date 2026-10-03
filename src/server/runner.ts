import type { EmailTransport } from "../adapters/email/index.js";
import type { StoryJob, StoryJobStore } from "../adapters/storage/job-store.js";
import { generateUnguessableId } from "../adapters/storage/job-store.js";
import type { ResearchPipeline } from "../orchestrator/pipeline.js";
import type { ServerConfig } from "./config.js";

export interface AsyncStoryRunnerOptions {
  store: StoryJobStore;
  emailTransport: EmailTransport;
  pipeline: ResearchPipeline;
  config: ServerConfig | (() => ServerConfig);
}

export class AsyncStoryRunner {
  private store: StoryJobStore;
  private emailTransport: EmailTransport;
  private pipeline: ResearchPipeline;
  private configSource: ServerConfig | (() => ServerConfig);

  constructor(options: AsyncStoryRunnerOptions) {
    this.store = options.store;
    this.emailTransport = options.emailTransport;
    this.pipeline = options.pipeline;
    this.configSource = options.config;
  }

  private getConfig(): ServerConfig {
    return typeof this.configSource === "function"
      ? this.configSource()
      : this.configSource;
  }

  async enqueue(rawText: string): Promise<StoryJob> {
    const config = this.getConfig();
    const job = await this.store.createJob(rawText, config.deliveryEmail);

    // Launch background execution decoupled from the client connection
    void this.processJob(job.id).catch((err) => {
      // In production or tests, error is logged or handled internally without unhandled rejection
      console.error(
        `[AsyncStoryRunner] Error processing background job ${job.id}:`,
        err,
      );
    });

    return job;
  }

  async processJob(jobId: string): Promise<void> {
    const config = this.getConfig();
    const job = await this.store.getJob(jobId);
    if (!job) {
      return;
    }

    try {
      await this.store.updateJob(jobId, { status: "planning" });

      const result = await this.pipeline.run({ rawText: job.rawText });

      const storyId = result.artifact.storyId || generateUnguessableId();
      await this.store.saveArtifact(storyId, result.artifact);

      const storyUrl = `${config.baseUrl}/s/${storyId}`;

      await this.store.updateJob(jobId, {
        status: "completed",
        storyId,
        storyUrl,
        completedAt: new Date(),
      });

      await this.emailTransport.sendMail({
        to: config.deliveryEmail,
        subject: `Tu historia visual está lista: ${result.storyboard.title}`,
        text: `Tu historia visual investigada está lista y disponible en el siguiente enlace único:\n\n${storyUrl}\n\nPregunta: ${result.brief.primaryQuestion}`,
        html: `<!DOCTYPE html><html><body><p>Tu historia visual investigada está lista y disponible en el siguiente enlace único:</p><p><a href="${storyUrl}">${storyUrl}</a></p><p><strong>Pregunta:</strong> ${result.brief.primaryQuestion}</p></body></html>`,
      });
    } catch (err) {
      await this.store.updateJob(jobId, {
        status: "failed",
        error: err instanceof Error ? err.message : String(err),
        completedAt: new Date(),
      });
    }
  }
}

export const StoryJobRunner = AsyncStoryRunner;
export type StoryJobRunner = AsyncStoryRunner;
