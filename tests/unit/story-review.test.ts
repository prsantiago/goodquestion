import { describe, it, expect } from "vitest";
import { OpenRouterModel } from "../../src/adapters/llm/openrouter.js";
import {
  StoryboardSchema,
  type Storyboard,
} from "../../src/domain/storyboard.js";
import { StoryReviewSchema } from "../../src/domain/story-review.js";
import {
  reviewStory,
  validateStoryboardDeterministically,
} from "../../src/orchestrator/story-review.js";
import { sanitizeStoryboardSafely } from "../../src/orchestrator/story-review-validation.js";
import {
  baseReviewNarrative,
  makeValidReviewStoryboard,
  reviewBrief,
  reviewEvidence,
} from "../fixtures/story-review-fixtures.js";

describe("StoryReview domain schema", () => {
  it("valida un resultado de StoryReview con defectos deterministas, observaciones editoriales e instrucciones de reparación", () => {
    const parsed = StoryReviewSchema.safeParse({
      passed: false,
      deterministicPassed: false,
      editorialPassed: false,
      deterministicIssues: [
        {
          sceneId: "scene-1",
          code: "missing_unit",
          message: "El bloque bar_comparison de scene-1 carece de unidad.",
        },
      ],
      editorialObservations: [
        {
          sceneId: "scene-1",
          category: "measurement_vs_projection",
          severity: "critical",
          message: "Presenta una proyección de 2026 como medición observada.",
        },
      ],
      repairInstructions: ["Añadir unidad explícita en scene-1."],
      repairAttempted: true,
      degradedSceneIds: ["scene-1"],
      reviewedAt: new Date("2026-11-26T12:00:00Z"),
    });
    expect(parsed.success).toBe(true);
  });

  it("rechaza códigos de defecto o categorías editoriales desconocidos", () => {
    const parsed = StoryReviewSchema.safeParse({
      passed: true,
      deterministicPassed: true,
      editorialPassed: true,
      deterministicIssues: [{ code: "invalid_code", message: "No válido" }],
      editorialObservations: [],
      repairInstructions: [],
      repairAttempted: false,
      degradedSceneIds: [],
      reviewedAt: new Date("2026-11-26T12:00:00Z"),
    });
    expect(parsed.success).toBe(false);
  });
});

describe("validateStoryboardDeterministically", () => {
  it("aprueba un Storyboard con claimIds válidos, fuentes válidas, unidades, Evidencia del Cliente y Desacuerdos", () => {
    const result = validateStoryboardDeterministically(
      makeValidReviewStoryboard(),
      reviewEvidence,
      reviewBrief,
    );
    expect(result.passed).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it("detecta bloques vacíos, unidades ausentes, claimIds inexistentes, sourceUrl no pertenecientes a la Evidencia y disagreement_split incompleto", () => {
    const defective: Storyboard = {
      narrative: { ...baseReviewNarrative },
      scenes: [
        {
          id: "scene-bad-grid",
          title: "Métricas rotas",
          dimensionIds: ["consumo"],
          claimIds: ["c-inexistente"],
          paragraphs: [{ text: "Texto", claimIds: ["c-inexistente"] }],
          takeaway: "Resumen",
          visual: { kind: "metric_grid", title: "Vacío", metrics: [] },
        },
        {
          id: "scene-bad-bar",
          title: "Barras sin unidad",
          dimensionIds: ["consumo"],
          claimIds: ["c1"],
          paragraphs: [{ text: "Texto", claimIds: ["c1"] }],
          takeaway: "Resumen",
          visual: {
            kind: "bar_comparison",
            title: "Sin unidad",
            unit: "   ",
            items: [
              {
                label: "Inventada",
                value: 10,
                displayValue: "10",
                figureKind: "measurement",
                provenance: "external",
                sourceUrl: "https://inventada.example/bad",
              },
            ],
          },
        },
        {
          id: "scene-bad-split",
          title: "Desacuerdo incompleto",
          dimensionIds: ["consumo"],
          claimIds: ["c1"],
          paragraphs: [{ text: "Texto", claimIds: ["c1"] }],
          takeaway: "Resumen",
          visual: {
            kind: "disagreement_split",
            title: "Debate",
            topic: "Debate",
            positionA: {
              stance: "   ",
              summary: "Solo resumen",
              sourceUrl: "https://ree.es/consumo-2025",
            },
            positionB: {
              stance: "Postura B",
              summary: "   ",
              sourceUrl: "https://cnmc.es/proyeccion-2026",
            },
          },
        },
      ],
    };

    const result = validateStoryboardDeterministically(
      defective,
      reviewEvidence,
      reviewBrief,
    );
    expect(result.passed).toBe(false);
    const codes = new Set(result.issues.map((i) => i.code));
    expect(codes.has("unknown_claim_id")).toBe(true);
    expect(codes.has("empty_visual_items")).toBe(true);
    expect(codes.has("missing_unit")).toBe(true);
    expect(codes.has("unknown_source_url")).toBe(true);
    expect(codes.has("incomplete_disagreement_split")).toBe(true);
    expect(result.repairInstructions.length).toBeGreaterThan(0);
  });

  it("detecta la omisión de Evidencia del Cliente y Desacuerdos presentes en la Evidencia", () => {
    const omitting: Storyboard = {
      narrative: { ...baseReviewNarrative },
      scenes: [
        {
          id: "scene-only-external",
          title: "Solo dato externo",
          dimensionIds: ["consumo"],
          claimIds: ["c1"],
          paragraphs: [{ text: "Consumo 42,5 kWh.", claimIds: ["c1"] }],
          takeaway: "Solo fuente externa.",
          visual: {
            kind: "metric_grid",
            title: "Métricas",
            metrics: [
              {
                label: "Consumo 2025",
                value: "42.5",
                unit: "kWh",
                period: "2025",
                figureKind: "measurement",
                isSingleSource: true,
                sourceUrl: "https://ree.es/consumo-2025",
              },
            ],
          },
        },
      ],
    };

    const result = validateStoryboardDeterministically(
      omitting,
      reviewEvidence,
      reviewBrief,
    );
    const codes = new Set(result.issues.map((i) => i.code));
    expect(codes.has("missing_client_evidence")).toBe(true);
    expect(codes.has("missing_disagreement")).toBe(true);
  });
});

describe("reviewStory: revisión editorial, pasada única de reparación y degradación segura", () => {
  it("ejecuta una única pasada de reparación en Storytelling con repairInstructions ante defectos editoriales", async () => {
    let reviewCalls = 0;
    const storytellingPrompts: string[] = [];
    const reviewModel = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async ({ schema }) => {
        reviewCalls += 1;
        return {
          object: schema.parse(
            reviewCalls === 1
              ? {
                  passed: false,
                  observations: [
                    {
                      sceneId: "scene-2",
                      category: "measurement_vs_projection",
                      severity: "critical",
                      message: "Confunde proyección 2026 con medición.",
                    },
                  ],
                  repairInstructions: [
                    "Aclarar en scene-2 que 40,0 kWh es proyección 2026.",
                  ],
                }
              : { passed: true, observations: [], repairInstructions: [] },
          ),
          inputTokens: 20,
          outputTokens: 15,
          costUsd: 0.001,
        };
      },
    });
    const storytellingModel = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async ({ messages, schema }) => {
        storytellingPrompts.push(messages.map((m) => m.content).join("\n"));
        const repaired = makeValidReviewStoryboard();
        repaired.scenes[1].takeaway = "Escenarios proyectados para 2026.";
        return {
          object: schema.parse(repaired),
          inputTokens: 30,
          outputTokens: 40,
          costUsd: 0.001,
        };
      },
    });

    const result = await reviewStory(
      makeValidReviewStoryboard(),
      reviewEvidence,
      reviewBrief,
      { reviewModel, storytellingModel },
    );

    expect(result.review.passed).toBe(true);
    expect(result.review.repairAttempted).toBe(true);
    expect(storytellingPrompts).toHaveLength(1);
    expect(storytellingPrompts[0]).toContain(
      "Aclarar en scene-2 que 40,0 kWh es proyección 2026.",
    );
  });

  it("degrada solo el bloque visual afectado y conserva los párrafos respaldados cuando persisten defectos tras la reparación", async () => {
    const defective = makeValidReviewStoryboard();
    defective.scenes[0].visual = {
      kind: "bar_comparison",
      title: "Sin unidad",
      unit: "   ",
      items: [
        {
          label: "Media REE",
          value: 42.5,
          displayValue: "42,5 kWh",
          figureKind: "measurement",
          provenance: "external",
          sourceUrl: "https://ree.es/consumo-2025",
        },
      ],
    };
    const reviewModel = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async ({ schema }) => ({
        object: schema.parse({
          passed: false,
          observations: [
            {
              sceneId: "scene-1",
              category: "tone_and_focus",
              severity: "warning",
              message: "El tono podría ser más técnico.",
            },
          ],
          repairInstructions: ["Ajustar el tono al comité técnico."],
        }),
        inputTokens: 15,
        outputTokens: 15,
        costUsd: 0.001,
      }),
    });
    const storytellingModel = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async ({ schema }) => ({
        object: schema.parse(defective),
        inputTokens: 20,
        outputTokens: 20,
        costUsd: 0.001,
      }),
    });

    const result = await reviewStory(defective, reviewEvidence, reviewBrief, {
      reviewModel,
      storytellingModel,
    });

    expect(result.review.repairAttempted).toBe(true);
    expect(result.review.degradedSceneIds).toEqual(["scene-1"]);
    expect(result.storyboard.scenes[0].visual).toBeUndefined();
    expect(result.storyboard.scenes[0].paragraphs).toEqual(
      defective.scenes[0].paragraphs,
    );
    expect(result.storyboard.scenes[1].visual?.kind).toBe("disagreement_split");
    expect(result.review.editorialObservations).toHaveLength(1);
  });

  it("nunca falla si la revisión editorial lanza error y reporta editorialPassed=false de forma transparente", async () => {
    const failingModel = new OpenRouterModel({
      apiKey: "test-or",
      generateObjectFn: async () => {
        throw new Error("Upstream timeout");
      },
    });

    const result = await reviewStory(
      makeValidReviewStoryboard(),
      reviewEvidence,
      reviewBrief,
      { reviewModel: failingModel, storytellingModel: failingModel },
    );

    expect(result.review.deterministicPassed).toBe(true);
    expect(result.review.editorialPassed).toBe(false);
    expect(result.review.repairAttempted).toBe(false);
    expect(result.review.editorialObservations[0]?.category).toBe(
      "review_unavailable",
    );
  });

  it("sanitizeStoryboardSafely nunca emite claimIds vacíos y produce un Storyboard válido según StoryboardSchema", () => {
    const broken = makeValidReviewStoryboard();
    broken.scenes[0].dimensionIds = ["dim-inexistente"];
    broken.scenes[0].claimIds = ["c-inventado"];
    broken.scenes[0].paragraphs = [
      { text: "Párrafo con claimId inventado.", claimIds: ["c-inventado"] },
    ];

    const { storyboard, degradedSceneIds } = sanitizeStoryboardSafely(
      broken,
      reviewEvidence,
      reviewBrief,
    );

    expect(degradedSceneIds).toEqual(["scene-1"]);
    expect(storyboard.scenes[0].dimensionIds).toEqual([]);
    expect(storyboard.scenes[0].claimIds).toEqual(["c1"]);
    expect(storyboard.scenes[0].paragraphs[0].claimIds).toEqual(["c1"]);
    expect(StoryboardSchema.safeParse(storyboard).success).toBe(true);
  });
});
