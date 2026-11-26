import { describe, it, expect, vi } from "vitest";
import { z } from "zod";
import { OpenRouterModel } from "../../src/adapters/llm/openrouter.js";

describe("OpenRouterModel failed-attempt telemetry", () => {
  it("preserva inputTokens, outputTokens, costUsd y requestedModel cuando un intento falla con metadatos de uso", async () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    const schema = z.object({ ok: z.boolean() });
    const model = new OpenRouterModel({
      apiKey: "test",
      models: ["openrouter/auto"],
      stage: "storytelling",
      generateObjectFn: async () => {
        const err = Object.assign(
          new Error("No object generated: could not parse the response."),
          {
            name: "AI_NoObjectGeneratedError",
            response: { modelId: "inclusionai/ling-3.2-flash:free" },
            usage: { inputTokens: 140, outputTokens: 55 },
            providerMetadata: { openrouter: { usage: { cost: 0.0007 } } },
          },
        );
        throw err;
      },
    });

    try {
      await expect(
        model.generateStructured("Pregunta", { schema }),
      ).rejects.toThrow("All configured models failed");

      expect(model.metrics).toHaveLength(1);
      expect(model.metrics[0]).toMatchObject({
        model: "inclusionai/ling-3.2-flash:free",
        requestedModel: "openrouter/auto",
        status: "failed",
        inputTokens: 140,
        outputTokens: 55,
        costUsd: 0.0007,
        errorCode: "INVALID_OUTPUT",
        stage: "storytelling",
      });
    } finally {
      errorLog.mockRestore();
    }
  });

  it("preserva telemetría de completion y requestedModel cuando falla options.validate", async () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    const schema = z.object({ ok: z.boolean() });
    const model = new OpenRouterModel({
      apiKey: "test",
      models: ["openrouter/auto"],
      stage: "synthesizing",
      generateObjectFn: async () => ({
        object: { ok: false },
        model: "nvidia/nemotron-3.5-super-vl:free",
        inputTokens: 80,
        outputTokens: 30,
        costUsd: 0.0003,
      }),
    });

    try {
      await expect(
        model.generateStructured("Pregunta", {
          schema,
          validate: (obj) => {
            if (!obj.ok) throw new Error("Semantic rejection");
          },
        }),
      ).rejects.toThrow("All configured models failed");

      expect(model.metrics).toHaveLength(1);
      expect(model.metrics[0]).toMatchObject({
        model: "nvidia/nemotron-3.5-super-vl:free",
        requestedModel: "openrouter/auto",
        status: "failed",
        inputTokens: 80,
        outputTokens: 30,
        costUsd: 0.0003,
        errorCode: "INVALID_OUTPUT",
        stage: "synthesizing",
      });
    } finally {
      errorLog.mockRestore();
    }
  });
});
