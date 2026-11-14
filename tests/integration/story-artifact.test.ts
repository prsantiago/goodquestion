import { describe, it, expect } from "vitest";
import type { AddressInfo } from "node:net";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createResearchApp } from "../../src/server/research-app.js";
import { OpenRouterModel } from "../../src/adapters/llm/openrouter.js";
import { ExaResearchTool } from "../../src/adapters/search/exa.js";

async function startTestApp(options: {
  model: () => OpenRouterModel;
  tools: () => ExaResearchTool;
}) {
  const evidenceDir = await mkdtemp(join(tmpdir(), "gq-story-"));
  const server = createResearchApp({
    model: options.model,
    tools: options.tools,
    evidenceDir,
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

async function submitAndWait(baseUrl: string, text: string) {
  const submitRes = await fetch(`${baseUrl}/api/submissions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text }),
  });
  expect(submitRes.status).toBe(202);
  const { jobId } = (await submitRes.json()) as { jobId: string };

  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${baseUrl}/api/submissions/${jobId}`);
    const job = (await res.json()) as Record<string, unknown>;
    if (job.status === "completed" || job.status === "failed") {
      return { jobId, job };
    }
    await new Promise((r) => setTimeout(r, 15));
  }
  throw new Error("Timed out waiting for job");
}

describe("Historia Visual (BuiltStoryArtifact) por Escenas en /r/:jobId", () => {
  const brief = [
    "¿Cómo evoluciona el consumo eléctrico residencial en España?",
    "Audiencia: comité técnico",
    "Cliente: consumo propio 18 kWh.",
  ].join("\n");

  it("renderiza mediante SSR las 4 plantillas VisualBlock, tesis, conclusión, contraste cliente, lagunas, fuentes y métricas", async () => {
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
                    publishedDate: "2025-11-01",
                    highlights: ["El consumo observado en 2025 fue 42,5 kWh."],
                  },
                  {
                    url: "https://cnmc.es/proyeccion-2026",
                    title: "CNMC Proyección 2026",
                    publishedDate: "2025-12-01",
                    highlights: ["La proyección para 2026 estima 40,0 kWh."],
                  },
                ],
                costDollars: { total: 0.005 },
              }),
            ),
        }),
      model: () =>
        new OpenRouterModel({
          apiKey: "test-or",
          generateObjectFn: async ({ schema, options }) => {
            if (options.schemaName === "ResearchPlan") {
              return {
                object: schema.parse({
                  coreQuestion:
                    "¿Cómo evoluciona el consumo eléctrico residencial?",
                  premiseAnalysis: {
                    statement: "El consumo sube siempre.",
                    isQuestionable: true,
                    counterHypothesis: "El autoconsumo modera la demanda.",
                  },
                  dimensions: [
                    {
                      id: "consumo",
                      name: "Consumo residencial",
                      description: "Medición y proyección",
                      keyQuestions: ["¿Cuánto cayó o subió?"],
                      premisePitfalls: [],
                    },
                  ],
                  searchDirectives: [
                    {
                      id: "s1",
                      dimensionId: "consumo",
                      query: "consumo residencial españa",
                      intent: "official_statistics",
                      rationale: "Datos oficiales",
                    },
                  ],
                }),
                inputTokens: 10,
                outputTokens: 20,
                costUsd: 0.001,
              };
            }
            if (options.schemaName === "EvidenceSynthesis") {
              return {
                object: schema.parse({
                  title: "Consumo eléctrico residencial",
                  claims: [
                    {
                      id: "c1",
                      dimensionId: "consumo",
                      statement: "El consumo observado fue 42,5 kWh en 2025.",
                      supportingSourceUrls: ["https://ree.es/consumo-2025"],
                      citations: [
                        {
                          sourceUrl: "https://ree.es/consumo-2025",
                          quote: "El consumo observado en 2025 fue 42,5 kWh.",
                        },
                      ],
                      figures: [
                        {
                          id: "f1",
                          metricName: "Consumo 2025",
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
                      dimensionId: "consumo",
                      statement: "El cliente aporta 18 kWh propios.",
                      supportingSourceUrls: ["client:submission"],
                      citations: [
                        {
                          sourceUrl: "client:submission",
                          quote: "Cliente: consumo propio 18 kWh.",
                        },
                      ],
                      figures: [],
                      category: "client_data",
                      confidence: "moderate",
                    },
                  ],
                  disagreements: [],
                  answer: [
                    {
                      text: "El consumo observado fue 42,5 kWh frente a 18 kWh del cliente.",
                      claimIds: ["c1", "c2"],
                    },
                  ],
                  clientEvidenceEvaluation: {
                    confirmedPoints: [
                      "El dato de 18 kWh encaja con autoconsumo.",
                    ],
                    contextualizedPoints: [
                      "La media nacional observada es 42,5 kWh.",
                    ],
                  },
                  unresolvedGaps: ["Falta desglose por comunidad autónoma."],
                  premiseVerdict: "nuanced",
                  verdictRationale: "El autoconsumo modera la demanda neta.",
                }),
                inputTokens: 20,
                outputTokens: 30,
                costUsd: 0.002,
              };
            }
            return {
              object: schema.parse({
                narrative: {
                  title: "Historia Visual: Consumo Residencial",
                  subtitle: "Mediciones 2025 y proyecciones 2026",
                  thesis:
                    "El autoconsumo doméstico reduce la demanda neta en red.",
                  executiveConclusion:
                    "La medición de 42,5 kWh en 2025 contrasta con los 18 kWh del cliente.",
                  targetAudience: "comité técnico",
                },
                scenes: [
                  {
                    id: "scene-metrics",
                    title: "Escena 1: Magnitudes clave",
                    paragraphs: [
                      {
                        text: "El consumo observado alcanzó 42,5 kWh en 2025.",
                        claimIds: ["c1"],
                      },
                    ],
                    takeaway: "Dato medido en fuente única.",
                    visualBlock: {
                      kind: "metric_grid",
                      title: "Cifras clave",
                      metrics: [
                        {
                          label: "Consumo nacional",
                          value: "42,5",
                          unit: "kWh",
                          period: "2025",
                          figureKind: "measurement",
                          isSingleSource: true,
                          sourceUrl: "https://ree.es/consumo-2025",
                          sourceTitle: "Informe REE 2025",
                        },
                      ],
                    },
                  },
                  {
                    id: "scene-bars",
                    title: "Escena 2: Comparativa con cliente",
                    paragraphs: [
                      {
                        text: "El cliente registra 18 kWh frente a la media.",
                        claimIds: ["c2"],
                      },
                    ],
                    takeaway: "El dato del cliente es menos de la mitad.",
                    visualBlock: {
                      kind: "bar_comparison",
                      title: "Comparativa de consumo",
                      unit: "kWh",
                      items: [
                        {
                          label: "Media REE",
                          value: 42.5,
                          displayValue: "42,5 kWh",
                          figureKind: "measurement",
                          provenance: "external",
                          sourceUrl: "https://ree.es/consumo-2025",
                        },
                        {
                          label: "Dato propio cliente",
                          value: 18,
                          displayValue: "18 kWh",
                          figureKind: "measurement",
                          provenance: "client",
                          sourceUrl: "client:submission",
                        },
                      ],
                    },
                  },
                  {
                    id: "scene-timeline",
                    title: "Escena 3: Evolución temporal",
                    paragraphs: [
                      {
                        text: "Se proyecta una bajada hacia 40,0 kWh en 2026.",
                        claimIds: ["c1"],
                      },
                    ],
                    takeaway: "De medición observada a proyección.",
                    visualBlock: {
                      kind: "timeline_evolution",
                      title: "Trayectoria 2025-2026",
                      unit: "kWh",
                      points: [
                        {
                          period: "2025",
                          value: 42.5,
                          displayValue: "42,5 kWh",
                          figureKind: "measurement",
                          sourceUrl: "https://ree.es/consumo-2025",
                        },
                        {
                          period: "2026",
                          value: 40,
                          displayValue: "40,0 kWh",
                          figureKind: "projection",
                          sourceUrl: "https://cnmc.es/proyeccion-2026",
                        },
                      ],
                    },
                  },
                  {
                    id: "scene-disagreement",
                    title: "Escena 4: Tensión entre fuentes",
                    paragraphs: [
                      {
                        text: "Las fuentes difieren en el ritmo de ajuste.",
                        claimIds: ["c1"],
                      },
                    ],
                    takeaway: "Persisten diferencias metodológicas.",
                    visualBlock: {
                      kind: "disagreement_split",
                      title: "Escenarios de demanda",
                      topic: "Impacto del autoconsumo en 2026",
                      positionA: {
                        stance: "Reducción gradual",
                        summary: "Prevé descenso a 40,0 kWh.",
                        figureSummary: "40,0 kWh",
                        sourceUrl: "https://cnmc.es/proyeccion-2026",
                        sourceTitle: "CNMC Proyección 2026",
                      },
                      positionB: {
                        stance: "Demanda estable",
                        summary: "Mantiene referencia de 42,5 kWh.",
                        figureSummary: "42,5 kWh",
                        sourceUrl: "https://ree.es/consumo-2025",
                        sourceTitle: "Informe REE 2025",
                      },
                    },
                  },
                ],
              }),
              inputTokens: 30,
              outputTokens: 40,
              costUsd: 0.003,
            };
          },
        }),
    });

    try {
      const { jobId, job } = await submitAndWait(app.baseUrl, brief);
      expect(job.status).toBe("completed");

      const pageRes = await fetch(`${app.baseUrl}/r/${jobId}`);
      expect(pageRes.status).toBe(200);
      expect(pageRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");
      const html = await pageRes.text();

      // Tesis y conclusión ejecutiva
      expect(html).toContain("Historia Visual: Consumo Residencial");
      expect(html).toContain(
        "El autoconsumo doméstico reduce la demanda neta en red.",
      );
      expect(html).toContain(
        "La medición de 42,5 kWh en 2025 contrasta con los 18 kWh del cliente.",
      );

      // 4 escenas y sus bloques visuales
      expect(html).toContain("Escena 1: Magnitudes clave");
      expect(html).toContain("Escena 2: Comparativa con cliente");
      expect(html).toContain("Escena 3: Evolución temporal");
      expect(html).toContain("Escena 4: Tensión entre fuentes");

      // Unidades, Medición vs Proyección, Fuente única, Procedencia cliente y enlaces a fuentes
      expect(html).toContain("kWh");
      expect(html).toContain("Medición");
      expect(html).toContain("Proyección");
      expect(html).toContain("Fuente única");
      expect(html).toContain("Evidencia del cliente");
      expect(html).toContain('href="https://ree.es/consumo-2025"');
      expect(html).toContain('href="https://cnmc.es/proyeccion-2026"');

      // Contraste con Evidencia del Cliente, lagunas abiertas, índice de fuentes y métricas
      expect(html).toContain("El dato de 18 kWh encaja con autoconsumo.");
      expect(html).toContain("Falta desglose por comunidad autónoma.");
      expect(html).toContain("Informe REE 2025");
      expect(html).toContain("Ejecución");
    } finally {
      await app.close();
    }
  });
});
