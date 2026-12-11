import { describe, it, expect } from "vitest";
import { parseSubmission } from "../../src/orchestrator/submission-parser.js";

describe("parseSubmission: detección de Evidencia del Cliente", () => {
  it("no interpreta líneas de prosa normal con comas como CSV", () => {
    const prose = [
      "¿Cómo evoluciona el despliegue solar en Europa?",
      "En 2025, la generación solar creció rápidamente, alcanzando 42,5 TWh en España.",
      "Sin embargo, los vertidos en red también aumentaron, limitando el retorno esperado.",
      "Por otro lado, los permisos administrativos siguen tardando varios años.",
    ].join("\n");

    const parsed = parseSubmission(prose);
    expect(parsed.clientEvidence).toEqual([]);
    expect(parsed.primaryQuestion).toBe(
      "¿Cómo evoluciona el despliegue solar en Europa?",
    );
  });

  it("extrae bloques CSV tabulares con cabeceras y filas numéricas", () => {
    const text = [
      "¿Cómo se compara nuestro consumo eléctrico con la media?",
      "Audiencia: comité técnico",
      "Año,Consumo (kWh),Fuente",
      "2024,19.5,Medidor interno",
      "2025,18.0,Medidor interno",
    ].join("\n");

    const parsed = parseSubmission(text);
    expect(parsed.targetAudience).toBe("comité técnico");
    expect(parsed.clientEvidence).toHaveLength(1);
    expect(parsed.clientEvidence[0]).toMatchObject({
      id: "client-csv-1",
      format: "csv",
      parsedHeaders: ["Año", "Consumo (kWh)", "Fuente"],
      parsedRows: [
        ["2024", "19.5", "Medidor interno"],
        ["2025", "18.0", "Medidor interno"],
      ],
    });
  });

  it("soporta tablas Markdown y preserva cabeceras, filas y snippet original", () => {
    const text = [
      "¿Es competitivo nuestro coste de generación?",
      "En nuestra planta, los costes han bajado, aunque la red sigue saturada.",
      "",
      "| Planta | Coste (EUR/MWh) | Año |",
      "| :--- | ---: | :---: |",
      "| Norte | 38.5 | 2025 |",
      "| Sur | 34.2 | 2025 |",
      "",
      "Cliente: objetivo 2026 inferior a 35 EUR/MWh.",
    ].join("\n");

    const parsed = parseSubmission(text);
    expect(parsed.clientEvidence).toHaveLength(2);
    expect(parsed.clientEvidence[0]).toMatchObject({
      id: "client-table-1",
      format: "markdown_table",
      parsedHeaders: ["Planta", "Coste (EUR/MWh)", "Año"],
      parsedRows: [
        ["Norte", "38.5", "2025"],
        ["Sur", "34.2", "2025"],
      ],
    });
    expect(parsed.clientEvidence[1]).toMatchObject({
      id: "client-note-1",
      format: "key_values",
      rawSnippet: "Cliente: objetivo 2026 inferior a 35 EUR/MWh.",
    });
  });

  it("emits English descriptions for extracted CSV, Markdown table, and client note evidence", () => {
    const text = [
      "How does our generation cost compare with EU peers?",
      "Audience: executive committee",
      "Scope: European Union",
      "Period: 2024-2026",
      "",
      "| Plant | Cost (EUR/MWh) | Year |",
      "| :--- | ---: | :---: |",
      "| North | 38.5 | 2025 |",
      "",
      "Year,Usage (kWh)",
      "2025,18.0",
      "",
      "Client: target cost below 35 EUR/MWh.",
    ].join("\n");

    const parsed = parseSubmission(text);
    expect(parsed.targetAudience).toBe("executive committee");
    expect(parsed.geographicScope).toBe("European Union");
    expect(parsed.temporalScope).toBe("2024-2026");
    expect(parsed.clientEvidence).toHaveLength(3);
    expect(parsed.clientEvidence[0].description).toBe(
      "Markdown table provided in submission",
    );
    expect(parsed.clientEvidence[1].description).toBe(
      "CSV table provided in submission",
    );
    expect(parsed.clientEvidence[2].description).toBe("Client-provided note");
  });
});
