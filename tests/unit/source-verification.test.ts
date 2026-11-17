import { describe, it, expect } from "vitest";
import {
  verifySources,
  SourceVerificationError,
} from "../../src/orchestrator/source-verification.js";
import type { Dimension } from "../../src/domain/plan.js";
import type { SourceReference } from "../../src/domain/evidence.js";

const dimensions: Dimension[] = [
  {
    id: "generacion",
    name: "Generación renovable",
    description: "Cuota observada",
    keyQuestions: ["¿Cuál es la cuota?"],
    premisePitfalls: [],
  },
  {
    id: "red",
    name: "Capacidad de red",
    description: "Vertidos y congestión",
    keyQuestions: ["¿Qué vertido se prevé?"],
    premisePitfalls: [],
  },
];

const consultedSources: SourceReference[] = [
  {
    url: "https://ree.es/informe-2024",
    title: "Informe REE 2024",
    domain: "ree.es",
    accessedAt: new Date("2026-11-14T00:00:00Z"),
    isPrimarySource: true,
  },
  {
    url: "https://cnmc.es/red-2026",
    title: "CNMC Red 2026",
    domain: "cnmc.es",
    accessedAt: new Date("2026-11-14T00:00:00Z"),
    isPrimarySource: true,
  },
];

describe("Verificación de Fuentes (SourceVerification) determinista", () => {
  it("rechaza afirmaciones cuya sourceUrl no pertenece a Exa ni a client:submission", () => {
    expect(() =>
      verifySources(
        {
          title: "Título",
          claims: [
            {
              id: "c1",
              dimensionId: "generacion",
              statement: "Dato inventado",
              supportingSourceUrls: ["https://inventada.example/fake"],
              citations: [
                {
                  sourceUrl: "https://inventada.example/fake",
                  quote: "Cita inventada",
                },
              ],
              figures: [],
              category: "measurement",
              confidence: "high",
            },
          ],
          disagreements: [],
          answer: [{ text: "Respuesta", claimIds: ["c1"] }],
          clientEvidenceEvaluation: {
            confirmedPoints: [],
            contextualizedPoints: [],
          },
          unresolvedGaps: [],
          premiseVerdict: "nuanced",
          verdictRationale: "Razonamiento",
        },
        consultedSources,
        dimensions,
      ),
    ).toThrow(SourceVerificationError);
  });

  it("rechaza cifras cuya sourceUrl no pertenece a Exa ni a client:submission", () => {
    expect(() =>
      verifySources(
        {
          title: "Título",
          claims: [
            {
              id: "c1",
              dimensionId: "generacion",
              statement: "Dato válido",
              supportingSourceUrls: ["https://ree.es/informe-2024"],
              citations: [
                {
                  sourceUrl: "https://ree.es/informe-2024",
                  quote: "56,8 % en 2024",
                },
              ],
              figures: [
                {
                  id: "f1",
                  metricName: "Cuota",
                  value: 56.8,
                  unit: "%",
                  timeframe: "2024",
                  kind: "measurement",
                  sourceUrl: "https://alucinada.example/nope",
                  sourceName: "Alucinada",
                },
              ],
              category: "measurement",
              confidence: "high",
            },
          ],
          disagreements: [],
          answer: [{ text: "Respuesta", claimIds: ["c1"] }],
          clientEvidenceEvaluation: {
            confirmedPoints: [],
            contextualizedPoints: [],
          },
          unresolvedGaps: [],
          premiseVerdict: "confirmed",
          verdictRationale: "Razonamiento",
        },
        consultedSources,
        dimensions,
      ),
    ).toThrow(SourceVerificationError);
  });

  it("calcula isSingleSource determinísticamente y añade dimensiones sin cobertura externa a unresolvedGaps", () => {
    const result = verifySources(
      {
        title: "Integración solar",
        claims: [
          {
            id: "c1",
            dimensionId: "generacion",
            statement: "La generación renovable alcanzó el 56,8 %.",
            supportingSourceUrls: [
              "https://ree.es/informe-2024",
              "https://cnmc.es/red-2026",
            ],
            citations: [
              {
                sourceUrl: "https://ree.es/informe-2024",
                quote: "56,8 % en 2024",
              },
              {
                sourceUrl: "https://cnmc.es/red-2026",
                quote: "Confirmado por CNMC",
              },
            ],
            figures: [
              {
                id: "f1",
                metricName: "Cuota renovable",
                value: 56.8,
                unit: "%",
                timeframe: "2024",
                kind: "measurement",
                sourceUrl: "https://ree.es/informe-2024",
                sourceName: "REE",
              },
            ],
            category: "measurement",
            confidence: "high",
          },
          {
            id: "c2",
            dimensionId: "red",
            statement: "El cliente aporta autoconsumo de 18 kWh/día.",
            supportingSourceUrls: ["client:submission"],
            citations: [
              {
                sourceUrl: "client:submission",
                quote: "autoconsumo industrial de 18 kWh/día",
              },
            ],
            figures: [
              {
                id: "f2",
                metricName: "Autoconsumo piloto",
                value: 18,
                unit: "kWh/día",
                timeframe: "actual",
                kind: "measurement",
                sourceUrl: "client:submission",
                sourceName: "Encargo del cliente",
              },
            ],
            category: "client_data",
            confidence: "moderate",
          },
        ],
        disagreements: [],
        answer: [{ text: "Resumen con datos.", claimIds: ["c1", "c2"] }],
        clientEvidenceEvaluation: {
          confirmedPoints: [],
          contextualizedPoints: ["18 kWh/día procede del encargo del cliente."],
        },
        unresolvedGaps: [],
        premiseVerdict: "nuanced",
        verdictRationale: "Cobertura parcial en red.",
      },
      consultedSources,
      dimensions,
    );

    expect(result.claims[0].isSingleSource).toBe(false);
    expect(result.claims[0].sourceIndependence).toBe("independent_origins");
    expect(result.claims[0].figures[0].isSingleSource).toBe(false);

    expect(result.claims[1].isSingleSource).toBe(true);
    expect(result.claims[1].sourceIndependence).toBe("single_origin");
    expect(result.claims[1].isClientProvided).toBe(true);
    expect(result.claims[1].figures[0].isSingleSource).toBe(true);

    expect(result.dimensionsCovered).toEqual(["generacion"]);
    expect(
      result.unresolvedGaps.some((g) => g.includes("Capacidad de red")),
    ).toBe(true);
    expect(result.verification.verified).toBe(true);
  });

  it("canonicaliza erratas menores de transcripción en URLs largas reales sin permitir URLs inventadas", () => {
    const longSources: SourceReference[] = [
      {
        url: "https://midus.wisc.edu/wp-content/uploads/2024/04/1989.pdf",
        title: "MIDUS Study",
        domain: "midus.wisc.edu",
        accessedAt: new Date("2026-11-14T00:00:00Z"),
        isPrimarySource: true,
      },
    ];
    const result = verifySources(
      {
        title: "Estudio",
        claims: [
          {
            id: "c1",
            dimensionId: "generacion",
            statement: "Hallazgo MIDUS.",
            supportingSourceUrls: [
              "https://midus.wisc.gov/wp-content/uploads/2024/04/1989.pdf",
            ],
            citations: [
              {
                sourceUrl:
                  "https://midus.wisc.gov/wp-content/uploads/2024/04/1989.pdf",
                quote: "Cita real",
              },
            ],
            figures: [],
            category: "measurement",
            confidence: "high",
          },
        ],
        disagreements: [],
        answer: [{ text: "Respuesta", claimIds: ["c1"] }],
        clientEvidenceEvaluation: {
          confirmedPoints: [],
          contextualizedPoints: [],
        },
        unresolvedGaps: [],
        premiseVerdict: "nuanced",
        verdictRationale: "OK",
      },
      longSources,
      dimensions,
    );
    expect(result.claims[0].supportingSourceUrls).toEqual([
      "https://midus.wisc.edu/wp-content/uploads/2024/04/1989.pdf",
    ]);
  });
});
