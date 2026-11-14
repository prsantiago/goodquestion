import type { Dimension } from "../domain/plan.js";
import type {
  AnswerParagraph,
  Claim,
  Disagreement,
  Figure,
  SourceReference,
  SourceVerification,
} from "../domain/evidence.js";
import type { SynthesisOutput } from "./prompts.js";

export const CLIENT_SUBMISSION_URL = "client:submission";

export class SourceVerificationError extends Error {
  constructor(
    message: string,
    readonly issues: string[],
  ) {
    super(message);
    this.name = "SourceVerificationError";
  }
}

export type SynthesisDraft = SynthesisOutput;

export interface VerifiedSynthesisResult {
  claims: Claim[];
  figures: Figure[];
  disagreements: Disagreement[];
  answer: AnswerParagraph[];
  dimensionsCovered: string[];
  unresolvedGaps: string[];
  verification: SourceVerification;
}

function normalizeUrl(url: string): string {
  return url.trim();
}

function externalDomainsFor(
  urls: string[],
  sourceByUrl: Map<string, SourceReference>,
): Set<string> {
  const domains = new Set<string>();
  for (const url of urls) {
    const clean = normalizeUrl(url);
    if (clean === CLIENT_SUBMISSION_URL) continue;
    const ref = sourceByUrl.get(clean);
    if (ref) {
      domains.add(ref.domain);
    }
  }
  return domains;
}

export function verifySources(
  draft: SynthesisDraft,
  consultedSources: SourceReference[],
  dimensions: Dimension[],
): VerifiedSynthesisResult {
  const sourceByUrl = new Map<string, SourceReference>();
  for (const src of consultedSources) {
    sourceByUrl.set(normalizeUrl(src.url), src);
  }

  const isAllowedUrl = (url: string): boolean => {
    const clean = normalizeUrl(url);
    return clean === CLIENT_SUBMISSION_URL || sourceByUrl.has(clean);
  };

  const issues: string[] = [];
  const rejectedClaimIds: string[] = [];
  const rejectedFigureIds: string[] = [];

  for (const claim of draft.claims) {
    const urls = [
      ...claim.supportingSourceUrls,
      ...claim.citations.map((c) => c.sourceUrl),
    ];
    if (urls.length === 0) {
      issues.push(`Claim ${claim.id} has no supporting sourceUrl.`);
      rejectedClaimIds.push(claim.id);
    }
    for (const url of urls) {
      if (!isAllowedUrl(url)) {
        issues.push(`Claim ${claim.id} references unknown sourceUrl: ${url}`);
        rejectedClaimIds.push(claim.id);
      }
    }
    for (const fig of claim.figures) {
      if (!isAllowedUrl(fig.sourceUrl)) {
        issues.push(
          `Figure ${fig.id} in claim ${claim.id} references unknown sourceUrl: ${fig.sourceUrl}`,
        );
        rejectedFigureIds.push(fig.id);
      }
    }
  }

  for (const d of draft.disagreements) {
    if (!isAllowedUrl(d.positionA.sourceUrl)) {
      issues.push(
        `Disagreement ${d.id} positionA references unknown sourceUrl: ${d.positionA.sourceUrl}`,
      );
    }
    if (!isAllowedUrl(d.positionB.sourceUrl)) {
      issues.push(
        `Disagreement ${d.id} positionB references unknown sourceUrl: ${d.positionB.sourceUrl}`,
      );
    }
  }

  const claimIdSet = new Set(draft.claims.map((c) => c.id));
  for (const para of draft.answer) {
    for (const id of para.claimIds) {
      if (!claimIdSet.has(id)) {
        issues.push(`Answer paragraph references unknown claimId: ${id}`);
      }
    }
  }

  if (issues.length > 0) {
    throw new SourceVerificationError(
      `SourceVerification rejected output: ${issues.join("; ")}`,
      issues,
    );
  }

  const verifiedClaims: Claim[] = draft.claims.map((claim) => {
    const allUrls = [
      ...new Set([
        ...claim.supportingSourceUrls.map(normalizeUrl),
        ...claim.citations.map((c) => normalizeUrl(c.sourceUrl)),
        ...claim.figures.map((f) => normalizeUrl(f.sourceUrl)),
      ]),
    ];
    const extDomains = externalDomainsFor(allUrls, sourceByUrl);
    const isSingleSource = extDomains.size <= 1;
    const sourceIndependence =
      extDomains.size >= 2 ? "independent_origins" : "single_origin";
    const isClientProvided =
      claim.category === "client_data" ||
      allUrls.every((u) => u === CLIENT_SUBMISSION_URL);

    const figures: Figure[] = claim.figures.map((fig) => ({
      ...fig,
      sourceUrl: normalizeUrl(fig.sourceUrl),
      isProjection: fig.kind === "projection",
      isSingleSource,
    }));

    return {
      ...claim,
      supportingSourceUrls: [
        ...new Set(claim.supportingSourceUrls.map(normalizeUrl)),
      ],
      citations: claim.citations.map((c) => ({
        sourceUrl: normalizeUrl(c.sourceUrl),
        quote: c.quote,
      })),
      figures,
      isClientProvided,
      isSingleSource,
      sourceIndependence,
    };
  });

  const allFigures = verifiedClaims.flatMap((c) => c.figures);
  const dimensionsCovered: string[] = [];
  const unresolvedGaps = [...draft.unresolvedGaps];
  const coverage: SourceVerification["coverage"] = [];

  for (const dim of dimensions) {
    const dimClaims = verifiedClaims.filter((c) => c.dimensionId === dim.id);
    const hasExternalCoverage = dimClaims.some((c) =>
      c.supportingSourceUrls.some((u) => u !== CLIENT_SUBMISSION_URL),
    );
    if (hasExternalCoverage) {
      dimensionsCovered.push(dim.id);
      coverage.push({
        dimensionId: dim.id,
        status: "covered",
        rationale: `Cobertura externa verificada para ${dim.name}.`,
        gaps: [],
      });
    } else {
      const gapMsg = `Dimensión sin cobertura externa independiente: ${dim.name} (${dim.id}).`;
      if (!unresolvedGaps.includes(gapMsg)) {
        unresolvedGaps.push(gapMsg);
      }
      coverage.push({
        dimensionId: dim.id,
        status: dimClaims.length > 0 ? "partial" : "missing",
        rationale: gapMsg,
        gaps: [gapMsg],
      });
    }
  }

  return {
    claims: verifiedClaims,
    figures: allFigures,
    disagreements: draft.disagreements,
    answer: draft.answer,
    dimensionsCovered,
    unresolvedGaps,
    verification: {
      verified: true,
      rejectedClaimIds,
      rejectedFigureIds,
      unresolvedGaps,
      coverage,
      issues: [],
    },
  };
}
