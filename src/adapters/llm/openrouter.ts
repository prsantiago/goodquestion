import { generateObject } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { z } from "zod";
import type {
  ModelAdapter,
  ModelMessage,
  ModelStructuredOptions,
} from "../../domain/model.js";

export const DEFAULT_MODELS = [
  "inclusionai/ling-3.2-flash:free",
  "nvidia/nemotron-3.5-super-vl:free",
] as const;

export interface ModelMetric {
  model: string;
  status: "completed" | "failed";
  durationMs: number;
  inputTokens: number | null;
  outputTokens: number | null;
  costUsd: number | null;
  requestedModel?: string;
  errorCode?: string;
  stage?: string;
}

export interface GeneratedObjectCompletion<T> {
  object: T;
  model?: string;
  inputTokens: number | null;
  outputTokens: number | null;
  costUsd: number | null;
}

class InvalidModelOutput extends Error {}

export const REASONING_EFFORTS = [
  "none",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
] as const;

export type ReasoningEffort = (typeof REASONING_EFFORTS)[number];

export interface OpenRouterOptions {
  apiKey: string;
  models?: string[];
  stage?: string;
  reasoningEffort?: ReasoningEffort;
  generateObjectFn?: <T>(params: {
    model: string;
    messages: ModelMessage[];
    schema: z.ZodType<T>;
    options: ModelStructuredOptions<T>;
  }) => Promise<GeneratedObjectCompletion<T>>;
}

export function parseReasoningEffort(raw?: string): ReasoningEffort {
  const normalized = raw?.trim().toLowerCase();
  if (normalized && REASONING_EFFORTS.includes(normalized as ReasoningEffort)) {
    return normalized as ReasoningEffort;
  }
  return "low";
}

const REASONING_MAX_TOKENS: Record<Exclude<ReasoningEffort, "none">, number> = {
  minimal: 1024,
  low: 2048,
  medium: 4096,
  high: 6144,
  xhigh: 8192,
};

function classifyErrorCode(err: unknown): string {
  if (err instanceof InvalidModelOutput) return "INVALID_OUTPUT";
  const status =
    typeof (err as { statusCode?: unknown })?.statusCode === "number"
      ? (err as { statusCode: number }).statusCode
      : undefined;
  const name = String((err as { name?: unknown })?.name ?? "");
  const message = `${name} ${String((err as { message?: unknown })?.message ?? err)}`;
  if (status === 429 || /rate limit/i.test(message)) return "RATE_LIMITED";
  if (status === 402 || /afford|credit|quota/i.test(message))
    return "MODEL_UNAVAILABLE";
  if (status === 401 || status === 403 || /api key|unauthorized/i.test(message))
    return "AUTH_ERROR";
  if (/timeout|abort/i.test(message)) return "TIMEOUT";
  if (
    /schema|validation|NoObjectGeneratedError|could not parse|JSON/i.test(
      message,
    )
  )
    return "INVALID_OUTPUT";
  return "MODEL_UNAVAILABLE";
}

function extractErrorUsage(err: unknown): {
  model?: string;
  inputTokens: number | null;
  outputTokens: number | null;
  costUsd: number | null;
} {
  const rec = err as {
    response?: { modelId?: string };
    usage?: { inputTokens?: number; outputTokens?: number };
    providerMetadata?: { openrouter?: { usage?: { cost?: number } } };
  };
  return {
    model:
      typeof rec?.response?.modelId === "string"
        ? rec.response.modelId
        : undefined,
    inputTokens:
      typeof rec?.usage?.inputTokens === "number"
        ? rec.usage.inputTokens
        : null,
    outputTokens:
      typeof rec?.usage?.outputTokens === "number"
        ? rec.usage.outputTokens
        : null,
    costUsd:
      typeof rec?.providerMetadata?.openrouter?.usage?.cost === "number"
        ? rec.providerMetadata.openrouter.usage.cost
        : null,
  };
}

export class OpenRouterModel implements ModelAdapter {
  readonly metrics: ModelMetric[] = [];
  private readonly models: string[];

  constructor(private readonly options: OpenRouterOptions) {
    if (!options.apiKey.trim())
      throw new Error("OPENROUTER_API_KEY is required");
    this.models = options.models ?? [...DEFAULT_MODELS];
    if (!this.models.length) {
      throw new Error("At least one model must be configured");
    }
  }

  private async invokeStructured<T>(
    modelId: string,
    messages: ModelMessage[],
    schema: z.ZodType<T>,
    options: ModelStructuredOptions<T>,
    attemptStarted: number,
    onRetryStart: () => void,
  ): Promise<GeneratedObjectCompletion<T>> {
    if (this.options.generateObjectFn) {
      return this.options.generateObjectFn({
        model: modelId,
        messages,
        schema,
        options,
      });
    }

    const openrouter = createOpenRouter({
      apiKey: this.options.apiKey,
      headers: { "X-Title": "GoodQuestion" },
    });

    const effort =
      this.options.reasoningEffort ??
      parseReasoningEffort(process.env.GOODQUESTION_REASONING_EFFORT);
    const callWithReasoning = async (
      reasoningConfig:
        { enabled: false; effort: "none" } | { max_tokens: number },
      timeoutMs: number,
    ) =>
      generateObject({
        model: openrouter(modelId, {
          reasoning: reasoningConfig,
          extraBody: { stop: ["\n\n\n\n", " \n \n \n \n"] },
        }),
        schema,
        schemaName: options.schemaName,
        schemaDescription: options.schemaDescription,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        temperature: options.temperature ?? 0.2,
        frequencyPenalty: 0.1,
        maxOutputTokens: options.maxTokens ?? 16384,
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(timeoutMs),
      });

    let result;
    if (effort === "none") {
      result = await callWithReasoning(
        { enabled: false, effort: "none" },
        options.timeoutMs ?? 90_000,
      );
    } else {
      try {
        result = await callWithReasoning(
          { max_tokens: REASONING_MAX_TOKENS[effort] },
          Math.min(options.timeoutMs ?? 45_000, 45_000),
        );
      } catch (err) {
        const code = classifyErrorCode(err);
        if (code !== "INVALID_OUTPUT" && code !== "TIMEOUT") throw err;
        const message = err instanceof Error ? err.message : String(err);
        const errUsage = extractErrorUsage(err);
        this.metrics.push({
          model: errUsage.model || modelId,
          requestedModel:
            errUsage.model && errUsage.model !== modelId ? modelId : undefined,
          status: "failed",
          durationMs: Date.now() - attemptStarted,
          inputTokens: errUsage.inputTokens,
          outputTokens: errUsage.outputTokens,
          costUsd: errUsage.costUsd,
          errorCode: code,
          stage: this.options.stage,
        });
        console.error(
          `[${new Date().toISOString()}] [LLM-ERROR] ${modelId} failed with reasoning=${effort} (${code}): ${message}. Retrying without reasoning...`,
        );
        onRetryStart();
        result = await callWithReasoning(
          { enabled: false, effort: "none" },
          options.timeoutMs ?? 90_000,
        );
      }
    }

    const orMeta = result.providerMetadata?.openrouter as
      { usage?: { cost?: number } } | undefined;

    return {
      object: result.object,
      model: result.response?.modelId ?? modelId,
      inputTokens: result.usage?.inputTokens ?? null,
      outputTokens: result.usage?.outputTokens ?? null,
      costUsd: orMeta?.usage?.cost ?? null,
    };
  }

  async generateStructured<T>(
    prompt: string | ModelMessage[],
    options: ModelStructuredOptions<T> = {},
  ): Promise<T> {
    const schema = (options.schema ?? z.any()) as z.ZodType<T>;
    const messages: ModelMessage[] =
      typeof prompt === "string"
        ? [{ role: "user", content: prompt }]
        : [...prompt];
    if (options.systemPrompt) {
      messages.unshift({ role: "system", content: options.systemPrompt });
    }

    const errors: string[] = [];
    for (const modelId of this.models) {
      let attemptStarted = Date.now();
      let completion: GeneratedObjectCompletion<T> | undefined;
      console.log(
        `[${new Date().toISOString()}] [LLM] Invoking ${modelId} (${this.options.stage ?? "general"})...`,
      );
      try {
        completion = await this.invokeStructured(
          modelId,
          messages,
          schema,
          options,
          attemptStarted,
          () => {
            attemptStarted = Date.now();
          },
        );
        if (options.validate) {
          try {
            options.validate(completion.object);
          } catch (err) {
            throw new InvalidModelOutput(
              err instanceof Error ? err.message : String(err),
            );
          }
        }
        const durationMs = Date.now() - attemptStarted;
        const effectiveModel = completion.model || modelId;
        this.metrics.push({
          model: effectiveModel,
          requestedModel: effectiveModel !== modelId ? modelId : undefined,
          status: "completed",
          durationMs,
          inputTokens: completion.inputTokens,
          outputTokens: completion.outputTokens,
          costUsd: completion.costUsd,
          stage: this.options.stage,
        });
        console.log(
          `[${new Date().toISOString()}] [LLM] ${effectiveModel} completed in ${durationMs}ms (${completion.inputTokens ?? "?"} in / ${completion.outputTokens ?? "?"} out)`,
        );
        return completion.object;
      } catch (err) {
        const errorCode = classifyErrorCode(err);
        const message = err instanceof Error ? err.message : String(err);
        const errUsage = extractErrorUsage(err);
        const effectiveModel = completion?.model || errUsage.model || modelId;
        this.metrics.push({
          model: effectiveModel,
          requestedModel: effectiveModel !== modelId ? modelId : undefined,
          status: "failed",
          durationMs: Date.now() - attemptStarted,
          inputTokens: completion?.inputTokens ?? errUsage.inputTokens,
          outputTokens: completion?.outputTokens ?? errUsage.outputTokens,
          costUsd: completion?.costUsd ?? errUsage.costUsd,
          errorCode,
          stage: this.options.stage,
        });
        console.error(
          `[${new Date().toISOString()}] [LLM-ERROR] ${modelId} failed (${errorCode}): ${message}`,
        );
        errors.push(`${modelId}: ${message}`);
      }
    }

    throw new Error(`All configured models failed: ${errors.join(" | ")}`);
  }
}
