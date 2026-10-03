import type { IngestedBrief } from "../domain/brief.js";
import type {
  EvidenceBase,
  Figure,
  SourceReference,
} from "../domain/evidence.js";
import type { ModelAdapter } from "../domain/model.js";
import type { RevisionRequest } from "../domain/review.js";
import type {
  SceneDefinition,
  SceneType,
  Storyboard,
  StorytellingAgent,
  VisualSpec,
  VisualType,
} from "../domain/storyboard.js";

export class DefaultStorytellingAgent implements StorytellingAgent {
  constructor(private model?: ModelAdapter) {}

  async createStoryboard(
    evidence: EvidenceBase,
    brief?: IngestedBrief,
  ): Promise<Storyboard> {
    const {
      plan,
      sources,
      figures,
      claims,
      disagreements,
      coverageSummary,
      clientEvidenceEvaluation,
    } = evidence;
    const targetAudience =
      brief?.targetAudience ?? "Consejo de dirección y decisores clave";
    const coreQuestion = plan.coreQuestion;

    if (this.model) {
      try {
        const figuresSummary = evidence.figures.map((f) => ({
          id: f.id,
          metricName: f.metricName,
          value: f.value,
          unit: f.unit,
          kind: f.kind,
          isProjection: f.isProjection,
          isSingleSource: f.isSingleSource,
          sourceUrl: f.sourceUrl,
        }));

        const prompt = `You are an expert narrative and scrollytelling agent. Create a 5-scene storyboard based on the evidence base:
Question: "${coreQuestion}"
Audience: "${targetAudience}"
Premise Verdict: "${coverageSummary.premiseVerdict}" (${coverageSummary.verdictRationale})
Figures: ${JSON.stringify(figuresSummary)}
Disagreements: ${JSON.stringify(disagreements)}

Return JSON with:
{
  "title": string,
  "subtitle": string,
  "narrativeArcSummary": string,
  "estimatedReadMinutes": number,
  "scenes": Array of {
    "id": string,
    "sceneNumber": number,
    "title": string,
    "sceneType": "hook" | "premise_challenge" | "data_exploration" | "disagreement" | "verdict",
    "narrationParagraphs": string[],
    "keyTakeaway": string,
    "boundFigureIds": string[],
    "visualSpec": {
      "visualType": "metric_cards" | "comparison_bars" | "timeline_evolution" | "tension_balance" | "quadrant_matrix" | "network_flow",
      "initialData": Record<string, unknown>,
      "scrollSteps": Array<{
        "stepIndex": number,
        "triggerScrollRatio": number,
        "action": string,
        "highlightedFigureIds": string[],
        "visualDataPatch": Record<string, unknown>,
        "caption": string
      }>,
      "accessibleDescription": string
    }
  }
}`;

        const structured = await this.model.generateStructured<{
          title?: string;
          subtitle?: string;
          narrativeArcSummary?: string;
          estimatedReadMinutes?: number;
          scenes?: SceneDefinition[];
        }>(prompt);

        if (structured.scenes && structured.scenes.length >= 3) {
          const validFigIds = new Set(evidence.figures.map((f) => f.id));
          const figMap = new Map(evidence.figures.map((f) => [f.id, f]));

          const validScenes: SceneDefinition[] = structured.scenes.map(
            (s, idx) => {
              const cleanFigIds = (s.boundFigureIds || []).filter((id) =>
                validFigIds.has(id),
              );
              const boundFigs = cleanFigIds.map((id) => figMap.get(id)!);

              return {
                id: s.id || `scene-${idx + 1}`,
                sceneNumber: idx + 1,
                title: s.title || `Escena ${idx + 1}`,
                sceneType:
                  s.sceneType ||
                  (idx === 0
                    ? "hook"
                    : idx === structured.scenes!.length - 1
                      ? "verdict"
                      : "data_exploration"),
                narrationParagraphs:
                  s.narrationParagraphs && s.narrationParagraphs.length > 0
                    ? s.narrationParagraphs
                    : [
                        "Explicación de la escena basada en evidencia empírica.",
                      ],
                keyTakeaway: s.keyTakeaway || "Conclusión clave de la escena.",
                boundFigureIds: cleanFigIds,
                boundSourceUrls: Array.from(
                  new Set(boundFigs.map((f) => f.sourceUrl)),
                ),
                visualSpec: s.visualSpec || {
                  visualType: "metric_cards",
                  initialData: {
                    metrics: boundFigs.map((f) => ({
                      label: f.metricName,
                      value: f.value,
                    })),
                  },
                  scrollSteps: [
                    {
                      stepIndex: 0,
                      triggerScrollRatio: 0.2,
                      action: "default_view",
                      highlightedFigureIds: cleanFigIds,
                      visualDataPatch: {},
                      caption: "Visualización inicial de la escena.",
                    },
                  ],
                  accessibleDescription: "Componente visual explicativo.",
                },
                nuanceFlags: {
                  containsProjections: boundFigs.some((f) => f.isProjection),
                  containsSingleSource: boundFigs.some((f) => f.isSingleSource),
                  containsClientData: boundFigs.some((f) =>
                    f.sourceUrl.startsWith("client:"),
                  ),
                  containsDisagreement:
                    s.sceneType === "disagreement" ||
                    Boolean(s.nuanceFlags?.containsDisagreement),
                },
              };
            },
          );

          return {
            title: structured.title || `GoodQuestion: ${coreQuestion}`,
            subtitle:
              structured.subtitle ||
              `Análisis estratégico preparado para ${targetAudience}`,
            question: coreQuestion,
            targetAudience,
            narrativeArcSummary:
              structured.narrativeArcSummary ||
              "Recorrido narrativo y visual estructurado.",
            scenes: validScenes,
            allCitations: sources,
            estimatedReadMinutes:
              structured.estimatedReadMinutes ||
              Math.max(3, validScenes.length),
          };
        }
      } catch {
        // Fall back cleanly to deterministic storyboard
      }
    }

    const scenes: SceneDefinition[] = [];
    let sceneCounter = 1;

    // Helper to find figures safely without hallucinating
    const findFigures = (predicate: (f: Figure) => boolean): Figure[] =>
      figures.filter(predicate);

    // 1. Scene 1: Hook
    const hookFigures = findFigures(
      (f) => !f.isProjection && !f.sourceUrl.startsWith("client:"),
    );
    const hookBoundFigs = hookFigures.slice(0, 2);
    const hookBoundUrls = Array.from(
      new Set(hookBoundFigs.map((f) => f.sourceUrl)),
    );

    scenes.push({
      id: `scene-${sceneCounter}`,
      sceneNumber: sceneCounter++,
      title: "El punto de partida: La percepción de rezago",
      sceneType: "hook",
      narrationParagraphs: [
        `Para el ${targetAudience}, la pregunta central no es solo quién lidera hoy el titular tecnológico, sino si las métricas habituales reflejan la realidad competitiva.`,
        `Al plantear "${coreQuestion}", el debate público suele concentrarse casi exclusivamente en la brecha financiera y de gran infraestructura de cómputo.`,
      ],
      keyTakeaway:
        "La conversación pública suele simplificar la competencia reduciéndola a un único indicador financiero.",
      boundFigureIds: hookBoundFigs.map((f) => f.id),
      boundSourceUrls: hookBoundUrls,
      visualSpec: {
        visualType: "metric_cards",
        initialData: {
          metrics: hookBoundFigs.map((f) => ({
            label: f.metricName,
            value: f.value,
            unit: f.unit,
          })),
        },
        scrollSteps: [
          {
            stepIndex: 0,
            triggerScrollRatio: 0.1,
            action: "highlight_comparison",
            highlightedFigureIds: hookBoundFigs.map((f) => f.id),
            visualDataPatch: { activeIndex: 0 },
            caption: "Comparativa inicial de métricas de mercado.",
          },
        ],
        accessibleDescription:
          "Tarjetas de métricas comparativas que ilustran el punto de partida del debate.",
      },
      nuanceFlags: {
        containsProjections: hookBoundFigs.some((f) => f.isProjection),
        containsSingleSource: hookBoundFigs.some((f) => f.isSingleSource),
        containsClientData: hookBoundFigs.some((f) =>
          f.sourceUrl.startsWith("client:"),
        ),
        containsDisagreement: false,
      },
    });

    // 2. Scene 2: Premise Challenge
    const capitalFigures = findFigures((f) =>
      /inversi[oó]n|capital|funding|privad[oa]/i.test(f.metricName),
    );
    const premiseBoundFigs =
      capitalFigures.length > 0
        ? capitalFigures.slice(0, 2)
        : figures.slice(0, 2);
    const premiseBoundUrls = Array.from(
      new Set(premiseBoundFigs.map((f) => f.sourceUrl)),
    );

    const premiseRationale =
      coverageSummary.verdictRationale ||
      plan.premiseAnalysis.counterHypothesis;
    scenes.push({
      id: `scene-${sceneCounter}`,
      sceneNumber: sceneCounter++,
      title: "Cuestionando la premisa: Más allá del capital de riesgo",
      sceneType: "premise_challenge",
      narrationParagraphs: [
        `Nuestra investigación confirma que la premisa inicial requiere un matiz fundamental: ${premiseRationale}`,
        `Si bien en inversión privada y capital de riesgo existe una distancia evidente frente a ecosistemas como el estadounidense, evaluar la posición competitiva exclusivamente por el capital invertido distorsiona el diagnóstico estratégico.`,
      ],
      keyTakeaway:
        "Un único indicador de inversión no es una explicación completa cuando intervienen múltiples dimensiones.",
      boundFigureIds: premiseBoundFigs.map((f) => f.id),
      boundSourceUrls: premiseBoundUrls,
      visualSpec: {
        visualType: "comparison_bars",
        initialData: {
          categories: premiseBoundFigs.map((f) => f.metricName),
          values: premiseBoundFigs.map((f) => f.value),
        },
        scrollSteps: [
          {
            stepIndex: 0,
            triggerScrollRatio: 0.2,
            action: "reveal_gap",
            highlightedFigureIds: premiseBoundFigs.map((f) => f.id),
            visualDataPatch: { showDifference: true },
            caption:
              "Contraste entre inversión de capital y otras capacidades estructurales.",
          },
        ],
        accessibleDescription:
          "Gráfico de barras comparando volúmenes de inversión y capacidades.",
      },
      nuanceFlags: {
        containsProjections: premiseBoundFigs.some((f) => f.isProjection),
        containsSingleSource: premiseBoundFigs.some((f) => f.isSingleSource),
        containsClientData: premiseBoundFigs.some((f) =>
          f.sourceUrl.startsWith("client:"),
        ),
        containsDisagreement: false,
      },
    });

    // 3. Scene 3: Data Exploration (Talent, Projections & Client Data)
    const otherFigures = findFigures(
      (f) =>
        f.isProjection ||
        f.isSingleSource ||
        f.sourceUrl.startsWith("client:") ||
        /talento|investigador|gasto|mercado/i.test(f.metricName),
    );
    const explorationFigs = otherFigures.length > 0 ? otherFigures : figures;
    const explorationUrls = Array.from(
      new Set(explorationFigs.map((f) => f.sourceUrl)),
    );

    const clientPointsSummary =
      clientEvidenceEvaluation.confirmedPoints.length > 0
        ? `Por su parte, la evidencia aportada por el cliente (${clientEvidenceEvaluation.confirmedPoints.join(" ")}) demuestra tracción real en carteras locales especializadas.`
        : "";

    scenes.push({
      id: `scene-${sceneCounter}`,
      sceneNumber: sceneCounter++,
      title: "Exploración dimensional: Talento, Proyecciones y Tracción Real",
      sceneType: "data_exploration",
      narrationParagraphs: [
        `Al abrir el foco hacia el capital humano, los datos muestran una realidad distinta: la formación de investigadores y talento de élite mantiene a Europa en primera línea internacional.`,
        `Es crucial separar mediciones verificadas de proyecciones a futuro. Mientras las previsiones de adopción proyectan un crecimiento acelerado del gasto en IA, las mediciones empíricas reflejan que la retención de talento y la eficiencia de desarrollo son los factores decisivos.`,
        clientPointsSummary,
      ].filter(Boolean),
      keyTakeaway:
        "La fortaleza en capital humano y nichos de especialización equilibra la desventaja en inversión agregada.",
      boundFigureIds: explorationFigs.map((f) => f.id),
      boundSourceUrls: explorationUrls,
      visualSpec: {
        visualType: "timeline_evolution",
        initialData: {
          series: explorationFigs.map((f) => ({
            name: f.metricName,
            val: f.value,
            isProjection: f.isProjection,
          })),
        },
        scrollSteps: [
          {
            stepIndex: 0,
            triggerScrollRatio: 0.15,
            action: "highlight_projections",
            highlightedFigureIds: explorationFigs
              .filter((f) => f.isProjection)
              .map((f) => f.id),
            visualDataPatch: { highlightType: "projections" },
            caption:
              "Distinción explícita de estimaciones futuras frente a datos observados.",
          },
          {
            stepIndex: 1,
            triggerScrollRatio: 0.5,
            action: "highlight_talent",
            highlightedFigureIds: explorationFigs
              .filter((f) => !f.isProjection)
              .map((f) => f.id),
            visualDataPatch: { highlightType: "talent_and_actuals" },
            caption: "Mediciones consolidadas de capital humano.",
          },
        ],
        accessibleDescription:
          "Evolución dimensional comparando proyecciones de gasto con mediciones de talento e inversión piloto.",
      },
      nuanceFlags: {
        containsProjections: explorationFigs.some((f) => f.isProjection),
        containsSingleSource: explorationFigs.some((f) => f.isSingleSource),
        containsClientData: explorationFigs.some((f) =>
          f.sourceUrl.startsWith("client:"),
        ),
        containsDisagreement: false,
      },
    });

    // 4. Scene 4: Disagreements & Tensions (if any)
    if (disagreements.length > 0) {
      const dis = disagreements[0];
      const disUrls = [dis.positionA.sourceUrl, dis.positionB.sourceUrl].filter(
        Boolean,
      );

      scenes.push({
        id: `scene-${sceneCounter}`,
        sceneNumber: sceneCounter++,
        title: `Tensión en el debate: ${dis.topic}`,
        sceneType: "disagreement",
        narrationParagraphs: [
          `El análisis no oculta las discrepancias entre expertos y fuentes primarias. Por un lado, ${dis.positionA.sourceName} sostiene que "${dis.positionA.claim}".`,
          `En contraste, ${dis.positionB.sourceName} argumenta que "${dis.positionB.claim}".`,
          `Síntesis analítica: ${dis.synthesisNotes}`,
        ],
        keyTakeaway:
          "Existe un debate abierto sobre si el cómputo masivo cerrado o los modelos abiertos eficientes definirán la ventaja competitiva.",
        boundFigureIds: [],
        boundSourceUrls: disUrls,
        visualSpec: {
          visualType: "tension_balance",
          initialData: {
            topic: dis.topic,
            sideA: {
              name: dis.positionA.sourceName,
              claim: dis.positionA.claim,
            },
            sideB: {
              name: dis.positionB.sourceName,
              claim: dis.positionB.claim,
            },
          },
          scrollSteps: [
            {
              stepIndex: 0,
              triggerScrollRatio: 0.25,
              action: "shift_balance",
              highlightedFigureIds: [],
              visualDataPatch: { activeSide: "both" },
              caption:
                "Balanza de posiciones entre modelos propietarios y modelos abiertos.",
            },
          ],
          accessibleDescription:
            "Balanza conceptual que confronta las dos posturas sobre la frontera de modelos de IA.",
        },
        nuanceFlags: {
          containsProjections: false,
          containsSingleSource: false,
          containsClientData: false,
          containsDisagreement: true,
        },
      });
    }

    // 5. Scene 5: Verdict & Synthesis
    const keyTakeawayFigs = figures.slice(0, 3);
    scenes.push({
      id: `scene-${sceneCounter}`,
      sceneNumber: sceneCounter++,
      title: "Veredicto y Conclusión Estratégica",
      sceneType: "verdict",
      narrationParagraphs: [
        `Para el ${targetAudience}, la conclusión operativa es clara: Europa no está uniformemente descolgada de la carrera de IA, sino asimétricamente posicionada.`,
        `Mientras que el volumen agregado de capital y la supercomputación propietaria concentran la ventaja de competidores globales, la excelencia investigadora, el ecosistema de pesos abiertos y la aplicación industrial ofrecen ventajas competitivas defendibles y diferenciadas.`,
      ],
      keyTakeaway:
        "La posición competitiva es de asimetría estratégica, no de rezago universal.",
      boundFigureIds: keyTakeawayFigs.map((f) => f.id),
      boundSourceUrls: Array.from(
        new Set(keyTakeawayFigs.map((f) => f.sourceUrl)),
      ),
      visualSpec: {
        visualType: "quadrant_matrix",
        initialData: {
          verdict: coverageSummary.premiseVerdict,
          summary: coverageSummary.verdictRationale,
        },
        scrollSteps: [
          {
            stepIndex: 0,
            triggerScrollRatio: 0.3,
            action: "reveal_verdict",
            highlightedFigureIds: keyTakeawayFigs.map((f) => f.id),
            visualDataPatch: {
              quadrantHighlight: "asymmetric_competitiveness",
            },
            caption:
              "Matriz final de posicionamiento por dimensión estratégica.",
          },
        ],
        accessibleDescription:
          "Matriz estratégica que ubica a la región en dimensiones de capital vs investigación.",
      },
      nuanceFlags: {
        containsProjections: keyTakeawayFigs.some((f) => f.isProjection),
        containsSingleSource: keyTakeawayFigs.some((f) => f.isSingleSource),
        containsClientData: keyTakeawayFigs.some((f) =>
          f.sourceUrl.startsWith("client:"),
        ),
        containsDisagreement: false,
      },
    });

    // Compile all unique citations
    const allCitationsMap = new Map<string, SourceReference>();
    for (const s of sources) {
      allCitationsMap.set(s.url, s);
    }
    // Also include sources from figures if any are missing
    for (const f of figures) {
      if (
        !allCitationsMap.has(f.sourceUrl) &&
        !f.sourceUrl.startsWith("client:")
      ) {
        let domain = f.sourceUrl;
        try {
          domain = new URL(f.sourceUrl).hostname;
        } catch {
          // ignore
        }
        allCitationsMap.set(f.sourceUrl, {
          url: f.sourceUrl,
          title: f.sourceName,
          domain,
          accessedAt: new Date(),
          isPrimarySource: false,
        });
      }
    }

    const allCitations = Array.from(allCitationsMap.values());
    const totalWords = scenes
      .flatMap((s) => s.narrationParagraphs)
      .join(" ")
      .split(/\s+/).length;
    const estimatedReadMinutes = Math.max(1, Math.ceil(totalWords / 180));

    return {
      title: "GoodQuestion: Posicionamiento Asimétrico en IA",
      subtitle: `Análisis estratégico preparado para ${targetAudience}`,
      question: coreQuestion,
      targetAudience,
      narrativeArcSummary:
        "Un recorrido en cinco escenas que contrasta el pesimismo del titular financiero con la fortaleza en talento y modelos eficientes.",
      scenes,
      allCitations,
      estimatedReadMinutes,
    };
  }

  async reviseStoryboard(
    storyboard: Storyboard,
    evidence: EvidenceBase,
    revisions: RevisionRequest[],
    brief?: IngestedBrief,
  ): Promise<Storyboard> {
    const validFigureIds = new Set(evidence.figures.map((f) => f.id));
    const figuresMap = new Map(evidence.figures.map((f) => [f.id, f]));

    let revisedScenes = storyboard.scenes.map((scene) => {
      // 1. Remove unbacked figures
      const cleanBoundFigureIds = scene.boundFigureIds.filter((id) =>
        validFigureIds.has(id),
      );

      // 2. Fix missing nuance flags
      const boundFigs = cleanBoundFigureIds
        .map((id) => figuresMap.get(id))
        .filter((f): f is Figure => Boolean(f));

      const hasProjection = boundFigs.some((f) => f.isProjection);
      const hasSingleSource = boundFigs.some((f) => f.isSingleSource);
      const hasClientData = boundFigs.some((f) =>
        f.sourceUrl.startsWith("client:"),
      );

      return {
        ...scene,
        boundFigureIds: cleanBoundFigureIds,
        nuanceFlags: {
          ...scene.nuanceFlags,
          containsProjections:
            scene.nuanceFlags.containsProjections || hasProjection,
          containsSingleSource:
            scene.nuanceFlags.containsSingleSource || hasSingleSource,
          containsClientData:
            scene.nuanceFlags.containsClientData || hasClientData,
        },
      };
    });

    // 3. Check for premise challenge if flagged
    const needsPremise = revisions.some(
      (r) => r.issueType === "tone_or_premise_misalignment",
    );
    if (
      needsPremise &&
      !revisedScenes.some((s) => s.sceneType === "premise_challenge")
    ) {
      const premiseRationale =
        evidence.coverageSummary.verdictRationale ||
        evidence.plan.premiseAnalysis.counterHypothesis;
      const capitalFigs = evidence.figures.filter((f) =>
        /inversi[oó]n|capital|funding|privad[oa]/i.test(f.metricName),
      );
      const boundFigs =
        capitalFigs.length > 0
          ? capitalFigs.slice(0, 2)
          : evidence.figures.slice(0, 2);

      const premiseScene: SceneDefinition = {
        id: `scene-premise-repaired`,
        sceneNumber: 2,
        title: "Cuestionando la premisa: Más allá del capital de riesgo",
        sceneType: "premise_challenge",
        narrationParagraphs: [
          `Nuestra investigación confirma que la premisa inicial requiere un matiz fundamental: ${premiseRationale}`,
          `Evaluar la posición competitiva exclusivamente por el capital invertido distorsiona el diagnóstico estratégico.`,
        ],
        keyTakeaway:
          "Un único indicador de inversión no es una explicación completa.",
        boundFigureIds: boundFigs.map((f) => f.id),
        boundSourceUrls: Array.from(new Set(boundFigs.map((f) => f.sourceUrl))),
        visualSpec: {
          visualType: "comparison_bars",
          initialData: {
            categories: boundFigs.map((f) => f.metricName),
            values: boundFigs.map((f) => f.value),
          },
          scrollSteps: [
            {
              stepIndex: 0,
              triggerScrollRatio: 0.2,
              action: "reveal_gap",
              highlightedFigureIds: boundFigs.map((f) => f.id),
              visualDataPatch: { showDifference: true },
              caption:
                "Contraste entre inversión de capital y capacidades estructurales.",
            },
          ],
          accessibleDescription:
            "Gráfico de barras comparando volúmenes de inversión.",
        },
        nuanceFlags: {
          containsProjections: boundFigs.some((f) => f.isProjection),
          containsSingleSource: boundFigs.some((f) => f.isSingleSource),
          containsClientData: boundFigs.some((f) =>
            f.sourceUrl.startsWith("client:"),
          ),
          containsDisagreement: false,
        },
      };

      revisedScenes.splice(1, 0, premiseScene);
      revisedScenes = revisedScenes.map((s, idx) => ({
        ...s,
        sceneNumber: idx + 1,
      }));
    }

    return {
      ...storyboard,
      scenes: revisedScenes,
    };
  }
}
