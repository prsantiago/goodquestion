import { describe, it, expect } from "vitest";
import { BuiltStoryArtifactSchema } from "../../src/domain/artifact.js";
import {
  StoryboardSchema,
  VisualBlockSchema,
} from "../../src/domain/storyboard.js";

describe("Storyboard, VisualBlock & BuiltStoryArtifact domain schemas", () => {
  it("valida un Storyboard con Narrative, Scene y los 4 tipos de VisualBlock", () => {
    const validStoryboard = {
      narrative: {
        title: "Consumo eléctrico residencial en España",
        subtitle: "Análisis de mediciones y proyecciones",
        thesis:
          "La demanda neta en red se modera por el autoconsumo doméstico.",
        executiveTakeaway:
          "El consumo medido en 2025 fue 42,5 kWh y se proyecta estabilidad.",
        narrativeArc:
          "De la medición agregada al contraste con el cliente y los desacuerdos futuros.",
        targetAudience: "Comité técnico",
      },
      scenes: [
        {
          id: "scene-1",
          title: "Magnitudes clave",
          dimensionIds: ["consumo"],
          claimIds: ["c1"],
          paragraphs: [
            {
              text: "El consumo observado en 2025 alcanzó 42,5 kWh.",
              claimIds: ["c1"],
            },
          ],
          takeaway: "Dato observado con respaldo múltiple.",
          visual: {
            kind: "metric_grid",
            title: "Indicadores principales",
            metrics: [
              {
                label: "Consumo 2025",
                value: "42.5",
                unit: "kWh",
                period: "2025",
                figureKind: "measurement",
                isSingleSource: false,
                sourceUrl: "https://ree.es/consumo-2025",
                sourceTitle: "Informe REE 2025",
              },
            ],
          },
        },
        {
          id: "scene-2",
          title: "Comparativa con el cliente",
          dimensionIds: ["consumo"],
          claimIds: ["c1", "c2"],
          paragraphs: [
            {
              text: "El cliente reporta 18 kWh frente a 42,5 kWh de media.",
              claimIds: ["c1", "c2"],
            },
          ],
          takeaway: "El consumo propio del cliente es inferior a la media.",
          visual: {
            kind: "bar_comparison",
            title: "Comparación de consumo",
            unit: "kWh",
            items: [
              {
                label: "Red nacional",
                value: 42.5,
                displayValue: "42,5 kWh",
                figureKind: "measurement",
                provenance: "external",
                sourceUrl: "https://ree.es/consumo-2025",
              },
              {
                label: "Cliente",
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
          id: "scene-3",
          title: "Evolución temporal",
          dimensionIds: ["consumo"],
          claimIds: ["c1"],
          paragraphs: [
            {
              text: "Se proyecta un descenso moderado hacia 2026.",
              claimIds: ["c1"],
            },
          ],
          takeaway: "Transición de medición histórica a proyección.",
          visual: {
            kind: "timeline_evolution",
            title: "Serie 2025-2026",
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
          id: "scene-4",
          title: "Desacuerdo entre fuentes",
          dimensionIds: ["consumo"],
          claimIds: ["c1"],
          paragraphs: [
            {
              text: "Existen posturas divergentes sobre el ritmo de caída.",
              claimIds: ["c1"],
            },
          ],
          takeaway: "La proyección depende del despliegue fotovoltaico.",
          visual: {
            kind: "disagreement_split",
            title: "Ritmo de descenso en 2026",
            topic: "Impacto del autoconsumo",
            positionA: {
              stance: "Descenso gradual",
              summary: "Estima una caída moderada del 5%.",
              figureSummary: "40,0 kWh",
              sourceUrl: "https://cnmc.es/proyeccion-2026",
              sourceTitle: "CNMC",
            },
            positionB: {
              stance: "Estabilidad",
              summary: "Mantiene niveles similares a 2025.",
              sourceUrl: "https://ree.es/consumo-2025",
            },
          },
        },
      ],
    };

    const parsed = StoryboardSchema.safeParse(validStoryboard);
    expect(parsed.success).toBe(true);
  });

  it("rechaza un VisualBlock con kind desconocido o datos incompletos", () => {
    const unknownKind = VisualBlockSchema.safeParse({
      kind: "pie_chart",
      title: "No permitido",
    });
    expect(unknownKind.success).toBe(false);

    const invalidBar = VisualBlockSchema.safeParse({
      kind: "bar_comparison",
      title: "Sin unidad",
      unit: "",
      items: [],
    });
    expect(invalidBar.success).toBe(false);
  });

  it("valida BuiltStoryArtifactSchema como esquema puro de dominio", () => {
    const parsed = BuiltStoryArtifactSchema.safeParse({
      storyId: "story-1",
      title: "Historia Visual",
      html: "<main>Contenido</main>",
      stats: {
        sceneCount: 4,
        visualCount: 4,
        citationCount: 6,
        builtAt: new Date("2026-11-14T10:00:00Z"),
      },
    });
    expect(parsed.success).toBe(true);
  });
});
