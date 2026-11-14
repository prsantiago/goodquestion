import { generateObject } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { z } from "zod";
import type {
  ModelAdapter,
  ModelMessage,
  ModelStructuredOptions,
} from "../../domain/model.js";

export const AUTHORIZED_MODELS = [
  "inclusionai/ling-3.1-flash",
  "stealth/space-bunny-alpha",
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

export interface OpenRouterOptions {
  apiKey: string;
  models?: string[];
  stage?: string;
  generateObjectFn?: <T>(params: {
    model: string;
    messages: ModelMessage[];
    schema: z.ZodType<T>;
    options: ModelStructuredOptions<T>;
  }) => Promise<GeneratedObjectCompletion<T>>;
}

function classifyErrorCode(err: unknown): string {
  if (err instanceof InvalidModelOutput) return "INVALID_OUTPUT";
  const status =
    typeof (err as { statusCode?: unknown })?.statusCode === "number"
      ? (err as { statusCode: number }).statusCode
      : undefined;
  const message = String((err as { message?: unknown })?.message ?? err);
  if (status === 429 || /rate limit/i.test(message)) return "RATE_LIMITED";
  if (status === 402 || /afford|credit|quota/i.test(message))
    return "MODEL_UNAVAILABLE";
  if (status === 401 || status === 403 || /api key|unauthorized/i.test(message))
    return "AUTH_ERROR";
  if (/timeout|abort/i.test(message)) return "TIMEOUT";
  if (/schema|validation|NoObjectGeneratedError|JSON/i.test(message))
    return "INVALID_OUTPUT";
  return "MODEL_UNAVAILABLE";
}

export class OpenRouterModel implements ModelAdapter {
  readonly metrics: ModelMetric[] = [];
  private readonly models: string[];

  constructor(private readonly options: OpenRouterOptions) {
    if (!options.apiKey.trim())
      throw new Error("OPENROUTER_API_KEY is required");
    this.models = options.models ?? [...AUTHORIZED_MODELS];
    if (
      !this.models.length ||
      this.models.some(
        (m) =>
          !AUTHORIZED_MODELS.includes(m as (typeof AUTHORIZED_MODELS)[number]),
      )
    ) {
      throw new Error("Only user-authorized models may be configured");
    }
  }

  private async invokeStructured<T>(
    modelId: string,
    messages: ModelMessage[],
    schema: z.ZodType<T>,
    options: ModelStructuredOptions<T>,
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

    const reasoning =
      modelId === "inclusionai/ling-3.1-flash"
        ? { enabled: false, effort: "none" as const }
        : { effort: "low" as const };

    const result = await generateObject({
      model: openrouter(modelId, { reasoning }),
      schema,
      schemaName: options.schemaName,
      schemaDescription: options.schemaDescription,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      temperature: options.temperature ?? 0,
      maxOutputTokens: options.maxTokens ?? 4096,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(240000),
    });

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
      const started = Date.now();
      let completion: GeneratedObjectCompletion<T> | undefined;
      console.log(
        `[${new Date().toISOString()}] [LLM] Invocando ${modelId} (${this.options.stage ?? "general"})...`,
      );
      try {
        completion = await this.invokeStructured(
          modelId,
          messages,
          schema,
          options,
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
        const durationMs = Date.now() - started;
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
          `[${new Date().toISOString()}] [LLM] ${effectiveModel} completado en ${durationMs}ms (${completion.inputTokens ?? "?"} in / ${completion.outputTokens ?? "?"} out)`,
        );
        return completion.object;
      } catch (err) {
        const errorCode = classifyErrorCode(err);
        const message = err instanceof Error ? err.message : String(err);
        this.metrics.push({
          model: completion?.model || modelId,
          status: "failed",
          durationMs: Date.now() - started,
          inputTokens: completion?.inputTokens ?? null,
          outputTokens: completion?.outputTokens ?? null,
          costUsd: completion?.costUsd ?? null,
          errorCode,
          stage: this.options.stage,
        });
        console.error(
          `[${new Date().toISOString()}] [LLM-ERROR] ${modelId} falló (${errorCode}): ${message}`,
        );
        errors.push(`${modelId}: ${message}`);
      }
    }

    throw new Error(`All authorized models failed: ${errors.join(" | ")}`);
  }
}
