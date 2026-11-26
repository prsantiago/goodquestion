import type { ReactNode } from "react";
import { CLIENT_SOURCE_URL } from "../domain/evidence.js";
import type { VisualBlock } from "../domain/storyboard.js";

function FigureKindBadge({ kind }: { kind: "measurement" | "projection" }) {
  return (
    <span
      className={
        kind === "projection" ? "badge badge-projection" : "badge badge-measure"
      }
    >
      {kind === "projection" ? "Proyección" : "Medición"}
    </span>
  );
}

function SourceLink({
  sourceUrl,
  sourceTitle,
  sourceTitles,
}: {
  sourceUrl: string;
  sourceTitle?: string;
  sourceTitles?: ReadonlyMap<string, string>;
}) {
  if (sourceUrl === CLIENT_SOURCE_URL) {
    return (
      <span className="badge badge-client">
        Evidencia del cliente · sin verificación externa
      </span>
    );
  }
  const label = sourceTitle ?? sourceTitles?.get(sourceUrl) ?? sourceUrl;
  return (
    <a
      className="source-link"
      href={sourceUrl}
      target="_blank"
      rel="noopener noreferrer"
    >
      {label} ↗
    </a>
  );
}

function ProportionRow({
  label,
  displayValue,
  value,
  maxVal,
  fillClass,
  meta,
}: {
  label: string;
  displayValue: string;
  value: number;
  maxVal: number;
  fillClass: string;
  meta: ReactNode;
}) {
  const widthPct = Math.max(4, Math.round((Math.abs(value) / maxVal) * 100));
  return (
    <>
      <div className="bar-row-top">
        <strong>{label}</strong>
        <span>{displayValue}</span>
      </div>
      <div className="bar-track" aria-hidden="true">
        <div className={fillClass} style={{ width: `${widthPct}%` }} />
      </div>
      <p className="metric-meta">{meta}</p>
    </>
  );
}

export function MetricGridBlock({
  block,
  sourceTitles,
}: {
  block: Extract<VisualBlock, { kind: "metric_grid" }>;
  sourceTitles?: ReadonlyMap<string, string>;
}) {
  return (
    <div className="visual-block" data-block-kind="metric_grid">
      <h4 className="visual-title">{block.title}</h4>
      <div className="metric-grid">
        {block.metrics.map((m, idx) => (
          <article key={idx} className="metric-card">
            <p className="metric-label">{m.label}</p>
            <p className="metric-value">
              {m.value} <span className="metric-unit">{m.unit}</span>
            </p>
            <p className="metric-meta">
              <span>{m.period}</span> · <FigureKindBadge kind={m.figureKind} />
              {m.isSingleSource && (
                <>
                  {" "}
                  · <span className="badge badge-single">Fuente única</span>
                </>
              )}
            </p>
            <p className="metric-source">
              <SourceLink
                sourceUrl={m.sourceUrl}
                sourceTitle={m.sourceTitle}
                sourceTitles={sourceTitles}
              />
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

export function BarComparisonBlock({
  block,
  sourceTitles,
}: {
  block: Extract<VisualBlock, { kind: "bar_comparison" }>;
  sourceTitles?: ReadonlyMap<string, string>;
}) {
  const maxVal = Math.max(...block.items.map((i) => Math.abs(i.value)), 1);
  return (
    <div className="visual-block" data-block-kind="bar_comparison">
      <div className="visual-header">
        <h4 className="visual-title">{block.title}</h4>
        <span className="visual-unit">Unidad: {block.unit}</span>
      </div>
      <ul className="bar-list">
        {block.items.map((item, idx) => (
          <li key={idx} className="bar-row">
            <ProportionRow
              label={item.label}
              displayValue={item.displayValue}
              value={item.value}
              maxVal={maxVal}
              fillClass={
                item.provenance === "client"
                  ? "bar-fill bar-fill-client"
                  : "bar-fill"
              }
              meta={
                <>
                  <FigureKindBadge kind={item.figureKind} /> ·{" "}
                  <span
                    className={
                      item.provenance === "client"
                        ? "badge badge-client"
                        : "badge"
                    }
                  >
                    {item.provenance === "client"
                      ? "Evidencia del cliente"
                      : "Fuente externa"}
                  </span>{" "}
                  ·{" "}
                  <SourceLink
                    sourceUrl={item.sourceUrl}
                    sourceTitles={sourceTitles}
                  />
                </>
              }
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TimelineEvolutionBlock({
  block,
  sourceTitles,
}: {
  block: Extract<VisualBlock, { kind: "timeline_evolution" }>;
  sourceTitles?: ReadonlyMap<string, string>;
}) {
  const maxVal = Math.max(...block.points.map((p) => Math.abs(p.value)), 1);
  return (
    <div className="visual-block" data-block-kind="timeline_evolution">
      <div className="visual-header">
        <h4 className="visual-title">{block.title}</h4>
        <span className="visual-unit">Unidad: {block.unit}</span>
      </div>
      <ol className="timeline-list">
        {block.points.map((pt, idx) => (
          <li key={idx} className="timeline-point">
            <ProportionRow
              label={pt.period}
              displayValue={pt.displayValue}
              value={pt.value}
              maxVal={maxVal}
              fillClass={
                pt.figureKind === "projection"
                  ? "bar-fill bar-fill-projection"
                  : "bar-fill"
              }
              meta={
                <>
                  <FigureKindBadge kind={pt.figureKind} /> ·{" "}
                  <SourceLink
                    sourceUrl={pt.sourceUrl}
                    sourceTitles={sourceTitles}
                  />
                </>
              }
            />
          </li>
        ))}
      </ol>
    </div>
  );
}

export function DisagreementSplitBlock({
  block,
  sourceTitles,
}: {
  block: Extract<VisualBlock, { kind: "disagreement_split" }>;
  sourceTitles?: ReadonlyMap<string, string>;
}) {
  const positions = [block.positionA, block.positionB];
  return (
    <div className="visual-block" data-block-kind="disagreement_split">
      <div className="visual-header">
        <h4 className="visual-title">{block.title}</h4>
        <span className="visual-unit">{block.topic}</span>
      </div>
      <div className="disagreement-grid">
        {positions.map((pos, idx) => (
          <article key={idx} className="disagreement-card">
            <p className="eyebrow">Postura {idx === 0 ? "A" : "B"}</p>
            <h5>{pos.stance}</h5>
            <p>{pos.summary}</p>
            {pos.figureSummary && (
              <p className="metric-value-sm">{pos.figureSummary}</p>
            )}
            <p className="metric-source">
              <SourceLink
                sourceUrl={pos.sourceUrl}
                sourceTitle={pos.sourceTitle}
                sourceTitles={sourceTitles}
              />
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

export function VisualBlockView({
  block,
  sourceTitles,
}: {
  block: VisualBlock;
  sourceTitles?: ReadonlyMap<string, string>;
}) {
  switch (block.kind) {
    case "metric_grid":
      return <MetricGridBlock block={block} sourceTitles={sourceTitles} />;
    case "bar_comparison":
      return <BarComparisonBlock block={block} sourceTitles={sourceTitles} />;
    case "timeline_evolution":
      return (
        <TimelineEvolutionBlock block={block} sourceTitles={sourceTitles} />
      );
    case "disagreement_split":
      return (
        <DisagreementSplitBlock block={block} sourceTitles={sourceTitles} />
      );
  }
}
