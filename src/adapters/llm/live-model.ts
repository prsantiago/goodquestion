import type {
  ModelAdapter,
  ModelGenerateOptions,
  ModelMessage,
  ModelStructuredOptions,
} from "../../domain/model.js";

export function cleanJsonText(raw: string): string {
  let cleaned = raw.trim();
  // Strip markdown code fences if present (```json ... ``` or ``` ...)
  if (cleaned.startsWith("```")) {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*\n?/, "")
      .replace(/\n?```$/, "")
      .trim();
  }
  return cleaned;
}

export interface AnthropicModelOptions {
  apiKey?: string;
  authToken?: string;
  model?: string;
  endpoint?: string;
  fetchFn?: typeof fetch;
}

export class AnthropicModel implements ModelAdapter {
  private apiKey: string;
  private modelName: string;
  private endpoint: string;
  private fetchFn: typeof fetch;

  constructor(options?: AnthropicModelOptions) {
    this.apiKey =
      options?.apiKey ??
      options?.authToken ??
      process.env.ANTHROPIC_AUTH_TOKEN ??
      process.env.ANTHROPIC_API_KEY ??
      "";
    this.modelName = options?.model ?? "claude-3-5-sonnet-latest";
    this.endpoint =
      options?.endpoint ?? "https://api.anthropic.com/v1/messages";
    this.fetchFn = options?.fetchFn ?? globalThis.fetch;
  }

  private normalizeMessages(prompt: string | ModelMessage[]): {
    system?: string;
    messages: Array<{ role: "user" | "assistant"; content: string }>;
  } {
    if (typeof prompt === "string") {
      return { messages: [{ role: "user", content: prompt }] };
    }

    let system: string | undefined;
    const messages: Array<{ role: "user" | "assistant"; content: string }> = [];

    for (const msg of prompt) {
      if (msg.role === "system") {
        system = system ? `${system}\n\n${msg.content}` : msg.content;
      } else {
        messages.push({ role: msg.role, content: msg.content });
      }
    }

    return { system, messages };
  }

  async generateText(
    prompt: string | ModelMessage[],
    options?: ModelGenerateOptions,
  ): Promise<string> {
    if (!this.apiKey) {
      throw new Error(
        "AnthropicModel requires ANTHROPIC_AUTH_TOKEN or ANTHROPIC_API_KEY environment variable or apiKey in constructor.",
      );
    }

    const { system: parsedSystem, messages } = this.normalizeMessages(prompt);
    const systemPrompt = options?.systemPrompt ?? parsedSystem;

    const body: Record<string, unknown> = {
      model: this.modelName,
      max_tokens: options?.maxTokens ?? 2048,
      messages,
    };

    if (systemPrompt) {
      body.system = systemPrompt;
    }
    if (options?.temperature !== undefined) {
      body.temperature = options.temperature;
    }
    if (options?.stopSequences) {
      body.stop_sequences = options.stopSequences;
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "anthropic-version": "2023-06-01",
    };

    // Support both header formats depending on whether authToken or apiKey
    if (process.env.ANTHROPIC_AUTH_TOKEN && !process.env.ANTHROPIC_API_KEY) {
      headers["anthropic-auth-token"] = this.apiKey;
      headers["x-api-key"] = this.apiKey;
    } else {
      headers["x-api-key"] = this.apiKey;
    }

    const response = await this.fetchFn(this.endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Anthropic API error (${response.status}): ${errorText}`);
    }

    const data = (await response.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };

    const textBlock = data.content?.find((c) => c.type === "text");
    return textBlock?.text ?? "";
  }

  async generateStructured<T>(
    prompt: string | ModelMessage[],
    options?: ModelStructuredOptions<T>,
  ): Promise<T> {
    const jsonInstruction =
      "Respond ONLY with a valid JSON object matching the requested schema. Do not include explanation, greetings, or markdown code fences (```json).";

    const systemPrompt = options?.systemPrompt
      ? `${options.systemPrompt}\n\n${jsonInstruction}`
      : jsonInstruction;

    const raw = await this.generateText(prompt, {
      ...options,
      systemPrompt,
    });

    const cleaned = cleanJsonText(raw);
    try {
      return JSON.parse(cleaned) as T;
    } catch (err) {
      throw new Error(
        `Failed to parse structured JSON from AnthropicModel: ${err instanceof Error ? err.message : String(err)}. Raw output was: ${raw}`,
      );
    }
  }
}

export interface FetchModelOptions {
  apiKey?: string;
  model?: string;
  endpoint?: string;
  fetchFn?: typeof fetch;
  headers?: Record<string, string>;
}

export class FetchModel implements ModelAdapter {
  private apiKey: string;
  private modelName: string;
  private endpoint: string;
  private fetchFn: typeof fetch;
  private extraHeaders: Record<string, string>;

  constructor(options?: FetchModelOptions) {
    this.apiKey = options?.apiKey ?? process.env.OPENAI_API_KEY ?? "";
    this.modelName = options?.model ?? "gpt-4o-mini";
    this.endpoint =
      options?.endpoint ?? "https://api.openai.com/v1/chat/completions";
    this.fetchFn = options?.fetchFn ?? globalThis.fetch;
    this.extraHeaders = options?.headers ?? {};
  }

  private normalizeMessages(
    prompt: string | ModelMessage[],
    systemPrompt?: string,
  ): Array<{ role: string; content: string }> {
    const messages: Array<{ role: string; content: string }> = [];

    if (systemPrompt) {
      messages.push({ role: "system", content: systemPrompt });
    }

    if (typeof prompt === "string") {
      messages.push({ role: "user", content: prompt });
    } else {
      messages.push(...prompt);
    }

    return messages;
  }

  async generateText(
    prompt: string | ModelMessage[],
    options?: ModelGenerateOptions,
  ): Promise<string> {
    if (!this.apiKey && !this.extraHeaders["Authorization"]) {
      throw new Error(
        "FetchModel requires OPENAI_API_KEY environment variable or apiKey in constructor.",
      );
    }

    const messages = this.normalizeMessages(prompt, options?.systemPrompt);

    const body: Record<string, unknown> = {
      model: this.modelName,
      messages,
      max_tokens: options?.maxTokens ?? 2048,
    };

    if (options?.temperature !== undefined) {
      body.temperature = options.temperature;
    }
    if (options?.stopSequences) {
      body.stop = options.stopSequences;
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...this.extraHeaders,
    };

    if (this.apiKey) {
      headers["Authorization"] = `Bearer ${this.apiKey}`;
    }

    const response = await this.fetchFn(this.endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `FetchModel API error (${response.status}): ${errorText}`,
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    return data.choices?.[0]?.message?.content ?? "";
  }

  async generateStructured<T>(
    prompt: string | ModelMessage[],
    options?: ModelStructuredOptions<T>,
  ): Promise<T> {
    const jsonInstruction =
      "Respond ONLY with a valid JSON object matching the requested schema. Do not include markdown code blocks or explanatory text.";

    const systemPrompt = options?.systemPrompt
      ? `${options.systemPrompt}\n\n${jsonInstruction}`
      : jsonInstruction;

    const raw = await this.generateText(prompt, {
      ...options,
      systemPrompt,
    });

    const cleaned = cleanJsonText(raw);
    try {
      return JSON.parse(cleaned) as T;
    } catch (err) {
      throw new Error(
        `Failed to parse structured JSON from FetchModel: ${err instanceof Error ? err.message : String(err)}. Raw output was: ${raw}`,
      );
    }
  }
}

export const OpenAIModel = FetchModel;
