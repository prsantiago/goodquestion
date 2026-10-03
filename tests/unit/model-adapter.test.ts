import { describe, expect, it } from "vitest";
import {
  AnthropicModel,
  DeterministicMockModel,
  FetchModel,
  cleanJsonText,
} from "../../src/adapters/llm/index.js";
import { DefaultPlanningAgent } from "../../src/agents/planner.js";
import { DefaultResearchAgent } from "../../src/agents/researcher.js";
import { DefaultStorytellingAgent } from "../../src/agents/storyteller.js";
import type { IngestedBrief } from "../../src/domain/brief.js";
import type { EvidenceBase } from "../../src/domain/evidence.js";
import type { ResearchPlan } from "../../src/domain/plan.js";
import {
  MockPageFetcher,
  MockSearchTool,
} from "../../src/adapters/search/mock-search.js";
import { ResearchPipeline } from "../../src/orchestrator/pipeline.js";

describe("ModelAdapter & LLM Implementations", () => {
  describe("DeterministicMockModel", () => {
    it("returns queued text and structured responses and records calls", async () => {
      const model = new DeterministicMockModel();

      model.queueText("Queued text response");
      model.queueStructured({ status: "ok", score: 99 });

      const text = await model.generateText("Tell me something");
      const structured = await model.generateStructured<{
        status: string;
        score: number;
      }>("Get status");

      expect(text).toBe("Queued text response");
      expect(structured).toEqual({ status: "ok", score: 99 });

      const calls = model.getCalls();
      expect(calls.length).toBe(2);
      expect(calls[0].method).toBe("generateText");
      expect(calls[0].prompt).toBe("Tell me something");
      expect(calls[1].method).toBe("generateStructured");
    });

    it("matches rules using string keywords or regex", async () => {
      const model = new DeterministicMockModel();
      model.addTextRule({
        match: "healthcare",
        response: "Healthcare topic analysis",
      });
      model.addStructuredRule({
        match: /careers|jobs/i,
        response: { domain: "careers", trend: "positive" },
      });

      const text = await model.generateText("What about healthcare in Europe?");
      const struct = await model.generateStructured<{
        domain: string;
        trend: string;
      }>("Analysis of modern tech careers");

      expect(text).toBe("Healthcare topic analysis");
      expect(struct).toEqual({ domain: "careers", trend: "positive" });
    });
  });

  describe("cleanJsonText helper", () => {
    it("strips markdown code fences", () => {
      const rawWithFences = '```json\n{"name": "test", "val": 42}\n```';
      expect(cleanJsonText(rawWithFences)).toBe('{"name": "test", "val": 42}');

      const rawWithPlainFences = '```\n{"name": "test"}\n```';
      expect(cleanJsonText(rawWithPlainFences)).toBe('{"name": "test"}');

      const rawNoFences = '  {"valid": true}  ';
      expect(cleanJsonText(rawNoFences)).toBe('{"valid": true}');
    });
  });

  describe("AnthropicModel & FetchModel Live Adapters (with mock fetch)", () => {
    it("AnthropicModel formats request and extracts response text and structured JSON", async () => {
      let capturedUrl = "";
      let capturedHeaders: Record<string, string> = {};
      let capturedBody: any;

      const mockFetch: typeof fetch = async (input, init) => {
        capturedUrl = input.toString();
        capturedHeaders = (init?.headers as Record<string, string>) || {};
        capturedBody = JSON.parse(init?.body as string);

        return {
          ok: true,
          status: 200,
          json: async () => ({
            content: [
              {
                type: "text",
                text: '```json\n{"reply": "Anthropic success"}\n```',
              },
            ],
          }),
        } as Response;
      };

      const anthropic = new AnthropicModel({
        apiKey: "test-ant-key",
        fetchFn: mockFetch,
      });

      const result = await anthropic.generateStructured<{ reply: string }>(
        "Hello Claude",
      );

      expect(capturedUrl).toBe("https://api.anthropic.com/v1/messages");
      expect(capturedHeaders["x-api-key"]).toBe("test-ant-key");
      expect(capturedHeaders["anthropic-version"]).toBe("2023-06-01");
      expect(capturedBody.messages[0].content).toBe("Hello Claude");
      expect(result).toEqual({ reply: "Anthropic success" });
    });

    it("FetchModel / OpenAIModel formats request and parses structured output", async () => {
      let capturedUrl = "";
      let capturedHeaders: Record<string, string> = {};
      let capturedBody: any;

      const mockFetch: typeof fetch = async (input, init) => {
        capturedUrl = input.toString();
        capturedHeaders = (init?.headers as Record<string, string>) || {};
        capturedBody = JSON.parse(init?.body as string);

        return {
          ok: true,
          status: 200,
          json: async () => ({
            choices: [{ message: { content: '{"answer": "OpenAI success"}' } }],
          }),
        } as Response;
      };

      const openai = new FetchModel({
        apiKey: "sk-test-openai",
        fetchFn: mockFetch,
      });

      const result = await openai.generateStructured<{ answer: string }>(
        "Hello GPT",
      );

      expect(capturedUrl).toBe("https://api.openai.com/v1/chat/completions");
      expect(capturedHeaders["Authorization"]).toBe("Bearer sk-test-openai");
      expect(capturedBody.messages[1].content).toBe("Hello GPT");
      expect(result).toEqual({ answer: "OpenAI success" });
    });
  });

  describe("Any-Topic Generality across Planning, Research, and Storytelling", () => {
    it("PlanningAgent uses ModelAdapter to generate domain-specific plan for a Healthcare topic", async () => {
      const model = new DeterministicMockModel();

      model.addStructuredRule({
        match: "glp-1",
        response: {
          premiseAnalysis: {
            statement:
              "Los fármacos GLP-1 representan un gasto insostenible para la sanidad pública",
            isQuestionable: true,
            counterHypothesis:
              "El ahorro futuro en hospitalizaciones por diabetes y cardiopatías compensa el coste farmacológico.",
          },
          dimensions: [
            {
              id: "dim-cost",
              name: "Coste Farmacéutico Inmediato",
              description: "Gasto presupuestario por paciente anual.",
              keyQuestions: ["¿Cuál es el precio medio reembolsado en la UE?"],
              premisePitfalls: [
                "Ignorar los descuentos por volumen negociados por los gobiernos.",
              ],
            },
            {
              id: "dim-prevention",
              name: "Ahorro Hospitalario a Medio Plazo",
              description:
                "Reducción de ingresos por ictus, infartos e insuficiencia renal.",
              keyQuestions: [
                "¿Qué reducción de eventos cardiovasculares adversos se ha medido?",
              ],
              premisePitfalls: [
                "Comparar costes a 1 año cuando los eventos adversos evitan gastos a 5-10 años.",
              ],
            },
            {
              id: "dim-adherence",
              name: "Tasa de Adherencia y Efectos Secundarios",
              description:
                "Porcentaje de pacientes que continúan el tratamiento a los 12 meses.",
              keyQuestions: [
                "¿Cuántos pacientes suspenden por intolerancia gástrica?",
              ],
              premisePitfalls: [
                "Asumir adherencia del 100% en la población general.",
              ],
            },
          ],
          searchDirectives: [
            {
              dimensionId: "dim-cost",
              query:
                "GLP1 drug cost reimbursement European public health budgets",
              intent: "official_statistics",
              rationale:
                "Obtain official price benchmarks across healthcare systems.",
            },
            {
              dimensionId: "dim-prevention",
              query:
                "semaglutide cardiovascular outcomes SELECT trial hospitalizations reduction",
              intent: "academic_paper",
              rationale:
                "Review randomized control trials on long-term outcomes.",
            },
          ],
        },
      });

      const planner = new DefaultPlanningAgent(model);
      const brief: IngestedBrief = {
        id: "brief-health-1",
        primaryQuestion:
          "¿Son los fármacos GLP-1 coste-efectivos para el sistema público de salud?",
        backgroundContext:
          "Debate en ministerios de sanidad sobre la financiación de medicamentos para la obesidad.",
        detectedPremises: ["Gasto insostenible"],
        targetAudience: "Directores de Sanidad Pública",
        clientEvidence: [],
      };

      const plan = await planner.createPlan(brief);

      expect(plan.dimensions.length).toBe(3);
      expect(plan.dimensions[0].name).toBe("Coste Farmacéutico Inmediato");
      expect(plan.dimensions[1].name).toBe("Ahorro Hospitalario a Medio Plazo");
      expect(plan.searchDirectives.length).toBe(2);
      expect(plan.premiseAnalysis.isQuestionable).toBe(true);
    });

    it("ResearchAgent uses ModelAdapter to synthesize figures with kind and claims for any topic", async () => {
      const model = new DeterministicMockModel();

      model.addStructuredRule({
        match: "glp1",
        response: {
          figures: [
            {
              metricName: "Reducción de eventos cardiovasculares mayores",
              value: "20%",
              unit: "%",
              timeframe: "2023",
              kind: "measurement",
              isProjection: false,
              isSingleSource: false,
              sourceUrl: "https://nejm.org/glp1-trial",
              sourceName: "New England Journal of Medicine",
            },
            {
              metricName: "Ahorro proyectado a 2030 en gasto cardiovascular",
              value: "€4.2B",
              unit: "EUR",
              timeframe: "2030 (Proyección)",
              kind: "projection",
              isProjection: true,
              isSingleSource: true,
              sourceUrl: "https://who.int/reports/obesity-costs",
              sourceName: "Organización Mundial de la Salud",
            },
          ],
          disagreements: [
            {
              topic:
                "Gasto farmacológico a corto plazo vs retorno en salud a largo plazo",
              positionA: {
                claim:
                  "El coste inicial presiona los presupuestos hospitalarios del ejercicio en curso.",
                sourceName: "Comisiones de Farmacia",
                sourceUrl: "https://sanidad.gob.es/evaluacion",
              },
              positionB: {
                claim:
                  "El coste se amortiza por la disminución de complicaciones quirúrgicas.",
                sourceName: "Sociedades de Cardiología",
                sourceUrl: "https://nejm.org/glp1-trial",
              },
              synthesisNotes:
                "Ambas posturas son válidas según el horizonte temporal analizado.",
            },
          ],
          premiseVerdict: "nuanced",
          verdictRationale:
            "El tratamiento es costoso en el primer año pero rentable en horizontes superiores a 3 años.",
        },
      });

      const researcher = new DefaultResearchAgent(model);
      const searchTool = new MockSearchTool([
        {
          queryPattern: "glp1",
          results: [
            {
              title: "GLP-1 Cost Analysis",
              url: "https://nejm.org/glp1-trial",
              snippet:
                "Study demonstrates 20% reduction in major adverse cardiac events.",
              sourceDomain: "nejm.org",
            },
          ],
        },
      ]);
      const fetcher = new MockPageFetcher(
        new Map([
          [
            "https://nejm.org/glp1-trial",
            {
              url: "https://nejm.org/glp1-trial",
              title: "GLP-1 Outcomes",
              content:
                "Clinical evidence shows $1.2B in averted interventions.",
              fetchedAt: new Date(),
              httpStatus: 200,
            },
          ],
        ]),
      );

      const plan: ResearchPlan = {
        briefId: "brief-health-1",
        coreQuestion: "¿Son los fármacos GLP-1 coste-efectivos?",
        premiseAnalysis: {
          statement: "Gasto insostenible",
          isQuestionable: true,
          counterHypothesis: "Ahorro a medio plazo compensa",
        },
        dimensions: [
          {
            id: "dim-1",
            name: "Coste",
            description: "",
            keyQuestions: [],
            premisePitfalls: [],
          },
        ],
        searchDirectives: [
          {
            id: "sd-1",
            dimensionId: "dim-1",
            query: "glp1 cost trial",
            intent: "academic_paper",
            rationale: "",
          },
        ],
        plannedAt: new Date(),
      };

      const evidence = await researcher.executeResearch(
        plan,
        searchTool,
        fetcher,
      );

      expect(evidence.figures.length).toBeGreaterThanOrEqual(2);
      const measurement = evidence.figures.find(
        (f) => f.kind === "measurement",
      );
      const projection = evidence.figures.find((f) => f.kind === "projection");

      expect(measurement).toBeDefined();
      expect(measurement?.isProjection).toBe(false);
      expect(projection).toBeDefined();
      expect(projection?.isProjection).toBe(true);
      expect(evidence.coverageSummary.premiseVerdict).toBe("nuanced");
    });

    it("StorytellingAgent uses ModelAdapter to construct scenes matching evidence figures for any topic", async () => {
      const model = new DeterministicMockModel();

      model.addStructuredRule({
        match: "coste-efectivos",
        response: {
          title: "GLP-1 y Sanidad Pública: El Dilema del Horizonte Temporal",
          subtitle: "Análisis farmacoeconómico para Directores de Sanidad",
          narrativeArcSummary:
            "Un recorrido visual en 4 escenas desde el coste inicial hasta el retorno sanitario.",
          estimatedReadMinutes: 3,
          scenes: [
            {
              id: "scene-h1",
              sceneNumber: 1,
              title: "La tensión presupuestaria del año 1",
              sceneType: "hook",
              narrationParagraphs: [
                "El impacto en la partida de farmacia ambulatoria genera alarmas inmediatas.",
              ],
              keyTakeaway:
                "La inversión inicial se percibe como una barrera insalvable.",
              boundFigureIds: ["fig-m1"],
              visualSpec: {
                visualType: "metric_cards",
                initialData: {
                  metrics: [{ label: "Eficacia clínica", value: "20%" }],
                },
                scrollSteps: [],
                accessibleDescription: "Métricas de eficacia inicial.",
              },
            },
            {
              id: "scene-h2",
              sceneNumber: 2,
              title: "El retorno en patologías cardiovasculares",
              sceneType: "data_exploration",
              narrationParagraphs: [
                "A 3 y 5 años, las complicaciones evitadas alivian camas de UCI.",
              ],
              keyTakeaway: "El ahorro prospectivo supera el coste del fármaco.",
              boundFigureIds: ["fig-p1"],
              visualSpec: {
                visualType: "timeline_evolution",
                initialData: {
                  series: [
                    { name: "Ahorro 2030", val: "€4.2B", isProjection: true },
                  ],
                },
                scrollSteps: [],
                accessibleDescription: "Línea de retorno hospitalario.",
              },
            },
            {
              id: "scene-h3",
              sceneNumber: 3,
              title: "Veredicto de financiación condicional",
              sceneType: "verdict",
              narrationParagraphs: [
                "La recomendación es fijar precios condicionados a resultados clínicos reales.",
              ],
              keyTakeaway: "Financiación estratificada por riesgo clínico.",
              boundFigureIds: ["fig-m1", "fig-p1"],
              visualSpec: {
                visualType: "quadrant_matrix",
                initialData: { verdict: "Financiación condicionada" },
                scrollSteps: [],
                accessibleDescription: "Matriz estratégica de reembolso.",
              },
            },
          ],
        },
      });

      const storyteller = new DefaultStorytellingAgent(model);
      const evidence: EvidenceBase = {
        plan: {
          briefId: "b-1",
          coreQuestion: "¿Son los fármacos GLP-1 coste-efectivos?",
          premiseAnalysis: {
            statement: "",
            isQuestionable: true,
            counterHypothesis: "",
          },
          dimensions: [],
          searchDirectives: [],
          plannedAt: new Date(),
        },
        sources: [
          {
            url: "https://nejm.org/study",
            title: "NEJM Study",
            domain: "nejm.org",
            accessedAt: new Date(),
            isPrimarySource: true,
          },
        ],
        claims: [],
        figures: [
          {
            id: "fig-m1",
            metricName: "Reducción de eventos",
            value: "20%",
            kind: "measurement",
            isProjection: false,
            isSingleSource: true,
            sourceUrl: "https://nejm.org/study",
            sourceName: "NEJM",
          },
          {
            id: "fig-p1",
            metricName: "Ahorro 2030",
            value: "€4.2B",
            kind: "projection",
            isProjection: true,
            isSingleSource: true,
            sourceUrl: "https://nejm.org/study",
            sourceName: "NEJM",
          },
        ],
        disagreements: [],
        clientEvidenceEvaluation: {
          confirmedPoints: [],
          contextualizedPoints: [],
        },
        coverageSummary: {
          dimensionsCovered: ["Coste"],
          unresolvedGaps: [],
          premiseVerdict: "nuanced",
          verdictRationale: "Rentable a medio plazo",
        },
      };

      const storyboard = await storyteller.createStoryboard(evidence);

      expect(storyboard.title).toContain("GLP-1");
      expect(storyboard.scenes.length).toBe(3);
      expect(storyboard.scenes[0].boundFigureIds).toContain("fig-m1");
      expect(storyboard.scenes[1].nuanceFlags.containsProjections).toBe(true);
    });

    it("ResearchPipeline executes hermetically with injected ModelAdapter", async () => {
      const model = new DeterministicMockModel();

      const pipeline = new ResearchPipeline({
        model,
        searchTool: new MockSearchTool(),
        pageFetcher: new MockPageFetcher(),
      });

      const result = await pipeline.run({
        rawText:
          "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
      });

      expect(result.brief).toBeDefined();
      expect(result.plan).toBeDefined();
      expect(result.artifact.storyId).toBeDefined();
      expect(result.artifact.storyId).toMatch(/^[A-Za-z0-9_-]{24}$/);
      expect(result.doubleCheckReport.passed).toBe(true);
    });
  });
});
