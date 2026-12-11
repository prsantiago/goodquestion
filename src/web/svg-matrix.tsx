import { useState } from "react";
import { CLIENT_SOURCE_URL } from "../domain/evidence.js";
import type {
  ComparativeMatrixBlock,
  MatrixStatus,
} from "../domain/storyboard.js";
import { sourceLabelByUrl } from "./source-attribution.js";
import type { VisualPalette } from "./svg-palette.js";

function StatusGlyph({
  status,
  color,
}: {
  status: MatrixStatus;
  color: string;
}) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      {status === "advantage" && <circle cx="7" cy="7" r="5" fill={color} />}
      {status === "tradeoff" && (
        <polygon
          points="7,1.5 12.5,7 7,12.5 1.5,7"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
        />
      )}
      {status === "neutral" && (
        <circle
          cx="7"
          cy="7"
          r="4.5"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
        />
      )}
    </svg>
  );
}

export function ComparativeMatrixSvg({
  block,
  activeFocusIds,
  sourceTitles,
  palette,
}: {
  block: ComparativeMatrixBlock;
  activeFocusIds: string[];
  sourceTitles: ReadonlyMap<string, string>;
  palette: VisualPalette;
}) {
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);
  const hoveredRow = block.rows.find((row) => row.id === hoveredRowId);

  return (
    <div className="pv-block" data-visual-kind={block.kind}>
      <div className="pv-header">
        <div>
          <h4 className="pv-title">{block.title}</h4>
          <p className="pv-subtitle">{block.subtitle}</p>
        </div>
      </div>

      <div className="pv-legend-row" aria-label="Status legend">
        <span className="pv-legend-item">
          <StatusGlyph status="advantage" color={palette.ink} />
          Advantage
        </span>
        <span className="pv-legend-item">
          <StatusGlyph status="tradeoff" color={palette.ink} />
          Tradeoff
        </span>
        <span className="pv-legend-item">
          <StatusGlyph status="neutral" color={palette.ink} />
          Neutral
        </span>
      </div>

      <div className="pv-matrix" role="table" aria-label={block.title}>
        <div className="pv-matrix-head" role="row">
          <span role="columnheader">Criterion</span>
          <span role="columnheader" style={{ color: palette.primary }}>
            {block.leftColumn}
          </span>
          <span role="columnheader" style={{ color: palette.contrast }}>
            {block.rightColumn}
          </span>
        </div>
        {block.rows.map((row) => {
          const isFocused =
            hoveredRowId !== null
              ? hoveredRowId === row.id
              : activeFocusIds.length === 0 || activeFocusIds.includes(row.id);
          const isClient = row.sourceUrl === CLIENT_SOURCE_URL;
          const srcLabel = sourceLabelByUrl(sourceTitles, row.sourceUrl);
          return (
            <div
              key={row.id}
              data-row-id={row.id}
              role="row"
              className={
                isFocused ? "pv-matrix-row is-focused" : "pv-matrix-row is-dim"
              }
              onMouseEnter={() => setHoveredRowId(row.id)}
              onMouseLeave={() => setHoveredRowId(null)}
              onClick={() =>
                setHoveredRowId(hoveredRowId === row.id ? null : row.id)
              }
            >
              <div className="pv-matrix-crit" role="cell">
                <strong>{row.criterion}</strong>
                {isClient ? (
                  <span className="pv-matrix-src">Client evidence</span>
                ) : (
                  <a
                    href={row.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pv-matrix-src"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {srcLabel}
                  </a>
                )}
              </div>
              <div className="pv-matrix-cell" role="cell">
                <span
                  className="pv-matrix-col-label"
                  style={{ color: palette.primary }}
                >
                  {block.leftColumn}
                </span>
                <div className="pv-matrix-tag">
                  <StatusGlyph
                    status={row.left.status}
                    color={palette.primary}
                  />
                  <span>{row.left.tag}</span>
                </div>
                <p>{row.left.detail}</p>
              </div>
              <div className="pv-matrix-cell" role="cell">
                <span
                  className="pv-matrix-col-label"
                  style={{ color: palette.contrast }}
                >
                  {block.rightColumn}
                </span>
                <div className="pv-matrix-tag">
                  <StatusGlyph
                    status={row.right.status}
                    color={palette.contrast}
                  />
                  <span>{row.right.tag}</span>
                </div>
                <p>{row.right.detail}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pv-inspect-bar">
        {hoveredRow ? (
          <span>
            <strong>{hoveredRow.criterion}</strong> — Source:{" "}
            {sourceLabelByUrl(sourceTitles, hoveredRow.sourceUrl)}
          </span>
        ) : (
          <span>
            {block.footnote ??
              "Hover or select any row to inspect source provenance."}
          </span>
        )}
      </div>
    </div>
  );
}
