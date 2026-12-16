import { useState } from "react";
import type { GapBridgeBlock } from "../domain/storyboard.js";
import {
  estimateTextWidth,
  placeSpanCallout,
  resolveHorizontalLabels,
  truncateSvgLabel,
} from "./svg-layout.js";
import { sourceLabelByUrl } from "./source-attribution.js";
import type { VisualPalette } from "./svg-palette.js";

function buildDomainTicks(domainMax: number): number[] {
  if (!(domainMax > 0) || !Number.isFinite(domainMax)) return [0];
  const roughStep = domainMax / 5;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;
  const niceFactor =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : 5;
  const step = niceFactor * magnitude;
  const ticks: number[] = [];
  for (let v = 0; v <= domainMax + step * 1e-6 && ticks.length < 7; v += step) {
    ticks.push(Math.round(v * 1000) / 1000);
  }
  return ticks;
}

function formatTickValue(value: number): string {
  if (Number.isInteger(value)) return value.toLocaleString("en-US");
  return value.toLocaleString("en-US", { maximumFractionDigits: 1 });
}

export function GapBridgeSvg({
  block,
  activeFocusIds,
  sourceTitles,
  palette,
}: {
  block: GapBridgeBlock;
  activeFocusIds: string[];
  sourceTitles: ReadonlyMap<string, string>;
  palette: VisualPalette;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const hovered = block.pairs.find((p) => p.id === hoveredId);
  const padL = 24;
  const padR = 24;
  const svgW = 580;
  const trackW = svgW - padL - padR;
  const safeMax = Math.max(block.domainMax, 1);
  const ticks = buildDomainTicks(safeMax);
  const scaleX = (val: number) =>
    padL + Math.min(1, Math.max(0, val / safeMax)) * trackW;

  const rowH = 98;
  const topOffset = 34;
  const svgH = topOffset + block.pairs.length * rowH + 30;

  const leftLabels = new Set(block.pairs.map((p) => p.leftLabel));
  const rightLabels = new Set(block.pairs.map((p) => p.rightLabel));
  const leftLegend =
    leftLabels.size === 1 ? block.pairs[0].leftLabel : "Left benchmark";
  const rightLegend =
    rightLabels.size === 1 ? block.pairs[0].rightLabel : "Right comparison";
  const hasPledged = block.pairs.some(
    (p) => p.category === "pledged" || p.figureKind === "projection",
  );

  return (
    <div className="pv-block" data-visual-kind={block.kind}>
      <div className="pv-header">
        <div>
          <h4 className="pv-title">{block.title}</h4>
          <p className="pv-subtitle">{block.subtitle}</p>
        </div>
        <span className="pv-unit-tag">{`Scale: ${block.unit}`}</span>
      </div>
      <div className="pv-legend-row">
        <span className="pv-legend-item">
          <i
            className="pv-dot-swatch"
            style={{ background: palette.primary }}
          />
          {leftLegend}
        </span>
        <span className="pv-legend-item">
          <i
            className="pv-dot-swatch"
            style={{ background: palette.contrast }}
          />
          {rightLegend}
        </span>
        {hasPledged && (
          <span className="pv-legend-item">
            <i
              className="pv-dot-swatch pv-dot-hollow"
              style={{ borderColor: palette.caution }}
            />
            Pledged / projected
          </span>
        )}
      </div>
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="pv-svg"
        role="img"
        aria-label={block.title}
      >
        {ticks.map((t) => {
          const x = scaleX(t);
          return (
            <g key={t}>
              <line
                x1={x}
                y1={topOffset - 8}
                x2={x}
                y2={svgH - 26}
                stroke={palette.rule}
                strokeWidth={t === 0 ? 1.2 : 0.8}
              />
              <text
                x={x}
                y={svgH - 8}
                textAnchor="middle"
                fontSize="11"
                fill={palette.muted}
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {formatTickValue(t)}
              </text>
            </g>
          );
        })}
        {block.pairs.map((pair, idx) => {
          const y = topOffset + idx * rowH + 38;
          const xL = scaleX(pair.leftValue);
          const xR = scaleX(pair.rightValue);
          const isPledge =
            pair.category === "pledged" || pair.figureKind === "projection";
          const radius = isPledge ? 7.5 : 6.5;
          const isFocused =
            activeFocusIds.length === 0 || activeFocusIds.includes(pair.id);
          const isHovered = hoveredId === pair.id;

          const pillW = estimateTextWidth(pair.deltaLabel, 10.5, true) + 18;
          const callout = placeSpanCallout({
            xLeft: Math.min(xL, xR),
            xRight: Math.max(xL, xR),
            radius,
            pillWidth: pillW,
            minX: padL,
            maxX: svgW - padR,
            padding: 10,
          });

          const leftText = `${pair.leftLabel}: ${pair.leftDisplay}`;
          const rightText = `${pair.rightLabel}: ${pair.rightDisplay}`;
          const placements = resolveHorizontalLabels(
            [
              {
                id: "left",
                anchorX: xL,
                width: estimateTextWidth(leftText, 11, true),
              },
              {
                id: "right",
                anchorX: xR,
                width: estimateTextWidth(rightText, 11, true),
              },
            ],
            padL,
            svgW - padR,
            16,
          );
          const leftPos = placements.find((p) => p.id === "left")!;
          const rightPos = placements.find((p) => p.id === "right")!;
          const labelY = y + 32;

          return (
            <g
              key={pair.id}
              style={{
                opacity: isHovered ? 1 : isFocused ? 1 : 0.3,
                transition: "opacity 220ms ease",
                cursor: "pointer",
              }}
              onMouseEnter={() => setHoveredId(pair.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              <text
                x={padL}
                y={y - 20}
                fontSize="12.5"
                fontWeight={600}
                fill={palette.ink}
              >
                {truncateSvgLabel(pair.label, trackW, 12.5, true)}
              </text>
              <line
                x1={xL}
                y1={y}
                x2={xR}
                y2={y}
                stroke={isPledge ? palette.caution : palette.ink}
                strokeWidth={isHovered ? 3 : 2.2}
                strokeDasharray={isPledge ? "5 4" : undefined}
              />
              {callout.mode === "after" && (
                <line
                  x1={Math.max(xL, xR) + radius + 2}
                  y1={y}
                  x2={callout.x}
                  y2={y}
                  stroke={palette.rule}
                  strokeWidth={1.2}
                />
              )}
              {callout.mode === "before" && (
                <line
                  x1={callout.x + callout.width}
                  y1={y}
                  x2={Math.min(xL, xR) - radius - 2}
                  y2={y}
                  stroke={palette.rule}
                  strokeWidth={1.2}
                />
              )}
              <rect
                x={callout.x}
                y={y - 10}
                width={callout.width}
                height={20}
                rx={10}
                fill={palette.surface}
                stroke={isPledge ? palette.caution : palette.rule}
              />
              <text
                x={callout.x + callout.width / 2}
                y={y + 3.5}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight={700}
                fill={isPledge ? palette.caution : palette.ink}
              >
                {pair.deltaLabel}
              </text>
              <circle
                cx={xL}
                cy={y}
                r={radius}
                fill={isPledge ? palette.surface : palette.primary}
                stroke={palette.primary}
                strokeWidth={isPledge ? 2.8 : 2}
              />
              <circle
                cx={xR}
                cy={y}
                r={radius}
                fill={isPledge ? palette.surface : palette.contrast}
                stroke={palette.contrast}
                strokeWidth={isPledge ? 2.8 : 2}
              />
              {leftPos.nudged && (
                <path
                  d={`M${xL},${y + radius + 2} L${xL},${y + 15} L${leftPos.centerX},${labelY - 12}`}
                  fill="none"
                  stroke={palette.primary}
                  strokeWidth={1}
                  opacity={0.45}
                />
              )}
              {rightPos.nudged && (
                <path
                  d={`M${xR},${y + radius + 2} L${xR},${y + 15} L${rightPos.centerX},${labelY - 12}`}
                  fill="none"
                  stroke={palette.contrast}
                  strokeWidth={1}
                  opacity={0.45}
                />
              )}
              <text
                x={leftPos.leftX}
                y={labelY}
                textAnchor="start"
                fontSize="11"
                fill={palette.primary}
                fontWeight={600}
              >
                {leftText}
              </text>
              <text
                x={rightPos.leftX}
                y={labelY}
                textAnchor="start"
                fontSize="11"
                fill={palette.contrast}
                fontWeight={700}
              >
                {rightText}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="pv-inspect-bar">
        {hovered ? (
          <span>
            <strong>{hovered.label}</strong> ({hovered.deltaLabel},{" "}
            {hovered.figureKind}): {hovered.note ? `${hovered.note} ` : ""}—
            Source: {sourceLabelByUrl(sourceTitles, hovered.sourceUrl)}
          </span>
        ) : (
          <span>
            {block.footnote ??
              "Hover any span to inspect classification and source."}
          </span>
        )}
      </div>
    </div>
  );
}
