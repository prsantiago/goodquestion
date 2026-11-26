import { useState } from "react";
import { CLIENT_SOURCE_URL } from "../domain/evidence.js";
import type {
  PipelineStage,
  ResearchAnswer,
} from "../orchestrator/research-answer.js";
import type { ResearchMetrics } from "../server/research-jobs.js";
import { Button, Textarea, Card } from "./components.js";
import { CitedParagraphs, SceneView } from "./scene-view.js";

const STAGE_LABELS: Record<PipelineStage, string> = {
  queued: "Recibiendo el encargo…",
  planning: "Preparando el plan…",
  researching: "Buscando y leyendo fuentes…",
  synthesizing: "Contrastando la evidencia…",
  storytelling: "Elaborando la narrativa y el storyboard…",
  reviewing: "Revisando la historia y sus fuentes…",
  saving: "Guardando la historia visual…",
  completed: "Investigación completada.",
  failed: "La investigación falló.",
};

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
                const job = (await statusResponse.json()) as {
                  status: PipelineStage;
                  error?: string;
                };
                if (job.status === "completed") {
                  window.location.assign(data.storyUrl ?? `/r/${data.jobId}`);
                  return;
                }
                if (job.status === "failed") throw new Error(job.error);
                setStage(STAGE_LABELS[job.status] ?? "Investigación en curso…");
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
  const storyboard = result.storyboard;
  const narrative = storyboard?.narrative;
  const sources = result.documents;
  const sourceTitles = new Map(sources.map((s) => [s.url, s.title]));
  const hasClientEvaluation =
    evidence.clientEvidenceEvaluation.confirmedPoints.length > 0 ||
    evidence.clientEvidenceEvaluation.contextualizedPoints.length > 0;
  return (
    <main className="shell answer">
      <header>
        <a className="brand" href="/">
          GoodQuestion<span> / historia visual</span>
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
      {storyboard?.scenes.length ? (
        <section aria-label="Escenas de la historia visual">
          {storyboard.scenes.map((scene) => (
            <SceneView
              key={scene.id}
              scene={scene}
              claims={evidence.claims}
              sourceTitles={sourceTitles}
            />
          ))}
        </section>
      ) : (
        <section aria-label="Respuesta">
          <CitedParagraphs
            paragraphs={evidence.answer}
            claims={evidence.claims}
          />
        </section>
      )}
      {narrative?.executiveTakeaway && (
        <Card>
          <p className="eyebrow">Conclusión ejecutiva</p>
          <p className="answer-paragraph">{narrative.executiveTakeaway}</p>
        </Card>
      )}
      {hasClientEvaluation && (
        <Card>
          <h2>Contraste con Evidencia del Cliente</h2>
          {evidence.clientEvidenceEvaluation.confirmedPoints.length > 0 && (
            <>
              <h3>Puntos confirmados</h3>
              <ul>
                {evidence.clientEvidenceEvaluation.confirmedPoints.map(
                  (pt, i) => (
                    <li key={i}>{pt}</li>
                  ),
                )}
              </ul>
            </>
          )}
          {evidence.clientEvidenceEvaluation.contextualizedPoints.length >
            0 && (
            <>
              <h3>Puntos contextualizados</h3>
              <ul>
                {evidence.clientEvidenceEvaluation.contextualizedPoints.map(
                  (pt, i) => (
                    <li key={i}>{pt}</li>
                  ),
                )}
              </ul>
            </>
          )}
        </Card>
      )}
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
                {ref.sourceUrl === CLIENT_SOURCE_URL ? (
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
