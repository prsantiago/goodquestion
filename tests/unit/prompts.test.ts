import { describe, it, expect } from "vitest";
import {
  buildPlanningPrompt,
  buildSynthesisPrompt,
} from "../../src/orchestrator/prompts.js";
import {
  CLIENT_SOURCE_URL,
  type SourceReference,
} from "../../src/domain/evidence.js";
import type { Submission } from "../../src/domain/brief.js";
import type { ResearchPlan } from "../../src/domain/plan.js";

const baseSubmission: Submission = {
  id: "sub-1",
  rawText: "How is grid-scale battery storage evolving across Europe?",
  primaryQuestion: "How is grid-scale battery storage evolving across Europe?",
  backgroundContext:
    "How is grid-scale battery storage evolving across Europe?",
  targetAudience: "energy analysts",
  geographicScope: "European Union",
  temporalScope: "2024-2030",
  clientEvidence: [],
  detectedPremises: [],
  createdAt: new Date("2026-12-10T00:00:00Z"),
};

const plan: ResearchPlan = {
  briefId: "sub-1",
  coreQuestion: "How is grid-scale battery storage evolving across Europe?",
  premiseAnalysis: {
    statement: "Battery deployment is bottlenecked only by cell prices.",
    isQuestionable: true,
    counterHypothesis: "Grid connection queues constrain deployment.",
  },
  dimensions: [
    {
      id: "capacity",
      name: "Installed capacity",
      description: "Measured GW and 2030 forecasts",
      keyQuestions: ["How many GW were added in 2025?"],
      premisePitfalls: [],
    },
  ],
  searchDirectives: [
    {
      id: "s1",
      dimensionId: "capacity",
      query: "Europe grid-scale battery storage GW 2025",
      intent: "official_statistics",
      rationale: "Official capacity measurements",
    },
  ],
  plannedAt: new Date("2026-12-10T00:00:00Z"),
};

const sources: SourceReference[] = [
  {
    url: "https://example.org/battery-2025",
    title: "EU Storage Outlook 2025",
    domain: "example.org",
    accessedAt: new Date("2026-12-10T00:00:00Z"),
    isPrimarySource: true,
    highlights: ["Utility-scale installations reached 8.5 GW in 2025."],
  },
];

describe("Upstream Planning and Synthesis prompts (100% English)", () => {
  it("buildPlanningPrompt produces 100% English instructions with zero Spanish copy", () => {
    const prompt = buildPlanningPrompt(baseSubmission);

    expect(prompt).toContain("# RESEARCH PLANNING");
    expect(prompt).toContain("English");
    expect(prompt).toContain("Core question:");
    expect(prompt).toContain("Target audience: energy analysts");
    expect(prompt).toContain("Geographic scope: European Union");
    expect(prompt).toContain("Temporal scope: 2024-2030");
    expect(prompt).toContain("Client evidence:\nNone");

    expect(prompt).not.toMatch(
      /PLANIFICACIÓN|Encargo|Audiencia|Ámbito|Ninguna/,
    );
  });

  it("buildSynthesisPrompt instructs English output and forbids client:submission when no client evidence exists", () => {
    const prompt = buildSynthesisPrompt(baseSubmission, plan, sources);

    expect(prompt).toContain("# ONE-PASS EVIDENCE SYNTHESIS & VERIFICATION");
    expect(prompt).toContain("in English");
    expect(prompt).toContain(`NEVER use '${CLIENT_SOURCE_URL}'`);
    expect(prompt).toContain("No client evidence provided.");
    expect(prompt).toContain("[Source 1] EU Storage Outlook 2025");

    expect(prompt).not.toMatch(
      /SÍNTESIS|español|Fuentes consultadas|Fragmentos|Sin evidencia/,
    );
  });

  it("buildSynthesisPrompt restricts client:submission strictly to client-submitted data when client evidence is present", () => {
    const withClient: Submission = {
      ...baseSubmission,
      clientEvidence: [
        {
          id: "client-note-1",
          format: "key_values",
          rawSnippet: "Client: internal battery cost $140/kWh.",
          description: "Client-provided note",
        },
      ],
    };

    const prompt = buildSynthesisPrompt(withClient, plan, sources);

    expect(prompt).toContain("in English");
    expect(prompt).toContain(`strictly for client-submitted data`);
    expect(prompt).toContain(`[${CLIENT_SOURCE_URL} | client-note-1]`);
    expect(prompt).not.toMatch(
      /SÍNTESIS|español|Fuentes consultadas|Fragmentos/,
    );
  });
});
