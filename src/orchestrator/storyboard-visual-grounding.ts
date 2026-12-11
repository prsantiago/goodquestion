import type { VisualBlock } from "../domain/storyboard.js";
import { resolveSourceUrl } from "./source-verification.js";

function classifyUnitFamily(raw: string): string | null {
  const text = raw.trim().toLowerCase();
  if (!text) return null;
  if (text.includes("%") || /\bpercent(?:age)?\b|\bpct\b/.test(text)) {
    return "percent";
  }
  if (/[$€£¥]|\b(usd|eur|gbp)\b/.test(text)) {
    return "currency";
  }
  if (/\d\s*x\b/.test(text)) {
    return "multiplier";
  }
  const cleaned = text
    .replace(
      /^[+-]?\d[\d,.\s]*(?:[kmbt]|bn|mn|million|billion|thousand)?\b/i,
      "",
    )
    .trim();
  return cleaned || null;
}

const KNOWN_UNIT_PATTERN =
  /\b(kwh|mwh|gwh|twh|kw|mw|gw|tw|mtco2e?|gtco2e?|co2e?|usd|eur|gbp|bps|pp|ppm)\b/i;

function extractExplicitUnitFamily(raw: string): string | null {
  const text = raw.trim().toLowerCase();
  if (!text) return null;
  if (text.includes("%") || /\bpercent(?:age)?\b|\bpct\b/.test(text)) {
    return "percent";
  }
  if (/[$€£¥]|\b(usd|eur|gbp)\b/.test(text)) {
    return "currency";
  }
  const known = text.match(KNOWN_UNIT_PATTERN);
  if (known) return known[1].toLowerCase();
  const paren = text.match(/\(([^()]{1,16})\)/);
  if (paren) {
    const inner = paren[1].trim();
    if (inner && !/^\d{4}(?:[–-]\d{4})?$/.test(inner)) {
      return classifyUnitFamily(inner);
    }
  }
  return null;
}

function unitDeclaresMixedFamilies(unit: string): boolean {
  const text = unit.trim().toLowerCase();
  const hasPercent =
    text.includes("%") || /\bpercent(?:age)?\b|\bpct\b/.test(text);
  const hasCurrency = /[$€£¥]|\b(usd|eur|gbp)\b/.test(text);
  if (hasPercent && hasCurrency) return true;
  const knownMatches = new Set(
    [...text.matchAll(new RegExp(KNOWN_UNIT_PATTERN.source, "gi"))].map((m) =>
      m[1].toLowerCase(),
    ),
  );
  if (knownMatches.size > 1) return true;
  if ((hasPercent || hasCurrency) && knownMatches.size > 0) return true;
  return false;
}

export function detectMixedVisualUnits(
  declaredUnit: string,
  displayValues: string[],
): boolean {
  if (unitDeclaresMixedFamilies(declaredUnit)) return true;
  const declaredFamily = classifyUnitFamily(declaredUnit);
  const itemFamilies = new Set<string>();
  for (const val of displayValues) {
    const family = classifyUnitFamily(val);
    if (!family) continue;
    if (
      declaredFamily &&
      (family === "percent" ||
        declaredFamily === "percent" ||
        family === "currency" ||
        declaredFamily === "currency") &&
      family !== declaredFamily
    ) {
      return true;
    }
    itemFamilies.add(family);
  }
  return itemFamilies.size > 1;
}

export function detectMixedTrendUnits(
  declaredUnit: string,
  seriesLabels: string[],
  annotationLabels: string[] = [],
): boolean {
  if (unitDeclaresMixedFamilies(declaredUnit)) return true;
  const declaredFamily =
    extractExplicitUnitFamily(declaredUnit) ?? classifyUnitFamily(declaredUnit);
  const detectedFamilies = new Set<string>();
  for (const label of [...seriesLabels, ...annotationLabels]) {
    const family = extractExplicitUnitFamily(label);
    if (!family) continue;
    if (declaredFamily && family !== declaredFamily) {
      return true;
    }
    detectedFamilies.add(family);
  }
  return detectedFamilies.size > 1;
}

export function visualItemIds(visual: VisualBlock | undefined): Set<string> {
  if (!visual) return new Set();
  switch (visual.kind) {
    case "magnitude_comparison":
      return new Set(visual.items.map((item) => item.id));
    case "trend_trajectory":
      return new Set([
        ...visual.series.map((s) => s.id),
        ...(visual.annotations ?? []).map((a) => a.id),
        ...(visual.calloutBox ? [visual.calloutBox.id] : []),
      ]);
    case "comparative_matrix":
      return new Set(visual.rows.map((row) => row.id));
    case "tension_split":
      return new Set([visual.sideA.id, visual.sideB.id]);
  }
}

export function mapVisualBlockUrls(
  visual: VisualBlock,
  mapUrl: (url: string) => string,
): VisualBlock {
  switch (visual.kind) {
    case "magnitude_comparison":
      return {
        ...visual,
        items: visual.items.map((item) => ({
          ...item,
          sourceUrl: mapUrl(item.sourceUrl),
        })),
      };
    case "trend_trajectory":
      return {
        ...visual,
        series: visual.series.map((s) => ({
          ...s,
          sourceUrl: mapUrl(s.sourceUrl),
        })),
        calloutBox: visual.calloutBox
          ? {
              ...visual.calloutBox,
              sourceUrl: mapUrl(visual.calloutBox.sourceUrl),
            }
          : undefined,
      };
    case "comparative_matrix":
      return {
        ...visual,
        rows: visual.rows.map((row) => ({
          ...row,
          sourceUrl: mapUrl(row.sourceUrl),
        })),
      };
    case "tension_split":
      return {
        ...visual,
        sideA: { ...visual.sideA, sourceUrl: mapUrl(visual.sideA.sourceUrl) },
        sideB: { ...visual.sideB, sourceUrl: mapUrl(visual.sideB.sourceUrl) },
      };
  }
}

export function sanitizeVisualBlock(
  visual: VisualBlock | undefined,
  validSourceUrls: Set<string>,
): { visual: VisualBlock | undefined; degraded: boolean } {
  if (!visual) return { visual: undefined, degraded: false };

  switch (visual.kind) {
    case "magnitude_comparison": {
      if (!visual.unit.trim()) return { visual: undefined, degraded: true };
      const valid = visual.items.flatMap((item) => {
        const resolved = resolveSourceUrl(item.sourceUrl, validSourceUrls);
        return resolved ? [{ ...item, sourceUrl: resolved }] : [];
      });
      if (valid.length === 0) return { visual: undefined, degraded: true };
      if (
        detectMixedVisualUnits(
          visual.unit,
          valid.map((item) => item.displayValue),
        )
      ) {
        return { visual: undefined, degraded: true };
      }
      return {
        visual: { ...visual, unit: visual.unit.trim(), items: valid },
        degraded: valid.length < visual.items.length,
      };
    }
    case "trend_trajectory": {
      if (!visual.unit.trim()) return { visual: undefined, degraded: true };
      const validSeries = visual.series.flatMap((s) => {
        if (s.points.length < 2) return [];
        const resolved = resolveSourceUrl(s.sourceUrl, validSourceUrls);
        return resolved ? [{ ...s, sourceUrl: resolved }] : [];
      });
      if (validSeries.length === 0)
        return { visual: undefined, degraded: true };
      if (
        detectMixedTrendUnits(
          visual.unit,
          validSeries.map((s) => s.label),
          (visual.annotations ?? []).map((a) => a.label),
        )
      ) {
        return { visual: undefined, degraded: true };
      }
      let calloutDegraded = false;
      let sanitizedCallout = visual.calloutBox;
      if (visual.calloutBox) {
        const resolved = resolveSourceUrl(
          visual.calloutBox.sourceUrl,
          validSourceUrls,
        );
        if (resolved) {
          sanitizedCallout = { ...visual.calloutBox, sourceUrl: resolved };
        } else {
          sanitizedCallout = undefined;
          calloutDegraded = true;
        }
      }
      return {
        visual: {
          ...visual,
          unit: visual.unit.trim(),
          series: validSeries,
          calloutBox: sanitizedCallout,
        },
        degraded: validSeries.length < visual.series.length || calloutDegraded,
      };
    }
    case "comparative_matrix": {
      const validRows = visual.rows.flatMap((row) => {
        const resolved = resolveSourceUrl(row.sourceUrl, validSourceUrls);
        return resolved ? [{ ...row, sourceUrl: resolved }] : [];
      });
      if (validRows.length === 0) return { visual: undefined, degraded: true };
      return {
        visual: { ...visual, rows: validRows },
        degraded: validRows.length < visual.rows.length,
      };
    }
    case "tension_split": {
      const a = visual.sideA;
      const b = visual.sideB;
      const urlA = resolveSourceUrl(a.sourceUrl, validSourceUrls);
      const urlB = resolveSourceUrl(b.sourceUrl, validSourceUrls);
      const valid =
        Boolean(visual.axisLabel.trim()) &&
        Boolean(visual.synthesisNote.trim()) &&
        Boolean(a.stance.trim()) &&
        Boolean(a.tagline.trim()) &&
        Boolean(a.summary.trim()) &&
        Boolean(a.quote.trim()) &&
        Boolean(b.stance.trim()) &&
        Boolean(b.tagline.trim()) &&
        Boolean(b.summary.trim()) &&
        Boolean(b.quote.trim()) &&
        urlA !== null &&
        urlB !== null;
      if (!valid) return { visual: undefined, degraded: true };
      return {
        visual: {
          ...visual,
          sideA: { ...a, sourceUrl: urlA },
          sideB: { ...b, sourceUrl: urlB },
        },
        degraded: false,
      };
    }
  }
}
