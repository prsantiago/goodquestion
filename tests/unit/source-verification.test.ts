import { describe, it, expect } from "vitest";
import {
  resolveSourceUrl,
  verifySources,
  SourceVerificationError,
} from "../../src/orchestrator/source-verification.js";
import type { Submission } from "../../src/domain/brief.js";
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

const submissionWithClientData: Submission = {
  id: "sub-client",
  rawText: "¿Cómo evoluciona la red?\nCliente: autoconsumo 18 kWh/día.",
  primaryQuestion: "¿Cómo evoluciona la red?",
  backgroundContext: "",
  clientEvidence: [
    {
      id: "client-note-1",
      format: "key_values",
      rawSnippet: "Cliente: autoconsumo 18 kWh/día.",
    },
  ],
  detectedPremises: [],
  createdAt: new Date("2026-11-14T00:00:00Z"),
};

const submissionWithoutClientData: Submission = {
  id: "sub-no-client",
  rawText: "¿Cómo evoluciona la red?",
  primaryQuestion: "¿Cómo evoluciona la red?",
  backgroundContext: "",
  clientEvidence: [],
  detectedPremises: [],
  createdAt: new Date("2026-11-14T00:00:00Z"),
};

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
        submissionWithoutClientData,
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
        submissionWithoutClientData,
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
      submissionWithClientData,
    );

    expect(result.claims[0].isSingleSource).toBe(false);
    expect(result.claims[0].sourceIndependence).toBe("independent_origins");
    expect(result.claims[0].figures[0].isSingleSource).toBe(false);

    expect(result.claims[1].isSingleSource).toBe(true);
    expect(result.claims[1].sourceIndependence).toBe("single_origin");
    expect(result.claims[1].isClientProvided).toBe(true);
    expect(result.claims[1].figures[0].isSingleSource).toBe(true);

    expect(result.dimensionsCovered).toEqual(["generacion"]);
    expect(result.verification.coverage[0].rationale).toBe(
      "Verified external coverage for Generación renovable.",
    );
    expect(result.verification.coverage[1].rationale).toBe(
      "Dimension lacks independent external coverage: Capacidad de red (red).",
    );
    expect(
      result.unresolvedGaps.some((g) =>
        g.includes(
          "Dimension lacks independent external coverage: Capacidad de red (red).",
        ),
      ),
    ).toBe(true);
    expect(result.verification.verified).toBe(true);
  });

  it("deriva isClientProvided exclusivamente desde sourceUrl === client:submission y nunca desde category=client_data en fuentes externas", () => {
    const result = verifySources(
      {
        title: "Procedencia determinista",
        claims: [
          {
            id: "c1",
            dimensionId: "generacion",
            statement: "Dato externo etiquetado erróneamente como client_data.",
            supportingSourceUrls: ["https://ree.es/informe-2024"],
            citations: [
              {
                sourceUrl: "https://ree.es/informe-2024",
                quote: "56,8 % en 2024",
              },
            ],
            figures: [],
            category: "client_data",
            confidence: "high",
          },
        ],
        disagreements: [],
        answer: [{ text: "Resumen.", claimIds: ["c1"] }],
        clientEvidenceEvaluation: {
          confirmedPoints: [],
          contextualizedPoints: [],
        },
        unresolvedGaps: [],
        premiseVerdict: "confirmed",
        verdictRationale: "Fuente externa verificada.",
      },
      consultedSources,
      dimensions,
      submissionWithoutClientData,
    );

    expect(result.claims[0].isClientProvided).toBe(false);
    expect(result.claims[0].category).not.toBe("client_data");
  });

  it("permite únicamente normalización canónica segura y rechaza rutas inventadas o typos de host", () => {
    const allowed = [
      "https://midus.wisc.edu/wp-content/uploads/2024/04/1989.pdf",
      "https://en.wikipedia.org/wiki/Solar_power_(Spain)",
    ];

    // Safe canonical normalizations succeed
    expect(
      resolveSourceUrl(
        "  HTTPS://WWW.MIDUS.WISC.EDU/wp-content/uploads/2024/04/1989.pdf/#page=2.  ",
        allowed,
      ),
    ).toBe("https://midus.wisc.edu/wp-content/uploads/2024/04/1989.pdf");
    expect(
      resolveSourceUrl(
        "https://en.wikipedia.org/wiki/Solar_power_(Spain).",
        allowed,
      ),
    ).toBe("https://en.wikipedia.org/wiki/Solar_power_(Spain)");

    // Cross-host typo (.gov vs .edu) MUST return null
    expect(
      resolveSourceUrl(
        "https://midus.wisc.gov/wp-content/uploads/2024/04/1989.pdf",
        allowed,
      ),
    ).toBeNull();

    // Hallucinated different path on the same host MUST return null
    expect(
      resolveSourceUrl(
        "https://midus.wisc.edu/wp-content/uploads/2025/09/fake-study.pdf",
        allowed,
      ),
    ).toBeNull();
  });

  it("rechaza client:submission cuando el Encargo no contiene Evidencia del Cliente", () => {
    expect(() =>
      verifySources(
        {
          title: "Sin datos cliente",
          claims: [
            {
              id: "c1",
              dimensionId: "generacion",
              statement: "Dato atribuido falsamente al cliente.",
              supportingSourceUrls: ["client:submission"],
              citations: [
                { sourceUrl: "client:submission", quote: "Dato fabricado" },
              ],
              figures: [],
              category: "client_data",
              confidence: "moderate",
            },
          ],
          disagreements: [],
          answer: [{ text: "Respuesta.", claimIds: ["c1"] }],
          clientEvidenceEvaluation: {
            confirmedPoints: [],
            contextualizedPoints: [],
          },
          unresolvedGaps: [],
          premiseVerdict: "nuanced",
          verdictRationale: "Sin datos cliente.",
        },
        consultedSources,
        dimensions,
        submissionWithoutClientData,
      ),
    ).toThrow(SourceVerificationError);
  });

  it("rechaza párrafos de answer con claimIds desconocidos sin fabricar atribución", () => {
    expect(() =>
      verifySources(
        {
          title: "Atribución rota",
          claims: [
            {
              id: "c1",
              dimensionId: "generacion",
              statement: "La generación renovable alcanzó el 56,8 %.",
              supportingSourceUrls: ["https://ree.es/informe-2024"],
              citations: [
                {
                  sourceUrl: "https://ree.es/informe-2024",
                  quote: "56,8 % en 2024",
                },
              ],
              figures: [],
              category: "measurement",
              confidence: "high",
            },
          ],
          disagreements: [],
          answer: [{ text: "Párrafo con cita rota.", claimIds: ["c999"] }],
          clientEvidenceEvaluation: {
            confirmedPoints: [],
            contextualizedPoints: [],
          },
          unresolvedGaps: [],
          premiseVerdict: "confirmed",
          verdictRationale: "OK",
        },
        consultedSources,
        dimensions,
        submissionWithoutClientData,
      ),
    ).toThrow(SourceVerificationError);
  });
});
