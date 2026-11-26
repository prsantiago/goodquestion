import type { Submission } from "../domain/brief.js";
import type { EvidenceBase } from "../domain/evidence.js";
import type { Storyboard } from "../domain/storyboard.js";

const MAX_REVIEW_CLAIMS = 25;
const MAX_REVIEW_SCENES = 12;
const MAX_REVIEW_PROMPT_CHARS = 28000;

export function buildStoryReviewPrompt(
  storyboard: Storyboard,
  evidence: EvidenceBase,
  submission?: Submission,
): string {
  const claimsBlock = evidence.claims
    .slice(0, MAX_REVIEW_CLAIMS)
    .map((c) => {
      const figs = c.figures
        .slice(0, 5)
        .map(
          (f) =>
            `${f.metricName}=${f.value}${f.unit ? ` ${f.unit}` : ""} (${f.timeframe ?? "s/f"}, kind=${f.kind}, singleSource=${f.isSingleSource})`,
        )
        .join("; ");
      return `- [${c.id}] (${c.category}, client=${c.isClientProvided}): ${c.statement}${figs ? ` | Cifras: ${figs}` : ""}`;
    })
    .join("\n");

  const scenesBlock = storyboard.scenes
    .slice(0, MAX_REVIEW_SCENES)
    .map((scene) => {
      const text = scene.paragraphs
        .map((p) => `${p.text.slice(0, 500)} [${p.claimIds.join(",")}]`)
        .join("\n  ");
      const visualSummary = scene.visual
        ? JSON.stringify(scene.visual).slice(0, 1200)
        : "(sin bloque visual)";
      return `## Escena ${scene.id}: ${scene.title}\n  ${text}\n  Takeaway: ${scene.takeaway.slice(0, 300)}\n  Visual: ${visualSummary}`;
    })
    .join("\n\n");

  return [
    "# REVISIÓN EDITORIAL DE HISTORIA (STORY REVIEW)",
    "Evalúa el Storyboard frente a la Evidencia verificada y al Encargo del usuario sin reabrir la investigación web.",
    "Comprueba específicamente:",
    "1. Que NO se confundan Mediciones (measurement, datos empíricos observados) con Proyecciones (projection, estimaciones futuras).",
    "2. Que el tono, enfoque y nivel de detalle respondan al Encargo y a la audiencia objetivo.",
    "3. Que NO existan extrapolaciones, conclusiones o cifras sin respaldo en las afirmaciones de la Evidencia.",
    "Si todo es correcto, devuelve passed=true, observations=[] y repairInstructions=[].",
    "Si detectas defectos editoriales relevantes, devuelve passed=false, observaciones concretas por escena cuando aplique e instrucciones accionables en repairInstructions.",
    "",
    `Pregunta principal: ${evidence.plan.coreQuestion}`,
    submission?.targetAudience
      ? `Audiencia objetivo: ${submission.targetAudience}`
      : "",
    submission?.rawText
      ? `Extracto del encargo: ${submission.rawText.slice(0, 1000)}`
      : "",
    "",
    `Narrativa: ${storyboard.narrative.title} | Tesis: ${storyboard.narrative.thesis.slice(0, 400)} | Conclusión: ${storyboard.narrative.executiveTakeaway.slice(0, 400)}`,
    "",
    `Evidencia verificada:\n${claimsBlock || "Ninguna"}`,
    "",
    `Escenas a revisar:\n${scenesBlock}`,
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, MAX_REVIEW_PROMPT_CHARS);
}
