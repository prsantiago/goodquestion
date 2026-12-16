import { z } from "zod";
import type { Submission } from "../domain/brief.js";
import type { EvidenceBase, SourceReference } from "../domain/evidence.js";
import {
  DimensionSchema,
  PremiseAnalysisSchema,
  SearchDirectiveSchema,
  type ResearchPlan,
} from "../domain/plan.js";
import {
  AnswerParagraphSchema,
  CLIENT_SOURCE_URL,
  ClaimSchema,
  DisagreementSchema,
  FigureSchema,
  PremiseVerdictSchema,
} from "../domain/evidence.js";
import { hasClientEvidence } from "./source-verification.js";

const MAX_CLIENT_EVIDENCE_ITEMS = 10;
const MAX_SYNTHESIS_SOURCES = 20;
const MAX_HIGHLIGHTS_PER_SOURCE = 5;
const MAX_HIGHLIGHT_CHARS = 1200;
const MAX_PROMPT_CHARS = 32000;

export const PlanningOutputSchema = z.object({
  coreQuestion: z.string().min(1),
  premiseAnalysis: PremiseAnalysisSchema,
  dimensions: z.array(DimensionSchema).min(1),
  searchDirectives: z.array(SearchDirectiveSchema).min(1),
});

export type PlanningOutput = z.infer<typeof PlanningOutputSchema>;

const SynthesisFigureSchema = FigureSchema.omit({
  isProjection: true,
  isSingleSource: true,
});

const SynthesisClaimSchema = ClaimSchema.omit({
  isClientProvided: true,
  isSingleSource: true,
  sourceIndependence: true,
  figures: true,
  supportingSourceUrls: true,
  citations: true,
}).extend({
  supportingSourceUrls: z.array(z.string().min(1)).min(1),
  citations: ClaimSchema.shape.citations.min(1),
  figures: z.array(SynthesisFigureSchema),
});

const SynthesisDisagreementSchema = DisagreementSchema.extend({
  positionA: DisagreementSchema.shape.positionA.omit({ figures: true }),
  positionB: DisagreementSchema.shape.positionB.omit({ figures: true }),
});

export const SynthesisOutputSchema = z.object({
  title: z.string().min(1),
  claims: z.array(SynthesisClaimSchema),
  disagreements: z.array(SynthesisDisagreementSchema),
  answer: z.array(AnswerParagraphSchema).min(1),
  clientEvidenceEvaluation: z.object({
    confirmedPoints: z.array(z.string()),
    contextualizedPoints: z.array(z.string()),
  }),
  unresolvedGaps: z.array(z.string()),
  premiseVerdict: PremiseVerdictSchema,
  verdictRationale: z.string(),
});

export type SynthesisOutput = z.infer<typeof SynthesisOutputSchema>;

export function buildPlanningPrompt(submission: Submission): string {
  const clientItems = submission.clientEvidence.slice(
    0,
    MAX_CLIENT_EVIDENCE_ITEMS,
  );
  const clientSummary = clientItems.length
    ? clientItems
        .map((c) => `- [${c.id}] (${c.format}): ${c.rawSnippet.slice(0, 400)}`)
        .join("\n")
    : "None";

  return [
    "# RESEARCH PLANNING",
    "Analyze the user's submission, challenge the premise when warranted, and define 3 to 5 orthogonal dimensions with 1 web search directive per dimension (maximum 5 directives total). Write all output fields in clear English.",
    "",
    `Core question: ${submission.primaryQuestion}`,
    submission.targetAudience
      ? `Target audience: ${submission.targetAudience}`
      : "",
    submission.geographicScope
      ? `Geographic scope: ${submission.geographicScope}`
      : "",
    submission.temporalScope
      ? `Temporal scope: ${submission.temporalScope}`
      : "",
    `Full submission:\n${submission.rawText.slice(0, 4000)}`,
    `Client evidence:\n${clientSummary}`,
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, MAX_PROMPT_CHARS);
}

export function buildSynthesisPrompt(
  submission: Submission,
  plan: ResearchPlan,
  sources: SourceReference[],
): string {
  const formattedSources = sources
    .slice(0, MAX_SYNTHESIS_SOURCES)
    .map((src, idx) => {
      const highlights = (src.highlights ?? [])
        .slice(0, MAX_HIGHLIGHTS_PER_SOURCE)
        .map((h) => `  > ${h.slice(0, MAX_HIGHLIGHT_CHARS)}`)
        .join("\n");
      return `[Source ${idx + 1}] ${src.title}\nURL: ${src.url}\nDomain: ${src.domain}\nHighlights:\n${highlights || "  (no highlights)"}`;
    })
    .join("\n\n");

  const clientAvailable = hasClientEvidence(submission);
  const clientItems = submission.clientEvidence.slice(
    0,
    MAX_CLIENT_EVIDENCE_ITEMS,
  );
  const clientBlock = clientAvailable
    ? clientItems
        .map(
          (c) =>
            `[${CLIENT_SOURCE_URL} | ${c.id}] ${c.rawSnippet.slice(0, 600)}`,
        )
        .join("\n")
    : "No client evidence provided.";

  const dimensionsBlock = plan.dimensions
    .map((d) => `- ${d.id}: ${d.name} (${d.description})`)
    .join("\n");

  return [
    "# ONE-PASS EVIDENCE SYNTHESIS & VERIFICATION",
    clientAvailable
      ? `Synthesize the evidence in English (5 to 10 key claims, with sequential IDs 'c1', 'c2', 'c3', ...) using ONLY exact URLs from Consulted Sources (copied character-for-character) or '${CLIENT_SOURCE_URL}' strictly for client-submitted data. Never label external sources as client_data.`
      : `Synthesize the evidence in English (5 to 10 key claims, with sequential IDs 'c1', 'c2', 'c3', ...) using ONLY exact URLs from Consulted Sources (copied character-for-character). NEVER use '${CLIENT_SOURCE_URL}' and never classify external sources as client_data.`,
    "Always extract numbers, percentages, sample sizes, or timeframes present in the source highlights into 'figures'.",
    "In 'answer', every paragraph must reference only 'claimIds' defined in the 'claims' array.",
    "Classify every figure explicitly as 'measurement' (observed historical/current data) or 'projection' (forward-looking estimate or forecast).",
    "Include in 'disagreements' only real conflicts between consulted sources with valid URLs (return [] if there are no genuine disagreements).",
    "",
    `Core question: ${plan.coreQuestion}`,
    `Dimensions:\n${dimensionsBlock}`,
    "",
    `Client evidence:\n${clientBlock}`,
    "",
    `Consulted sources (Exa highlights):\n${formattedSources}`,
  ]
    .join("\n")
    .slice(0, MAX_PROMPT_CHARS);
}

export function buildStorytellingPrompt(
  evidence: EvidenceBase,
  submission?: Submission,
  repairInstructions?: string[],
): string {
  const claimsBlock = evidence.claims
    .slice(0, 30)
    .map((c) => {
      const figs = c.figures
        .slice(0, 5)
        .map(
          (f) =>
            `${f.metricName}=${f.value} ${f.unit ?? ""} (${f.timeframe ?? "n/a"}, ${f.kind}, singleSource=${f.isSingleSource}, url=${f.sourceUrl})`,
        )
        .join("; ");
      return `- [${c.id}] (${c.category}, singleSource=${c.isSingleSource}, urls=${c.supportingSourceUrls.join(",")}): ${c.statement}${figs ? ` | Figures: ${figs}` : ""}`;
    })
    .join("\n");

  const disagreementsBlock = evidence.disagreements
    .slice(0, 10)
    .map(
      (d) =>
        `- ${d.topic}: A(${d.positionA.sourceUrl}: ${d.positionA.claim}) vs B(${d.positionB.sourceUrl}: ${d.positionB.claim})`,
    )
    .join("\n");

  const sourcesBlock = evidence.sources
    .slice(0, MAX_SYNTHESIS_SOURCES)
    .map((s) => `- ${s.title} (${s.url})`)
    .join("\n");

  const clientAvailable = hasClientEvidence(submission, evidence);
  const dimensionsBlock = evidence.plan.dimensions
    .map((d) => `- ${d.id}: ${d.name}`)
    .join("\n");

  return [
    "# EDITORIAL STORYTELLING & SCROLLYTELLING STORYBOARD (ENGLISH)",
    "Transform the verified evidence into an inverted-pyramid StoryBrief and multi-beat Scenes in crisp, analytical English.",
    "STRICT PROSE & ANTI-REPETITION RULES:",
    "- Write 100% clean editorial prose. NEVER leak internal tokens or metadata into any headline, summary, lead, or beat body (forbidden: '(c1, measurement, singleSource=true)', '[c1]', 'singleSource=true', 'isSingleSource', 'client:submission', 'claimIds').",
    "- Do NOT repeat the same finding across executiveSummary, scene.summary, and beat.body. Keep executiveSummary to 2-3 tight sentences and each beat.body to 45-75 words advancing one distinct analytical point.",
    "- Every dimensionStrip[].sceneId MUST match an exact scene.id in scenes.",
    "- Every beat.focusIds entry MUST match a valid visual element ID in that scene's visual block (item.id for magnitude_comparison; pair.id for gap_bridge; view.id for waffle_share; series.id, annotation.id, or calloutBox.id for trend_trajectory; row.id for comparative_matrix; sideA.id or sideB.id for tension_split).",
    "- Every scene.claimIds and beat.claimIds entry MUST reference verified claim IDs from the evidence.",
    "VISUAL BLOCK RULES (choose 'magnitude_comparison', 'gap_bridge', 'waffle_share', 'trend_trajectory', 'comparative_matrix', or 'tension_split'):",
    "- SINGLE-UNIT INTEGRITY: In 'magnitude_comparison', 'gap_bridge', and 'trend_trajectory', every plotted entry or series MUST share the exact same unit as visual.unit. Never mix percentages (%) with currency ($), headcount, or energy units on one scale.",
    "- Use 'magnitude_comparison' for ranked magnitudes on a single unit scale; distinguish 'measurement' (group='measured') from 'projection' (group='planned').",
    "- Use 'gap_bridge' for two-point spans comparing a pair of values on a shared single-unit scale (domainMax > 0); set category='realized' with figureKind='measurement' for observed gaps and category='pledged' with figureKind='projection' for announced/projected commitments. beat.focusIds reference pair.id.",
    "- Use 'waffle_share' for proportional shares out of 100 across one or more switchable views (0 <= primaryCount + (secondaryCount ?? 0) <= 100) with optional domain-agnostic contextMetrics (tone: 'primary' | 'contrast' | 'neutral'). beat.focusIds reference view.id.",
    "- Use 'trend_trajectory' for longitudinal multi-series trends over years on a shared single-unit scale, separating observed 'measurement' points from 'projection' points (with optional low/high uncertainty bounds, splitYear divider, annotations, and calloutBox).",
    "- Use 'comparative_matrix' for qualitative, regulatory, institutional, or policy dimensions comparing two approaches (leftColumn vs. rightColumn) across criteria with 'advantage', 'tradeoff', or 'neutral' badges.",
    "- Whenever Disagreements are present in the evidence, include at least one complete 'tension_split' scene with both sideA and sideB populated (stance, tagline, summary, supportingPoints, quote, sourceUrl).",
    clientAvailable
      ? `- Use ONLY exact URLs listed in Valid Sources, or '${CLIENT_SOURCE_URL}' strictly for client-submitted data.`
      : `- Use ONLY exact URLs listed in Valid Sources (NEVER use '${CLIENT_SOURCE_URL}').`,
    "",
    `Suggested title: ${evidence.title}`,
    `Core question: ${evidence.plan.coreQuestion}`,
    submission?.targetAudience
      ? `Target audience: ${submission.targetAudience}`
      : "",
    `Premise verdict (${evidence.coverageSummary.premiseVerdict}): ${evidence.coverageSummary.verdictRationale}`,
    "",
    `Valid dimensions:\n${dimensionsBlock}`,
    "",
    `Verified claims:\n${claimsBlock || "None"}`,
    disagreementsBlock ? `\nDisagreements:\n${disagreementsBlock}` : "",
    `\nValid sources:\n${sourcesBlock || "None"}`,
    clientAvailable
      ? `\nValid source URL for client-submitted data: ${CLIENT_SOURCE_URL}`
      : "",
    repairInstructions?.length
      ? `\n# REPAIR INSTRUCTIONS (STORY REVIEW)\nFix every defect identified in the prior review:\n${repairInstructions
          .slice(0, 15)
          .map((item) => `- ${item.slice(0, 500)}`)
          .join("\n")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, MAX_PROMPT_CHARS);
}
