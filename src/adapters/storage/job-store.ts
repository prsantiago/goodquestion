import crypto from "node:crypto";
import type { BuiltStoryArtifact } from "../../domain/artifact.js";

/**
 * Generates a cryptographically secure, unguessable identifier.
 * Uses 18 bytes (144 bits of entropy >= 128 bits minimum requirement)
 * encoded as base64url (24 characters, URL-safe: [A-Za-z0-9_-]).
 */
export function generateUnguessableId(): string {
  return crypto.randomBytes(18).toString("base64url");
}

export type JobStatus =
  | "queued"
  | "planning"
  | "researching"
  | "storyboarding"
  | "building"
  | "verifying"
  | "completed"
  | "failed";

export interface StoryJob {
  id: string;
  rawText: string;
  status: JobStatus;
  storyId?: string;
  storyUrl?: string;
  recipientEmail: string;
  error?: string;
  createdAt: Date;
  completedAt?: Date;
}

export interface StoryJobStore {
  createJob(rawText: string, recipientEmail: string): Promise<StoryJob>;
  getJob(jobId: string): Promise<StoryJob | null>;
  updateJob(jobId: string, patch: Partial<StoryJob>): Promise<StoryJob>;
  saveArtifact(storyId: string, artifact: BuiltStoryArtifact): Promise<void>;
  getArtifact(storyId: string): Promise<BuiltStoryArtifact | null>;
}

export class InMemoryJobStore implements StoryJobStore {
  private jobs = new Map<string, StoryJob>();
  private artifacts = new Map<string, BuiltStoryArtifact>();

  async createJob(rawText: string, recipientEmail: string): Promise<StoryJob> {
    const id = generateUnguessableId();
    const job: StoryJob = {
      id,
      rawText,
      status: "queued",
      recipientEmail,
      createdAt: new Date(),
    };
    this.jobs.set(id, job);
    return { ...job };
  }

  async getJob(jobId: string): Promise<StoryJob | null> {
    const job = this.jobs.get(jobId);
    return job ? { ...job } : null;
  }

  async updateJob(jobId: string, patch: Partial<StoryJob>): Promise<StoryJob> {
    const existing = this.jobs.get(jobId);
    if (!existing) {
      throw new Error(`Job not found: ${jobId}`);
    }
    const updated: StoryJob = {
      ...existing,
      ...patch,
    };
    this.jobs.set(jobId, updated);
    return { ...updated };
  }

  async saveArtifact(
    storyId: string,
    artifact: BuiltStoryArtifact,
  ): Promise<void> {
    this.artifacts.set(storyId, { ...artifact });
  }

  async getArtifact(storyId: string): Promise<BuiltStoryArtifact | null> {
    const artifact = this.artifacts.get(storyId);
    return artifact ? { ...artifact } : null;
  }
}
