const KNOWN_UNIT_PATTERN =
  /\b(kwh|mwh|gwh|twh|kw|mw|gw|tw|mtco2e?|gtco2e?|co2e?|bps|pp|ppm)\b/i;

const RATE_DENOMINATOR_PATTERN =
  /^(?:year|yr|month|mo|week|wk|day|hour|hr|sec|s|m2|m²|km2|capita|person|kwh|mwh|gwh|twh|ton|tonne|t|kg|gb|tb|unit|item)$/i;

export function isPercentUnit(raw: string): boolean {
  const text = raw.trim().toLowerCase();
  return text.includes("%") || /\bpercent(?:age)?\b|\bpct\b/.test(text);
}

function isCurrencyUnit(raw: string): boolean {
  const text = raw.trim().toLowerCase();
  return /[$€£¥]|\b(usd|eur|gbp)\b/.test(text);
}

function classifyUnitFamily(raw: string): string | null {
  const text = raw.trim().toLowerCase();
  if (!text) return null;
  if (isPercentUnit(text)) return "percent";
  if (isCurrencyUnit(text)) return "currency";
  if (/\d\s*x\b/.test(text)) return "multiplier";
  const cleaned = text
    .replace(
      /^[+-]?\d[\d,.\s]*(?:[kmbt]|bn|mn|million|billion|thousand)?\b/i,
      "",
    )
    .trim();
  if (cleaned) return cleaned;
  return /^[+-]?\d[\d,.\s]*(?:[kmbt]|bn|mn|million|billion|thousand)?$/i.test(
    text,
  )
    ? "raw_count"
    : null;
}

function extractExplicitUnitFamily(raw: string): string | null {
  const text = raw.trim().toLowerCase();
  if (!text) return null;
  if (isPercentUnit(text)) return "percent";
  if (isCurrencyUnit(text)) return "currency";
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
  const hasPercent = isPercentUnit(text);
  const hasCurrency = isCurrencyUnit(text);
  if (hasPercent && hasCurrency) return true;
  if (text.includes("/")) {
    const parts = text
      .split("/")
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      const hasRateDenominator = parts
        .slice(1)
        .every((part) => RATE_DENOMINATOR_PATTERN.test(part));
      if (!hasRateDenominator) {
        const partFamilies = new Set(
          parts.map((part) => classifyUnitFamily(part)).filter(Boolean),
        );
        if (partFamilies.size > 1) return true;
      }
    }
  }
  const knownMatches = new Set(
    [...text.matchAll(new RegExp(KNOWN_UNIT_PATTERN.source, "gi"))].map((m) =>
      m[1].toLowerCase(),
    ),
  );
  if (knownMatches.size > 1) return true;
  return (hasPercent || hasCurrency) && knownMatches.size > 0;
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
    if (declaredFamily && family !== declaredFamily) return true;
    detectedFamilies.add(family);
  }
  return detectedFamilies.size > 1;
}
