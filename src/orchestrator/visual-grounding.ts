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

export function detectMixedVisualUnits(
  declaredUnit: string,
  displayValues: string[],
): boolean {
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

export function isValidWaffleBounds(
  primaryCount: number,
  secondaryCount?: number,
): boolean {
  const sec = secondaryCount ?? 0;
  return (
    Number.isInteger(primaryCount) &&
    Number.isInteger(sec) &&
    primaryCount >= 0 &&
    sec >= 0 &&
    primaryCount + sec <= 100
  );
}

export function visualItemIds(visual: VisualBlock | undefined): Set<string> {
  if (!visual) return new Set();
  switch (visual.kind) {
    case "magnitude_comparison":
      return new Set(visual.items.map((item) => item.id));
    case "gap_bridge":
      return new Set(visual.pairs.map((pair) => pair.id));
    case "waffle_share":
      return new Set(visual.views.map((view) => view.id));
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
    case "gap_bridge":
      return {
        ...visual,
        pairs: visual.pairs.map((pair) => ({
          ...pair,
          sourceUrl: mapUrl(pair.sourceUrl),
        })),
      };
    case "waffle_share":
      return {
        ...visual,
        views: visual.views.map((view) => ({
          ...view,
          sourceUrl: mapUrl(view.sourceUrl),
        })),
        ...(visual.contextMetrics
          ? {
              contextMetrics: visual.contextMetrics.map((metric) => ({
                ...metric,
                sourceUrl: mapUrl(metric.sourceUrl),
              })),
            }
          : {}),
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
      if (
        valid.length === 0 ||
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
    case "gap_bridge": {
      if (!visual.unit.trim() || !(visual.domainMax > 0)) {
        return { visual: undefined, degraded: true };
      }
      const valid = visual.pairs.flatMap((pair) => {
        const resolved = resolveSourceUrl(pair.sourceUrl, validSourceUrls);
        return resolved ? [{ ...pair, sourceUrl: resolved }] : [];
      });
      if (
        valid.length === 0 ||
        detectMixedVisualUnits(
          visual.unit,
          valid.flatMap((pair) => [pair.leftDisplay, pair.rightDisplay]),
        )
      ) {
        return { visual: undefined, degraded: true };
      }
      return {
        visual: { ...visual, unit: visual.unit.trim(), pairs: valid },
        degraded: valid.length < visual.pairs.length,
      };
    }
    case "waffle_share": {
      const validViews = visual.views.flatMap((view) => {
        const resolved = resolveSourceUrl(view.sourceUrl, validSourceUrls);
        if (
          !resolved ||
          !isValidWaffleBounds(view.primaryCount, view.secondaryCount)
        ) {
          return [];
        }
        return [{ ...view, sourceUrl: resolved }];
      });
      if (validViews.length === 0) return { visual: undefined, degraded: true };
      const validMetrics = visual.contextMetrics?.flatMap((m) => {
        const resolved = resolveSourceUrl(m.sourceUrl, validSourceUrls);
        return resolved ? [{ ...m, sourceUrl: resolved }] : [];
      });
      const metricsDropped =
        (visual.contextMetrics?.length ?? 0) !== (validMetrics?.length ?? 0);
      return {
        visual: {
          ...visual,
          views: validViews,
          ...(validMetrics ? { contextMetrics: validMetrics } : {}),
        },
        degraded: validViews.length < visual.views.length || metricsDropped,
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
