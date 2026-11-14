import { describe, it, expect } from "vitest";
import type { AddressInfo } from "node:net";
import { createResearchApp } from "../../src/server/research-app.js";
import { OpenRouterModel } from "../../src/adapters/llm/openrouter.js";
import { ExaResearchTool } from "../../src/adapters/search/exa.js";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

describe("Encargo → respuesta investigada", () => {
  it.each([
    {
      rejectAudit: false,
      corruptCitation: false,
      selectedPassage: true,
      invalidPassage: true,
    },
    { rejectAudit: false, corruptCitation: false, selectedPassage: true },
    { rejectAudit: false, corruptCitation: false, qualifiedIssues: true },
    { rejectAudit: false, corruptCitation: true, corruptBoth: true },
    { rejectAudit: false, corruptCitation: false, clientOnlyDimension: true },
    { rejectAudit: false, corruptCitation: false, percentFigure: true },
    { rejectAudit: false, corruptCitation: false, percentFigure: false },
    { rejectAudit: false, corruptCitation: true },
    { rejectAudit: true, corruptCitation: false },
  ])(
    "conserva el encargo y comprueba su respaldo (%j)",
    async ({
      rejectAudit,
      corruptCitation,
      percentFigure,
      clientOnlyDimension,
      corruptBoth,
      qualifiedIssues,
      selectedPassage,
      invalidPassage,
    }) => {
      const brief =
        "¿Cómo cambia el consumo?\nAudiencia: vecinos\nÁmbito: España\nCliente: consumo propio 18 kWh.\nAño,Consumo\n2025,18";
      const sourceText = percentFigure
        ? "El consumo observado en 2025 fue 42,5 %. Los datos propios no se verifican mediante el informe."
        : "El consumo observado fue 42,5 kWh en 2025. Los datos propios no se verifican mediante el informe.";
      const source = "https://example.org/consumo";
      const seen: string[] = [];
      let calls = 0;
      const model = new OpenRouterModel({
        apiKey: "test",
        invoke: async (_id, messages) => {
          seen.push(messages.map((m) => m.content).join("\n"));
          const call = calls++;
          if (seen.at(-1)!.includes("# STORYTELLING: ROL Y OBJETIVO"))
            return {
              text: JSON.stringify({
                narrative: {
                  title: "Consumo observado y datos propios",
                  subtitle:
                    "Contraste entre medición externa y registro doméstico",
                  thesis: percentFigure
                    ? "La cuota observada fue 42,5 % en 2025 frente a los 18 kWh aportados por el cliente."
                    : "El consumo observado fue 42,5 kWh en 2025 frente a los 18 kWh aportados por el cliente.",
                  sections: [
                    {
                      id: "sec-1",
                      heading: "Medición observada y referencia del cliente",
                      role: "synthesis",
                      dimensionIds: ["consumo", "hogar"],
                      disagreementTopics: [],
                      paragraphs: [
                        {
                          text: percentFigure
                            ? "La cuota externa es 42,5 %; los 18 kWh aportados tienen otra procedencia."
                            : "La medición externa es 42,5 kWh; los 18 kWh aportados tienen otra procedencia.",
                          claimIds: ["c1", "c2"],
                        },
                      ],
                      takeaway:
                        "Es necesario contrastar la serie histórica y verificar los 18 kWh.",
                    },
                  ],
                },
                storyboard: {
                  narrativeArc:
                    "Comparativa entre medición externa y dato del cliente",
                  scenes: [
                    {
                      id: "sc-1",
                      sectionId: "sec-1",
                      title: "Consumo externo frente a registro del cliente",
                      narrativeGoal: "Mostrar diferencia de procedencia",
                      visualConcept:
                        "Comparación de barras con nota de procedencia",
                      visualKind: "provenance_comparison",
                      claimIds: ["c1", "c2"],
                      dimensionIds: ["consumo", "hogar"],
                      scrollTransitions: [
                        {
                          step: "Mostrar medición de 2025",
                          visualChange: "Resaltar barra principal",
                          claimIds: ["c1"],
                        },
                        {
                          step: "Añadir dato del cliente",
                          visualChange: "Mostrar referencia de 18 kWh",
                          claimIds: ["c2"],
                        },
                      ],
                    },
                  ],
                },
              }),
              inputTokens: 10,
              outputTokens: 10,
              costUsd: 0,
            };
          if (seen.at(-1)!.includes("Verify research grounding,"))
            return {
              text: JSON.stringify({
                checks: [
                  {
                    claimId: "c1",
                    sourceIndependence: "single_origin",
                    supported: !rejectAudit,
                    reason: rejectAudit
                      ? "La afirmación excede el alcance de la cita."
                      : "La medición aparece en el informe.",
                  },
                  {
                    claimId: "c2",
                    sourceIndependence: "single_origin",
                    supported: true,
                    reason: "Procedencia del cliente identificada.",
                  },
                ],
                answerSupported: !rejectAudit,
                issues: rejectAudit
                  ? ["Conclusión sin soporte"]
                  : qualifiedIssues
                    ? [
                        "Sin corroboración independiente; limitación reconocida en la respuesta.",
                      ]
                    : [],
                coverage: [
                  {
                    dimensionId: "consumo",
                    status: "partial",
                    rationale: "Solo se conoce una medición.",
                    gaps: ["Falta una medición comparable anterior."],
                  },
                  {
                    dimensionId: "hogar",
                    status: "uncovered",
                    rationale: "Solo hay datos del cliente.",
                    gaps: ["Sin verificación externa de datos domésticos."],
                  },
                ],
                contrast: {
                  adequate: false,
                  gaps: ["La evolución del consumo no ha podido contrastarse."],
                },
              }),
              inputTokens: 10,
              outputTokens: 10,
              costUsd: 0,
            };
          const output =
            call === 0
              ? {
                  coreQuestion: "¿Cómo cambia el consumo?",
                  premiseAnalysis: {
                    statement: "El consumo cambia",
                    isQuestionable: true,
                    counterHypothesis: "Depende del periodo",
                  },
                  dimensions: [
                    {
                      id: "consumo",
                      name: "Consumo",
                      description: "Mediciones comparables",
                      keyQuestions: [
                        "Consumo en 2025",
                        "Cambio frente al año anterior",
                      ],
                      premisePitfalls: ["Unidades"],
                    },
                    {
                      id: "hogar",
                      name: "Consumo",
                      description: "Mediciones del hogar",
                      keyQuestions: ["Verificar datos domésticos"],
                      premisePitfalls: ["Procedencia"],
                    },
                  ],
                  searchDirectives: [
                    {
                      id: "s1",
                      dimensionId: "consumo",
                      query: "consumo 2025 informe",
                      intent: "official_statistics",
                      rationale: "Contrastar el dato",
                    },
                    {
                      id: "s2",
                      dimensionId: "hogar",
                      query: "consumo hogares 2025",
                      intent: "client_data_verification",
                      rationale: "Comprobar comparabilidad",
                    },
                  ],
                }
              : {
                  title: "Consumo observado y datos propios",
                  claims: [
                    {
                      id: "c1",
                      dimensionId: "consumo",
                      statement: "El informe mide 42,5 kWh en 2025.",
                      category: "measurement",
                      citations: [
                        {
                          sourceUrl: source,
                          quote:
                            corruptCitation &&
                            (call === 1 || (corruptBoth && call === 2))
                              ? "La cifra inventada fue 99 kWh."
                              : "El consumo observado fue 42,5 kWh en 2025.",
                        },
                      ],
                      figures: [
                        {
                          metricName: "Consumo",
                          value: "42.5",
                          unit: "kWh",
                          timeframe: "2025",
                          kind: "measurement",
                          sourceUrl: source,
                          quote: "El consumo observado fue 42,5 kWh en 2025.",
                        },
                      ],
                    },
                    {
                      id: "c2",
                      dimensionId: "hogar",
                      statement:
                        "El cliente aporta 18 kWh sin verificación externa.",
                      category: "client_data",
                      citations: [
                        {
                          sourceUrl: "client:submission",
                          quote: "consumo propio 18 kWh",
                        },
                        {
                          sourceUrl: source,
                          quote:
                            "Los datos propios no se verifican mediante el informe.",
                        },
                      ],
                      figures: [],
                    },
                  ],
                  answer: [
                    {
                      text: "La medición externa es 42,5 kWh; los 18 kWh aportados tienen otra procedencia.",
                      claimIds: ["c1", "c2"],
                    },
                  ],
                  disagreements: [],
                  unresolvedGaps: [
                    "No hay una segunda medición independiente.",
                  ],
                  followUpQueries: [],
                };
          if (selectedPassage && "claims" in output) {
            output.claims[0].citations[0] = {
              sourceUrl: source,
              quote: invalidPassage
                ? sourceText
                : "El modelo alteró la transcripción",
              passageId: invalidPassage ? "unknown" : "p0",
            } as any;
            output.claims[0].figures[0] = {
              ...output.claims[0].figures[0],
              quote: invalidPassage
                ? sourceText
                : "El modelo alteró la transcripción",
              passageId: invalidPassage ? "unknown" : "p0",
            } as any;
          }
          if (clientOnlyDimension && "searchDirectives" in output)
            output.searchDirectives = output.searchDirectives.filter(
              (q) => q.dimensionId !== "hogar",
            );
          if (percentFigure && "claims" in output) {
            const c = output.claims[0];
            c.statement = "La cuota observada fue 42,5 % en 2025.";
            c.citations[0].quote = "El consumo observado en 2025 fue 42,5 %.";
            c.figures[0] = {
              ...c.figures[0],
              value: "42.5%",
              unit: "%",
              quote: c.citations[0].quote,
            };
            output.answer[0].text =
              "La cuota externa es 42,5 %; los 18 kWh aportados tienen otra procedencia.";
          }
          return {
            text: JSON.stringify(output),
            inputTokens: 10,
            outputTokens: 10,
            costUsd: 0,
          };
        },
      });
      const tool = new ExaResearchTool({
        apiKey: "test",
        fetchFn: async () =>
          new Response(
            JSON.stringify({
              results: [
                { url: source, title: "Informe de consumo", text: sourceText },
              ],
            }),
          ),
      });
      const evidenceDir = await mkdtemp(join(tmpdir(), "goodquestion-test-"));
      const server = createResearchApp({
        model: () => model,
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
        const job = (await res.json()) as { jobId: string };
        let result: any;
        for (let i = 0; i < 100; i++) {
          result = await (
            await fetch(`${url}/api/submissions/${job.jobId}`)
          ).json();
          if (result.status === "completed" || result.status === "failed")
            break;
          await new Promise((resolve) => setTimeout(resolve, 10));
        }
        if (rejectAudit || invalidPassage) {
          expect(result.status).toBe("failed");
          expect(result.error).toBeTruthy();
          expect(
            await (await fetch(`${url}/r/${job.jobId}`)).text(),
          ).not.toContain("La medición externa es 42,5 kWh");
          return;
        }
        expect(result.status, result.error).toBe("completed");
        expect(seen[0]).toContain(brief);
        expect(seen[1]).toContain(sourceText);
        if (corruptCitation) {
          expect(
            result.research.groundingAttempts.some((a: any) => a.issues.length),
          ).toBe(true);
          expect(result.metrics.models).toContainEqual(
            expect.objectContaining({
              model: "inclusionai/ling-3.1-flash",
              status: "failed",
              errorCode: "INVALID_OUTPUT",
            }),
          );
          expect(result.metrics.models).toContainEqual(
            expect.objectContaining({
              model: "stealth/space-bunny-alpha",
              status: corruptBoth ? "failed" : "completed",
            }),
          );
        }
        if (selectedPassage)
          expect(result.result.evidence.claims[0].citations[0].quote).toBe(
            sourceText,
          );
        expect(result.result.evidence.claims[0].isSingleSource).toBe(true);
        expect(result.result.evidence.claims[1].isSingleSource).toBe(true);
        expect(result.result.evidence.dimensionsCovered).toEqual([]);
        if (qualifiedIssues)
          expect(result.result.evidence.unresolvedGaps).toContain(
            "Sin corroboración independiente; limitación reconocida en la respuesta.",
          );
        expect(result.result.evidence.unresolvedGaps).toContain(
          "Falta una medición comparable anterior.",
        );
        expect(result.result.evidence.unresolvedGaps).toContain(
          "Sin verificación externa de datos domésticos.",
        );
        expect(result.result.evidence.unresolvedGaps).toContain(
          "No hay una segunda medición independiente.",
        );
        const storyRes = await fetch(`${url}/r/${job.jobId}`);
        expect(storyRes.status).toBe(200);
        expect(storyRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");
        const page = await storyRes.text();
        expect(page).toContain(
          '<meta name="robots" content="noindex, nofollow">',
        );
        expect(page).toContain(source);
        expect(page).toContain("42");
        expect(page).toContain("Datos del cliente");
        expect(
          JSON.parse(
            await readFile(join(evidenceDir, job.jobId + ".json"), "utf8"),
          ).result.documents[0].content,
        ).toContain(percentFigure ? "42,5 %" : "42,5 kWh");
      } finally {
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
    },
  );
});
