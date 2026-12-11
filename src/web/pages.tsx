import { useState } from "react";
import type { PipelineStage } from "../orchestrator/research-answer.js";
import { Button, Textarea, Card } from "./components.js";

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
