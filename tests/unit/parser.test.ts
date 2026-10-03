import { describe, it, expect } from "vitest";
import { DefaultInputParser } from "../../src/agents/parser.js";
import type { RawSubmission } from "../../src/domain/brief.js";

describe("InputParser Seam", () => {
  const parser = new DefaultInputParser();

  it("parses a single question string without extra context", async () => {
    const submission: RawSubmission = {
      rawText:
        "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
    };

    const brief = await parser.parse(submission);

    expect(brief.primaryQuestion).toBe(
      "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
    );
    expect(brief.clientEvidence).toHaveLength(0);
    expect(brief.id).toBeDefined();
    expect(brief.createdAt).toBeInstanceOf(Date);
  });

  it("extracts explicit target audience, geographic scope, and background context from multi-paragraph brief", async () => {
    const rawText = `¿Cuál es el verdadero estado de la computación cuántica en 2024?
    
Queremos preparar una sesión estratégica para el comité de dirección de un banco.
Audiencia: Comité de Dirección y Directores de Tecnología (CTO).
Ámbito geográfico: Europa y Norteamérica.
Periodo: 2020 a 2024.

Nos preocupa si los avances en cifrado post-cuántico amenazan nuestra infraestructura actual.`;

    const brief = await parser.parse({ rawText });

    expect(brief.primaryQuestion).toBe(
      "¿Cuál es el verdadero estado de la computación cuántica en 2024?",
    );
    expect(brief.targetAudience).toContain("Comité de Dirección");
    expect(brief.geographicScope).toContain("Europa");
    expect(brief.temporalScope).toContain("2020");
    expect(brief.backgroundContext).toContain(
      "Queremos preparar una sesión estratégica",
    );
  });

  it("detects and extracts embedded CSV table as client_data", async () => {
    const rawText = `¿Es rentable la electrificación de nuestra flota de distribución?

Aportamos nuestros datos internos de costes operativos por vehículo en los últimos 2 años:
Año,Vehículo,CosteOperativoEur,Kms
2022,Diesel,12400,45000
2023,Diesel,13100,44200
2023,Electrico,8900,42000

¿Cómo se compara esto con los benchmarks del sector logístico en España?`;

    const brief = await parser.parse({ rawText });

    expect(brief.primaryQuestion).toBe(
      "¿Es rentable la electrificación de nuestra flota de distribución?",
    );
    expect(brief.clientEvidence).toHaveLength(1);

    const evidence = brief.clientEvidence[0];
    expect(evidence.format).toBe("csv");
    expect(evidence.parsedHeaders).toEqual([
      "Año",
      "Vehículo",
      "CosteOperativoEur",
      "Kms",
    ]);
    expect(evidence.parsedRows).toHaveLength(3);
    expect(evidence.parsedRows![0]).toEqual([
      "2022",
      "Diesel",
      "12400",
      "45000",
    ]);
  });

  it("detects and extracts embedded Markdown table as client_data", async () => {
    const rawText = `¿Qué impacto tiene el teletrabajo en la productividad de ingeniería de software?

Nuestras métricas internas de entrega en los últimos trimestres:
| Trimestre | Formato | PRs_Mergeadas | Tiempo_Medio_Review_Horas |
| Q1-2023 | Presencial | 145 | 4.2 |
| Q2-2023 | Híbrido | 162 | 3.8 |
| Q3-2023 | Remoto | 180 | 3.1 |

Audiencia: Vicepresidentes de Ingeniería`;

    const brief = await parser.parse({ rawText });

    expect(brief.clientEvidence).toHaveLength(1);
    const table = brief.clientEvidence[0];
    expect(table.format).toBe("markdown_table");
    expect(table.parsedHeaders).toEqual([
      "Trimestre",
      "Formato",
      "PRs_Mergeadas",
      "Tiempo_Medio_Review_Horas",
    ]);
    expect(table.parsedRows).toHaveLength(3);
    expect(table.parsedRows![1]).toEqual(["Q2-2023", "Híbrido", "162", "3.8"]);
  });

  it("infers temporal scope from metadata or current year without asking clarifying questions or requiring email", async () => {
    const submission: RawSubmission = {
      rawText:
        "¿Cómo evolucionará la regulación de protección de datos en Latinoamérica?",
      metadata: {
        locale: "es-ES",
      },
      submittedAt: new Date("2026-10-02T12:00:00Z"),
    };

    const brief = await parser.parse(submission);

    expect(brief.temporalScope).toBeDefined();
    expect(brief.temporalScope).toContain("2026");
    expect((brief as Record<string, unknown>).email).toBeUndefined();
  });
});
