import { useEffect, useState } from "react";
import { CLIENT_SOURCE_URL, type Claim } from "../domain/evidence.js";
import type { Scene } from "../domain/storyboard.js";
import type { ResearchAnswer } from "../orchestrator/research-answer.js";
import {
  BRIEFING_PALETTE,
  sourceLabelByUrl,
  useScrollBeatObserver,
} from "./svg-palette.js";
import { VisualBlockView } from "./svg-tension.js";

function StorySceneChapter({
  scene,
  index,
  claimsById,
  sourceTitles,
}: {
  scene: Scene;
  index: number;
  claimsById: ReadonlyMap<string, Claim>;
  sourceTitles: ReadonlyMap<string, string>;
}) {
  const defaultBeatId = scene.beats[0]?.id ?? "";
  const [activeBeatId, setActiveBeatId] = useScrollBeatObserver(
    scene.beats.map((b) => b.id),
    defaultBeatId,
  );
  const [expandedBeatId, setExpandedBeatId] = useState<string | null>(null);
  const activeBeat =
    scene.beats.find((b) => b.id === activeBeatId) ?? scene.beats[0];

  return (
    <section
      id={`scene-${scene.id}`}
      data-scene-id={scene.id}
      className="vc-chapter"
      aria-labelledby={`scene-h-${scene.id}`}
    >
      <div className="vc-chapter-rule">
        <span>
          {index + 1}. {scene.dimension}
        </span>
      </div>
      <div className="vc-scrolly-grid">
        <div className="vc-narrative-col">
          <h2 id={`scene-h-${scene.id}`} className="vc-chapter-title">
            {scene.title}
          </h2>
          <p className="vc-chapter-summary">{scene.summary}</p>
          {scene.beats.map((beat) => {
            const isActive = beat.id === activeBeat?.id;
            const isExpanded = expandedBeatId === beat.id;
            const beatClaims = beat.claimIds
              .map((id) => claimsById.get(id))
              .filter((c): c is Claim => Boolean(c));
            const sourceNames = Array.from(
              new Set(
                beatClaims.flatMap((c) =>
                  c.supportingSourceUrls.map((url) =>
                    sourceLabelByUrl(sourceTitles, url),
                  ),
                ),
              ),
            );
            const labelNames =
              sourceNames.length > 0
                ? sourceNames.join(", ")
                : "Verified evidence";

            return (
              <article
                key={beat.id}
                data-beat-id={beat.id}
                className={isActive ? "vc-beat is-active" : "vc-beat"}
                onClick={() => setActiveBeatId(beat.id)}
              >
                <p className="vc-beat-lead">{beat.lead}</p>
                <p className="vc-beat-body">{beat.body}</p>
                <div className="vc-beat-source-row">
                  <button
                    type="button"
                    className="vc-quote-toggle"
                    aria-expanded={isExpanded}
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpandedBeatId(isExpanded ? null : beat.id);
                    }}
                  >
                    Source: {labelNames} —{" "}
                    {isExpanded ? "Hide evidence" : "Inspect quote"}
                  </button>
                </div>
                {isExpanded && beatClaims.length > 0 && (
                  <div className="vc-inline-quotes">
                    {beatClaims.map((claim) =>
                      claim.citations.map((cit, idx) => (
                        <div
                          key={`${claim.id}-${idx}`}
                          className="vc-quote-item"
                        >
                          <blockquote>“{cit.quote}”</blockquote>
                          {cit.sourceUrl === CLIENT_SOURCE_URL ? (
                            <span className="vc-quote-meta">
                              Client evidence · unverified externally
                            </span>
                          ) : (
                            <a
                              href={cit.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {sourceLabelByUrl(sourceTitles, cit.sourceUrl)}
                            </a>
                          )}
                        </div>
                      )),
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
        <div className="vc-visual-col">
          <div className="vc-sticky-plate">
            {scene.visual ? (
              <VisualBlockView
                block={scene.visual}
                activeFocusIds={activeBeat?.focusIds ?? []}
                sourceTitles={sourceTitles}
                palette={BRIEFING_PALETTE}
              />
            ) : (
              <p className="vc-degraded-note">
                Visual omitted during verification; narrative findings remain
                grounded in the sources below.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function StoryPage({ result }: { result: ResearchAnswer }) {
  const evidence = result.evidence;
  const storyboard = result.storyboard;
  const scenes = storyboard?.scenes ?? [];
  const sources = result.documents;
  const sourceTitles = new Map(sources.map((s) => [s.url, s.title]));
  const claimsById = new Map(evidence.claims.map((c) => [c.id, c]));
  const [activeSceneId, setActiveSceneId] = useState(scenes[0]?.id ?? "");

  useEffect(() => {
    if (
      scenes.length === 0 ||
      typeof window === "undefined" ||
      !("IntersectionObserver" in window)
    ) {
      return;
    }
    const elements = scenes
      .map((sc) => document.querySelector(`[data-scene-id="${sc.id}"]`))
      .filter((el): el is Element => el !== null);
    if (!elements.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) {
          const sid = hit.target.getAttribute("data-scene-id");
          if (sid) setActiveSceneId(sid);
        }
      },
      { rootMargin: "-20% 0px -65% 0px", threshold: 0.05 },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [scenes.map((s) => s.id).join("|")]);

  const hasClientEvaluation =
    evidence.clientEvidenceEvaluation.confirmedPoints.length > 0 ||
    evidence.clientEvidenceEvaluation.contextualizedPoints.length > 0;

  return (
    <div className="vc-root">
      <header className="vc-topbar">
        <a className="vc-brand" href="/">
          GoodQuestion
        </a>
        <span className="vc-top-note">
          {sources.length} {sources.length === 1 ? "source" : "sources"}{" "}
          verified
        </span>
      </header>

      <section className="vc-brief" aria-label="Executive Brief">
        <p className="vc-question">{result.plan.coreQuestion}</p>
        <h1 className="vc-headline">
          {storyboard?.brief.headline ?? evidence.title}
        </h1>
        {storyboard?.brief.dek && (
          <p className="vc-dek">{storyboard.brief.dek}</p>
        )}
        <div className="vc-brief-grid">
          <p className="vc-exec-summary">
            {storyboard?.brief.executiveSummary ??
              evidence.answer.map((a) => a.text).join(" ")}
          </p>
          <div className="vc-verdict-box">
            <strong>
              {storyboard?.brief.premiseVerdict.statusLabel ??
                `Premise ${evidence.coverageSummary.premiseVerdict}`}
            </strong>
            <p>
              {storyboard?.brief.premiseVerdict.adjustedLens ??
                evidence.coverageSummary.verdictRationale}
            </p>
          </div>
        </div>
        {storyboard && storyboard.brief.dimensionStrip.length > 0 && (
          <div
            className="vc-dim-strip"
            role="navigation"
            aria-label="Dimension overview"
          >
            {storyboard.brief.dimensionStrip.map((item) => (
              <a
                key={`${item.sceneId}-${item.dimension}`}
                href={`#scene-${item.sceneId}`}
                className={`vc-dim-cell tone-${item.tone}`}
              >
                <span className="vc-dim-name">{item.dimension}</span>
                <strong className="vc-dim-badge">{item.badgeLabel}</strong>
                <span className="vc-dim-summary">{item.summary}</span>
              </a>
            ))}
          </div>
        )}
      </section>

      {scenes.length > 0 && (
        <nav className="vc-sticky-progress" aria-label="Chapter progress">
          <div className="vc-progress-inner">
            {scenes.map((sc, idx) => (
              <a
                key={sc.id}
                href={`#scene-${sc.id}`}
                className={
                  activeSceneId === sc.id
                    ? "vc-progress-item is-active"
                    : "vc-progress-item"
                }
              >
                <span>{idx + 1}</span>
                {sc.dimension}
              </a>
            ))}
          </div>
        </nav>
      )}

      <main className="vc-main">
        {scenes.length > 0 ? (
          scenes.map((scene, idx) => (
            <StorySceneChapter
              key={scene.id}
              scene={scene}
              index={idx}
              claimsById={claimsById}
              sourceTitles={sourceTitles}
            />
          ))
        ) : (
          <section className="vc-chapter" aria-label="Research Answer">
            {evidence.answer.map((p, idx) => (
              <p key={idx} className="vc-beat-body">
                {p.text}
              </p>
            ))}
          </section>
        )}
      </main>

      {hasClientEvaluation && (
        <section
          className="vc-client-callout"
          aria-label="Client Evidence Comparison"
        >
          <h2>Client Evidence Comparison</h2>
          <div className="vc-client-grid">
            {evidence.clientEvidenceEvaluation.confirmedPoints.length > 0 && (
              <div>
                <h3>Confirmed points</h3>
                <ul>
                  {evidence.clientEvidenceEvaluation.confirmedPoints.map(
                    (pt, i) => (
                      <li key={i}>{pt}</li>
                    ),
                  )}
                </ul>
              </div>
            )}
            {evidence.clientEvidenceEvaluation.contextualizedPoints.length >
              0 && (
              <div>
                <h3>Contextualized points</h3>
                <ul>
                  {evidence.clientEvidenceEvaluation.contextualizedPoints.map(
                    (pt, i) => (
                      <li key={i}>{pt}</li>
                    ),
                  )}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="vc-biblio" aria-label="Sources and unresolved gaps">
        <div className="vc-biblio-col">
          <h2>{`Sources consulted (${sources.length})`}</h2>
          <ol className="vc-source-ol">
            {sources.map((src) => (
              <li key={src.url}>
                <a href={src.url} target="_blank" rel="noopener noreferrer">
                  {src.title}
                </a>
                {src.publishedDate ? <span> — {src.publishedDate}</span> : null}
              </li>
            ))}
          </ol>
        </div>
        <div className="vc-biblio-col">
          <h2>{`Unresolved gaps (${evidence.unresolvedGaps.length})`}</h2>
          {evidence.unresolvedGaps.length > 0 ? (
            <ul className="vc-gap-ul">
              {evidence.unresolvedGaps.map((gap, i) => (
                <li key={i}>{gap}</li>
              ))}
            </ul>
          ) : (
            <p className="vc-empty-gaps">
              No additional gaps were flagged across the consulted sources.
            </p>
          )}
        </div>
      </section>

      <footer className="vc-footer">
        <a className="vc-link-btn" href="/">
          New investigation
        </a>
      </footer>
    </div>
  );
}
