import type { z } from "zod";

export interface ModelMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ModelGenerateOptions {
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  systemPrompt?: string;
  stopSequences?: string[];
}

export interface ModelStructuredOptions<
  T = unknown,
> extends ModelGenerateOptions {
  schema?: z.ZodType<T>;
  schemaName?: string;
  schemaDescription?: string;
  /** Reject unusable structured output before the adapter accepts a model attempt. */
  validate?: (output: T) => void;
}

export interface ModelAdapter {
  generateStructured<T>(
    prompt: string | ModelMessage[],
    options: ModelStructuredOptions<T>,
  ): Promise<T>;
}
