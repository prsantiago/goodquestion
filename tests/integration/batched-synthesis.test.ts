import { describe, it, expect } from "vitest";
import { ResearchAnswerPipeline } from "../../src/orchestrator/research-answer.js";
import { OpenRouterModel } from "../../src/adapters/llm/openrouter.js";
import type {
  ModelMessage,
  ModelStructuredOptions,
} from "../../src/domain/model.js";

describe("Batched Synthesis for Multidimensional Research", () => {
  it("batches consulted documents by dimension and prevents context overflow when doc count exceeds batch limit", async () => {
    const brief =
      "¿Cómo la tecnología y la logística transforman el reciclaje?";

    // 2 dimensions with 6 documents each = 12 documents total (> MAX_DOCS_PER_BATCH = 8)
    const dimensions = [
      {
        id: "tech",
        name: "Tecnología",
        description: "Innovación técnica",
        keyQuestions: ["¿Qué sensores se usan?"],
        premisePitfalls: [],
      },
      {
        id: "logistics",
        name: "Logística",
        description: "Cadena de suministro",
        keyQuestions: ["¿Cómo se recolecta?"],
        premisePitfalls: [],
      },
    ];

    const searchDirectives = [
      {
        id: "s1",
        dimensionId: "tech",
        query: "sensores reciclaje informe",
        intent: "official_statistics" as const,
        rationale: "Evaluar sensores",
      },
      {
        id: "s2",
        dimensionId: "logistics",
        query: "logistica recoleccion informe",
        intent: "official_statistics" as const,
        rationale: "Evaluar logística",
      },
    ];

    const plan = {
      coreQuestion: brief,
      premiseAnalysis: {
        statement: "El reciclaje se transforma",
        isQuestionable: false,
        counterHypothesis: "",
      },
      dimensions,
      searchDirectives,
    };

    const documents = Array.from({ length: 12 }, (_, i) => {
      const dimensionId = i < 6 ? "tech" : "logistics";
      return {
        url: `https://example.org/doc-${i + 1}`,
        title: `Documento ${i + 1}`,
        dimensionIds: [dimensionId],
        content: `Contenido del documento ${i + 1} sobre ${dimensionId}.\n\nMedición observada: ${10 + i} toneladas procesadas en 2025.`,
        httpStatus: 200,
        fetchedAt: new Date(),
      };
    });

    const recordedPrompts: string[] = [];

    const mockModel: OpenRouterModel = new OpenRouterModel({
      apiKey: "test-key",
      invoke: async (
        _model: string,
        messages: ModelMessage[],
        options?: any,
      ) => {
        const prompt = messages.map((m) => m.content).join("\n");
        recordedPrompts.push(prompt);

        if (prompt.includes("# STORYTELLING: ROL Y OBJETIVO")) {
          return {
            text: JSON.stringify({
              narrative: {
                title: "Transformación tecnológica y logística del reciclaje",
                subtitle: "Sensores y cadena de suministro en 2025",
                thesis:
                  "La tecnología y la logística operan conjuntamente para procesar entre 10 y 16 toneladas en 2025.",
                sections: [
                  {
                    id: "sec-1",
                    heading: "Integración de sensores y logística",
                    role: "synthesis",
                    dimensionIds: ["tech", "logistics"],
                    disagreementTopics: [],
                    paragraphs: [
                      {
                        text: "En 2025 se procesaron 10 toneladas en la dimensión tecnológica y 16 toneladas en logística.",
                        claimIds: ["c1", "c2"],
                      },
                    ],
                    takeaway:
                      "Ambas dimensiones sostienen la capacidad de reciclaje.",
                  },
                ],
              },
              storyboard: {
                narrativeArc: "De sensores en planta a recolección logística",
                scenes: [
                  {
                    id: "sc-1",
                    sectionId: "sec-1",
                    title: "Flujo entre sensores y logística",
                    narrativeGoal: "Mostrar aportación por dimensión",
                    visualConcept: "Diagrama de flujo por dimensión",
                    visualKind: "dimension_flow",
                    claimIds: ["c1", "c2"],
                    dimensionIds: ["tech", "logistics"],
                    scrollTransitions: [
                      {
                        step: "Mostrar sensores",
                        visualChange: "Resaltar 10 toneladas",
                        claimIds: ["c1"],
                      },
                      {
                        step: "Mostrar logística",
                        visualChange: "Resaltar 16 toneladas",
                        claimIds: ["c2"],
                      },
                    ],
                  },
                ],
              },
            }),
            inputTokens: 100,
            outputTokens: 80,
            costUsd: 0,
          };
        }

        if (prompt.includes("Verify research grounding,")) {
          return {
            text: JSON.stringify({
              checks: [
                {
                  claimId: "c1",
                  sourceIndependence: "independent_origins",
                  supported: true,
                  reason: "Grounded in doc 1",
                },
                {
                  claimId: "c2",
                  sourceIndependence: "independent_origins",
                  supported: true,
                  reason: "Grounded in doc 7",
                },
              ],
              answerSupported: true,
              issues: [],
              coverage: [
                {
                  dimensionId: "tech",
                  status: "covered",
                  rationale: "Cubierto",
                  gaps: [],
                },
                {
                  dimensionId: "logistics",
                  status: "covered",
                  rationale: "Cubierto",
                  gaps: [],
                },
              ],
              contrast: { adequate: true, gaps: [] },
            }),
            inputTokens: 100,
            outputTokens: 50,
            costUsd: 0,
          };
        }

        // Check if this is a batch extraction or reduce or legacy single-pass
        if (
          prompt.includes("# DIMENSIÓN A INVESTIGAR") ||
          prompt.includes("CONSULTED DOCUMENTS DEL LOTE") ||
          prompt.includes("DOCUMENTOS CONSULTADOS DEL LOTE")
        ) {
          // Batch extraction call
          const isTech = prompt.includes("tech");
          const docId = isTech ? 1 : 7;
          const dimId = isTech ? "tech" : "logistics";
          return {
            text: JSON.stringify({
              claims: [
                {
                  id: isTech ? "c1" : "c2",
                  dimensionId: dimId,
                  statement: `Afirmación sobre ${dimId} con ${10 + docId - 1} toneladas.`,
                  category: "measurement",
                  citations: [
                    {
                      sourceUrl: `https://example.org/doc-${docId}`,
                      quote: `Contenido del documento ${docId} sobre ${dimId}.`,
                      passageId: "p0",
                    },
                  ],
                  figures: [
                    {
                      metricName: "Toneladas",
                      value: `${10 + docId - 1}`,
                      unit: "toneladas",
                      timeframe: "2025",
                      kind: "measurement",
                      sourceUrl: `https://example.org/doc-${docId}`,
                      quote: `Medición observada: ${10 + docId - 1} toneladas procesadas en 2025.`,
                      passageId: "p1",
                    },
                  ],
                },
              ],
              disagreements: [],
              unresolvedGaps: [],
            }),
            inputTokens: 200,
            outputTokens: 100,
            costUsd: 0,
          };
        }

        if (
          prompt.includes("# AFIRMACIONES EXTRAÍDAS") ||
          prompt.includes("Sintetiza una respuesta investigada completa")
        ) {
          // Reduce step
          return {
            text: JSON.stringify({
              title: "Transformación tecnológica y logística del reciclaje",
              answer: [
                {
                  text: "La tecnología y la logística operan conjuntamente para recolectar y medir toneladas.",
                  claimIds: ["c1", "c2"],
                },
              ],
              disagreements: [],
              unresolvedGaps: [],
              followUpQueries: [],
            }),
            inputTokens: 250,
            outputTokens: 100,
            costUsd: 0,
          };
        }

        // Legacy unbatched single synthesis response (fallback for current unpatched code)
        return {
          text: JSON.stringify({
            title: "Respuesta única no loteada",
            claims: [
              {
                id: "c1",
                dimensionId: "tech",
                statement: "Afirmación no loteada",
                category: "measurement",
                citations: [
                  {
                    sourceUrl: "https://example.org/doc-1",
                    quote: "Contenido del documento 1 sobre tech.",
                    passageId: "p0",
                  },
                ],
                figures: [
                  {
                    metricName: "Toneladas",
                    value: "10",
                    unit: "toneladas",
                    timeframe: "2025",
                    kind: "measurement",
                    sourceUrl: "https://example.org/doc-1",
                    quote:
                      "Medición observada: 10 toneladas procesadas en 2025.",
                    passageId: "p1",
                  },
                ],
              },
            ],
            answer: [{ text: "Respuesta no loteada", claimIds: ["c1"] }],
            disagreements: [],
            unresolvedGaps: [],
            followUpQueries: [],
          }),
          inputTokens: 500,
          outputTokens: 100,
          costUsd: 0,
        };
      },
    });

    const mockPlanningModel = {
      generateStructured: async () => plan,
      generateText: async () => "",
    };

    const mockSearch = {
      search: async (query: string) => {
        const isTech = query.includes("sensores");
        const docs = isTech ? documents.slice(0, 6) : documents.slice(6, 12);
        return docs.map((d) => ({ url: d.url, title: d.title, snippet: "" }));
      },
      fetchPage: async (url: string) =>
        documents.find((d) => d.url === url) || {
          url,
          title: url,
          content: "",
          httpStatus: 404,
          fetchedAt: new Date(),
        },
    };

    const pipeline = new ResearchAnswerPipeline({
      model: mockModel,
      planningModel: mockPlanningModel as any,
      search: mockSearch as any,
      fetcher: mockSearch as any,
      maxBatchDocs: 6,
    });

    let traceSnapshot: any = {};
    const result = await pipeline.run(
      brief,
      () => {},
      (trace) => {
        traceSnapshot = { ...traceSnapshot, ...trace };
      },
    );

    expect(result.evidence.claims.length).toBeGreaterThanOrEqual(2);
    expect(result.evidence.title).toBe(
      "Transformación tecnológica y logística del reciclaje",
    );
    expect(Object.keys(traceSnapshot.batchExtractions ?? {})).toHaveLength(2);

    // Key regression assertion: No single prompt to the LLM should contain more than 8 documents!
    for (const prompt of recordedPrompts) {
      if (
        prompt.includes("CONSULTED DOCUMENTS") ||
        prompt.includes("DOCUMENTOS CONSULTADOS")
      ) {
        // Count how many document URLs appear in this prompt
        const docMatches =
          prompt.match(/https:\/\/example\.org\/doc-\d+/g) || [];
        const uniqueDocsInPrompt = new Set(docMatches);
        expect(uniqueDocsInPrompt.size).toBeLessThanOrEqual(8);
      }
    }

    // Verify that if batch 1 is cached in batchExtractions and batch 2 is not, only batch 2 is called
    const firstBatchKey = Object.keys(traceSnapshot.batchExtractions)[0]!;
    recordedPrompts.length = 0;
    await pipeline.run(
      brief,
      () => {},
      () => {},
      {
        plan: traceSnapshot.plan,
        documents: traceSnapshot.documents,
        batchExtractions: {
          [firstBatchKey]: traceSnapshot.batchExtractions[firstBatchKey],
        },
      },
    );
    const batchCallsOnResume = recordedPrompts.filter((p) =>
      p.includes("DOCUMENTOS CONSULTADOS DEL LOTE"),
    );
    expect(batchCallsOnResume).toHaveLength(1);
    expect(batchCallsOnResume[0]).toContain('"https://example.org/doc-7"');
    expect(batchCallsOnResume[0]).not.toContain('"https://example.org/doc-1"');
  });
});
