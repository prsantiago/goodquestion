import type {
  TrendTrajectoryBlock,
  TrendTrajectoryPoint,
} from "../domain/storyboard.js";
import {
  estimateTextWidth,
  resolveVerticalLabels,
  type VerticalLabelPlacement,
} from "./svg-layout.js";

export function isPercentUnit(unit: string): boolean {
  const lower = unit.trim().toLowerCase();
  return lower.includes("%") || /\bpercent(?:age)?\b|\bpct\b/.test(lower);
}

export function formatNum(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function formatAxisTick(value: number, percent: boolean): string {
  return percent ? `${formatNum(value)}%` : formatNum(value);
}

export function formatPointValue(
  point: TrendTrajectoryPoint,
  percent: boolean,
): string {
  const suffix = percent ? "%" : "";
  if (point.low !== undefined && point.high !== undefined) {
    return `${formatNum(point.value)}${suffix} (${formatNum(point.low)}–${formatNum(point.high)}${suffix})`;
  }
  return `${formatNum(point.value)}${suffix}`;
}

export function splitSeriesSegments(
  points: TrendTrajectoryPoint[],
  splitYear: number | undefined,
): {
  sorted: TrendTrajectoryPoint[];
  observed: TrendTrajectoryPoint[];
  projected: TrendTrajectoryPoint[];
  band: TrendTrajectoryPoint[];
} {
  const sorted = [...points].sort((a, b) => a.year - b.year);
  if (splitYear !== undefined) {
    const observed = sorted.filter((p) => p.year <= splitYear);
    const projected = sorted.filter((p) => p.year >= splitYear);
    const hasRange = projected.some(
      (p) => p.low !== undefined && p.high !== undefined,
    );
    return { sorted, observed, projected, band: hasRange ? projected : [] };
  }
  const observed = sorted.filter((p) => p.kind === "measurement");
  const projOnly = sorted.filter((p) => p.kind === "projection");
  const lastObs = observed[observed.length - 1];
  const projected =
    lastObs && projOnly.length > 0 ? [lastObs, ...projOnly] : projOnly;
  const hasRange = projOnly.some(
    (p) => p.low !== undefined && p.high !== undefined,
  );
  return { sorted, observed, projected, band: hasRange ? projected : [] };
}

export interface TrendGeometry {
  svgW: number;
  svgH: number;
  padL: number;
  padR: number;
  padT: number;
  padB: number;
  plotW: number;
  plotH: number;
  years: number[];
  yTicks: number[];
  percent: boolean;
  xOf: (year: number) => number;
  yOf: (val: number) => number;
  endPlacementById: Map<string, VerticalLabelPlacement>;
  endTextById: Map<string, string>;
}

export function computeTrendGeometry(
  block: TrendTrajectoryBlock,
): TrendGeometry {
  const years = Array.from(
    new Set(block.series.flatMap((s) => s.points.map((p) => p.year))),
  ).sort((a, b) => a - b);
  const minYear = years[0] ?? 0;
  const maxYear = years[years.length - 1] ?? minYear;
  const percent = isPercentUnit(block.unit);
  const svgW = 580;
  const svgH = 264;
  const padL = 46;
  const padT = 26;
  const padB = 34;

  const endLabels = block.series.map((s) => {
    const sorted = [...s.points].sort((a, b) => a.year - b.year);
    const last = sorted[sorted.length - 1];
    const suffix = percent ? "%" : "";
    const range =
      last.low !== undefined && last.high !== undefined
        ? ` (${formatNum(last.low)}–${formatNum(last.high)}${suffix})`
        : ` (${formatNum(last.value)}${suffix})`;
    return { id: s.id, text: `${s.label}${range}`, value: last.value };
  });

  const padR = Math.min(
    182,
    Math.max(
      96,
      Math.max(...endLabels.map((l) => estimateTextWidth(l.text, 11, true))) +
        18,
    ),
  );
  const plotW = Math.max(180, svgW - padL - padR);
  const plotH = svgH - padT - padB;
  const yearSpan = Math.max(1, maxYear - minYear);
  const xOf = (year: number) => padL + ((year - minYear) / yearSpan) * plotW;
  const yOf = (val: number) =>
    padT + (1 - Math.max(0, Math.min(block.yMax, val)) / block.yMax) * plotH;

  const endPlacements = resolveVerticalLabels(
    endLabels.map((l) => ({ id: l.id, anchorY: yOf(l.value) })),
    padT + 14,
    svgH - padB - 6,
    18,
  );
  const yTicks = Array.from(
    { length: 5 },
    (_, i) => Math.round(((block.yMax * i) / 4) * 10) / 10,
  );

  return {
    svgW,
    svgH,
    padL,
    padR,
    padT,
    padB,
    plotW,
    plotH,
    years,
    yTicks,
    percent,
    xOf,
    yOf,
    endPlacementById: new Map(endPlacements.map((p) => [p.id, p])),
    endTextById: new Map(endLabels.map((l) => [l.id, l.text])),
  };
}
