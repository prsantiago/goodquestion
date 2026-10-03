export interface ModelMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ModelGenerateOptions {
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
  stopSequences?: string[];
}

export interface ModelStructuredOptions<
  T = unknown,
> extends ModelGenerateOptions {
  schema?: Record<string, unknown>;
  schemaName?: string;
  /** Reject unusable structured output before the adapter accepts a model attempt. */
  validate?: (output: T) => void;
}

export interface ModelAdapter {
  generateText(
    prompt: string | ModelMessage[],
    options?: ModelGenerateOptions,
  ): Promise<string>;

  generateStructured<T>(
    prompt: string | ModelMessage[],
    options?: ModelStructuredOptions<T>,
  ): Promise<T>;
}
