import { describe, it, expect } from "vitest";
import { DefaultPlanningAgent } from "../../src/agents/planner.js";
import type { IngestedBrief } from "../../src/domain/brief.js";

describe("PlanningAgent Seam", () => {
  const planner = new DefaultPlanningAgent();

  it("questions a premise-loaded question and creates counter-hypotheses", async () => {
    const brief: IngestedBrief = {
      id: "brief-123",
      rawText:
        "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
      primaryQuestion:
        "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
      backgroundContext: "Queremos entender la brecha competitiva.",
      targetAudience: "Inversores de capital riesgo",
      geographicScope: "Europa, EE.UU., China",
      temporalScope: "2021-2024",
      clientEvidence: [],
      detectedPremises: ["se está quedando atrás"],
      createdAt: new Date(),
    };

    const plan = await planner.createPlan(brief);

    expect(plan.briefId).toBe("brief-123");
    expect(plan.coreQuestion).toBe(brief.primaryQuestion);
    expect(plan.premiseAnalysis.isQuestionable).toBe(true);
    expect(plan.premiseAnalysis.statement).toContain("quedando atrás");
    expect(plan.premiseAnalysis.counterHypothesis).toBeDefined();
    expect(plan.premiseAnalysis.counterHypothesis.length).toBeGreaterThan(10);
  });

  it("produces orthogonal research dimensions with key investigative questions", async () => {
    const brief: IngestedBrief = {
      id: "brief-456",
      rawText: "¿Cuál es el impacto del teletrabajo en la productividad?",
      primaryQuestion:
        "¿Cuál es el impacto del teletrabajo en la productividad?",
      backgroundContext: "Evaluamos volver a la oficina 100%.",
      clientEvidence: [],
      detectedPremises: [],
      createdAt: new Date(),
    };

    const plan = await planner.createPlan(brief);

    expect(plan.dimensions.length).toBeGreaterThanOrEqual(3);
    const dimensionNames = plan.dimensions.map((d) => d.name);
    // Unique dimension names
    expect(new Set(dimensionNames).size).toBe(dimensionNames.length);

    for (const dim of plan.dimensions) {
      expect(dim.keyQuestions.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("generates search directives including contrarian viewpoints and primary sources", async () => {
    const brief: IngestedBrief = {
      id: "brief-789",
      rawText:
        "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
      primaryQuestion:
        "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
      backgroundContext: "",
      clientEvidence: [],
      detectedPremises: ["se está quedando atrás"],
      createdAt: new Date(),
    };

    const plan = await planner.createPlan(brief);

    const intents = plan.searchDirectives.map((d) => d.intent);
    expect(intents).toContain("contrarian_view");
    expect(
      intents.some(
        (i) => i === "primary_source" || i === "official_statistics",
      ),
    ).toBe(true);

    const contrarianDirective = plan.searchDirectives.find(
      (d) => d.intent === "contrarian_view",
    );
    expect(contrarianDirective).toBeDefined();
    expect(contrarianDirective?.query.length).toBeGreaterThan(5);
  });

  it("generates a client_data_verification directive when client evidence is present", async () => {
    const brief: IngestedBrief = {
      id: "brief-with-csv",
      rawText: "Costes de electrificación",
      primaryQuestion: "¿Es rentable electrificar la flota?",
      backgroundContext: "",
      clientEvidence: [
        {
          id: "ev-1",
          format: "csv",
          rawSnippet: "Año,Vehículo,CosteOperativoEur\n2023,Electrico,8900",
          parsedHeaders: ["Año", "Vehículo", "CosteOperativoEur"],
          parsedRows: [["2023", "Electrico", "8900"]],
        },
      ],
      detectedPremises: [],
      createdAt: new Date(),
    };

    const plan = await planner.createPlan(brief);

    const clientDirective = plan.searchDirectives.find(
      (d) => d.intent === "client_data_verification",
    );
    expect(clientDirective).toBeDefined();
    expect(clientDirective?.rationale).toContain("client evidence");
  });
});
