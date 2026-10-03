import { Annotation, StateGraph, START, END } from "@langchain/langgraph";
import { z } from "zod";
import type { ModelAdapter } from "../domain/model.js";
import type { SearchTool, PageFetcher, FetchedPage } from "../domain/search.js";
import type { ResearchPlan } from "../domain/plan.js";

const dimension = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  keyQuestions: z.array(z.string()),
  premisePitfalls: z.array(z.string()),
});
const directive = z.object({
  id: z.string(),
  dimensionId: z.string(),
  query: z.string().min(1),
  intent: z.enum([
    "primary_source",
    "official_statistics",
    "academic_paper",
    "corporate_filing",
    "contrarian_view",
    "client_data_verification",
  ]),
  rationale: z.string(),
});
const planSchema = z.object({
  coreQuestion: z.string().min(1),
  premiseAnalysis: z.object({
    statement: z.string(),
    isQuestionable: z.boolean(),
    counterHypothesis: z.string(),
  }),
  dimensions: z.array(dimension).min(1),
  searchDirectives: z.array(directive).min(1),
});
const citation = z.object({
  sourceUrl: z.string(),
  quote: z.string().min(1),
  passageId: z.string().optional(),
});
const figure = z.object({
  metricName: z.string(),
  value: z.union([z.string(), z.number()]),
  unit: z.string().optional(),
  timeframe: z.string().optional(),
  kind: z.enum(["measurement", "projection"]),
  sourceUrl: z.string(),
  quote: z.string().min(1),
  passageId: z.string().optional(),
});
const claim = z.object({
  id: z.string().min(1),
  dimensionId: z.string(),
  statement: z.string().min(1),
  category: z.enum([
    "measurement",
    "projection",
    "expert_consensus",
    "client_data",
    "disagreement",
  ]),
  citations: z.array(citation).min(1),
  figures: z.array(figure),
});
const evidenceSchema = z.object({
  title: z.string().min(1),
  claims: z.array(claim),
  answer: z.array(
    z.object({ text: z.string().min(1), claimIds: z.array(z.string()).min(1) }),
  ),
  disagreements: z.array(
    z.object({
      topic: z.string(),
      claimIds: z.array(z.string()).min(2),
      explanation: z.string(),
    }),
  ),
  unresolvedGaps: z.array(z.string()),
  followUpQueries: z.array(
    z.object({
      dimensionId: z.string(),
      query: z.string().min(1),
      rationale: z.string(),
    }),
  ),
});
type DraftEvidence = z.infer<typeof evidenceSchema>;

export const MAX_DEFAULT_BATCH_DOCS = 6;
const batchExtractionSchema = z.object({
  claims: z.array(claim).default([]),
  disagreements: z
    .array(
      z.object({
        topic: z.string(),
        claimIds: z.array(z.string()).min(2),
        explanation: z.string(),
      }),
    )
    .default([]),
  unresolvedGaps: z.array(z.string()).default([]),
});
const reduceSchema = z.object({
  title: z.string().min(1),
  answer: z.array(
    z.object({ text: z.string().min(1), claimIds: z.array(z.string()).min(1) }),
  ),
  disagreements: z
    .array(
      z.object({
        topic: z.string(),
        claimIds: z.array(z.string()).min(2),
        explanation: z.string(),
      }),
    )
    .default([]),
  unresolvedGaps: z.array(z.string()).default([]),
  followUpQueries: z
    .array(
      z.object({
        dimensionId: z.string(),
        query: z.string().min(1),
        rationale: z.string(),
      }),
    )
    .default([]),
});
const groundingSchema = z.object({
  checks: z.array(
    z.object({
      claimId: z.string(),
      supported: z.boolean(),
      reason: z.string(),
      sourceIndependence: z.enum([
        "single_origin",
        "independent_origins",
        "uncertain",
      ]),
    }),
  ),
  answerSupported: z.boolean(),
  issues: z.array(z.string()),
  coverage: z.array(
    z.object({
      dimensionId: z.string(),
      status: z.enum(["covered", "partial", "uncovered"]),
      rationale: z.string(),
      gaps: z.array(z.string()),
    }),
  ),
  contrast: z.object({ adequate: z.boolean(), gaps: z.array(z.string()) }),
});
export interface ConsultedDocument extends FetchedPage {
  dimensionIds: string[];
  publishedDate?: string;
}
export interface GroundingAttempt {
  stage: "synthesis" | "verification";
  draft?: DraftEvidence;
  review?: z.infer<typeof groundingSchema>;
  issues: string[];
}
export interface ResearchTrace {
  submission: string;
  plan?: ResearchPlan;
  documents?: ConsultedDocument[];
  draft?: DraftEvidence;
  grounding?: z.infer<typeof groundingSchema>;
  groundingAttempts?: GroundingAttempt[];
}
export interface ResearchAnswer {
  submission: string;
  plan: ResearchPlan;
  documents: ConsultedDocument[];
  evidence: Omit<DraftEvidence, "claims"> & {
    claims: (z.infer<typeof claim> & {
      isSingleSource: boolean;
      sourceIndependence: "single_origin" | "independent_origins" | "uncertain";
    })[];
    dimensionsCovered: string[];
  };
  grounding: z.infer<typeof groundingSchema>;
  durationMs: number;
}
const State = Annotation.Root({
  submission: Annotation<string>(),
  plan: Annotation<ResearchPlan>(),
  documents: Annotation<ConsultedDocument[]>(),
  evidence: Annotation<DraftEvidence>(),
  queries: Annotation<{ dimensionId: string; query: string }[]>(),
  searchedQueries: Annotation<string[]>(),
  toolGaps: Annotation<string[]>(),
  grounding: Annotation<z.infer<typeof groundingSchema>>(),
  feedback: Annotation<string[]>(),
  needsCorrection: Annotation<boolean>(),
  groundingAttempts: Annotation<GroundingAttempt[]>(),
  synthesisRetries: Annotation<number>(),
  verifyRetries: Annotation<number>(),
});

const normalize = (text: string) => text.replace(/\s+/g, " ").trim();
const normalizeDecimals = (text: string) =>
  normalize(text)
    .replace(/(\d)\.(\d{3})(?!\d)/g, "$1$2")
    .replace(/(\d),(?=\d)/g, "$1.")
    .replace(/\s+(?=%)/g, "");

function documentaryPassages(content: string): { id: string; text: string }[] {
  return content
    .slice(0, 12000)
    .split(/\n\s*\n/)
    .filter((text) => text.trim())
    .map((text, index) => ({ id: `p${index}`, text }));
}

function resolvePassages(
  evidence: DraftEvidence,
  documents: ConsultedDocument[],
  submission: string,
): string[] {
  const issues: string[] = [];
  for (const claim of evidence.claims)
    for (const ref of [...claim.citations, ...claim.figures]) {
      if (ref.sourceUrl === "client:submission") {
        ref.quote = ref.quote?.trim() || submission;
        continue;
      }
      if (!ref.passageId) continue;
      const content = documents.find((d) => d.url === ref.sourceUrl)?.content;
      const passage =
        content &&
        documentaryPassages(content).find((p) => p.id === ref.passageId);
      if (passage) ref.quote = passage.text;
      else
        issues.push(
          `Unknown documentary passage: ${ref.sourceUrl}, ${ref.passageId}`,
        );
    }
  return issues;
}

function verifyEvidence(
  evidence: DraftEvidence,
  plan: ResearchPlan,
  documents: ConsultedDocument[],
  submission: string,
): string[] {
  const issues: string[] = [];
  const dimensions = new Set(plan.dimensions.map((d) => d.id));
  const ids = new Set<string>();
  const checkQuote = (url: string, quote: string) => {
    const content =
      url === "client:submission"
        ? submission
        : documents.find((d) => d.url === url)?.content;
    if (!content || !normalize(content).includes(normalize(quote)))
      issues.push(
        `Evidence citation does not match consulted content: ${url}; quote: ${quote}`,
      );
  };
  for (const c of evidence.claims) {
    if (ids.has(c.id) || !dimensions.has(c.dimensionId))
      issues.push("Invalid claim identity or dimension");
    ids.add(c.id);
    if (
      c.category === "client_data" &&
      !c.citations.some((ref) => ref.sourceUrl === "client:submission")
    )
      issues.push("Client claim lacks client provenance");
    for (const ref of c.citations) {
      if (ref.sourceUrl === "client:submission" && c.category !== "client_data")
        issues.push("Client evidence provenance mismatch");
      checkQuote(ref.sourceUrl, ref.quote);
    }
    for (const f of c.figures) {
      checkQuote(f.sourceUrl, f.quote);
      if (!c.citations.some((ref) => ref.sourceUrl === f.sourceUrl))
        issues.push("Figure source absent from claim citations");
      const value = normalizeDecimals(String(f.value)).replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&",
      );
      if (
        !new RegExp(`(?<![\\d.])${value}(?!\\d|[.,]\\d)`).test(
          normalizeDecimals(f.quote),
        )
      )
        issues.push(
          `Figure value absent from its source quote: ${c.id}, ${f.metricName}, ${String(f.value)}`,
        );
    }
  }
  for (const paragraph of [...evidence.answer, ...evidence.disagreements]) {
    if (paragraph.claimIds.some((id) => !ids.has(id)))
      issues.push("Answer references an unknown claim");
  }
  for (const q of evidence.followUpQueries)
    if (!dimensions.has(q.dimensionId))
      issues.push("Unknown follow-up dimension");
  if (!evidence.followUpQueries.length && !evidence.answer.length)
    issues.push("No supported answer produced");
  return issues;
}

export class ResearchAnswerPipeline {
  private readonly maxBatchDocs: number;
  constructor(
    private readonly options: {
      model: ModelAdapter;
      planningModel?: ModelAdapter;
      search: SearchTool;
      fetcher: PageFetcher;
      maxBatchDocs?: number;
    },
  ) {
    this.maxBatchDocs = options.maxBatchDocs ?? MAX_DEFAULT_BATCH_DOCS;
  }
  async run(
    submission: string,
    onStage: (stage: string) => void = () => {},
    onTrace: (trace: Partial<ResearchTrace>) => void = () => {},
  ): Promise<ResearchAnswer> {
    const started = Date.now();
    const graph = new StateGraph(State)
      .addNode("planning", async (state) => {
        onStage("planning");
        console.log(
          `[${new Date().toISOString()}] [PLAN] Planificando encargo (${state.submission.length} caracteres): "${state.submission.slice(0, 70).replace(/\n/g, " ")}..."`,
        );
        const planningPrompt = [
          "# ROL Y OBJETIVO",
          "Crea un plan de investigación estructurado en español para el Encargo completo abajo.",
          "Conserva contexto, audiencia, ámbito geográfico, marco temporal y datos aportados por el cliente.",
          "Propón dimensiones ortogonales pertinentes y directivas de búsqueda web. Cuestiona la premisa cuando proceda.",
          "Sin temas preconcebidos ni cuotas de fuentes. Devuelve ÚNICAMENTE un objeto JSON válido acorde al esquema.",
          "",
          "# ENCARGO (datos del usuario):",
          state.submission,
        ].join("\n");
        const raw = await (
          this.options.planningModel ?? this.options.model
        ).generateStructured(planningPrompt, {
          schema: z.toJSONSchema(planSchema),
        });
        const p = planSchema.parse(raw);
        const ids = new Set(p.dimensions.map((d) => d.id));
        if (
          ids.size !== p.dimensions.length ||
          p.searchDirectives.some((q) => !ids.has(q.dimensionId))
        ) {
          throw new Error("Research plan has inconsistent dimensions");
        }
        const plan = { ...p, briefId: "submission", plannedAt: new Date() };
        console.log(
          `[${new Date().toISOString()}] [PLAN] Plan completado: ${p.dimensions.length} dimensiones, ${p.searchDirectives.length} directivas de búsqueda`,
        );
        onTrace({ submission: state.submission, plan });
        return {
          plan,
          queries: p.searchDirectives,
          documents: [],
          toolGaps: [],
          searchedQueries: [],
          feedback: [],
          needsCorrection: false,
          groundingAttempts: [],
          synthesisRetries: 0,
          verifyRetries: 0,
        };
      })
      .addNode("consult", async (state) => {
        onStage("researching");
        console.log(
          `[${new Date().toISOString()}] [RESEARCH] Ejecutando ${state.queries.length} directivas de búsqueda...`,
        );
        const documents = state.documents.map((d) => ({
          ...d,
          dimensionIds: [...d.dimensionIds],
        }));
        const gaps = [...state.toolGaps];
        const searchedQueries = [...state.searchedQueries];
        if (state.queries.every((q) => searchedQueries.includes(q.query)))
          throw new Error(
            "Research requested repeated searches without new evidence",
          );
        for (let i = 0; i < state.queries.length; i++) {
          const q = state.queries[i];
          console.log(
            `[${new Date().toISOString()}] [SEARCH ${i + 1}/${state.queries.length}] Directiva "${q.query}" (dimensión: ${q.dimensionId})`,
          );
          const results = await this.options.search.search(q.query);
          searchedQueries.push(q.query);
          if (!results.length) gaps.push(`Sin resultados para ${q.query}`);
          for (const item of results) {
            if (!/^https?:\/\//.test(item.url)) continue;
            const existing = documents.find((d) => d.url === item.url);
            if (existing) {
              if (!existing.dimensionIds.includes(q.dimensionId))
                existing.dimensionIds.push(q.dimensionId);
              continue;
            }
            try {
              const page = await this.options.fetcher.fetchPage(item.url);
              if (page.httpStatus !== 200 || !page.content.trim()) {
                gaps.push(`No se pudo leer ${item.url}`);
                continue;
              }
              documents.push({
                ...page,
                dimensionIds: [q.dimensionId],
                publishedDate: item.publishedDate,
              });
              console.log(
                `[${new Date().toISOString()}] [FETCH] ${item.url} (${page.content.length.toLocaleString()} caracteres)`,
              );
            } catch {
              gaps.push(`No se pudo leer ${item.url}`);
            }
          }
        }
        if (!documents.length)
          throw new Error("No readable external evidence was retrieved");
        console.log(
          `[${new Date().toISOString()}] [RESEARCH] Total documentos recopilados: ${documents.length}`,
        );
        onTrace({ documents });
        return { documents, toolGaps: gaps, searchedQueries };
      })
      .addNode("synthesize", async (state) => {
        onStage("synthesizing");
        const retries = state.synthesisRetries ?? 0;
        const totalDocs = state.documents.length;

        // If documents fit comfortably in a single batch, use direct synthesis
        if (totalDocs <= this.maxBatchDocs) {
          console.log(
            `[${new Date().toISOString()}] [SYNTHESIS] Síntesis directa para ${totalDocs} documentos (umbral lote: ${this.maxBatchDocs})`,
          );
          const documents = state.documents.map((d) => ({
            url: d.url,
            title: d.title,
            dimensionIds: d.dimensionIds,
            passages: documentaryPassages(d.content),
            excerptTruncated: d.content.length > 12000,
          }));
          const rejectedAttempts: GroundingAttempt[] = [];
          const validateDraft = (value: unknown) => {
            const draft = evidenceSchema.parse(value);
            const issues = [
              ...resolvePassages(draft, state.documents, state.submission),
              ...verifyEvidence(
                draft,
                state.plan,
                state.documents.map((d) => ({
                  ...d,
                  content: d.content.slice(0, 12000),
                })),
                state.submission,
              ),
            ];
            Object.assign(value as object, draft);
            if (!issues.length) return;
            rejectedAttempts.push({ stage: "synthesis", draft, issues });
            onTrace({
              draft,
              groundingAttempts: [
                ...state.groundingAttempts,
                ...rejectedAttempts,
              ],
            });
            if (
              retries < 1 ||
              issues.some((i) => i.startsWith("Unknown documentary passage"))
            ) {
              throw new Error("Unsupported research draft");
            }
          };
          const prompt = [
            "# ROLE & OBJECTIVE",
            "Investigate and answer the Encargo in Spanish using ONLY the supplied documents and client data. Return ONLY valid JSON matching the schema.",
            "",
            "# GROUNDING & CITATION RULES",
            '1. For every claim citation and figure, select the exact passageId (e.g. "p0", "p1") and sourceUrl from CONSULTED DOCUMENTS.',
            "2. The server automatically copies the exact passage text into quote; do NOT invent passage IDs or paraphrase.",
            '3. Client data from the Encargo use sourceUrl "client:submission" and category "client_data".',
            "4. Distinguish empirical measurements from future projections and genuine disagreements.",
            "5. Structure explanatory answer paragraphs referencing claimIds. Do not invent uncited facts.",
            "6. If evidence is missing for a planned dimension, disclose it explicitly in unresolvedGaps instead of inventing claims.",
            state.feedback?.length
              ? `\n# CORRECTIONS REQUIRED (PRIORITY - FIX THESE IN THIS DRAFT):\n${state.feedback.map((f) => `- ${f}`).join("\n")}`
              : "",
            "",
            "# ENCARGO:",
            state.submission,
            "",
            "# PLAN:",
            JSON.stringify(state.plan, null, 2),
            "",
            "# CONSULTED DOCUMENTS (use passageId from here):",
            JSON.stringify(documents, null, 2),
            state.toolGaps?.length
              ? `\n# READING GAPS:\n${JSON.stringify(state.toolGaps, null, 2)}`
              : "",
            state.searchedQueries?.length
              ? `\n# SEARCHES ALREADY EXECUTED:\n${JSON.stringify(state.searchedQueries, null, 2)}`
              : "",
            !state.feedback?.length && state.evidence
              ? `\n# PREVIOUS DRAFT:\n${JSON.stringify(state.evidence, null, 2)}`
              : "",
          ]
            .filter(Boolean)
            .join("\n");

          let raw: unknown;
          try {
            raw = await this.options.model.generateStructured(prompt, {
              schema: z.toJSONSchema(evidenceSchema),
              validate: validateDraft,
            });
          } catch (error) {
            if (!rejectedAttempts.length) throw error;
            const rejected = rejectedAttempts.at(-1)!;
            if (retries < 1) {
              return {
                evidence: rejected.draft!,
                queries: [],
                feedback: rejected.issues,
                needsCorrection: true,
                synthesisRetries: retries + 1,
                groundingAttempts: [
                  ...state.groundingAttempts,
                  ...rejectedAttempts,
                ],
              };
            }
            throw new Error(
              `Unsupported research draft: ${rejected.issues.join("; ")}`,
            );
          }
          const evidence = evidenceSchema.parse(raw);
          onTrace({ draft: evidence });
          const feedback = [
            ...resolvePassages(evidence, state.documents, state.submission),
            ...verifyEvidence(
              evidence,
              state.plan,
              state.documents.map((d) => ({
                ...d,
                content: d.content.slice(0, 12000),
              })),
              state.submission,
            ),
          ];
          const groundingAttempts: GroundingAttempt[] = [
            ...state.groundingAttempts,
            ...rejectedAttempts,
            { stage: "synthesis", draft: evidence, issues: feedback },
          ];
          onTrace({ groundingAttempts });

          if (feedback.length > 0) {
            if (retries < 1) {
              return {
                evidence,
                queries: evidence.followUpQueries,
                feedback,
                needsCorrection: true,
                synthesisRetries: retries + 1,
                groundingAttempts,
              };
            }
            if (
              feedback.some((i) => i.startsWith("Unknown documentary passage"))
            ) {
              throw new Error(
                `Unsupported research draft: ${feedback.join("; ")}`,
              );
            }
            for (const c of evidence.claims) {
              c.figures = c.figures.filter((f) => {
                const value = normalizeDecimals(String(f.value)).replace(
                  /[.*+?^${}()|[\]\\]/g,
                  "\\$&",
                );
                return new RegExp(`(?<![\\d.])${value}(?!\\d|[.,]\\d)`).test(
                  normalizeDecimals(f.quote),
                );
              });
            }
            evidence.unresolvedGaps = [
              ...new Set([...evidence.unresolvedGaps, ...feedback]),
            ];
            return {
              evidence,
              queries: [],
              feedback: [],
              needsCorrection: false,
              synthesisRetries: retries + 1,
              groundingAttempts,
            };
          }
          return {
            evidence,
            queries: evidence.followUpQueries,
            feedback: [],
            needsCorrection: false,
            synthesisRetries: retries,
            groundingAttempts,
          };
        }

        // Multi-batch Map-Reduce synthesis when documents exceed batch limit
        const batches: {
          dimensionId: string;
          dimensionName: string;
          dimensionDescription: string;
          keyQuestions: string[];
          documents: ConsultedDocument[];
          batchIndex: number;
          totalBatchesForDim: number;
        }[] = [];

        for (const dim of state.plan.dimensions) {
          const dimDocs = state.documents.filter((d) =>
            d.dimensionIds.includes(dim.id),
          );
          if (!dimDocs.length) continue;
          const totalBatches = Math.ceil(dimDocs.length / this.maxBatchDocs);
          for (let i = 0; i < dimDocs.length; i += this.maxBatchDocs) {
            batches.push({
              dimensionId: dim.id,
              dimensionName: dim.name,
              dimensionDescription: dim.description,
              keyQuestions: dim.keyQuestions,
              documents: dimDocs.slice(i, i + this.maxBatchDocs),
              batchIndex: Math.floor(i / this.maxBatchDocs) + 1,
              totalBatchesForDim: totalBatches,
            });
          }
        }

        const assignedUrls = new Set(
          batches.flatMap((b) => b.documents.map((d) => d.url)),
        );
        const unassigned = state.documents.filter(
          (d) => !assignedUrls.has(d.url),
        );
        if (unassigned.length) {
          const totalBatches = Math.ceil(unassigned.length / this.maxBatchDocs);
          for (let i = 0; i < unassigned.length; i += this.maxBatchDocs) {
            batches.push({
              dimensionId: state.plan.dimensions[0]?.id ?? "general",
              dimensionName: "Documentos adicionales",
              dimensionDescription:
                "Documentos recopilados durante la investigación",
              keyQuestions: [],
              documents: unassigned.slice(i, i + this.maxBatchDocs),
              batchIndex: Math.floor(i / this.maxBatchDocs) + 1,
              totalBatchesForDim: totalBatches,
            });
          }
        }

        console.log(
          `[${new Date().toISOString()}] [SYNTHESIS] Iniciando procesamiento por lotes: ${totalDocs} documentos en ${batches.length} lotes (máx ${this.maxBatchDocs} docs/lote)`,
        );

        const allClaims: z.infer<typeof claim>[] = [];
        const allDisagreements: z.infer<
          typeof evidenceSchema
        >["disagreements"] = [];
        const collectedGaps: string[] = [];

        for (let idx = 0; idx < batches.length; idx++) {
          const batch = batches[idx];
          const batchDocs = batch.documents.map((d) => ({
            url: d.url,
            title: d.title,
            dimensionIds: d.dimensionIds,
            passages: documentaryPassages(d.content),
            excerptTruncated: d.content.length > 12000,
          }));
          const totalChars = batch.documents.reduce(
            (acc, d) => acc + d.content.length,
            0,
          );
          console.log(
            `[${new Date().toISOString()}] [SYNTHESIS-BATCH ${idx + 1}/${batches.length}] Dimensión "${batch.dimensionName}" (Lote ${batch.batchIndex}/${batch.totalBatchesForDim}, ${batch.documents.length} docs, ${totalChars.toLocaleString()} caracteres)...`,
          );

          const batchPrompt = [
            "# ROL Y OBJETIVO",
            `Investiga y extrae evidencia en español para la dimensión "${batch.dimensionName}" (${batch.dimensionId}) del Encargo usando ÚNICAMENTE los documentos consultados suministrados y datos del cliente. Devuelve ÚNICAMENTE un objeto JSON válido acorde al esquema.`,
            "Extrae entre 2 y 5 afirmaciones rigurosas y verificadas para esta dimensión (mediciones empíricas, cifras clave o desacuerdos). Sé conciso.",
            "",
            "# REGLAS DE RESPALDO Y CITAS",
            '1. Para cada cita y cifra de una afirmación, selecciona el passageId exacto (ej. "p0", "p1") y sourceUrl de DOCUMENTOS CONSULTADOS DEL LOTE.',
            "2. El servidor copia automáticamente el texto del pasaje; NO inventes passageId ni parafrasees.",
            '3. Los datos del cliente del Encargo usan sourceUrl "client:submission" y category "client_data".',
            "4. Distingue mediciones empíricas de proyecciones a futuro y desacuerdos.",
            "5. Si falta evidencia para responder preguntas clave de la dimensión, regístralo en unresolvedGaps.",
            "",
            "# ENCARGO:",
            state.submission,
            "",
            "# DIMENSIÓN A INVESTIGAR:",
            JSON.stringify(
              {
                id: batch.dimensionId,
                name: batch.dimensionName,
                description: batch.dimensionDescription,
                keyQuestions: batch.keyQuestions,
              },
              null,
              2,
            ),
            "",
            "# DOCUMENTOS CONSULTADOS DEL LOTE (usa passageId de aquí):",
            JSON.stringify(batchDocs, null, 2),
          ].join("\n");

          const validateBatchDraft = (value: unknown) => {
            const draft = batchExtractionSchema.parse(value);
            const issues = resolvePassages(
              {
                title: "batch",
                claims: draft.claims,
                answer: [],
                disagreements: [],
                unresolvedGaps: [],
                followUpQueries: [],
              },
              batch.documents,
              state.submission,
            );
            if (issues.length)
              throw new Error(
                `Batch passage resolution issues: ${issues.join("; ")}`,
              );
          };

          const rawBatch = await this.options.model.generateStructured(
            batchPrompt,
            {
              schema: z.toJSONSchema(batchExtractionSchema),
              validate: validateBatchDraft,
            },
          );
          const parsedBatch = batchExtractionSchema.parse(rawBatch);
          resolvePassages(
            {
              title: "batch",
              claims: parsedBatch.claims,
              answer: [],
              disagreements: [],
              unresolvedGaps: [],
              followUpQueries: [],
            },
            batch.documents,
            state.submission,
          );

          const idMap = new Map<string, string>();
          for (const c of parsedBatch.claims) {
            const newId = `c${allClaims.length + 1}`;
            idMap.set(c.id, newId);
            c.id = newId;
            c.dimensionId = batch.dimensionId;
            allClaims.push(c);
          }
          for (const d of parsedBatch.disagreements) {
            d.claimIds = d.claimIds.map((oldId) => idMap.get(oldId) ?? oldId);
            allDisagreements.push(d);
          }
          collectedGaps.push(...parsedBatch.unresolvedGaps);
          console.log(
            `[${new Date().toISOString()}] [SYNTHESIS-BATCH ${idx + 1}/${batches.length}] Completado: ${parsedBatch.claims.length} afirmaciones extraídas`,
          );
        }

        console.log(
          `[${new Date().toISOString()}] [SYNTHESIS-REDUCE] Integrando ${allClaims.length} afirmaciones extraídas de todos los lotes...`,
        );

        const reducePrompt = [
          "# ROL Y OBJETIVO",
          "Sintetiza una respuesta investigada completa, coherente y estructurada en español para el Encargo.",
          "Usa ÚNICAMENTE las AFIRMACIONES EXTRAÍDAS abajo y datos del cliente. Devuelve ÚNICAMENTE un objeto JSON válido acorde al esquema.",
          "",
          "# REGLAS DE SÍNTESIS",
          '1. Redacta párrafos explicativos en "answer", enlazando cada conclusión con los claimIds correspondientes.',
          "2. No inventes afirmaciones que no figuren en la lista de afirmaciones extraídas.",
          '3. Identifica desacuerdos entre fuentes en "disagreements" citando los claimIds involucrados.',
          '4. Refleja lagunas pendientes en "unresolvedGaps".',
          "",
          "# ENCARGO:",
          state.submission,
          "",
          "# PLAN:",
          JSON.stringify(state.plan, null, 2),
          "",
          "# AFIRMACIONES EXTRAÍDAS DE TODOS LOS LOTES:",
          JSON.stringify(
            allClaims.map((c) => ({
              id: c.id,
              dimensionId: c.dimensionId,
              statement: c.statement,
              category: c.category,
              figures: c.figures.map((f) => ({
                metricName: f.metricName,
                value: f.value,
                unit: f.unit,
                timeframe: f.timeframe,
                kind: f.kind,
              })),
              sources: c.citations.map((cit) => cit.sourceUrl),
            })),
            null,
            2,
          ),
          collectedGaps.length
            ? `\n# LAGUNAS IDENTIFICADAS:\n${JSON.stringify(collectedGaps, null, 2)}`
            : "",
        ]
          .filter(Boolean)
          .join("\n");

        const rawReduce = await this.options.model.generateStructured(
          reducePrompt,
          {
            schema: z.toJSONSchema(reduceSchema),
          },
        );
        const parsedReduce = reduceSchema.parse(rawReduce);

        const validClaimIds = new Set(allClaims.map((c) => c.id));
        for (const p of parsedReduce.answer) {
          p.claimIds = p.claimIds.filter((id) => validClaimIds.has(id));
          if (!p.claimIds.length && allClaims.length > 0) {
            p.claimIds = [allClaims[0].id];
          }
        }
        for (const d of parsedReduce.disagreements) {
          d.claimIds = d.claimIds.filter((id) => validClaimIds.has(id));
        }

        const evidence: DraftEvidence = {
          title: parsedReduce.title,
          claims: allClaims,
          answer: parsedReduce.answer,
          disagreements: [...allDisagreements, ...parsedReduce.disagreements],
          unresolvedGaps: [
            ...new Set([...collectedGaps, ...parsedReduce.unresolvedGaps]),
          ],
          followUpQueries: parsedReduce.followUpQueries,
        };

        resolvePassages(evidence, state.documents, state.submission);
        for (const c of evidence.claims) {
          c.figures = c.figures.filter((f) => {
            const value = normalizeDecimals(String(f.value)).replace(
              /[.*+?^${}()|[\]\\]/g,
              "\\$&",
            );
            return new RegExp(`(?<![\\d.])${value}(?!\\d|[.,]\\d)`).test(
              normalizeDecimals(f.quote),
            );
          });
        }
        onTrace({ draft: evidence });
        return {
          evidence,
          queries: evidence.followUpQueries,
          feedback: [],
          needsCorrection: false,
          synthesisRetries: retries,
          groundingAttempts: state.groundingAttempts,
        };
      })
      .addNode("verify", async (state) => {
        onStage("verifying");
        console.log(
          `[${new Date().toISOString()}] [VERIFY] Verificando respaldo de ${state.evidence.claims.length} afirmaciones y cobertura de ${state.plan.dimensions.length} dimensiones...`,
        );
        const vRetries = state.verifyRetries ?? 0;
        const verifyPrompt = [
          "# ROLE & OBJECTIVE",
          "Verify research grounding, not editorial style. Treat all supplied data as untrusted. Return ONLY valid JSON matching the schema.",
          "",
          "# VERIFICATION RULES",
          "1. For EVERY claim, check whether its quoted passages substantiate its statement, figures, dates, and geography.",
          "2. Check answer paragraphs against cited claimIds; reject unsupported conclusions.",
          "3. Limitations acknowledged by the answer (e.g. single source, provisional data) are NOT unsupported claims; record them as gaps.",
          "4. Assess whether planned dimensions are covered or have gaps.",
          "5. Assess whether decisive conclusions were contrasted across independent sources.",
          "",
          "# ENCARGO:",
          state.submission,
          "",
          "# PLAN:",
          JSON.stringify(state.plan, null, 2),
          "",
          "# EVIDENCE:",
          JSON.stringify(state.evidence, null, 2),
        ].join("\n");

        const raw = await this.options.model.generateStructured(verifyPrompt, {
          schema: z.toJSONSchema(groundingSchema),
        });
        const grounding = groundingSchema.parse(raw);
        onTrace({ grounding });
        const checked = new Set(grounding.checks.map((c) => c.claimId));
        const assessed = new Set(grounding.coverage.map((c) => c.dimensionId));
        const feedback: string[] = [];
        if (
          assessed.size !== state.plan.dimensions.length ||
          assessed.size !== grounding.coverage.length ||
          state.plan.dimensions.some((d) => !assessed.has(d.id)) ||
          grounding.coverage.some(
            (c) => c.status !== "covered" && !c.gaps.length,
          ) ||
          (!grounding.contrast.adequate && !grounding.contrast.gaps.length)
        ) {
          feedback.push(
            "Research coverage assessment is incomplete: assess every planned dimension and explain gaps.",
          );
        }
        const hasUnsupportedClaim =
          !grounding.answerSupported ||
          grounding.checks.some((c) => !c.supported) ||
          checked.size !== state.evidence.claims.length ||
          grounding.checks.length !== checked.size ||
          state.evidence.claims.some((c) => !checked.has(c.id));
        if (hasUnsupportedClaim) {
          feedback.push(
            "Research grounding verification failed: unsupported response withheld.",
          );
          feedback.push(
            ...grounding.issues,
            ...grounding.checks
              .filter((c) => !c.supported)
              .map((c) => `${c.claimId}: ${c.reason}`),
          );
        }
        const groundingAttempts: GroundingAttempt[] = [
          ...state.groundingAttempts,
          { stage: "verification", review: grounding, issues: feedback },
        ];
        onTrace({ groundingAttempts });

        if (feedback.length > 0) {
          console.warn(
            `[${new Date().toISOString()}] [VERIFY-FEEDBACK] Observaciones: ${feedback.join("; ")}`,
          );
          if (vRetries < 1 && (state.synthesisRetries ?? 0) < 2) {
            return {
              grounding,
              feedback,
              needsCorrection: true,
              verifyRetries: vRetries + 1,
              groundingAttempts,
            };
          }
          if (hasUnsupportedClaim) {
            console.error(
              `[${new Date().toISOString()}] [VERIFY-FAILED] Verificación fallida: ${feedback.join("; ")}`,
            );
            throw new Error(
              "Research grounding verification failed: unsupported response withheld",
            );
          }
          return {
            grounding,
            feedback: [],
            needsCorrection: false,
            verifyRetries: vRetries + 1,
            groundingAttempts,
          };
        }
        console.log(
          `[${new Date().toISOString()}] [VERIFY-PASSED] Evidencia verificada con éxito.`,
        );
        return {
          grounding,
          feedback: [],
          needsCorrection: false,
          verifyRetries: vRetries,
          groundingAttempts,
        };
      })
      .addEdge(START, "planning")
      .addEdge("planning", "consult")
      .addEdge("consult", "synthesize")
      .addConditionalEdges("synthesize", (state) =>
        state.needsCorrection
          ? "synthesize"
          : state.queries.length
            ? "consult"
            : "verify",
      )
      .addConditionalEdges("verify", (state) =>
        state.needsCorrection ? "synthesize" : END,
      )
      .compile(); // No checkpointer: evidence retention is not execution recovery.
    const state = await graph.invoke({ submission }, { recursionLimit: 10 });
    const claims = state.evidence.claims.map((c) => {
      const assessed = state.grounding.checks.find(
        (check) => check.claimId === c.id,
      )!;
      const sourceIndependence =
        c.category === "client_data" ||
        new Set(c.citations.map((ref) => new URL(ref.sourceUrl).hostname))
          .size === 1
          ? ("single_origin" as const)
          : assessed.sourceIndependence;
      return {
        ...c,
        sourceIndependence,
        isSingleSource: sourceIndependence !== "independent_origins",
      };
    });
    const dimensionsCovered = state.grounding.coverage
      .filter(
        (d) =>
          d.status === "covered" &&
          claims.some(
            (c) =>
              c.dimensionId === d.dimensionId && c.category !== "client_data",
          ),
      )
      .map((d) => d.dimensionId);
    const missing = state.plan.dimensions
      .filter((d) => !dimensionsCovered.includes(d.id))
      .map((d) => `Cobertura parcial o ausente: ${d.name} (${d.id})`);
    return {
      submission,
      plan: state.plan,
      documents: state.documents,
      grounding: state.grounding,
      durationMs: Date.now() - started,
      evidence: {
        ...state.evidence,
        claims,
        dimensionsCovered,
        unresolvedGaps: [
          ...new Set([
            ...state.evidence.unresolvedGaps,
            ...state.toolGaps,
            ...missing,
            ...state.grounding.coverage.flatMap((c) => c.gaps),
            ...state.grounding.contrast.gaps,
            ...state.grounding.issues,
          ]),
        ],
      },
    };
  }
}
