import { useState } from "react";
import { CLIENT_SOURCE_URL } from "../domain/evidence.js";
import type { WaffleShareBlock } from "../domain/storyboard.js";
import { sourceLabelByUrl } from "./source-attribution.js";
import { toneColor, type VisualPalette } from "./svg-palette.js";

export function WaffleShareSvg({
  block,
  activeFocusIds,
  sourceTitles,
  palette,
}: {
  block: WaffleShareBlock;
  activeFocusIds: string[];
  sourceTitles: ReadonlyMap<string, string>;
  palette: VisualPalette;
}) {
  const [manualViewId, setManualViewId] = useState<string | null>(null);
  const beatView = block.views.find((v) => activeFocusIds.includes(v.id));
  const activeView =
    block.views.find((v) => v.id === manualViewId) ??
    beatView ??
    block.views[0];
  if (!activeView) return null;

  const activeIndex = Math.max(
    0,
    block.views.findIndex((v) => v.id === activeView.id),
  );
  const primaryColor =
    activeIndex % 2 === 1 ? palette.contrast : palette.primary;
  const secondaryCount = activeView.secondaryCount ?? 0;
  const isClientSource = activeView.sourceUrl === CLIENT_SOURCE_URL;

  return (
    <div className="pv-block" data-visual-kind={block.kind}>
      <div className="pv-header">
        <div>
          <h4 className="pv-title">{block.title}</h4>
          <p className="pv-subtitle">{block.subtitle}</p>
        </div>
        {block.views.length > 1 && (
          <div className="pv-tab-pills" role="tablist" aria-label={block.title}>
            {block.views.map((view) => {
              const active = view.id === activeView.id;
              return (
                <button
                  key={view.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={active ? "pv-pill is-active" : "pv-pill"}
                  onClick={() =>
                    setManualViewId(manualViewId === view.id ? null : view.id)
                  }
                >
                  {view.title}
                </button>
              );
            })}
          </div>
        )}
      </div>
      <div className="pv-waffle-layout">
        <svg
          viewBox="0 0 244 244"
          className="pv-waffle-svg"
          role="img"
          aria-label={activeView.subtitle}
        >
          {Array.from({ length: 100 }, (_, idx) => {
            const col = idx % 10;
            const row = Math.floor(idx / 10);
            const x = 6 + col * 23.4;
            const y = 6 + row * 23.4;
            const isPrimary = idx < activeView.primaryCount;
            const isSecondary =
              !isPrimary && idx < activeView.primaryCount + secondaryCount;
            return (
              <rect
                key={idx}
                x={x}
                y={y}
                width={19}
                height={19}
                rx={3.5}
                fill={
                  isPrimary
                    ? primaryColor
                    : isSecondary
                      ? palette.surface
                      : palette.softFill
                }
                stroke={
                  isSecondary
                    ? palette.caution
                    : isPrimary
                      ? primaryColor
                      : "none"
                }
                strokeWidth={isSecondary ? 2 : 0}
                strokeDasharray={isSecondary ? "3 2" : undefined}
                style={{ transition: "fill 260ms ease, stroke 260ms ease" }}
              />
            );
          })}
        </svg>
        <div className="pv-waffle-meta">
          <p className="pv-big-stat" style={{ color: primaryColor }}>
            {activeView.calloutStat}
          </p>
          <p className="pv-waffle-sub">{activeView.subtitle}</p>
          <p className="pv-waffle-note">{activeView.calloutNote}</p>
          <ul className="pv-waffle-legend">
            <li>
              <i className="pv-swatch" style={{ background: primaryColor }} />
              {activeView.primaryLabel}
            </li>
            {activeView.secondaryLabel && (
              <li>
                <i
                  className="pv-swatch pv-swatch-dashed"
                  style={{ borderColor: palette.caution }}
                />
                {activeView.secondaryLabel}
              </li>
            )}
            <li>
              <i
                className="pv-swatch"
                style={{ background: palette.softFill }}
              />
              {activeView.remainderLabel}
            </li>
          </ul>
          {isClientSource ? (
            <span className="pv-source-meta">Source: Client evidence</span>
          ) : (
            <a
              href={activeView.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pv-source-trigger"
            >
              Source: {sourceLabelByUrl(sourceTitles, activeView.sourceUrl)}
            </a>
          )}
        </div>
      </div>
      {block.contextMetrics && block.contextMetrics.length > 0 && (
        <div className="pv-context-strip">
          {block.contextMetrics.map((m) => (
            <div
              key={m.label}
              className="pv-context-item"
              title={`Source: ${sourceLabelByUrl(sourceTitles, m.sourceUrl)}`}
            >
              <span>{m.label}</span>
              <strong
                style={{
                  color: toneColor(palette, m.tone),
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {m.value}
              </strong>
            </div>
          ))}
        </div>
      )}
      <div className="pv-inspect-bar">
        <span>
          {block.footnote ??
            "Each cell represents 1 percentage point out of 100."}
        </span>
      </div>
    </div>
  );
}
