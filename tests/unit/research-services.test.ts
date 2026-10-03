import { describe, it, expect, vi } from "vitest";
import { OpenRouterModel } from "../../src/adapters/llm/openrouter.js";
import { ExaResearchTool } from "../../src/adapters/search/exa.js";

describe("Servicios reales de investigación", () => {
  it("activa el fallback cuando el JSON del principal no supera la validación de respaldo", async () => {
    const called: string[] = [];
    const model = new OpenRouterModel({
      apiKey: "test",
      invoke: async (id) => {
        called.push(id);
        return {
          text: JSON.stringify({ answer: called.length === 1 ? 99 : 42 }),
          inputTokens: 12,
          outputTokens: 8,
          costUsd: 0,
        };
      },
    });
    const answer = await model.generateStructured<{ answer: number }>(
      "Pregunta",
      {
        validate: (output) => {
          if (output.answer !== 42) throw new Error("Unsupported evidence");
        },
      },
    );
    expect(answer).toEqual({ answer: 42 });
    expect(called).toEqual([
      "inclusionai/ling-3.1-flash",
      "stealth/space-bunny-alpha",
    ]);
    expect(model.metrics[0]).toMatchObject({
      status: "failed",
      errorCode: "INVALID_OUTPUT",
    });
  });
  it("reserva salida para JSON controlando el razonamiento del principal y fallback", async () => {
    const bodies: Record<string, unknown>[] = [];
    const request = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (_url, init) => {
        bodies.push(JSON.parse(init!.body as string));
        return new Response(
          JSON.stringify({
            id: "test",
            object: "chat.completion",
            created: 1,
            model: bodies.at(-1)!.model,
            choices: [
              {
                index: 0,
                message: {
                  role: "assistant",
                  content: bodies.length === 1 ? "" : '{"ok":true}',
                },
                finish_reason: bodies.length === 1 ? "length" : "stop",
              },
            ],
            usage: {
              prompt_tokens: 12,
              completion_tokens: 8,
              total_tokens: 20,
              cost: 0,
            },
          }),
        );
      });
    try {
      expect(
        await new OpenRouterModel({ apiKey: "test" }).generateStructured(
          "Pregunta",
        ),
      ).toEqual({ ok: true });
      expect(bodies.map((b) => b.reasoning)).toEqual([
        { enabled: false },
        { effort: "low" },
      ]);
    } finally {
      request.mockRestore();
    }
  });
  it("conserva uso, coste y modelo efectivo de una respuesta OpenRouter procesada por LangChain", async () => {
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
      ),
    );
    try {
      const model = new OpenRouterModel({ apiKey: "test" });
      expect(await model.generateStructured("Pregunta")).toEqual({ ok: true });
      expect(model.metrics[0]).toMatchObject({
        model: "inclusionai/ling-3.1-flash",
        inputTokens: 123,
        outputTokens: 45,
        costUsd: 0.0004,
      });
    } finally {
      request.mockRestore();
    }
  });
  it("continúa con el fallback tras un fallo del principal y registra el modelo efectivo", async () => {
    const called: string[] = [];
    const model = new OpenRouterModel({
      apiKey: "test",
      models: ["inclusionai/ling-3.1-flash", "stealth/space-bunny-alpha"],
      invoke: async (id) => {
        called.push(id);
        if (called.length === 1) throw new Error("quota");
        return {
          text: '{"answer":42}',
          inputTokens: 12,
          outputTokens: 8,
          costUsd: 0.002,
        };
      },
    });
    expect(await model.generateStructured("Pregunta")).toEqual({ answer: 42 });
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
        costUsd: 0.002,
      },
    ]);
  });

  it("hace observable el fallo de toda la lista sin respuesta predeterminada", async () => {
    const model = new OpenRouterModel({
      apiKey: "test",
      invoke: async () => {
        throw new Error("unavailable");
      },
    });
    await expect(model.generateStructured("Pregunta")).rejects.toThrow(
      "All authorized models failed",
    );
    expect(model.metrics).toHaveLength(2);
  });

  it("usa Exa Auto y lee texto documental, sin convertir errores en búsquedas vacías", async () => {
    const bodies: unknown[] = [];
    const tool = new ExaResearchTool({
      apiKey: "test",
      fetchFn: async (url, init) => {
        bodies.push(JSON.parse(init!.body as string));
        return new Response(
          JSON.stringify({
            results: [
              {
                url: "https://example.org/report",
                title: "Informe",
                text: String(url).endsWith("/contents")
                  ? "La medición de consumo fue 42 kWh en 2025."
                  : undefined,
              },
            ],
          }),
        );
      },
    });
    expect(await tool.search("consumo")).toHaveLength(1);
    expect(
      (await tool.fetchPage("https://example.org/report")).content,
    ).toContain("42 kWh");
    expect(bodies).toEqual([
      {
        query: "consumo",
        type: "auto",
        numResults: 5,
        contents: { text: true },
      },
      { ids: ["https://example.org/report"], text: true },
    ]);
    const failing = new ExaResearchTool({
      apiKey: "test",
      fetchFn: async () => new Response("", { status: 503 }),
    });
    await expect(failing.search("consumo")).rejects.toThrow(
      "Exa search failed (503)",
    );
  });
});
