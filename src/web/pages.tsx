import { useState } from "react";
import type { PipelineStage } from "../orchestrator/research-answer.js";

const STAGE_LABELS: Record<PipelineStage, string> = {
  queued: "Receiving submission…",
  planning: "Building research plan…",
  researching: "Searching and reading sources…",
  synthesizing: "Verifying and synthesizing evidence…",
  storytelling: "Drafting narrative and storyboard…",
  reviewing: "Reviewing story against evidence…",
  saving: "Saving briefing…",
  completed: "Investigation completed.",
  failed: "Investigation failed.",
};

export function LandingPage() {
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <main className="vc-root vc-landing">
      <header className="vc-topbar">
        <a className="vc-brand" href="/">
          GoodQuestion
        </a>
      </header>
      <section className="vc-desk-box">
        <h1 className="vc-landing-title">
          Evidence-backed briefings, built to read in five minutes.
        </h1>
        <form
          className="vc-form"
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setError("");
            setStage(STAGE_LABELS.queued);
            const text = new FormData(event.currentTarget).get("text");
            try {
              const response = await fetch("/api/submissions", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ text }),
              });
              const data = await response.json();
              if (!response.ok) {
                throw new Error(data.error ?? "Could not submit question.");
              }
              while (true) {
                const statusResponse = await fetch(
                  `/api/submissions/${data.jobId}`,
                );
                if (!statusResponse.ok) {
                  throw new Error("Could not check investigation status.");
                }
                const job = (await statusResponse.json()) as {
                  status: PipelineStage;
                  error?: string;
                };
                if (job.status === "completed") {
                  window.location.assign(data.storyUrl ?? `/r/${data.jobId}`);
                  return;
                }
                if (job.status === "failed") {
                  throw new Error(job.error ?? STAGE_LABELS.failed);
                }
                setStage(
                  STAGE_LABELS[job.status] ?? "Investigation in progress…",
                );
                await new Promise((resolve) => setTimeout(resolve, 1500));
              }
            } catch (err) {
              setError(
                err instanceof Error ? err.message : "Connection error.",
              );
              setBusy(false);
              setStage("");
            }
          }}
        >
          <label htmlFor="brief" className="vc-label">
            Question, scope, or internal figures
          </label>
          <textarea
            id="brief"
            name="text"
            className="vc-textarea"
            rows={6}
            required
            disabled={busy}
            placeholder="Enter the decision question you need researched. You can include audience, scope, or internal data."
          />
          <div className="vc-form-bar">
            <span>
              Verified against primary documents. Published unindexed.
            </span>
            <button type="submit" className="vc-primary-btn" disabled={busy}>
              {busy ? "Investigating…" : "Investigate question"}
            </button>
          </div>
          {stage && (
            <p className="vc-status" role="status" aria-live="polite">
              {stage}
            </p>
          )}
          {error && (
            <p role="alert" className="vc-error">
              {error}
            </p>
          )}
        </form>
      </section>
    </main>
  );
}
