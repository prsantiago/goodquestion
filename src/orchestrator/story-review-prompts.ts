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
            `${f.metricName}=${f.value}${f.unit ? ` ${f.unit}` : ""} (${f.timeframe ?? "n/a"}, kind=${f.kind}, singleSource=${f.isSingleSource})`,
        )
        .join("; ");
      return `- [${c.id}] (${c.category}, client=${c.isClientProvided}): ${c.statement}${figs ? ` | Figures: ${figs}` : ""}`;
    })
    .join("\n");

  const scenesBlock = storyboard.scenes
    .slice(0, MAX_REVIEW_SCENES)
    .map((scene) => {
      const text = scene.beats
        .map(
          (b) =>
            `${b.lead} — ${b.body.slice(0, 500)} [${b.claimIds.join(",")}]`,
        )
        .join("\n  ");
      const visualSummary = scene.visual
        ? JSON.stringify(scene.visual).slice(0, 1200)
        : "(no visual block)";
      return `## Scene ${scene.id} (${scene.dimension}): ${scene.title}\n  Summary: ${scene.summary.slice(0, 300)}\n  ${text}\n  Visual: ${visualSummary}`;
    })
    .join("\n\n");

  return [
    "# EDITORIAL STORY REVIEW",
    "Evaluate the Storyboard against the verified EvidenceBase and user Submission without reopening web search.",
    "Check specifically:",
    "1. Observed Measurements (measurement) are NEVER presented as future Projections (projection) or vice versa.",
    "2. Tone, focus, and analytical depth match the user Submission and target audience without repetition across brief, scene summaries, and beats.",
    "3. No unsupported extrapolations, fabricated figures, mixed visual units, or leaked internal metadata appear in prose.",
    "If everything passes, return passed=true, observations=[], and repairInstructions=[].",
    "If you detect substantive editorial defects, return passed=false, specific per-scene observations, and actionable repairInstructions.",
    "",
    `Core question: ${evidence.plan.coreQuestion}`,
    submission?.targetAudience
      ? `Target audience: ${submission.targetAudience}`
      : "",
    submission?.rawText
      ? `Submission excerpt: ${submission.rawText.slice(0, 1000)}`
      : "",
    "",
    `Brief: ${storyboard.brief.headline} | Summary: ${storyboard.brief.executiveSummary.slice(0, 400)} | Verdict (${storyboard.brief.premiseVerdict.status}): ${storyboard.brief.premiseVerdict.adjustedLens.slice(0, 300)}`,
    "",
    `Verified evidence:\n${claimsBlock || "None"}`,
    "",
    `Scenes to review:\n${scenesBlock}`,
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, MAX_REVIEW_PROMPT_CHARS);
}
