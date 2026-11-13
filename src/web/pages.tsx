import { useState } from "react";
import type { ResearchAnswer } from "../orchestrator/research-answer.js";
import type { ResearchMetrics } from "../server/research-jobs.js";
import { Button, Textarea, Card } from "./components.js";

const labels: Record<string, string> = {
  measurement: "Medición",
  projection: "Proyección",
  expert_consensus: "Síntesis de fuentes",
  client_data: "Datos del cliente",
  disagreement: "Desacuerdo",
};
export function LandingPage() {
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="shell">
      <header>
        <a className="brand" href="/">
          GoodQuestion<span> / investigación</span>
        </a>
      </header>
      <div className="intro">
        <p className="eyebrow">Una pregunta. Una investigación.</p>
        <h1>
          Las buenas preguntas
          <br />
          merecen evidencia.
        </h1>
        <p className="lead">
          Comparte tu pregunta y el contexto que importa. Consultaremos fuentes
          para construir una respuesta que puedas contrastar.
        </p>
      </div>
      <Card>
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setError("");
            setStage("Recibiendo el encargo…");
            const text = new FormData(event.currentTarget).get("text");
            try {
              const response = await fetch("/api/submissions", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ text }),
              });
              const data = await response.json();
              if (!response.ok)
                throw new Error(data.error ?? "No se pudo enviar el encargo.");
              while (true) {
                const statusResponse = await fetch(
                  `/api/submissions/${data.jobId}`,
                );
                if (!statusResponse.ok)
                  throw new Error("No se pudo consultar la investigación.");
                const job = await statusResponse.json();
                if (job.status === "completed") {
                  window.location.assign(`/r/${data.jobId}`);
                  return;
                }
                if (job.status === "failed") throw new Error(job.error);
                setStage(
                  (
                    {
                      planning: "Preparando el plan…",
                      researching: "Buscando y leyendo fuentes…",
                      synthesizing: "Contrastando la evidencia…",
                      verifying: "Comprobando afirmaciones y citas…",
                      storytelling: "Elaborando la narrativa y el storyboard…",
                    } as Record<string, string>
                  )[job.status] ?? "Investigación en curso…",
                );
                await new Promise((resolve) => setTimeout(resolve, 1500));
              }
            } catch (err) {
              setError(
                err instanceof Error ? err.message : "Error de conexión.",
              );
              setBusy(false);
              setStage("");
            }
          }}
        >
          <label htmlFor="brief">Tu encargo</label>
          <Textarea
            id="brief"
            name="text"
            required
            disabled={busy}
            placeholder={
              "¿Qué necesitas comprender?\n\nPuedes añadir contexto, audiencia, ámbito o datos propios."
            }
          />
          <div className="form-footer">
            <span>Pregunta, contexto y datos en un único campo.</span>
            <Button type="submit" disabled={busy}>
              {busy ? "Investigando…" : "Investigar pregunta →"}
            </Button>
          </div>
          <p role="status" aria-live="polite">
            {stage}
          </p>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </form>
      </Card>
      <footer>
        Fuentes consultadas · Citas verificables · Lagunas visibles
      </footer>
    </main>
  );
}
export function AnswerPage({
  result,
  metrics,
}: {
  result: ResearchAnswer;
  metrics?: ResearchMetrics;
}) {
  const evidence = result.evidence;
  const narrative = result.narrative;
  const sources = result.documents;
  const sectionNuances = (claimIds: string[]) => {
    const cited = claimIds
      .map((id) => evidence.claims.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
    const tags: string[] = [];
    if (
      cited.some(
        (c) =>
          c.category === "measurement" ||
          c.figures.some((f) => f.kind === "measurement"),
      )
    )
      tags.push("Medición");
    if (
      cited.some(
        (c) =>
          c.category === "projection" ||
          c.figures.some((f) => f.kind === "projection"),
      )
    )
      tags.push("Proyección");
    if (cited.some((c) => c.isSingleSource)) tags.push("Fuente única");
    if (
      cited.some(
        (c) =>
          c.category === "client_data" ||
          c.citations.some((r) => r.sourceUrl === "client:submission"),
      )
    )
      tags.push("Datos del cliente");
    if (
      cited.some(
        (c) =>
          c.category === "disagreement" ||
          evidence.disagreements.some((d) => d.claimIds.includes(c.id)),
      )
    )
      tags.push("Desacuerdo");
    return tags;
  };
  return (
    <main className="shell answer">
      <header>
        <a className="brand" href="/">
          GoodQuestion<span> / explicación narrada</span>
        </a>
      </header>
      <p className="eyebrow">{sources.length} documentos consultados</p>
      <h1>{narrative?.title ?? evidence.title}</h1>
      {narrative?.subtitle && <p className="lead">{narrative.subtitle}</p>}
      <p className="lead">{result.plan.coreQuestion}</p>
      {narrative?.thesis && (
        <Card>
          <p className="eyebrow">Tesis central</p>
          <p className="answer-paragraph">{narrative.thesis}</p>
        </Card>
      )}
      {narrative?.sections.length ? (
        <section aria-label="Narrativa">
          {narrative.sections.map((sec) => {
            const citedIds = [
              ...new Set(sec.paragraphs.flatMap((p) => p.claimIds)),
            ];
            const nuances = sectionNuances(citedIds);
            return (
              <Card key={sec.id}>
                {nuances.length > 0 && (
                  <p className="eyebrow">{nuances.join(" · ")}</p>
                )}
                <h2>{sec.heading}</h2>
                {sec.paragraphs.map((p, i) => (
                  <p className="answer-paragraph" key={i}>
                    {p.text}{" "}
                    {p.claimIds.map((id) => (
                      <a className="citation" href={`#${id}`} key={id}>
                        [{evidence.claims.findIndex((c) => c.id === id) + 1}]
                      </a>
                    ))}
                  </p>
                ))}
                <p>
                  <strong>Conclusión:</strong> {sec.takeaway}
                </p>
              </Card>
            );
          })}
        </section>
      ) : null}
      <section aria-label="Respuesta">
        {evidence.answer.map((p, i) => (
          <p className="answer-paragraph" key={i}>
            {p.text}{" "}
            {p.claimIds.map((id) => (
              <a className="citation" href={`#${id}`} key={id}>
                [{evidence.claims.findIndex((c) => c.id === id) + 1}]
              </a>
            ))}
          </p>
        ))}
      </section>
      <Card>
        <h2>Evidencia que respalda la respuesta</h2>
        {evidence.claims.map((c, i) => (
          <article id={c.id} key={c.id} className="claim">
            <p className="eyebrow">
              {i + 1} · {labels[c.category]}
              {c.sourceIndependence === "uncertain"
                ? " · Independencia no confirmada"
                : c.isSingleSource
                  ? " · Fuente única"
                  : ""}
            </p>
            <h3>{c.statement}</h3>
            {c.figures.map((f, j) => (
              <p key={j}>
                <strong>
                  {f.metricName}: {f.value} {f.unit}
                </strong>{" "}
                · {f.timeframe} · {labels[f.kind]}
              </p>
            ))}
            {c.citations.map((ref, j) => (
              <blockquote key={j}>
                <p>“{ref.quote}”</p>
                {ref.sourceUrl === "client:submission" ? (
                  <cite>Datos del cliente · sin verificación externa</cite>
                ) : (
                  <cite>
                    <a
                      href={ref.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {sources.find((s) => s.url === ref.sourceUrl)?.title ??
                        ref.sourceUrl}{" "}
                      ↗
                    </a>
                  </cite>
                )}
              </blockquote>
            ))}
          </article>
        ))}
      </Card>
      {evidence.disagreements.length > 0 && (
        <Card>
          <h2>Desacuerdos entre fuentes</h2>
          {evidence.disagreements.map((d, i) => (
            <article key={i}>
              <h3>{d.topic}</h3>
              <p>{d.explanation}</p>
              {d.claimIds.map((id) => (
                <a key={id} href={`#${id}`}>
                  Ver posición [
                  {evidence.claims.findIndex((c) => c.id === id) + 1}]{" "}
                </a>
              ))}
            </article>
          ))}
        </Card>
      )}
      <Card>
        <h2>Qué falta por saber</h2>
        {evidence.unresolvedGaps.length ? (
          <ul>
            {evidence.unresolvedGaps.map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        ) : (
          <p>
            No se declararon lagunas adicionales. La evidencia corresponde a las
            fuentes consultadas.
          </p>
        )}
      </Card>
      <details>
        <summary>Plan y fuentes consultadas</summary>
        <p>{result.plan.premiseAnalysis.statement}</p>
        <p>
          Hipótesis alternativa: {result.plan.premiseAnalysis.counterHypothesis}
        </p>
        {result.plan.dimensions.map((d) => (
          <article key={d.id}>
            <h3>{d.name}</h3>
            <p>{d.description}</p>
            <p>
              {evidence.dimensionsCovered.includes(d.id)
                ? "Cobertura respaldada y revisada"
                : "Cobertura parcial o ausente"}
            </p>
            <p>
              {
                result.grounding.coverage.find((c) => c.dimensionId === d.id)
                  ?.rationale
              }
            </p>
          </article>
        ))}
        <ul>
          {sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.title}
              </a>{" "}
              · Consultado {new Date(s.fetchedAt).toLocaleDateString("es")}
              {s.publishedDate ? ` · Publicado ${s.publishedDate}` : ""}
            </li>
          ))}
        </ul>
        {metrics && (
          <>
            <h3>Ejecución</h3>
            <p>
              {Math.round(metrics.durationMs / 1000)} segundos · Coste conocido:
              ${metrics.knownCostUsd.toFixed(4)} USD
              {metrics.costComplete ? "" : " (hay costes no reportados)"}
            </p>
            <ul>
              {metrics.models.map((m, i) => (
                <li key={i}>
                  {m.stage}: {m.model} ·{" "}
                  {m.status === "completed"
                    ? "completado"
                    : `fallido (${m.errorCode})`}{" "}
                  · Tokens: {m.inputTokens ?? "no reportados"} entrada /{" "}
                  {m.outputTokens ?? "no reportados"} salida · Coste:{" "}
                  {m.costUsd === null ? "no reportado" : `${m.costUsd} USD`}
                </li>
              ))}
            </ul>
            <p>{metrics.tools.length} llamadas a herramientas registradas.</p>
          </>
        )}
      </details>
      <footer>
        <a href="/">Investigar otra pregunta →</a>
      </footer>
    </main>
  );
}
