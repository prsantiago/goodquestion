import { randomUUID } from "node:crypto";
import type { IngestedBrief } from "../domain/brief.js";
import type { ModelAdapter } from "../domain/model.js";
import type {
  PlanningAgent,
  ResearchPlan,
  ResearchPlanDimension,
  SearchDirective,
  SearchIntent,
} from "../domain/plan.js";

export class DefaultPlanningAgent implements PlanningAgent {
  constructor(private model?: ModelAdapter) {}

  async createPlan(brief: IngestedBrief): Promise<ResearchPlan> {
    if (this.model) {
      try {
        const prompt = `You are an expert research planning agent. Break down this research brief into a rigorous plan:
Question: "${brief.primaryQuestion}"
Context: "${brief.backgroundContext}"
Detected Premises: ${brief.detectedPremises.join(", ") || "None"}
Client Evidence: ${brief.clientEvidence?.length ? `${brief.clientEvidence.length} items` : "None"}

Return a JSON object with:
1. "premiseAnalysis": { "statement": string, "isQuestionable": boolean, "counterHypothesis": string }
2. "dimensions": array of at least 3 orthogonal dimensions { "id": string, "name": string, "description": string, "keyQuestions": string[], "premisePitfalls": string[] }
3. "searchDirectives": array of search directives { "dimensionId": string, "query": string, "intent": "official_statistics" | "academic_paper" | "contrarian_view" | "corporate_filing" | "client_data_verification", "rationale": string }`;

        const structured = await this.model.generateStructured<{
          premiseAnalysis?: {
            statement: string;
            isQuestionable: boolean;
            counterHypothesis: string;
          };
          dimensions?: ResearchPlanDimension[];
          searchDirectives?: Array<
            Omit<SearchDirective, "id"> & { id?: string }
          >;
        }>(prompt);

        if (
          structured.dimensions &&
          structured.dimensions.length >= 2 &&
          structured.searchDirectives &&
          structured.searchDirectives.length >= 2
        ) {
          const dimensions = structured.dimensions.map((d, idx) => ({
            id: d.id || `dim-${idx + 1}`,
            name: d.name,
            description: d.description,
            keyQuestions: d.keyQuestions || [],
            premisePitfalls: d.premisePitfalls || [],
          }));

          const searchDirectives: SearchDirective[] =
            structured.searchDirectives.map((sd) => ({
              id: sd.id || randomUUID(),
              dimensionId: sd.dimensionId || dimensions[0].id,
              query: sd.query,
              intent: sd.intent || "official_statistics",
              rationale: sd.rationale || "Investigate empirical evidence",
            }));

          if (
            brief.clientEvidence &&
            brief.clientEvidence.length > 0 &&
            !searchDirectives.some(
              (d) => d.intent === "client_data_verification",
            )
          ) {
            const coreTerms = brief.primaryQuestion.replace(/[¿?]/g, "").trim();
            searchDirectives.push({
              id: randomUUID(),
              dimensionId: dimensions[0].id,
              query: `${coreTerms} industry benchmark cost comparison`,
              intent: "client_data_verification",
              rationale:
                "Contextualize and verify client evidence against industry benchmarks.",
            });
          }

          return {
            briefId: brief.id,
            coreQuestion: brief.primaryQuestion,
            premiseAnalysis: structured.premiseAnalysis || {
              statement:
                brief.detectedPremises.join("; ") ||
                "Premisa neutral o exploratoria",
              isQuestionable: brief.detectedPremises.length > 0,
              counterHypothesis:
                "Explorar las dimensiones empíricas sin sesgo de confirmación.",
            },
            dimensions,
            searchDirectives,
            plannedAt: new Date(),
          };
        }
      } catch (err) {
        // Fall back cleanly to deterministic fixtures
      }
    }

    const questionLower = brief.primaryQuestion.toLowerCase();
    const contextLower = brief.backgroundContext.toLowerCase();
    const fullText = `${questionLower} ${contextLower}`;

    // 1. Analyze premise
    let isQuestionable = false;
    let statement = "Premisa neutral o exploratoria";
    let counterHypothesis =
      "Explorar las dimensiones empíricas sin sesgo de confirmación.";

    if (brief.detectedPremises.length > 0) {
      isQuestionable = true;
      statement = brief.detectedPremises.join("; ");
      counterHypothesis = `Examinar si la conclusión "${statement}" se sostiene en todas las métricas o si existen áreas de liderazgo o matices críticos donde la realidad contradice la premisa.`;
    } else if (
      questionLower.includes("quedando atrás") ||
      questionLower.includes("fracas") ||
      questionLower.includes("amenaza") ||
      questionLower.includes("peor") ||
      questionLower.includes("rentable")
    ) {
      isQuestionable = true;
      statement = "La pregunta asume una desventaja o resultado categórico";
      counterHypothesis =
        "Contrastar si los datos cuantitativos respaldan la supuesta desventaja o revelan fortalezas compensatorias.";
    }

    // 2. Identify orthogonal dimensions
    const dimensions: ResearchPlanDimension[] = [];

    if (
      fullText.includes("ia") ||
      fullText.includes("inteligencia artificial") ||
      fullText.includes("tecnología") ||
      fullText.includes("china") ||
      fullText.includes("ee.uu.")
    ) {
      dimensions.push(
        {
          id: "dim-capital",
          name: "Inversión de Capital y Financiación Privada vs Pública",
          description:
            "Volumen de venture capital, inversión corporativa y subsidios gubernamentales.",
          keyQuestions: [
            "¿Cuál es el volumen real de inversión privada en IA por región?",
            "¿Qué porcentaje proviene de gigantes tecnológicos frente a capital de riesgo?",
          ],
          premisePitfalls: [
            "Asumir que el capital total invertido equivale directamente a superioridad tecnológica o adopción real.",
          ],
        },
        {
          id: "dim-talent",
          name: "Talento Investigador, Publicaciones y Patentes",
          description:
            "Número de investigadores de primer nivel, papers de impacto y solicitudes de patentes en IA.",
          keyQuestions: [
            "¿Dónde se forman y dónde trabajan los principales investigadores en IA?",
            "¿Cuál es la proporción de publicaciones con impacto de citas entre Europa, EE.UU. y China?",
          ],
          premisePitfalls: [
            "Confundir el país de origen de la investigación con el país donde se comercializa el modelo.",
          ],
        },
        {
          id: "dim-ecosystem",
          name: "Modelos Fundacionales, Open Source y Regulación",
          description:
            "Liderazgo en modelos abiertos (open weights), adopción industrial y marco regulatorio (AI Act).",
          keyQuestions: [
            "¿Qué cuota de uso tienen los modelos open-source europeos (p. ej. Mistral)?",
            "¿Frena la regulación europea la innovación o fomenta confianza institucional?",
          ],
          premisePitfalls: [
            "Ignorar la fortaleza europea en modelos abiertos y software libre al centrarse solo en gigantes propietarios estadounidenses.",
          ],
        },
      );
    } else if (
      fullText.includes("teletrabajo") ||
      fullText.includes("remoto") ||
      fullText.includes("productividad") ||
      fullText.includes("oficina")
    ) {
      dimensions.push(
        {
          id: "dim-output",
          name: "Métricas Objetivas de Productividad y Entrega",
          description:
            "Velocidad de entrega, PRs mergeadas, incidentes y volumen de producción técnica.",
          keyQuestions: [
            "¿Existen diferencias medibles en la entrega entre equipos presenciales y remotos?",
            "¿Cómo varía la productividad según la antigüedad del empleado en la empresa?",
          ],
          premisePitfalls: [
            "Confundir horas de presencia o disponibilidad con output efectivo.",
          ],
        },
        {
          id: "dim-wellbeing",
          name: "Cultura, Retención de Talento y Bienestar",
          description:
            "Tasa de rotación, satisfacción del empleado y agotamiento (burnout).",
          keyQuestions: [
            "¿Afecta el trabajo remoto al sentido de pertenencia o incrementa la retención?",
          ],
          premisePitfalls: [
            "Evaluar la productividad a corto plazo ignorando el desgaste o la rotación a medio plazo.",
          ],
        },
        {
          id: "dim-costs",
          name: "Costes Operativos y Gestión Inmobiliaria",
          description:
            "Ahorro de espacio de oficina frente a costes de herramientas y equipamiento doméstico.",
          keyQuestions: [
            "¿Compensa el ahorro inmobiliario los costes de coordinación y eventos presenciales periódicos?",
          ],
          premisePitfalls: [
            "Tratar los costes de oficina de forma aislada sin medir el impacto en captación global de talento.",
          ],
        },
      );
    } else {
      dimensions.push(
        {
          id: "dim-empirical",
          name: "Mediciones Empíricas y Estado Actual",
          description:
            "Datos cuantitativos observados y mediciones históricas recientes sobre la cuestión.",
          keyQuestions: [
            "¿Qué muestran las mediciones cuantitativas más recientes y qué fuentes oficiales las avalan?",
          ],
          premisePitfalls: [
            "Aceptar una única métrica como representativa de todo el fenómeno.",
          ],
        },
        {
          id: "dim-projections",
          name: "Proyecciones y Modelos Predictivos",
          description:
            "Estimaciones de analistas, pronósticos de mercado y escenarios futuros.",
          keyQuestions: [
            "¿Qué supuestos fundamentan las proyecciones a futuro y cuál es su margen de incertidumbre?",
          ],
          premisePitfalls: [
            "Confundir una previsión o estimación con un dato medido comprobado.",
          ],
        },
        {
          id: "dim-contrarian",
          name: "Tensiones Estructurales y Puntos de Desacuerdo",
          description:
            "Conflictos de evidencia y argumentos divergentes entre expertos del sector.",
          keyQuestions: [
            "¿Qué postura sostienen los estudios críticos o contrarios al consenso aparente?",
          ],
          premisePitfalls: [
            "Descartar fuentes discordantes sin evaluar la solidez de sus datos.",
          ],
        },
      );
    }

    // 3. Search Directives
    const searchDirectives: SearchDirective[] = [];
    const coreTerms = brief.primaryQuestion.replace(/[¿?]/g, "").trim();

    // Primary source / official statistics
    searchDirectives.push({
      id: randomUUID(),
      dimensionId: dimensions[0].id,
      query: `${coreTerms} official statistics data report`,
      intent: "official_statistics",
      rationale:
        "Obtain recognized statistical baselines from international institutions or industry reports.",
    });

    // Academic / peer-reviewed paper
    searchDirectives.push({
      id: randomUUID(),
      dimensionId: dimensions[1]?.id ?? dimensions[0].id,
      query: `${coreTerms} academic study peer reviewed empirical evidence`,
      intent: "academic_paper",
      rationale:
        "Consult peer-reviewed studies and rigorous methodology papers.",
    });

    // Contrarian view (questions the premise)
    searchDirectives.push({
      id: randomUUID(),
      dimensionId: dimensions[dimensions.length - 1].id,
      query: isQuestionable
        ? `${coreTerms} contrarian debate strengths counterarguments myth`
        : `${coreTerms} criticisms disadvantages alternatives`,
      intent: "contrarian_view",
      rationale:
        "Actively challenge the initial premise and surface conflicting viewpoints or counter-evidence.",
    });

    // Corporate filing / industry market report
    searchDirectives.push({
      id: randomUUID(),
      dimensionId: dimensions[0].id,
      query: `${coreTerms} corporate market share revenue growth`,
      intent: "corporate_filing",
      rationale: "Gather corporate data and commercial adoption benchmarks.",
    });

    // Client data verification directive if client evidence present
    if (brief.clientEvidence && brief.clientEvidence.length > 0) {
      searchDirectives.push({
        id: randomUUID(),
        dimensionId: dimensions[0].id,
        query: `${coreTerms} industry benchmark cost comparison`,
        intent: "client_data_verification",
        rationale:
          "Contextualize and verify client evidence against industry benchmarks.",
      });
    }

    return {
      briefId: brief.id,
      coreQuestion: brief.primaryQuestion,
      premiseAnalysis: {
        statement,
        isQuestionable,
        counterHypothesis,
      },
      dimensions,
      searchDirectives,
      plannedAt: new Date(),
    };
  }
}
