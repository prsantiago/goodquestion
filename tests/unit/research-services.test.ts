import { describe, it, expect, vi } from "vitest";
import { z } from "zod";
import {
  OpenRouterModel,
  DEFAULT_MODELS,
} from "../../src/adapters/llm/openrouter.js";
import { ExaResearchTool } from "../../src/adapters/search/exa.js";

describe("Servicios reales de investigación", () => {
  it("activa el fallback cuando el JSON del principal no supera la validación semántica", async () => {
    const called: string[] = [];
    const schema = z.object({ answer: z.number() });
    const model = new OpenRouterModel({
      apiKey: "test",
      generateObjectFn: async ({ model: id, schema: s }) => {
        called.push(id);
        const raw = { answer: called.length === 1 ? 99 : 42 };
        return {
          object: s.parse(raw),
          inputTokens: 12,
          outputTokens: 8,
          costUsd: 0,
        };
      },
    });
    const answer = await model.generateStructured("Pregunta", {
      schema,
      validate: (output) => {
        if (output.answer !== 42) throw new Error("Unsupported evidence");
      },
    });
    expect(answer).toEqual({ answer: 42 });
    expect(called).toEqual([...DEFAULT_MODELS]);
    expect(model.metrics[0]).toMatchObject({
      model: DEFAULT_MODELS[0],
      status: "failed",
      errorCode: "INVALID_OUTPUT",
    });
    expect(model.metrics[1]).toMatchObject({
      model: DEFAULT_MODELS[1],
      status: "completed",
      inputTokens: 12,
      outputTokens: 8,
      costUsd: 0,
    });
  });

  it("conserva uso, coste y modelo efectivo con Vercel AI SDK y OpenRouter", async () => {
    const schema = z.object({ ok: z.boolean() });
    const request = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          id: "completion-test",
          object: "chat.completion",
          created: 1,
          model: "inclusionai/ling-3.1-flash",
          choices: [
            {
              index: 0,
              message: { role: "assistant", content: '{"ok":true}' },
              finish_reason: "stop",
            },
          ],
          usage: {
            prompt_tokens: 123,
            completion_tokens: 45,
            total_tokens: 168,
            cost: 0.0004,
          },
        }),
        { headers: { "content-type": "application/json" } },
      ),
    );
    try {
      const model = new OpenRouterModel({ apiKey: "test", stage: "planning" });
      expect(await model.generateStructured("Pregunta", { schema })).toEqual({
        ok: true,
      });
      expect(model.metrics[0]).toMatchObject({
        model: "inclusionai/ling-3.1-flash",
        status: "completed",
        stage: "planning",
        inputTokens: 123,
        outputTokens: 45,
        costUsd: 0.0004,
      });
      expect(typeof model.metrics[0].durationMs).toBe("number");
    } finally {
      request.mockRestore();
    }
  });

  it("continúa con el fallback tras un fallo del principal y registra el modelo efectivo", async () => {
    const called: string[] = [];
    const schema = z.object({ answer: z.number() });
    const model = new OpenRouterModel({
      apiKey: "test",
      models: ["inclusionai/ling-3.1-flash", "stealth/space-bunny-alpha"],
      generateObjectFn: async ({ model: id, schema: s }) => {
        called.push(id);
        if (called.length === 1) throw new Error("quota");
        return {
          object: s.parse({ answer: 42 }),
          inputTokens: 12,
          outputTokens: 8,
          costUsd: 0.002,
        };
      },
    });
    expect(await model.generateStructured("Pregunta", { schema })).toEqual({
      answer: 42,
    });
    expect(called).toEqual([
      "inclusionai/ling-3.1-flash",
      "stealth/space-bunny-alpha",
    ]);
    expect(model.metrics).toMatchObject([
      { status: "failed" },
      {
        model: "stealth/space-bunny-alpha",
        status: "completed",
        inputTokens: 12,
        outputTokens: 8,
        costUsd: 0.002,
      },
    ]);
  });

  it("hace observable el fallo de toda la lista sin respuesta predeterminada", async () => {
    const schema = z.object({ ok: z.boolean() });
    const model = new OpenRouterModel({
      apiKey: "test",
      generateObjectFn: async () => {
        throw new Error("unavailable");
      },
    });
    await expect(
      model.generateStructured("Pregunta", { schema }),
    ).rejects.toThrow("All configured models failed");
    expect(model.metrics).toHaveLength(2);
    expect(model.metrics.every((m) => m.status === "failed")).toBe(true);
  });

  it("usa Exa Search con contents.highlights: true en una única llamada y acota fragmentos", async () => {
    const requests: { url: string; body: unknown }[] = [];
    const longHighlight = "A".repeat(3000);
    const tool = new ExaResearchTool({
      apiKey: "test",
      fetchFn: async (url, init) => {
        requests.push({
          url: String(url),
          body: JSON.parse(init!.body as string),
        });
        return new Response(
          JSON.stringify({
            results: [
              {
                url: "https://example.org/report",
                title: "Informe",
                publishedDate: "2025-01-15",
                author: "Instituto Energía",
                highlights: [
                  "La medición de consumo fue 42 kWh en 2025.",
                  longHighlight,
                ],
              },
            ],
            costDollars: { total: 0.005 },
          }),
        );
      },
    });

    const results = await tool.search("consumo");
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      url: "https://example.org/report",
      title: "Informe",
      sourceDomain: "example.org",
      publishedDate: "2025-01-15",
      author: "Instituto Energía",
    });
    expect(results[0].highlights[0]).toContain("42 kWh");
    expect(results[0].snippet.length).toBeLessThanOrEqual(2000);
    expect("fetchPage" in tool).toBe(false);
    expect(requests).toEqual([
      {
        url: "https://api.exa.ai/search",
        body: {
          query: "consumo",
          type: "auto",
          numResults: 5,
          contents: { highlights: true },
        },
      },
    ]);
    expect(tool.metrics).toMatchObject([
      {
        tool: "exa.search",
        input: "consumo",
        resultsCount: 1,
        status: "completed",
        costUsd: 0.005,
      },
    ]);

    const failing = new ExaResearchTool({
      apiKey: "test",
      fetchFn: async () => new Response("", { status: 503 }),
    });
    await expect(failing.search("consumo")).rejects.toThrow(
      "Exa search failed (503)",
    );
    expect(failing.metrics[0]).toMatchObject({
      tool: "exa.search",
      resultsCount: 0,
      status: "failed",
    });
  });

  it("usa mode json, limita reasoning max_tokens (1024 en low) y clasifica AI_NoObjectGeneratedError como INVALID_OUTPUT", async () => {
    const schema = z.object({ ok: z.boolean() });
    const capturedBodies: Record<string, unknown>[] = [];
    const request = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (_url, init) => {
        capturedBodies.push(
          JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>,
        );
        return new Response(
          JSON.stringify({
            id: "completion-reasoning-test",
            object: "chat.completion",
            created: 1,
            model: "inclusionai/ling-3.2-flash:free",
            choices: [
              {
                index: 0,
                message: { role: "assistant", content: '{"ok":true}' },
                finish_reason: "stop",
              },
            ],
            usage: {
              prompt_tokens: 10,
              completion_tokens: 5,
              total_tokens: 15,
            },
          }),
          { headers: { "content-type": "application/json" } },
        );
      });
    try {
      const defaultModel = new OpenRouterModel({
        apiKey: "test",
        models: ["inclusionai/ling-3.2-flash:free"],
      });
      await defaultModel.generateStructured("Pregunta", { schema });
      expect(capturedBodies[0]?.reasoning).toEqual({ max_tokens: 2048 });
      expect(capturedBodies[0]?.temperature).toBe(0.2);
      expect(capturedBodies[0]?.response_format).toMatchObject({
        type: "json_schema",
      });
      expect(Number(capturedBodies[0]?.max_tokens)).toBeGreaterThanOrEqual(
        16384,
      );

      const noReasoningModel = new OpenRouterModel({
        apiKey: "test",
        models: ["inclusionai/ling-3.2-flash:free"],
        reasoningEffort: "none",
      });
      await noReasoningModel.generateStructured("Pregunta", { schema });
      expect(capturedBodies[1]?.reasoning).toEqual({
        enabled: false,
        effort: "none",
      });
    } finally {
      request.mockRestore();
    }

    const parseErrorModel = new OpenRouterModel({
      apiKey: "test",
      models: ["inclusionai/ling-3.2-flash:free"],
      generateObjectFn: async () => {
        const err = new Error(
          "No object generated: could not parse the response.",
        );
        err.name = "AI_NoObjectGeneratedError";
        throw err;
      },
    });
    await expect(
      parseErrorModel.generateStructured("Pregunta", { schema }),
    ).rejects.toThrow();
    expect(parseErrorModel.metrics[0]?.errorCode).toBe("INVALID_OUTPUT");
  });

  it("registra métrica fallida y log estructurado cuando reasoning falla con INVALID_OUTPUT o TIMEOUT y reintenta sin reasoning", async () => {
    const schema = z.object({ ok: z.boolean() });
    const capturedBodies: Record<string, unknown>[] = [];
    let callCount = 0;
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    const request = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (_url, init) => {
        callCount++;
        capturedBodies.push(
          JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>,
        );
        if (callCount === 1) {
          return new Response(
            JSON.stringify({
              id: "completion-bad-reasoning",
              object: "chat.completion",
              created: 1,
              model: "inclusionai/ling-3.2-flash:free",
              choices: [
                {
                  index: 0,
                  message: { role: "assistant", content: "not-valid-json{" },
                  finish_reason: "stop",
                },
              ],
              usage: {
                prompt_tokens: 30,
                completion_tokens: 15,
                total_tokens: 45,
              },
            }),
            { headers: { "content-type": "application/json" } },
          );
        }
        return new Response(
          JSON.stringify({
            id: "completion-retry-ok",
            object: "chat.completion",
            created: 2,
            model: "inclusionai/ling-3.2-flash:free",
            choices: [
              {
                index: 0,
                message: { role: "assistant", content: '{"ok":true}' },
                finish_reason: "stop",
              },
            ],
            usage: {
              prompt_tokens: 25,
              completion_tokens: 10,
              total_tokens: 35,
              cost: 0.0002,
            },
          }),
          { headers: { "content-type": "application/json" } },
        );
      });

    try {
      const model = new OpenRouterModel({
        apiKey: "test",
        models: ["inclusionai/ling-3.2-flash:free"],
        stage: "synthesis",
        reasoningEffort: "low",
      });
      expect(await model.generateStructured("Pregunta", { schema })).toEqual({
        ok: true,
      });
      expect(capturedBodies[0]?.reasoning).toEqual({ max_tokens: 2048 });
      expect(capturedBodies[1]?.reasoning).toEqual({
        enabled: false,
        effort: "none",
      });
      expect(model.metrics).toHaveLength(2);
      expect(model.metrics[0]).toMatchObject({
        model: "inclusionai/ling-3.2-flash:free",
        status: "failed",
        errorCode: "INVALID_OUTPUT",
        stage: "synthesis",
      });
      expect(typeof model.metrics[0].durationMs).toBe("number");
      expect(model.metrics[1]).toMatchObject({
        model: "inclusionai/ling-3.2-flash:free",
        status: "completed",
        stage: "synthesis",
        inputTokens: 25,
        outputTokens: 10,
        costUsd: 0.0002,
      });
      expect(errorLog).toHaveBeenCalledWith(
        expect.stringContaining("INVALID_OUTPUT"),
      );
      expect(errorLog).toHaveBeenCalledWith(
        expect.stringContaining("reasoning=low"),
      );

      // Timeout case
      errorLog.mockClear();
      callCount = 0;
      request.mockImplementation(async () => {
        callCount++;
        if (callCount === 1) {
          const timeoutErr = new Error(
            "The operation was aborted due to timeout",
          );
          timeoutErr.name = "TimeoutError";
          throw timeoutErr;
        }
        return new Response(
          JSON.stringify({
            id: "completion-timeout-retry-ok",
            object: "chat.completion",
            created: 3,
            model: "inclusionai/ling-3.2-flash:free",
            choices: [
              {
                index: 0,
                message: { role: "assistant", content: '{"ok":true}' },
                finish_reason: "stop",
              },
            ],
            usage: {
              prompt_tokens: 10,
              completion_tokens: 5,
              total_tokens: 15,
            },
          }),
          { headers: { "content-type": "application/json" } },
        );
      });

      const timeoutModel = new OpenRouterModel({
        apiKey: "test",
        models: ["inclusionai/ling-3.2-flash:free"],
        stage: "planning",
        reasoningEffort: "low",
      });
      expect(
        await timeoutModel.generateStructured("Pregunta", { schema }),
      ).toEqual({ ok: true });
      expect(timeoutModel.metrics).toHaveLength(2);
      expect(timeoutModel.metrics[0]).toMatchObject({
        model: "inclusionai/ling-3.2-flash:free",
        status: "failed",
        errorCode: "TIMEOUT",
        stage: "planning",
      });
      expect(timeoutModel.metrics[1]).toMatchObject({
        model: "inclusionai/ling-3.2-flash:free",
        status: "completed",
        stage: "planning",
      });
      expect(errorLog).toHaveBeenCalledWith(expect.stringContaining("TIMEOUT"));
    } finally {
      request.mockRestore();
      errorLog.mockRestore();
    }
  });
});
