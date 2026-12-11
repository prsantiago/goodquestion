import type { Submission } from "../domain/brief.js";
import type { Dimension } from "../domain/plan.js";
import {
  CLIENT_SOURCE_URL,
  type AnswerParagraph,
  type Claim,
  type Disagreement,
  type EvidenceBase,
  type Figure,
  type SourceReference,
  type SourceVerification,
} from "../domain/evidence.js";
import type { SynthesisOutput } from "./prompts.js";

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

export function normalizeClaimKey(id: string): string {
  return id
    .trim()
    .replace(/^\[|\]$/g, "")
    .toLowerCase();
}

export function buildClaimIdMap(
  claims: ReadonlyArray<{ id: string; figures: ReadonlyArray<{ id: string }> }>,
): Map<string, string> {
  const claimIdMap = new Map<string, string>();
  for (const c of claims) {
    claimIdMap.set(normalizeClaimKey(c.id), c.id);
    for (const f of c.figures) {
      if (!claimIdMap.has(normalizeClaimKey(f.id))) {
        claimIdMap.set(normalizeClaimKey(f.id), c.id);
      }
    }
  }
  return claimIdMap;
}

export function hasClientEvidence(
  submission?: Submission,
  evidence?: Pick<EvidenceBase, "claims" | "clientEvidence">,
): boolean {
  if ((submission?.clientEvidence.length ?? 0) > 0) return true;
  if ((evidence?.clientEvidence.length ?? 0) > 0) return true;
  if (
    evidence?.claims.some((c) =>
      c.supportingSourceUrls.includes(CLIENT_SOURCE_URL),
    )
  ) {
    return true;
  }
  return false;
}

function stripTrailingPunctuation(raw: string): string {
  let clean = raw.trim();
  while (clean.length > 0) {
    const last = clean[clean.length - 1];
    if (last === ")") {
      const opens = (clean.match(/\(/g) ?? []).length;
      const closes = (clean.match(/\)/g) ?? []).length;
      if (closes > opens) {
        clean = clean.slice(0, -1);
        continue;
      }
      break;
    }
    if (/[.,;:\]>"']/.test(last)) {
      clean = clean.slice(0, -1);
      continue;
    }
    break;
  }
  return clean;
}

function canonicalUrlKey(raw: string): string | null {
  const clean = stripTrailingPunctuation(raw);
  if (clean === CLIENT_SOURCE_URL) return CLIENT_SOURCE_URL;
  let parsed: URL;
  try {
    parsed = new URL(clean);
  } catch {
    return null;
  }
  const protocol = parsed.protocol.toLowerCase();
  if (protocol !== "http:" && protocol !== "https:") return null;
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const port = parsed.port ? `:${parsed.port}` : "";
  const pathname = parsed.pathname.replace(/\/+$/, "");
  return `${protocol}//${host}${port}${pathname}${parsed.search}`;
}

export function resolveSourceUrl(
  rawUrl: string,
  allowedUrls: Iterable<string>,
): string | null {
  const clean = stripTrailingPunctuation(rawUrl);
  if (!clean) return null;
  const candidates = [...allowedUrls];
  for (const c of candidates) {
    if (c === clean) return c;
  }
  const targetKey = canonicalUrlKey(clean);
  if (!targetKey) return null;
  for (const c of candidates) {
    if (canonicalUrlKey(c) === targetKey) return c;
  }
  return null;
}

function externalDomainsFor(
  urls: string[],
  sourceByUrl: Map<string, SourceReference>,
): Set<string> {
  const domains = new Set<string>();
  for (const url of urls) {
    const clean = url.trim();
    if (clean === CLIENT_SOURCE_URL) continue;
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
  submission?: Submission,
): VerifiedSynthesisResult {
  const sourceByUrl = new Map<string, SourceReference>();
  for (const src of consultedSources) {
    sourceByUrl.set(src.url.trim(), src);
  }

  const allowedUrls = new Set<string>(sourceByUrl.keys());
  if (hasClientEvidence(submission)) {
    allowedUrls.add(CLIENT_SOURCE_URL);
  }

  const canonicalUrl = (url: string): string | null =>
    resolveSourceUrl(url, allowedUrls);
  const isAllowedUrl = (url: string): boolean => canonicalUrl(url) !== null;

  const issues: string[] = [];

  for (const claim of draft.claims) {
    const urls = [
      ...claim.supportingSourceUrls,
      ...claim.citations.map((c) => c.sourceUrl),
    ];
    if (urls.length === 0) {
      issues.push(`Claim ${claim.id} has no supporting sourceUrl.`);
    }
    for (const url of urls) {
      if (!isAllowedUrl(url)) {
        issues.push(`Claim ${claim.id} references unknown sourceUrl: ${url}`);
      }
    }
    for (const fig of claim.figures) {
      if (!isAllowedUrl(fig.sourceUrl)) {
        issues.push(
          `Figure ${fig.id} in claim ${claim.id} references unknown sourceUrl: ${fig.sourceUrl}`,
        );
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

  const claimIdMap = buildClaimIdMap(draft.claims);
  draft.answer.forEach((para, idx) => {
    if (para.claimIds.length === 0) {
      issues.push(`Answer paragraph ${idx + 1} has no claimIds.`);
      return;
    }
    for (const id of para.claimIds) {
      if (!claimIdMap.has(normalizeClaimKey(id))) {
        issues.push(
          `Answer paragraph ${idx + 1} references unknown claimId: ${id}`,
        );
      }
    }
  });

  if (issues.length > 0) {
    throw new SourceVerificationError(
      `SourceVerification rejected output: ${issues.join("; ")}`,
      issues,
    );
  }

  const resolveOrTrim = (u: string): string => canonicalUrl(u) ?? u.trim();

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
      allUrls.length > 0 && allUrls.every((u) => u === CLIENT_SOURCE_URL);
    const category = isClientProvided
      ? "client_data"
      : claim.category === "client_data"
        ? claim.figures.length > 0 &&
          claim.figures.every((f) => f.kind === "projection")
          ? "projection"
          : "measurement"
        : claim.category;

    const figures: Figure[] = claim.figures.map((fig) => ({
      ...fig,
      sourceUrl: resolveOrTrim(fig.sourceUrl),
      isProjection: fig.kind === "projection",
      isSingleSource,
    }));

    return {
      ...claim,
      category,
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
      c.supportingSourceUrls.some((u) => u !== CLIENT_SOURCE_URL),
    );
    if (hasExternalCoverage) {
      dimensionsCovered.push(dim.id);
      coverage.push({
        dimensionId: dim.id,
        status: "covered",
        rationale: `Verified external coverage for ${dim.name}.`,
        gaps: [],
      });
    } else {
      const gapMsg = `Dimension lacks independent external coverage: ${dim.name} (${dim.id}).`;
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

  const verifiedAnswer: AnswerParagraph[] = draft.answer.map((para) => ({
    ...para,
    claimIds: [
      ...new Set(
        para.claimIds.map((id) => claimIdMap.get(normalizeClaimKey(id))!),
      ),
    ],
  }));

  return {
    claims: verifiedClaims,
    figures: allFigures,
    disagreements: verifiedDisagreements,
    answer: verifiedAnswer,
    dimensionsCovered,
    unresolvedGaps,
    verification: {
      verified: true,
      unresolvedGaps,
      coverage,
      issues: [],
    },
  };
}
