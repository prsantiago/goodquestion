import { useState } from "react";
import type { TensionSplitBlock } from "../domain/storyboard.js";
import { SourceAttribution } from "./source-attribution.js";
import type { VisualBlockProps } from "./svg-palette.js";

export function TensionSplitSvg({
  block,
  activeFocusIds,
  sourceTitles,
  palette,
}: VisualBlockProps<TensionSplitBlock>) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const sides = [
    { side: block.sideA, color: palette.primary, badge: "Position A" },
    { side: block.sideB, color: palette.contrast, badge: "Position B" },
  ];

  return (
    <div className="pv-block" data-visual-kind={block.kind}>
      <div className="pv-header">
        <div>
          <h4 className="pv-title">{block.title}</h4>
          <p className="pv-subtitle">{block.subtitle}</p>
        </div>
        <span className="pv-unit-tag">{block.axisLabel}</span>
      </div>
      <svg viewBox="0 0 580 34" className="pv-tension-bar" aria-hidden="true">
        <line
          x1="24"
          y1="17"
          x2="556"
          y2="17"
          stroke={palette.rule}
          strokeWidth="2"
        />
        <circle cx="24" cy="17" r="6" fill={palette.primary} />
        <circle cx="556" cy="17" r="6" fill={palette.contrast} />
        <rect
          x="240"
          y="7"
          width="100"
          height="20"
          rx="10"
          fill={palette.surface}
          stroke={palette.rule}
        />
        <text
          x="290"
          y="20.5"
          textAnchor="middle"
          fontSize="10"
          fontWeight={600}
          fill={palette.muted}
        >
          Tension axis
        </text>
      </svg>
      <div className="pv-tension-grid">
        {sides.map(({ side, color, badge }) => {
          const isFocused =
            selectedId !== null
              ? selectedId === side.id
              : activeFocusIds.length === 0 || activeFocusIds.includes(side.id);
          const showQuote =
            selectedId === side.id ||
            (activeFocusIds.length === 1 && isFocused);
          return (
            <article
              key={side.id}
              className={
                isFocused
                  ? "pv-tension-card is-focused"
                  : "pv-tension-card is-dim"
              }
              style={{ borderTopColor: color }}
              onClick={() =>
                setSelectedId(selectedId === side.id ? null : side.id)
              }
            >
              <div className="pv-tension-top">
                <span style={{ color }}>{badge}</span>
                {side.anchorFigure && <strong>{side.anchorFigure}</strong>}
              </div>
              <h5>{side.stance}</h5>
              <p className="pv-tension-tagline">{side.tagline}</p>
              <p className="pv-tension-summary">{side.summary}</p>
              {side.supportingPoints.length > 0 && (
                <ul className="pv-tension-list">
                  {side.supportingPoints.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              )}
              {showQuote && (
                <blockquote className="pv-tension-quote">
                  <span>“{side.quote}”</span>
                  <SourceAttribution
                    sourceUrl={side.sourceUrl}
                    sourceTitles={sourceTitles}
                    prefix="Source: "
                    linkClassName="pv-source-trigger"
                    metaClassName="pv-source-meta"
                    stopPropagation
                  />
                </blockquote>
              )}
            </article>
          );
        })}
      </div>
      <div className="pv-inspect-bar">
        <span>{block.synthesisNote}</span>
      </div>
    </div>
  );
}
