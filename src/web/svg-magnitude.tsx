import { useState } from "react";
import { CLIENT_SOURCE_URL } from "../domain/evidence.js";
import type {
  MagnitudeComparisonBlock,
  MagnitudeComparisonItem,
} from "../domain/storyboard.js";
import { estimateTextWidth, truncateSvgLabel } from "./svg-layout.js";
import {
  sourceLabelByUrl,
  toneColor,
  type VisualPalette,
} from "./svg-palette.js";

export function MagnitudeComparisonSvg({
  block,
  activeFocusIds,
  sourceTitles,
  palette,
}: {
  block: MagnitudeComparisonBlock;
  activeFocusIds: string[];
  sourceTitles: ReadonlyMap<string, string>;
  palette: VisualPalette;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const maxVal = Math.max(
    ...block.items.map((item) => Math.abs(item.value)),
    1,
  );
  const hovered = block.items.find((item) => item.id === hoveredId);
  const hasProjections = block.items.some((i) => i.figureKind === "projection");
  const hasClientItems = block.items.some(
    (i) => i.sourceUrl === CLIENT_SOURCE_URL,
  );

  const hatchId = (tone: MagnitudeComparisonItem["tone"]) =>
    `${palette.id}-hatch-${tone}`;

  const rowH = 44;
  const labelW = 160;
  const svgW = 580;
  const valueColW =
    Math.max(
      ...block.items.map((i) => estimateTextWidth(i.displayValue, 12.5, true)),
      52,
    ) + 18;
  const barMaxW = Math.max(180, svgW - labelW - valueColW - 12);
  const measuredItems = block.items.filter((i) => i.group === "measured");
  const plannedItems = block.items.filter((i) => i.group === "planned");

  const hasBothGroups = measuredItems.length > 0 && plannedItems.length > 0;
  const measuredStartY = measuredItems.length > 0 ? 26 : 0;
  const splitY =
    measuredItems.length > 0
      ? measuredStartY + measuredItems.length * rowH + 14
      : 0;
  const plannedHeaderY = hasBothGroups ? splitY + 20 : 15;
  const plannedStartY = hasBothGroups ? splitY + 32 : 26;
  const svgH =
    plannedItems.length > 0
      ? plannedStartY + plannedItems.length * rowH + 12
      : measuredStartY + measuredItems.length * rowH + 12;

  const renderRow = (item: MagnitudeComparisonItem, y: number) => {
    const isFocused =
      activeFocusIds.length === 0 || activeFocusIds.includes(item.id);
    const isHovered = hoveredId === item.id;
    const width = Math.max(8, (Math.abs(item.value) / maxVal) * barMaxW);
    const isProj = item.figureKind === "projection";
    const color = toneColor(palette, item.tone);

    return (
      <g
        key={item.id}
        transform={`translate(0, ${y})`}
        style={{
          opacity: isHovered ? 1 : isFocused ? 1 : 0.28,
          transition: "opacity 220ms ease",
          cursor: "pointer",
        }}
        onMouseEnter={() => setHoveredId(item.id)}
        onMouseLeave={() => setHoveredId(null)}
      >
        <text
          x={labelW - 12}
          y={19}
          textAnchor="end"
          fill={palette.ink}
          fontSize="12.5"
          fontWeight={isFocused ? 600 : 400}
        >
          {truncateSvgLabel(item.label, labelW - 16, 12.5, isFocused)}
        </text>
        <rect
          x={labelW}
          y={4}
          width={barMaxW}
          height={22}
          rx={3}
          fill={palette.softFill}
          opacity={0.45}
        />
        <rect
          x={labelW}
          y={4}
          width={width}
          height={22}
          rx={3}
          fill={isProj ? `url(#${hatchId(item.tone)})` : color}
          stroke={isProj || isHovered ? color : "none"}
          strokeWidth={isProj ? 1.5 : 1.2}
          strokeDasharray={isProj ? "4 2" : undefined}
        />
        <text
          x={labelW + width + 8}
          y={19}
          fill={palette.ink}
          fontSize="12.5"
          fontWeight={700}
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {item.displayValue}
        </text>
      </g>
    );
  };

  return (
    <div className="pv-block" data-visual-kind={block.kind}>
      <div className="pv-header">
        <div>
          <h4 className="pv-title">{block.title}</h4>
          <p className="pv-subtitle">{block.subtitle}</p>
        </div>
        {block.calloutBadge && (
          <span className="pv-callout-pill">{block.calloutBadge}</span>
        )}
      </div>
      <div className="pv-legend-row">
        <span className="pv-legend-item">
          <i className="pv-swatch" style={{ background: palette.primary }} />
          Measured
        </span>
        {hasProjections && (
          <span className="pv-legend-item">
            <i className="pv-swatch pv-swatch-hatched" />
            Projection
          </span>
        )}
        {hasClientItems && (
          <span className="pv-legend-item">
            <i className="pv-swatch" style={{ background: palette.contrast }} />
            Includes client data
          </span>
        )}
        <span className="pv-unit-tag">Unit: {block.unit}</span>
      </div>
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="pv-svg"
        role="img"
        aria-label={block.title}
      >
        <defs>
          {(["primary", "contrast", "neutral"] as const).map((tone) => (
            <pattern
              key={tone}
              id={hatchId(tone)}
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="7" height="7" fill={palette.surface} />
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="7"
                stroke={toneColor(palette, tone)}
                strokeWidth="3.2"
              />
            </pattern>
          ))}
        </defs>
        {measuredItems.length > 0 && (
          <>
            <text
              x={labelW}
              y={15}
              fontSize="11"
              fill={palette.muted}
              fontWeight={600}
            >
              Observed measurements
            </text>
            {measuredItems.map((item, idx) =>
              renderRow(item, measuredStartY + idx * rowH),
            )}
          </>
        )}
        {hasBothGroups && (
          <line
            x1={12}
            y1={splitY}
            x2={svgW - 12}
            y2={splitY}
            stroke={palette.rule}
            strokeDasharray="4 4"
          />
        )}
        {plannedItems.length > 0 && (
          <>
            <text
              x={labelW}
              y={plannedHeaderY}
              fontSize="11"
              fill={palette.caution}
              fontWeight={600}
            >
              Planned / projected
            </text>
            {plannedItems.map((item, idx) =>
              renderRow(item, plannedStartY + idx * rowH),
            )}
          </>
        )}
      </svg>
      <div className="pv-inspect-bar">
        {hovered ? (
          <span>
            <strong>{hovered.label}</strong>: {hovered.displayValue}{" "}
            {block.unit} ({hovered.period}, {hovered.figureKind}).{" "}
            {hovered.note ? `${hovered.note} ` : ""}— Source:{" "}
            {sourceLabelByUrl(sourceTitles, hovered.sourceUrl)}
          </span>
        ) : (
          <span>
            {block.footnote ??
              "Hover any bar to inspect period, classification, and source."}
          </span>
        )}
      </div>
    </div>
  );
}
