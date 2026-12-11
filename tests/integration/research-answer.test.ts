import { describe, it, expect } from "vitest";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  OpenRouterModel,
  DEFAULT_MODELS,
} from "../../src/adapters/llm/openrouter.js";
import { ExaResearchTool } from "../../src/adapters/search/exa.js";
import { startTestApp, submitAndWait } from "./helpers.js";

function makeStoryboard(title: string) {
  return {
    brief: {
      headline: title,
      dek: "Measured 2025 consumption compared against client baseline.",
      premiseVerdict: {
        status: "nuanced" as const,
        statusLabel: "Premise qualified",
        originalPremise: "Demand rises uniformly.",
        adjustedLens: "Self-consumption moderates net grid draw.",
      },
      executiveSummary:
        "Observed residential usage averaged 42.5 kWh in 2025 while the client reported 18 kWh.",
      dimensionStrip: [
        {
          sceneId: "scene-1",
          dimension: "Grid Demand",
          badgeLabel: "42.5 kWh",
          tone: "primary" as const,
          summary: "Verified 2025 baseline",
        },
      ],
    },
    scenes: [
      {
        id: "scene-1",
        dimension: "Grid Demand",
        title: "Observed consumption",
        summary: "Verified operator measurements.",
        dimensionIds: ["consumo"],
        claimIds: ["c1", "c2"],
        beats: [
          {
            id: "beat-1",
            lead: "Observed demand averaged 42.5 kWh.",
            body: "National usage stood at 42.5 kWh in 2025 compared with 18 kWh from the client.",
            focusIds: ["ree-2025", "client-2025"],
            claimIds: ["c1", "c2"],
          },
        ],
        visual: {
          kind: "magnitude_comparison" as const,
          title: "Key consumption figures",
          subtitle: "Observed 2025 baseline",
          unit: "kWh",
          items: [
            {
              id: "ree-2025",
              label: "Observed national",
              group: "measured" as const,
              value: 42.5,
              displayValue: "42.5 kWh",
              period: "2025",
              figureKind: "measurement" as const,
              tone: "primary" as const,
              sourceUrl: "https://ree.es/consumo-2025",
            },
            {
              id: "client-2025",
              label: "Client household",
              group: "measured" as const,
              value: 18,
              displayValue: "18 kWh",
              period: "2025",
              figureKind: "measurement" as const,
              tone: "contrast" as const,
              sourceUrl: "client:submission",
            },
          ],
        },
      },
    ],
  };
}

describe("createResearchApp: Encargo → Plan → Exa highlights → Síntesis + SourceVerification", () => {
  const brief = [
    "¿Cómo evoluciona el consumo eléctrico residencial en España?",
    "Audiencia: comité técnico",
    "Ámbito: España, 2024-2026",
    "Cliente: consumo propio 18 kWh.",
    "Año,Consumo",
    "2025,18",
  ].join("\n");

  const validPlan = {
    coreQuestion:
      "¿Cómo evoluciona el consumo eléctrico residencial en España?",
    premiseAnalysis: {
      statement: "El consumo residencial sube de forma uniforme.",
      isQuestionable: true,
      counterHypothesis: "El autoconsumo modera la demanda neta en red.",
    },
    dimensions: [
      {
        id: "consumo",
        name: "Consumo observado",
        description: "Medición histórica y proyecciones",
        keyQuestions: ["¿Cuál fue la variación en 2025?"],
        premisePitfalls: [],
      },
      {
        id: "hogar",
        name: "Autoconsumo doméstico",
        description: "Datos aportados por el cliente y cobertura externa",
        keyQuestions: ["¿Cómo se compara con los 18 kWh del cliente?"],
        premisePitfalls: [],
      },
    ],
    searchDirectives: [
      {
        id: "s1",
        dimensionId: "consumo",
        query: "consumo electrico residencial españa 2025",
        intent: "official_statistics" as const,
        rationale: "Obtener medición oficial",
      },
    ],
  };

  it("ejecuta el pipeline secuencial con Exa highlights, calcula isSingleSource y publica en /r/:id", async () => {
    const exaRequests: unknown[] = [];
    const app = await startTestApp({
      tools: () =>
        new ExaResearchTool({
          apiKey: "test-exa",
          fetchFn: async (_url, init) => {
            exaRequests.push(JSON.parse(init!.body as string));
            return new Response(
              JSON.stringify({
                results: [
                  {
                    url: "https://ree.es/consumo-2025",
                    title: "Informe REE 2025",
                    publishedDate: "2025-11-01",
                    highlights: ["El consumo observado en 2025 fue 42,5 kWh."],
                  },
                  {
                    url: "https://cnmc.es/proyeccion-2026",
                    title: "CNMC Proyección 2026",
                    publishedDate: "2025-12-01",
                    highlights: [
                      "La proyección para 2026 estima 40,0 kWh en hogares.",
                    ],
                  },
                ],
                costDollars: { total: 0.005 },
              }),
            );
          },
        }),
      model: () =>
        new OpenRouterModel({
          apiKey: "test-or",
          generateObjectFn: async ({ schema, options }) => {
            if (options.schemaName === "ResearchPlan") {
              return {
                object: schema.parse(validPlan),
                inputTokens: 20,
                outputTokens: 30,
                costUsd: 0.001,
              };
            }
            if (options.schemaName === "StoryReview") {
              return {
                object: schema.parse({
                  passed: true,
                  observations: [],
                  repairInstructions: [],
                }),
                inputTokens: 15,
                outputTokens: 15,
                costUsd: 0.001,
              };
            }
            if (options.schemaName === "Storyboard") {
              return {
                object: schema.parse(
                  makeStoryboard("Evolución del consumo residencial"),
                ),
                inputTokens: 25,
                outputTokens: 35,
                costUsd: 0.001,
              };
            }
            return {
              object: schema.parse({
                title: "Evolución del consumo residencial",
                claims: [
                  {
                    id: "c1",
                    dimensionId: "consumo",
                    statement: "El consumo observado fue 42,5 kWh en 2025.",
                    supportingSourceUrls: [
                      "https://ree.es/consumo-2025",
                      "https://cnmc.es/proyeccion-2026",
                    ],
                    citations: [
                      {
                        sourceUrl: "https://ree.es/consumo-2025",
                        quote: "El consumo observado en 2025 fue 42,5 kWh.",
                      },
                    ],
                    figures: [
                      {
                        id: "f1",
                        metricName: "Consumo observado",
                        value: 42.5,
                        unit: "kWh",
                        timeframe: "2025",
                        kind: "measurement",
                        sourceUrl: "https://ree.es/consumo-2025",
                        sourceName: "REE",
                      },
                    ],
                    category: "measurement",
                    confidence: "high",
                  },
                  {
                    id: "c2",
                    dimensionId: "hogar",
                    statement: "El cliente aporta 18 kWh en 2025.",
                    supportingSourceUrls: ["client:submission"],
                    citations: [
                      {
                        sourceUrl: "client:submission",
                        quote: "Cliente: consumo propio 18 kWh.",
                      },
                    ],
                    figures: [
                      {
                        id: "f2",
                        metricName: "Consumo propio",
                        value: 18,
                        unit: "kWh",
                        timeframe: "2025",
                        kind: "measurement",
                        sourceUrl: "client:submission",
                        sourceName: "Encargo",
                      },
                    ],
                    category: "client_data",
                    confidence: "moderate",
                  },
                ],
                disagreements: [],
                answer: [
                  {
                    text: "El consumo externo fue 42,5 kWh frente a los 18 kWh del cliente.",
                    claimIds: ["c1", "c2"],
                  },
                ],
                clientEvidenceEvaluation: {
                  confirmedPoints: [],
                  contextualizedPoints: ["18 kWh es dato propio del cliente."],
                },
                unresolvedGaps: [],
                premiseVerdict: "nuanced",
                verdictRationale: "Falta cobertura externa en autoconsumo.",
              }),
              inputTokens: 40,
              outputTokens: 60,
              costUsd: 0.002,
            };
          },
        }),
    });

    try {
      const { jobId, job } = await submitAndWait(app.baseUrl, brief);
      expect(job.status).toBe("completed");
      expect(exaRequests).toEqual([
        {
          query: "consumo electrico residencial españa 2025",
          type: "auto",
          numResults: 5,
          contents: { highlights: true },
        },
      ]);

      const result = job.result as {
        evidence: {
          claims: { id: string; isSingleSource: boolean }[];
          unresolvedGaps: string[];
        };
      };
      expect(result.evidence.claims[0].isSingleSource).toBe(false);
      expect(result.evidence.claims[1].isSingleSource).toBe(true);
      expect(
        result.evidence.unresolvedGaps.some((g) =>
          g.includes("Autoconsumo doméstico"),
        ),
      ).toBe(true);

      const pageRes = await fetch(`${app.baseUrl}/r/${jobId}`);
      expect(pageRes.status).toBe(200);
      expect(pageRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");
      const html = await pageRes.text();
      expect(html).toContain("Evolución del consumo residencial");
      expect(html).toContain("42.5 kWh");
      expect(html).toContain("Client evidence");

      const persisted = JSON.parse(
        await readFile(join(app.evidenceDir, `${jobId}.json`), "utf8"),
      ) as { status: string };
      expect(persisted.status).toBe("completed");
    } finally {
      await app.close();
    }
  });

  it("activa el fallback del modelo cuando SourceVerification rechaza una sourceUrl inventada", async () => {
    const synthesisModels: string[] = [];
    const app = await startTestApp({
      tools: () =>
        new ExaResearchTool({
          apiKey: "test-exa",
          fetchFn: async () =>
            new Response(
              JSON.stringify({
                results: [
                  {
                    url: "https://ree.es/consumo-2025",
                    title: "Informe REE 2025",
                    highlights: ["El consumo observado fue 42,5 kWh."],
                  },
                ],
              }),
            ),
        }),
      model: () =>
        new OpenRouterModel({
          apiKey: "test-or",
          generateObjectFn: async ({ model: modelId, schema, options }) => {
            if (options.schemaName === "ResearchPlan") {
              return {
                object: schema.parse(validPlan),
                inputTokens: 10,
                outputTokens: 10,
                costUsd: 0.001,
              };
            }
            if (options.schemaName === "StoryReview") {
              return {
                object: schema.parse({
                  passed: true,
                  observations: [],
                  repairInstructions: [],
                }),
                inputTokens: 10,
                outputTokens: 10,
                costUsd: 0.001,
              };
            }
            if (options.schemaName === "Storyboard") {
              return {
                object: schema.parse(
                  makeStoryboard("Consumo verificado tras fallback"),
                ),
                inputTokens: 10,
                outputTokens: 15,
                costUsd: 0.001,
              };
            }
            synthesisModels.push(modelId);
            const sourceUrl =
              synthesisModels.length === 1
                ? "https://inventada.example/hallucinated"
                : "https://ree.es/consumo-2025";
            return {
              object: schema.parse({
                title: "Consumo verificado tras fallback",
                claims: [
                  {
                    id: "c1",
                    dimensionId: "consumo",
                    statement: "El consumo observado fue 42,5 kWh.",
                    supportingSourceUrls: [sourceUrl],
                    citations: [{ sourceUrl, quote: "42,5 kWh" }],
                    figures: [],
                    category: "measurement",
                    confidence: "high",
                  },
                ],
                disagreements: [],
                answer: [{ text: "42,5 kWh observados.", claimIds: ["c1"] }],
                clientEvidenceEvaluation: {
                  confirmedPoints: [],
                  contextualizedPoints: [],
                },
                unresolvedGaps: [],
                premiseVerdict: "confirmed",
                verdictRationale: "Verificado tras fallback.",
              }),
              inputTokens: 15,
              outputTokens: 20,
              costUsd: 0.001,
            };
          },
        }),
    });

    try {
      const { job } = await submitAndWait(app.baseUrl, brief);
      expect(job.status).toBe("completed");
      expect(synthesisModels).toEqual([...DEFAULT_MODELS]);
      const metrics = job.metrics as {
        models: { model: string; status: string; errorCode?: string }[];
      };
      expect(
        metrics.models.some(
          (m) =>
            m.model === DEFAULT_MODELS[0] &&
            m.status === "failed" &&
            m.errorCode === "INVALID_OUTPUT",
        ),
      ).toBe(true);
    } finally {
      await app.close();
    }
  });

  it("falla de forma observable si todos los modelos incumplen SourceVerification", async () => {
    const app = await startTestApp({
      tools: () =>
        new ExaResearchTool({
          apiKey: "test-exa",
          fetchFn: async () =>
            new Response(
              JSON.stringify({
                results: [
                  {
                    url: "https://ree.es/consumo-2025",
                    title: "Informe REE 2025",
                    highlights: ["El consumo observado fue 42,5 kWh."],
                  },
                ],
              }),
            ),
        }),
      model: () =>
        new OpenRouterModel({
          apiKey: "test-or",
          generateObjectFn: async ({ schema, options }) => {
            if (options.schemaName === "ResearchPlan") {
              return {
                object: schema.parse(validPlan),
                inputTokens: 10,
                outputTokens: 10,
                costUsd: 0.001,
              };
            }
            return {
              object: schema.parse({
                title: "Inválido",
                claims: [
                  {
                    id: "c1",
                    dimensionId: "consumo",
                    statement: "Dato sin fuente real",
                    supportingSourceUrls: ["https://falsa.example/nope"],
                    citations: [
                      {
                        sourceUrl: "https://falsa.example/nope",
                        quote: "Inventada",
                      },
                    ],
                    figures: [],
                    category: "measurement",
                    confidence: "high",
                  },
                ],
                disagreements: [],
                answer: [{ text: "No válido.", claimIds: ["c1"] }],
                clientEvidenceEvaluation: {
                  confirmedPoints: [],
                  contextualizedPoints: [],
                },
                unresolvedGaps: [],
                premiseVerdict: "nuanced",
                verdictRationale: "No válido.",
              }),
              inputTokens: 10,
              outputTokens: 10,
              costUsd: 0.001,
            };
          },
        }),
    });

    try {
      const { jobId, job } = await submitAndWait(app.baseUrl, brief);
      expect(job.status).toBe("failed");
      expect(String(job.error)).toContain("All configured models failed");
      const pageRes = await fetch(`${app.baseUrl}/r/${jobId}`);
      expect(pageRes.status).toBe(502);
      const failHtml = await pageRes.text();
      expect(failHtml).toContain("Investigation failed");
      expect(failHtml).toContain("vc-desk-box");
      expect(failHtml).toContain("Back to submission");
    } finally {
      await app.close();
    }
  });

  it("renders minimal English Variant C Briefing Desk landing page at / without sample or example cards", async () => {
    const app = await startTestApp({
      tools: () => new ExaResearchTool({ apiKey: "test-exa" }),
      model: () => new OpenRouterModel({ apiKey: "test-or" }),
    });

    try {
      const res = await fetch(`${app.baseUrl}/`);
      expect(res.status).toBe(200);
      expect(res.headers.get("x-robots-tag")).toBe("noindex, nofollow");
      const html = await res.text();

      expect(html).toContain('<html lang="en">');
      expect(html).toContain("Source Serif 4");
      expect(html).toContain("IBM Plex Sans");
      expect(html).toContain('<script src="/assets/client.js" defer></script>');

      // Minimal Variant C Briefing Desk composer
      expect(html).toContain("vc-topbar");
      expect(html).toContain("GoodQuestion");
      expect(html).toContain("vc-desk-box");
      expect(html).toContain("<textarea");
      expect(html).toContain('name="text"');
      expect(html).toContain("Investigate question");

      // Strictly omit sample briefing button, example cards, and Spanish copy
      expect(html).not.toContain("Read sample briefing");
      expect(html).not.toContain("Tu encargo");
      expect(html).not.toContain("Investigar pregunta");
      expect(html).not.toContain("Una pregunta");
      expect(html).not.toContain("Las buenas preguntas");
      expect(html).not.toContain("Fuentes consultadas ·");
    } finally {
      await app.close();
    }
  });

  it("devuelve 400 en encargo vacío o >10 MB y 404 en jobId inexistente", async () => {
    const app = await startTestApp({
      tools: () => new ExaResearchTool({ apiKey: "test-exa" }),
      model: () => new OpenRouterModel({ apiKey: "test-or" }),
    });

    try {
      const emptyRes = await fetch(`${app.baseUrl}/api/submissions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: "   " }),
      });
      expect(emptyRes.status).toBe(400);
      expect(emptyRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");
      expect((await emptyRes.json()) as { error: string }).toEqual({
        error: "Submission must be non-empty text under 10 MB.",
      });

      const oversizedText = "a".repeat(10 * 1024 * 1024 + 64);
      const bigRes = await fetch(`${app.baseUrl}/api/submissions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: oversizedText }),
      });
      expect(bigRes.status).toBe(400);

      const missingId = "a".repeat(48);
      const apiMissing = await fetch(
        `${app.baseUrl}/api/submissions/${missingId}`,
      );
      expect(apiMissing.status).toBe(404);
      expect((await apiMissing.json()) as { error: string }).toEqual({
        error: "Investigation not found.",
      });
      const storyMissing = await fetch(`${app.baseUrl}/r/${missingId}`);
      expect(storyMissing.status).toBe(404);
      const invalidRoute = await fetch(`${app.baseUrl}/r/nonexistent-id`);
      expect(invalidRoute.status).toBe(404);
    } finally {
      await app.close();
    }
  });
});
