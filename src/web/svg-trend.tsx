import { useState } from "react";
import { CLIENT_SOURCE_URL } from "../domain/evidence.js";
import type {
  TrendTrajectoryBlock,
  TrendTrajectoryPoint,
} from "../domain/storyboard.js";
import { truncateSvgLabel } from "./svg-layout.js";
import { sourceLabelByUrl } from "./source-attribution.js";
import { toneColor, type VisualPalette } from "./svg-palette.js";
import {
  computeTrendGeometry,
  formatAxisTick,
  formatPointValue,
  splitSeriesSegments,
} from "./svg-trend-math.js";

export function TrendTrajectorySvg({
  block,
  activeFocusIds,
  sourceTitles,
  palette,
}: {
  block: TrendTrajectoryBlock;
  activeFocusIds: string[];
  sourceTitles: ReadonlyMap<string, string>;
  palette: VisualPalette;
}) {
  const geo = computeTrendGeometry(block);
  const { svgW, svgH, padL, padR, padT, padB, plotH, years, yTicks, percent } =
    geo;
  const { xOf, yOf, endPlacementById, endTextById } = geo;
  const maxYear = years[years.length - 1] ?? 0;

  const [scrubYear, setScrubYear] = useState<number>(maxYear);
  const [hoveredAnnId, setHoveredAnnId] = useState<string | null>(null);

  const splitX =
    block.splitYear !== undefined ? xOf(block.splitYear) : undefined;
  const scrubX = xOf(scrubYear);
  const seriesIds = new Set(block.series.map((s) => s.id));
  const focusedSeriesIds = activeFocusIds.filter((id) => seriesIds.has(id));
  const annotations = block.annotations ?? [];
  const activeAnn =
    annotations.find((a) => a.id === hoveredAnnId) ??
    annotations.find((a) => activeFocusIds.includes(a.id));
  const highlightCallout = Boolean(
    block.calloutBox && activeFocusIds.includes(block.calloutBox.id),
  );

  const scrubPoints = block.series.map((s) => ({
    series: s,
    point: s.points.find((p) => p.year === scrubYear),
  }));
  const scrubIsProjected =
    block.splitYear !== undefined
      ? scrubYear > block.splitYear
      : scrubPoints.some((sp) => sp.point?.kind === "projection");

  const toPath = (pts: TrendTrajectoryPoint[]) =>
    pts
      .map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.year)},${yOf(p.value)}`)
      .join(" ");

  return (
    <div className="pv-block" data-visual-kind={block.kind}>
      <div className="pv-header">
        <div>
          <h4 className="pv-title">{block.title}</h4>
          <p className="pv-subtitle">{block.subtitle}</p>
        </div>
        <span className="pv-unit-tag">{block.unit}</span>
      </div>

      <div className="pv-scrub-readout">
        <strong>{scrubYear}</strong>
        {scrubPoints.map(({ series, point }) => (
          <span
            key={series.id}
            style={{ color: toneColor(palette, series.tone) }}
          >
            {series.label}: {point ? formatPointValue(point, percent) : "—"}
          </span>
        ))}
        <span className="pv-kind-pill">
          {scrubIsProjected ? "Projected range" : "Observed"}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="pv-svg"
        role="img"
        aria-label={block.title}
      >
        {splitX !== undefined && (
          <rect
            x={splitX}
            y={padT}
            width={Math.max(0, svgW - padR - splitX)}
            height={plotH}
            fill={palette.softFill}
            opacity={0.45}
          />
        )}

        {yTicks.map((tick) => {
          const y = yOf(tick);
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={svgW - padR}
                y2={y}
                stroke={palette.rule}
                strokeWidth={0.8}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill={palette.muted}
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {formatAxisTick(tick, percent)}
              </text>
            </g>
          );
        })}

        {splitX !== undefined && (
          <>
            <line
              x1={splitX}
              y1={padT}
              x2={splitX}
              y2={svgH - padB}
              stroke={palette.muted}
              strokeDasharray="4 4"
            />
            <text
              x={splitX - 6}
              y={padT + 12}
              textAnchor="end"
              fontSize="10"
              fill={palette.muted}
            >
              Observed
            </text>
            <text
              x={splitX + 6}
              y={padT + 12}
              textAnchor="start"
              fontSize="10"
              fill={palette.caution}
              fontWeight={600}
            >
              Projected
            </text>
          </>
        )}

        {block.series.map((s) => {
          const color = toneColor(palette, s.tone);
          const isFocused =
            focusedSeriesIds.length === 0 || focusedSeriesIds.includes(s.id);
          const { sorted, observed, projected, band } = splitSeriesSegments(
            s.points,
            block.splitYear,
          );
          const upper = band
            .map((p) => `${xOf(p.year)},${yOf(p.high ?? p.value)}`)
            .join(" ");
          const lower = [...band]
            .reverse()
            .map((p) => `${xOf(p.year)},${yOf(p.low ?? p.value)}`)
            .join(" ");
          const last = sorted[sorted.length - 1];
          const placed = endPlacementById.get(s.id);
          const labelY = placed ? placed.y : yOf(last.value);
          const labelX = xOf(last.year) + 10;
          const labelText = truncateSvgLabel(
            endTextById.get(s.id) ?? s.label,
            Math.max(60, svgW - labelX - 4),
            11,
            true,
          );

          return (
            <g
              key={s.id}
              data-series-id={s.id}
              style={{
                opacity: isFocused ? 1 : 0.28,
                transition: "opacity 220ms ease",
              }}
            >
              {band.length > 1 && (
                <polygon
                  points={`${upper} ${lower}`}
                  fill={color}
                  opacity={0.14}
                />
              )}
              {observed.length > 1 && (
                <path
                  d={toPath(observed)}
                  fill="none"
                  stroke={color}
                  strokeWidth={3}
                />
              )}
              {projected.length > 1 && (
                <path
                  d={toPath(projected)}
                  fill="none"
                  stroke={color}
                  strokeWidth={2.6}
                  strokeDasharray="6 4"
                />
              )}
              {sorted.map((p) => (
                <circle
                  key={p.year}
                  cx={xOf(p.year)}
                  cy={yOf(p.value)}
                  r={p.year === scrubYear ? 5.5 : 3.5}
                  fill={p.kind === "projection" ? palette.surface : color}
                  stroke={color}
                  strokeWidth={2.2}
                />
              ))}
              {placed?.nudged && (
                <line
                  x1={xOf(last.year) + 4}
                  y1={yOf(last.value)}
                  x2={labelX - 2}
                  y2={labelY - 3}
                  stroke={color}
                  strokeWidth={1}
                  opacity={0.5}
                />
              )}
              <text
                x={labelX}
                y={labelY + 3.5}
                data-series-label-y={labelY.toFixed(1)}
                textAnchor="start"
                fontSize="11"
                fontWeight={700}
                fill={color}
              >
                {labelText}
              </text>
            </g>
          );
        })}

        {annotations.map((ann) => {
          const ax = xOf(ann.year);
          const ay = yOf(ann.value);
          const isHighlighted =
            hoveredAnnId === ann.id || activeFocusIds.includes(ann.id);
          return (
            <g
              key={ann.id}
              data-annotation-id={ann.id}
              style={{ cursor: "pointer" }}
              onMouseEnter={() => {
                setHoveredAnnId(ann.id);
                setScrubYear(ann.year);
              }}
              onMouseLeave={() => setHoveredAnnId(null)}
              onClick={() => setScrubYear(ann.year)}
            >
              <circle
                cx={ax}
                cy={ay}
                r={isHighlighted ? 8 : 6}
                fill="none"
                stroke={palette.caution}
                strokeWidth={isHighlighted ? 2 : 1.3}
                strokeDasharray={isHighlighted ? undefined : "2 2"}
              />
              <text
                x={ax}
                y={Math.max(padT + 10, ay - 11)}
                textAnchor="middle"
                fontSize="10"
                fontWeight={isHighlighted ? 700 : 600}
                fill={isHighlighted ? palette.caution : palette.muted}
              >
                {ann.label}
              </text>
            </g>
          );
        })}

        <line
          x1={scrubX}
          y1={padT}
          x2={scrubX}
          y2={svgH - padB}
          stroke={palette.ink}
          strokeWidth={1.2}
          opacity={0.35}
        />

        {years.map((yr) => {
          const x = xOf(yr);
          return (
            <g key={yr}>
              <text
                x={x}
                y={svgH - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight={yr === scrubYear ? 700 : 400}
                fill={yr === scrubYear ? palette.ink : palette.muted}
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {yr}
              </text>
              <rect
                x={x - 24}
                y={padT}
                width={48}
                height={plotH + 22}
                fill="transparent"
                style={{ cursor: "ew-resize" }}
                onMouseEnter={() => setScrubYear(yr)}
                onClick={() => setScrubYear(yr)}
              />
            </g>
          );
        })}
      </svg>

      {block.calloutBox && (
        <div
          className={
            highlightCallout
              ? "pv-callout-strip is-highlighted"
              : "pv-callout-strip"
          }
        >
          <div>
            <span className="pv-callout-label">{block.calloutBox.label}</span>
            <p className="pv-callout-detail">
              {block.calloutBox.detail}{" "}
              {block.calloutBox.sourceUrl === CLIENT_SOURCE_URL ? (
                <span className="pv-source-meta">(Client evidence)</span>
              ) : (
                <a
                  href={block.calloutBox.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pv-source-trigger"
                >
                  {sourceLabelByUrl(sourceTitles, block.calloutBox.sourceUrl)}
                </a>
              )}
            </p>
          </div>
          <strong className="pv-callout-value">{block.calloutBox.value}</strong>
        </div>
      )}

      <div className="pv-inspect-bar">
        {activeAnn ? (
          <span>
            <strong>{activeAnn.label}</strong> ({activeAnn.year}):{" "}
            {activeAnn.detail}
          </span>
        ) : (
          <span>
            {block.footnote ??
              "Hover or select any year along the axis to compare observed and projected series."}
          </span>
        )}
      </div>
    </div>
  );
}
