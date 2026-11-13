import { describe, it, expect } from "vitest";
import type { AddressInfo } from "node:net";
import { createResearchApp } from "../../src/server/research-app.js";
import { OpenRouterModel } from "../../src/adapters/llm/openrouter.js";
import { ExaResearchTool } from "../../src/adapters/search/exa.js";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

describe("Encargo → respuesta narrada con storyboard interno (Ticket 07)", () => {
  it("elabora una narrativa con progresión argumental y conserva el storyboard internamente", async () => {
    const brief = [
      "¿Cómo evoluciona la integración solar e industrial en España y Portugal?",
      "Audiencia: comité energético ibérico",
      "Ámbito: península ibérica, 2024-2026",
      "Datos propios de planta piloto: autoconsumo industrial de 18 kWh/día.",
    ].join("\n");

    const sourceRee = "https://example.org/ree-2024";
    const sourceCnmc = "https://example.org/cnmc-2026";
    const sourceApr = "https://example.org/apren-2025";

    const docReeText =
      "La generación renovable alcanzó el 56,8 % en España durante 2024.\n\nLos datos propios de autoconsumo industrial no están auditados por el operador.";
    const docCnmcText =
      "Las proyecciones para 2026 sitúan el vertido solar en un 12,4 % por congestión de red.";
    const docAprText =
      "En contraste con la estimación de vertido elevado, el operador luso prevé absorber la generación hasta dejar el vertido en 4,1 % gracias a interconexiones.";

    const researchPrompts: string[] = [];
    const storytellingPrompts: string[] = [];
    let researchCall = 0;

    const researchModel = new OpenRouterModel({
      apiKey: "test-key",
      stage: "research",
      invoke: async (_model, messages) => {
        const prompt = messages.map((m) => m.content).join("\n");
        researchPrompts.push(prompt);
        const currentCall = researchCall++;

        if (prompt.includes("Verify research grounding,")) {
          return {
            text: JSON.stringify({
              checks: [
                {
                  claimId: "c1",
                  sourceIndependence: "single_origin",
                  supported: true,
                  reason: "Medición oficial de 2024 en REE.",
                },
                {
                  claimId: "c2",
                  sourceIndependence: "independent_origins",
                  supported: true,
                  reason: "Proyección de vertido de CNMC para 2026.",
                },
                {
                  claimId: "c3",
                  sourceIndependence: "independent_origins",
                  supported: true,
                  reason: "Proyección alternativa de APREN con interconexión.",
                },
                {
                  claimId: "c4",
                  sourceIndependence: "single_origin",
                  supported: true,
                  reason: "Dato aportado por el cliente identificado.",
                },
              ],
              answerSupported: true,
              issues: [],
              coverage: [
                {
                  dimensionId: "generacion",
                  status: "covered",
                  rationale: "Cobertura de cuota renovable y autoconsumo.",
                  gaps: [],
                },
                {
                  dimensionId: "red",
                  status: "covered",
                  rationale:
                    "Contraste de proyecciones de red entre CNMC y APREN.",
                  gaps: [],
                },
              ],
              contrast: { adequate: true, gaps: [] },
            }),
            inputTokens: 40,
            outputTokens: 30,
            costUsd: 0.001,
          };
        }

        if (currentCall === 0) {
          return {
            text: JSON.stringify({
              coreQuestion:
                "¿Cómo evoluciona la integración solar e industrial en España y Portugal?",
              premiseAnalysis: {
                statement:
                  "El aumento de capacidad solar garantiza por sí solo la integración industrial.",
                isQuestionable: true,
                counterHypothesis:
                  "La integración real depende de la capacidad de red e interconexiones, no solo de la generación instalada.",
              },
              dimensions: [
                {
                  id: "generacion",
                  name: "Generación y autoconsumo",
                  description:
                    "Cuota renovable observada y datos industriales propios",
                  keyQuestions: [
                    "¿Cuál es la cuota actual?",
                    "¿Cómo encaja el dato del cliente?",
                  ],
                  premisePitfalls: [
                    "Confundir capacidad instalada con integración efectiva",
                  ],
                },
                {
                  id: "red",
                  name: "Capacidad de red y vertidos",
                  description:
                    "Proyecciones y desacuerdos sobre congestión en España y Portugal",
                  keyQuestions: [
                    "¿Qué nivel de vertido se proyecta para 2026?",
                  ],
                  premisePitfalls: ["Ignorar cuellos de botella de red"],
                },
              ],
              searchDirectives: [
                {
                  id: "s1",
                  dimensionId: "generacion",
                  query: "generacion renovable espana 2024 ree",
                  intent: "official_statistics",
                  rationale: "Obtener medición anual",
                },
                {
                  id: "s2",
                  dimensionId: "red",
                  query: "vertido solar red 2026 cnmc apren",
                  intent: "contrarian_view",
                  rationale: "Contrastar proyecciones de congestión ibérica",
                },
              ],
            }),
            inputTokens: 30,
            outputTokens: 30,
            costUsd: 0.001,
          };
        }

        return {
          text: JSON.stringify({
            title: "Integración solar ibérica y cuellos de botella de red",
            claims: [
              {
                id: "c1",
                dimensionId: "generacion",
                statement:
                  "La generación renovable alcanzó el 56,8 % en España en 2024.",
                category: "measurement",
                citations: [
                  {
                    sourceUrl: sourceRee,
                    quote: docReeText.split("\n\n")[0],
                    passageId: "p0",
                  },
                ],
                figures: [
                  {
                    metricName: "Cuota renovable en España",
                    value: "56.8",
                    unit: "%",
                    timeframe: "2024",
                    kind: "measurement",
                    sourceUrl: sourceRee,
                    quote: docReeText.split("\n\n")[0],
                    passageId: "p0",
                  },
                ],
              },
              {
                id: "c2",
                dimensionId: "red",
                statement:
                  "Las proyecciones para 2026 sitúan el vertido solar en 12,4 % por congestión.",
                category: "projection",
                citations: [
                  {
                    sourceUrl: sourceCnmc,
                    quote: docCnmcText,
                    passageId: "p0",
                  },
                ],
                figures: [
                  {
                    metricName: "Vertido solar proyectado (CNMC)",
                    value: "12.4",
                    unit: "%",
                    timeframe: "2026",
                    kind: "projection",
                    sourceUrl: sourceCnmc,
                    quote: docCnmcText,
                    passageId: "p0",
                  },
                ],
              },
              {
                id: "c3",
                dimensionId: "red",
                statement:
                  "El operador luso prevé limitar el vertido al 4,1 % mediante interconexiones.",
                category: "disagreement",
                citations: [
                  {
                    sourceUrl: sourceApr,
                    quote: docAprText,
                    passageId: "p0",
                  },
                ],
                figures: [
                  {
                    metricName: "Vertido solar proyectado (APREN)",
                    value: "4.1",
                    unit: "%",
                    timeframe: "2026",
                    kind: "projection",
                    sourceUrl: sourceApr,
                    quote: docAprText,
                    passageId: "p0",
                  },
                ],
              },
              {
                id: "c4",
                dimensionId: "generacion",
                statement:
                  "La planta piloto del cliente reporta 18 kWh/día de autoconsumo industrial sin auditoría externa.",
                category: "client_data",
                citations: [
                  {
                    sourceUrl: "client:submission",
                    quote: "autoconsumo industrial de 18 kWh/día",
                  },
                  {
                    sourceUrl: sourceRee,
                    quote: docReeText.split("\n\n")[1],
                    passageId: "p1",
                  },
                ],
                figures: [],
              },
            ],
            answer: [
              {
                text: "España alcanzó un 56,8 % renovable en 2024 y el cliente aporta 18 kWh/día en su planta piloto.",
                claimIds: ["c1", "c4"],
              },
              {
                text: "Para 2026 existe desacuerdo entre el 12,4 % de vertido estimado por congestión y el 4,1 % previsto en Portugal con interconexiones.",
                claimIds: ["c2", "c3"],
              },
            ],
            disagreements: [
              {
                topic: "Magnitud del vertido solar ibérico en 2026",
                claimIds: ["c2", "c3"],
                explanation:
                  "CNMC proyecta un 12,4 % por cuellos de red mientras APREN estima un 4,1 % asumiendo interconexiones activas.",
              },
            ],
            unresolvedGaps: [
              "Falta serie auditada independiente sobre el autoconsumo industrial del cliente.",
            ],
            followUpQueries: [],
          }),
          inputTokens: 60,
          outputTokens: 60,
          costUsd: 0.002,
        };
      },
    });

    const storytellingModel = new OpenRouterModel({
      apiKey: "test-key",
      stage: "storytelling",
      invoke: async (_model, messages) => {
        const prompt = messages.map((m) => m.content).join("\n");
        storytellingPrompts.push(prompt);
        return {
          text: JSON.stringify({
            narrative: {
              title:
                "Más allá del récord solar: la red decide la integración ibérica",
              subtitle:
                "Por qué el 56,8 % renovable en España y la experiencia en Portugal exigen mirar la congestión de red antes que la potencia instalada",
              thesis:
                "El avance de la generación renovable (56,8 % en 2024) no basta por sí solo: el aprovechamiento industrial depende de resolver los cuellos de botella de red que enfrentan las proyecciones de 2026.",
              sections: [
                {
                  id: "sec-1",
                  heading:
                    "1. El espejismo de la cuota agregada y el punto de partida industrial",
                  role: "premise_reframe",
                  dimensionIds: ["generacion"],
                  disagreementTopics: [],
                  paragraphs: [
                    {
                      text: "En 2024 la generación renovable alcanzó el 56,8 % en España según una única fuente del operador, pero esa cifra agregada convive con datos propios de planta piloto de 18 kWh/día aún no verificados externamente.",
                      claimIds: ["c1", "c4"],
                    },
                  ],
                  takeaway:
                    "Medir solo la generación agregada oculta la diferencia entre récords del sistema y tracción verificada en planta.",
                },
                {
                  id: "sec-2",
                  heading:
                    "2. El cuello de botella de 2026: congestión frente a interconexión",
                  role: "evidence_tension",
                  dimensionIds: ["red"],
                  disagreementTopics: [
                    "Magnitud del vertido solar ibérico en 2026",
                  ],
                  paragraphs: [
                    {
                      text: "Las proyecciones para 2026 divergen sustancialmente: mientras el escenario de congestión sitúa el vertido solar en 12,4 %, la estimación lusa lo reduce al 4,1 % contando con las interconexiones ibéricas.",
                      claimIds: ["c2", "c3"],
                    },
                  ],
                  takeaway:
                    "La brecha entre el 12,4 % y el 4,1 % proyectados demuestra que la infraestructura de red es la variable crítica para el comité energético ibérico.",
                },
              ],
            },
            storyboard: {
              narrativeArc:
                "Dos actos: del dato observado de generación (56,8 % y piloto de 18 kWh/día) a la bifurcación de proyecciones de red en 2026 (12,4 % vs 4,1 %).",
              scenes: [
                {
                  id: "sc-1",
                  sectionId: "sec-1",
                  title: "Récord del sistema frente a escala de planta piloto",
                  narrativeGoal:
                    "Contrastar la medición agregada nacional con la evidencia aportada por el cliente.",
                  visualConcept:
                    "Diagrama de escala dual entre el mix eléctrico español (56,8 %) y el circuito local de autoconsumo (18 kWh/día).",
                  visualKind: "dual_scale_system_vs_pilot",
                  claimIds: ["c1", "c4"],
                  dimensionIds: ["generacion"],
                  scrollTransitions: [
                    {
                      step: "Mostrar el 56,8 % renovable medido en 2024",
                      visualChange:
                        "Resaltar el bloque renovable con etiqueta de fuente única",
                      claimIds: ["c1"],
                    },
                    {
                      step: "Superponer el dato propio de 18 kWh/día de la planta piloto",
                      visualChange:
                        "Aislar el nodo industrial con distintivo de dato del cliente sin auditoría externa",
                      claimIds: ["c4"],
                    },
                  ],
                },
                {
                  id: "sc-2",
                  sectionId: "sec-2",
                  title: "Bifurcación ibérica de vertidos proyectados en 2026",
                  narrativeGoal:
                    "Visualizar la tensión entre las dos proyecciones para España y Portugal.",
                  visualConcept:
                    "Curva comparativa de flujo transfronterizo que bifurca el escenario de congestión (12,4 %) y el de interconexión (4,1 %).",
                  visualKind: "iberian_grid_divergence_flow",
                  claimIds: ["c2", "c3"],
                  dimensionIds: ["red"],
                  scrollTransitions: [
                    {
                      step: "Trazar la proyección de congestión del 12,4 % en 2026",
                      visualChange:
                        "Dibujar la rama superior de pérdidas por saturación de subestaciones",
                      claimIds: ["c2"],
                    },
                    {
                      step: "Contrastar con el 4,1 % estimado bajo interconexión activa",
                      visualChange:
                        "Abrir la rama inferior lusa y mostrar el desacuerdo explícito entre fuentes",
                      claimIds: ["c3"],
                    },
                  ],
                },
              ],
            },
          }),
          inputTokens: 90,
          outputTokens: 110,
          costUsd: 0.003,
        };
      },
    });

    const tool = new ExaResearchTool({
      apiKey: "test-key",
      fetchFn: async (_url, init) => {
        const body = JSON.parse(init!.body as string);
        if (body.query) {
          return new Response(
            JSON.stringify({
              results: body.query.includes("ree")
                ? [
                    {
                      url: sourceRee,
                      title: "Informe REE 2024",
                      text: docReeText,
                    },
                  ]
                : [
                    {
                      url: sourceCnmc,
                      title: "Proyección CNMC 2026",
                      text: docCnmcText,
                    },
                    {
                      url: sourceApr,
                      title: "Informe APREN Portugal",
                      text: docAprText,
                    },
                  ],
            }),
          );
        }
        const id = body.ids?.[0];
        const text =
          id === sourceRee
            ? docReeText
            : id === sourceCnmc
              ? docCnmcText
              : docAprText;
        return new Response(
          JSON.stringify({
            results: [{ url: id, title: id, text }],
          }),
        );
      },
    });

    const evidenceDir = await mkdtemp(join(tmpdir(), "goodquestion-t07-"));
    const server = createResearchApp({
      model: () => researchModel,
      storytellingModel: () => storytellingModel,
      tools: () => tool,
      evidenceDir,
    });
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve),
    );
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

    try {
      const res = await fetch(`${url}/api/submissions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: brief }),
      });
      expect(res.status).toBe(202);
      const { jobId } = (await res.json()) as { jobId: string };

      let job: any;
      for (let i = 0; i < 100; i++) {
        job = await (await fetch(`${url}/api/submissions/${jobId}`)).json();
        if (job.status === "completed" || job.status === "failed") break;
        await new Promise((resolve) => setTimeout(resolve, 10));
      }

      expect(job.status, job.error).toBe("completed");

      // 1. Storytelling received Encargo, ResearchPlan, and verified Evidence
      expect(storytellingPrompts).toHaveLength(1);
      expect(storytellingPrompts[0]).toContain(brief);
      expect(storytellingPrompts[0]).toContain("comité energético ibérico");
      expect(storytellingPrompts[0]).toContain("56.8");
      expect(storytellingPrompts[0]).toContain(
        "Magnitud del vertido solar ibérico en 2026",
      );

      // 2. Storyboard is preserved internally with flexible scene count (2 scenes, custom visualKind) and computed nuances
      expect(job.result.storyboard.scenes).toHaveLength(2);
      expect(job.result.storyboard.scenes[0].visualKind).toBe(
        "dual_scale_system_vs_pilot",
      );
      expect(job.result.storyboard.scenes[0].nuances).toEqual({
        hasMeasurement: true,
        hasProjection: false,
        hasSingleSource: true,
        hasClientData: true,
        hasDisagreement: false,
      });
      expect(job.result.storyboard.scenes[1].nuances).toEqual({
        hasMeasurement: false,
        hasProjection: true,
        hasSingleSource: true,
        hasClientData: false,
        hasDisagreement: true,
      });

      // Persisted JSON on disk also retains both narrative and storyboard
      const saved = JSON.parse(
        await readFile(join(evidenceDir, `${jobId}.json`), "utf8"),
      );
      expect(saved.result.narrative.sections).toHaveLength(2);
      expect(saved.result.storyboard.scenes).toHaveLength(2);

      // 3. Metrics include the storytelling stage
      expect(job.metrics.models).toContainEqual(
        expect.objectContaining({
          stage: "storytelling",
          status: "completed",
          inputTokens: 90,
          outputTokens: 110,
          costUsd: 0.003,
        }),
      );

      // 4. Web page renders the Narrativa with progression, nuances, and accessible sources, without exposing the internal Storyboard
      const html = await (await fetch(`${url}/r/${jobId}`)).text();
      expect(html).toContain(
        "Más allá del récord solar: la red decide la integración ibérica",
      );
      expect(html).toContain(
        "1. El espejismo de la cuota agregada y el punto de partida industrial",
      );
      expect(html).toContain(
        "2. El cuello de botella de 2026: congestión frente a interconexión",
      );
      expect(html).toContain(sourceRee);
      expect(html).toContain(sourceCnmc);
      expect(html).toContain(sourceApr);
      expect(html).toContain("Proyección");
      expect(html).toContain("Fuente única");
      expect(html).toContain("Datos del cliente");
      expect(html).toContain("Desacuerdo");

      // Storyboard internal specs are NOT rendered on the user-facing page
      expect(html).not.toContain("dual_scale_system_vs_pilot");
      expect(html).not.toContain("iberian_grid_divergence_flow");
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it.each([
    {
      name: "recupera con el fallback cuando el principal inventa cifras o ignora desacuerdos/datos del cliente",
      failBoth: false,
    },
    {
      name: "falla de forma observable sin plantilla determinista cuando todos los modelos fallan en storytelling",
      failBoth: true,
    },
  ])("$name", async ({ failBoth }) => {
    const brief = [
      "¿Cómo evoluciona el consumo y la tarifa en España?",
      "Audiencia: dirección de operaciones",
      "Cliente: consumo propio de 18 kWh.",
    ].join("\n");
    const sourceA = "https://example.org/informe-a";
    const sourceB = "https://example.org/informe-b";
    const textA =
      "El consumo medido fue de 42,5 kWh en 2025.\n\nLos datos del cliente no están auditados.";
    const textB =
      "Un estudio alternativo estima el consumo en 31,0 kWh para 2025.";

    let researchCall = 0;
    const researchModel = new OpenRouterModel({
      apiKey: "test-key",
      stage: "research",
      invoke: async () => {
        const call = researchCall++;
        if (call === 0) {
          return {
            text: JSON.stringify({
              coreQuestion:
                "¿Cómo evoluciona el consumo y la tarifa en España?",
              premiseAnalysis: {
                statement: "El consumo es uniforme",
                isQuestionable: true,
                counterHypothesis: "Varía según la fuente y el perfil",
              },
              dimensions: [
                {
                  id: "consumo",
                  name: "Consumo",
                  description: "Mediciones y desacuerdos",
                  keyQuestions: ["¿Cuál es el consumo en 2025?"],
                  premisePitfalls: ["Fuente única"],
                },
              ],
              searchDirectives: [
                {
                  id: "s1",
                  dimensionId: "consumo",
                  query: "consumo 2025 espana",
                  intent: "official_statistics",
                  rationale: "Contrastar fuentes",
                },
              ],
            }),
            inputTokens: 20,
            outputTokens: 20,
            costUsd: 0,
          };
        }
        if (call === 1) {
          return {
            text: JSON.stringify({
              title: "Consumo en España 2025",
              claims: [
                {
                  id: "c1",
                  dimensionId: "consumo",
                  statement: "El consumo medido fue de 42,5 kWh en 2025.",
                  category: "measurement",
                  citations: [
                    {
                      sourceUrl: sourceA,
                      quote: textA.split("\n\n")[0],
                      passageId: "p0",
                    },
                  ],
                  figures: [
                    {
                      metricName: "Consumo A",
                      value: "42.5",
                      unit: "kWh",
                      timeframe: "2025",
                      kind: "measurement",
                      sourceUrl: sourceA,
                      quote: textA.split("\n\n")[0],
                      passageId: "p0",
                    },
                  ],
                },
                {
                  id: "c2",
                  dimensionId: "consumo",
                  statement:
                    "Un estudio alternativo sitúa el consumo en 31,0 kWh en 2025.",
                  category: "disagreement",
                  citations: [
                    { sourceUrl: sourceB, quote: textB, passageId: "p0" },
                  ],
                  figures: [
                    {
                      metricName: "Consumo B",
                      value: "31.0",
                      unit: "kWh",
                      timeframe: "2025",
                      kind: "measurement",
                      sourceUrl: sourceB,
                      quote: textB,
                      passageId: "p0",
                    },
                  ],
                },
                {
                  id: "c3",
                  dimensionId: "consumo",
                  statement:
                    "El cliente aporta un consumo propio de 18 kWh sin auditoría.",
                  category: "client_data",
                  citations: [
                    {
                      sourceUrl: "client:submission",
                      quote: "consumo propio de 18 kWh",
                    },
                    {
                      sourceUrl: sourceA,
                      quote: textA.split("\n\n")[1],
                      passageId: "p1",
                    },
                  ],
                  figures: [],
                },
              ],
              answer: [
                {
                  text: "Las fuentes discrepan entre 42,5 kWh y 31,0 kWh en 2025, frente a los 18 kWh del cliente.",
                  claimIds: ["c1", "c2", "c3"],
                },
              ],
              disagreements: [
                {
                  topic: "Medición de consumo 2025",
                  claimIds: ["c1", "c2"],
                  explanation:
                    "Informe A reporta 42,5 kWh e Informe B 31,0 kWh.",
                },
              ],
              unresolvedGaps: [],
              followUpQueries: [],
            }),
            inputTokens: 30,
            outputTokens: 30,
            costUsd: 0,
          };
        }
        return {
          text: JSON.stringify({
            checks: [
              {
                claimId: "c1",
                sourceIndependence: "independent_origins",
                supported: true,
                reason: "OK",
              },
              {
                claimId: "c2",
                sourceIndependence: "independent_origins",
                supported: true,
                reason: "OK",
              },
              {
                claimId: "c3",
                sourceIndependence: "single_origin",
                supported: true,
                reason: "OK",
              },
            ],
            answerSupported: true,
            issues: [],
            coverage: [
              {
                dimensionId: "consumo",
                status: "covered",
                rationale: "Cubierto",
                gaps: [],
              },
            ],
            contrast: { adequate: true, gaps: [] },
          }),
          inputTokens: 20,
          outputTokens: 20,
          costUsd: 0,
        };
      },
    });

    const storytellingModel = new OpenRouterModel({
      apiKey: "test-key",
      stage: "storytelling",
      invoke: async (modelId) => {
        if (modelId === "inclusionai/ling-3.1-flash" || failBoth) {
          // Unbacked number 999 kWh, missing client_data c3 and disagreement
          return {
            text: JSON.stringify({
              narrative: {
                title: "Borrador con cifra inventada",
                subtitle: "Subtítulo",
                thesis:
                  "El consumo subió a 999 kWh según una estimación inventada.",
                sections: [
                  {
                    id: "sec-1",
                    heading: "Sección con alucinación",
                    role: "analysis",
                    dimensionIds: ["consumo"],
                    disagreementTopics: [],
                    paragraphs: [
                      {
                        text: "El consumo alcanzó 999 kWh en 2025.",
                        claimIds: ["c1"],
                      },
                    ],
                    takeaway: "Conclusión con 999 kWh inventados.",
                  },
                ],
              },
              storyboard: {
                narrativeArc: "Arco inválido",
                scenes: [
                  {
                    id: "sc-1",
                    sectionId: "sec-1",
                    title: "Escena inválida",
                    narrativeGoal: "Meta",
                    visualConcept: "Concepto",
                    visualKind: "custom_chart",
                    claimIds: ["c1"],
                    dimensionIds: ["consumo"],
                    scrollTransitions: [
                      {
                        step: "Paso",
                        visualChange: "Cambio",
                        claimIds: ["c1"],
                      },
                    ],
                  },
                ],
              },
            }),
            inputTokens: 25,
            outputTokens: 25,
            costUsd: 0,
          };
        }

        // Valid fallback response on stealth/space-bunny-alpha
        return {
          text: JSON.stringify({
            narrative: {
              title:
                "Consumo en 2025: discrepancia metodológica y referencia del cliente",
              subtitle:
                "Contraste entre los 42,5 kWh y 31,0 kWh publicados frente al registro interno de 18 kWh",
              thesis:
                "En 2025 las mediciones externas oscilan entre 42,5 kWh y 31,0 kWh, mientras la referencia interna del cliente se sitúa en 18 kWh sin auditoría externa.",
              sections: [
                {
                  id: "sec-1",
                  heading: "Tensión entre mediciones de 2025 y registro propio",
                  role: "synthesis",
                  dimensionIds: ["consumo"],
                  disagreementTopics: ["Medición de consumo 2025"],
                  paragraphs: [
                    {
                      text: "Mientras una fuente sitúa el consumo de 2025 en 42,5 kWh y otra en 31,0 kWh, el dato aportado por el cliente es de 18 kWh.",
                      claimIds: ["c1", "c2", "c3"],
                    },
                  ],
                  takeaway:
                    "Cualquier decisión operativa debe considerar la horquilla de 31,0 kWh a 42,5 kWh y auditar los 18 kWh internos.",
                },
              ],
            },
            storyboard: {
              narrativeArc:
                "Comparativa de horquilla externa frente a línea base del cliente",
              scenes: [
                {
                  id: "sc-1",
                  sectionId: "sec-1",
                  title: "Horquilla de consumo 2025",
                  narrativeGoal:
                    "Mostrar desacuerdo entre 42,5 kWh y 31,0 kWh junto al dato del cliente de 18 kWh",
                  visualConcept: "Banda de discrepancia con marcador de planta",
                  visualKind: "range_band_with_client_marker",
                  claimIds: ["c1", "c2", "c3"],
                  dimensionIds: ["consumo"],
                  scrollTransitions: [
                    {
                      step: "Contrastar 42,5 kWh y 31,0 kWh",
                      visualChange: "Abrir horquilla de desacuerdo",
                      claimIds: ["c1", "c2"],
                    },
                    {
                      step: "Situar los 18 kWh del cliente",
                      visualChange: "Añadir marcador de dato del cliente",
                      claimIds: ["c3"],
                    },
                  ],
                },
              ],
            },
          }),
          inputTokens: 35,
          outputTokens: 45,
          costUsd: 0.002,
        };
      },
    });

    const tool = new ExaResearchTool({
      apiKey: "test-key",
      fetchFn: async (_url, init) => {
        const body = JSON.parse(init!.body as string);
        if (body.query) {
          return new Response(
            JSON.stringify({
              results: [
                { url: sourceA, title: "Informe A", text: textA },
                { url: sourceB, title: "Informe B", text: textB },
              ],
            }),
          );
        }
        const id = body.ids?.[0];
        return new Response(
          JSON.stringify({
            results: [
              { url: id, title: id, text: id === sourceA ? textA : textB },
            ],
          }),
        );
      },
    });

    const evidenceDir = await mkdtemp(join(tmpdir(), "goodquestion-t07-fb-"));
    const server = createResearchApp({
      model: () => researchModel,
      storytellingModel: () => storytellingModel,
      tools: () => tool,
      evidenceDir,
    });
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve),
    );
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

    try {
      const res = await fetch(`${url}/api/submissions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: brief }),
      });
      const { jobId } = (await res.json()) as { jobId: string };

      let job: any;
      for (let i = 0; i < 100; i++) {
        job = await (await fetch(`${url}/api/submissions/${jobId}`)).json();
        if (job.status === "completed" || job.status === "failed") break;
        await new Promise((resolve) => setTimeout(resolve, 10));
      }

      expect(job.metrics.models).toContainEqual(
        expect.objectContaining({
          model: "inclusionai/ling-3.1-flash",
          stage: "storytelling",
          status: "failed",
          errorCode: "INVALID_OUTPUT",
        }),
      );

      if (failBoth) {
        expect(job.status).toBe("failed");
        expect(job.error).toContain("All authorized models failed");
        const pageRes = await fetch(`${url}/r/${jobId}`);
        expect(pageRes.status).toBe(502);
        const html = await pageRes.text();
        expect(html).not.toContain("999 kWh");
        expect(html).not.toContain("Posicionamiento Asimétrico en IA");
        return;
      }

      expect(job.status, job.error).toBe("completed");
      expect(job.metrics.models).toContainEqual(
        expect.objectContaining({
          model: "stealth/space-bunny-alpha",
          stage: "storytelling",
          status: "completed",
        }),
      );
      expect(
        job.research.groundingAttempts.some(
          (a: any) => a.stage === "storytelling" && a.issues.length > 0,
        ),
      ).toBe(true);
      const html = await (await fetch(`${url}/r/${jobId}`)).text();
      expect(html).toContain(
        "Consumo en 2025: discrepancia metodológica y referencia del cliente",
      );
      expect(html).not.toContain("999 kWh");
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
