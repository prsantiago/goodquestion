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

function editDistanceBounded(a: string, b: string, maxDist: number): number {
  if (Math.abs(a.length - b.length) > maxDist) return maxDist + 1;
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    let rowMin = dp[0];
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      dp[j] =
        a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = temp;
      if (dp[j] < rowMin) rowMin = dp[j];
    }
    if (rowMin > maxDist) return maxDist + 1;
  }
  return dp[b.length];
}

function tryHostname(u: string): string | undefined {
  try {
    return new URL(u).hostname.toLowerCase();
  } catch {
    return undefined;
  }
}

export function resolveSourceUrl(
  rawUrl: string,
  allowedUrls: Iterable<string>,
): string | undefined {
  const clean = normalizeUrl(rawUrl);
  const candidates = [...allowedUrls];
  for (const c of candidates) {
    if (c === clean || c.replace(/\/+$/, "") === clean.replace(/\/+$/, "")) {
      return c;
    }
  }
  if (clean.length >= 30) {
    for (const c of candidates) {
      if (c.length >= 30 && editDistanceBounded(clean, c, 4) <= 4) {
        return c;
      }
    }
  }
  const host = tryHostname(clean);
  if (host) {
    const sameHost = candidates.filter((c) => tryHostname(c) === host);
    if (sameHost.length === 1) return sameHost[0];
    if (sameHost.length > 1) {
      let best: { url: string; dist: number } | undefined;
      for (const c of sameHost) {
        const dist = editDistanceBounded(clean, c, 30);
        if (dist <= 30 && (!best || dist < best.dist)) {
          best = { url: c, dist };
        }
      }
      if (best) return best.url;
    }
  }
  return undefined;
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

  const allowedUrls = new Set<string>([
    CLIENT_SUBMISSION_URL,
    ...sourceByUrl.keys(),
  ]);
  const canonicalUrl = (url: string): string | undefined =>
    resolveSourceUrl(url, allowedUrls);
  const isAllowedUrl = (url: string): boolean => Boolean(canonicalUrl(url));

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

  if (issues.length > 0) {
    throw new SourceVerificationError(
      `SourceVerification rejected output: ${issues.join("; ")}`,
      issues,
    );
  }

  const normalizeClaimKey = (id: string) =>
    id
      .trim()
      .replace(/^\[|\]$/g, "")
      .toLowerCase();
  const claimIdMap = new Map<string, string>();
  for (const c of draft.claims) {
    claimIdMap.set(normalizeClaimKey(c.id), c.id);
    for (const f of c.figures) {
      if (!claimIdMap.has(normalizeClaimKey(f.id))) {
        claimIdMap.set(normalizeClaimKey(f.id), c.id);
      }
    }
  }

  const resolveOrTrim = (u: string): string =>
    canonicalUrl(u) ?? normalizeUrl(u);

  const verifiedClaims: Claim[] = draft.claims.map((claim) => {
    const allUrls = [
      ...new Set([
        ...claim.supportingSourceUrls.map(resolveOrTrim),
        ...claim.citations.map((c) => resolveOrTrim(c.sourceUrl)),
        ...claim.figures.map((f) => resolveOrTrim(f.sourceUrl)),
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
      sourceUrl: resolveOrTrim(fig.sourceUrl),
      isProjection: fig.kind === "projection",
      isSingleSource,
    }));

    return {
      ...claim,
      supportingSourceUrls: [
        ...new Set(claim.supportingSourceUrls.map(resolveOrTrim)),
      ],
      citations: claim.citations.map((c) => ({
        sourceUrl: resolveOrTrim(c.sourceUrl),
        quote: c.quote,
      })),
      figures,
      isClientProvided,
      isSingleSource,
      sourceIndependence,
    };
  });

  const verifiedDisagreements: Disagreement[] = draft.disagreements.map(
    (d) => ({
      ...d,
      positionA: {
        ...d.positionA,
        sourceUrl: resolveOrTrim(d.positionA.sourceUrl),
      },
      positionB: {
        ...d.positionB,
        sourceUrl: resolveOrTrim(d.positionB.sourceUrl),
      },
    }),
  );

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

  const verifiedAnswer: AnswerParagraph[] = draft.answer.map((para) => {
    const resolved = [
      ...new Set(
        para.claimIds
          .map((id) => claimIdMap.get(normalizeClaimKey(id)))
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    return {
      ...para,
      claimIds:
        resolved.length > 0
          ? resolved
          : verifiedClaims.slice(0, 1).map((c) => c.id),
    };
  });

  return {
    claims: verifiedClaims,
    figures: allFigures,
    disagreements: verifiedDisagreements,
    answer: verifiedAnswer,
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
