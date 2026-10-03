import type { EvidenceBase, Figure } from "../domain/evidence.js";
import type { SceneDefinition, Storyboard } from "../domain/storyboard.js";

export class NarrativeReportPresenter {
  render(storyboard: Storyboard, evidence: EvidenceBase): string {
    const {
      title,
      subtitle,
      question,
      targetAudience,
      narrativeArcSummary,
      scenes,
      allCitations,
      estimatedReadMinutes,
    } = storyboard;

    const escapeHtml = (str: string): string =>
      str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

    const figureMap = new Map<string, Figure>();
    for (const f of evidence.figures) {
      figureMap.set(f.id, f);
    }

    const sceneTypeLabels: Record<string, string> = {
      hook: "Gancho Narrativo",
      premise_challenge: "Cuestionamiento de Premisa",
      data_exploration: "Exploración Dimensional",
      disagreement: "Tensión en el Debate",
      synthesis: "Síntesis Argumental",
      verdict: "Veredicto y Conclusión",
    };

    const renderNuanceBadges = (scene: SceneDefinition): string => {
      const badges: string[] = [];
      if (scene.nuanceFlags.containsProjections) {
        badges.push('<span class="badge badge-proj">Proyección</span>');
      }
      if (scene.nuanceFlags.containsSingleSource) {
        badges.push('<span class="badge badge-single">Fuente única</span>');
      }
      if (scene.nuanceFlags.containsClientData) {
        badges.push('<span class="badge badge-client">Dato del cliente</span>');
      }
      if (scene.nuanceFlags.containsDisagreement) {
        badges.push('<span class="badge badge-disagree">En debate</span>');
      }
      return badges.join(" ");
    };

    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>
    :root {
      --bg: #f8fafc;
      --card-bg: #ffffff;
      --text: #0f172a;
      --muted: #64748b;
      --border: #e2e8f0;
      --primary: #2563eb;
      --primary-hover: #1d4ed8;
      --accent: #475569;
      --badge-med: #16a34a;
      --badge-proj: #dc2626;
      --badge-single: #d97706;
      --badge-client: #0284c7;
      --badge-disagree: #9333ea;
      --takeaway-bg: #eff6ff;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.65;
      background-color: var(--bg);
      color: var(--text);
      margin: 0;
      padding: 2.5rem 1.5rem;
    }
    .container {
      max-width: 960px;
      margin: 0 auto;
    }
    header {
      background: var(--card-bg);
      padding: 2.5rem;
      border-radius: 12px;
      border: 1px solid var(--border);
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
      margin-bottom: 2.5rem;
    }
    .eyebrow {
      font-size: 0.85rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--primary);
      margin-bottom: 0.5rem;
    }
    h1 {
      margin: 0.3rem 0 0.8rem 0;
      font-size: 2.1rem;
      line-height: 1.25;
      color: #0f172a;
    }
    .subtitle {
      font-size: 1.15rem;
      color: var(--muted);
      margin-bottom: 1.5rem;
    }
    .meta-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 1.5rem;
      padding-top: 1rem;
      border-top: 1px solid var(--border);
      font-size: 0.9rem;
      color: var(--muted);
    }
    .meta-bar strong {
      color: var(--text);
    }
    .arc-summary-box {
      margin-top: 1.5rem;
      padding: 1.2rem;
      background: #f1f5f9;
      border-left: 4px solid var(--primary);
      border-radius: 6px;
    }
    .scene-card {
      background: var(--card-bg);
      border-radius: 12px;
      border: 1px solid var(--border);
      padding: 2.2rem;
      margin-bottom: 2rem;
      box-shadow: 0 1px 3px rgba(0,0,0,0.04);
    }
    .scene-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 0.8rem;
      border-bottom: 1px solid var(--border);
      padding-bottom: 1rem;
      margin-bottom: 1.5rem;
    }
    .scene-number {
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--muted);
      text-transform: uppercase;
    }
    .scene-title {
      font-size: 1.5rem;
      margin: 0.2rem 0 0 0;
      color: #0f172a;
    }
    .badge-group {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
    }
    .badge {
      display: inline-block;
      padding: 0.25rem 0.6rem;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 600;
      color: white;
    }
    .badge-type { background-color: var(--accent); }
    .badge-med { background-color: var(--badge-med); }
    .badge-proj { background-color: var(--badge-proj); }
    .badge-single { background-color: var(--badge-single); }
    .badge-client { background-color: var(--badge-client); }
    .badge-disagree { background-color: var(--badge-disagree); }

    .narration p {
      font-size: 1.05rem;
      line-height: 1.7;
      margin-bottom: 1.2rem;
    }
    .takeaway-box {
      background: var(--takeaway-bg);
      border-left: 4px solid var(--primary);
      padding: 1rem 1.2rem;
      border-radius: 6px;
      margin: 1.5rem 0;
      font-weight: 500;
    }
    .figures-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1rem;
      margin-top: 1.5rem;
    }
    .figure-card {
      background: #f8fafc;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 1rem;
    }
    .figure-val {
      font-size: 1.75rem;
      font-weight: 800;
      color: var(--primary);
      margin: 0.3rem 0;
    }
    .figure-source {
      font-size: 0.85rem;
      color: var(--muted);
    }
    .visual-hook-box {
      margin-top: 1.5rem;
      padding: 1rem;
      background: #fafaf9;
      border: 1px dashed #cbd5e1;
      border-radius: 6px;
      font-size: 0.85rem;
      color: var(--muted);
    }
    .visual-hook-title {
      font-weight: 700;
      color: var(--text);
      margin-bottom: 0.3rem;
    }
    a {
      color: var(--primary);
      text-decoration: underline;
    }
    a:hover {
      color: var(--primary-hover);
      text-decoration: none;
    }
    .sources-section {
      background: var(--card-bg);
      border-radius: 12px;
      border: 1px solid var(--border);
      padding: 2rem;
      margin-top: 3rem;
    }
    ul {
      padding-left: 1.2rem;
    }
    li {
      margin-bottom: 0.5rem;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div class="eyebrow">GoodQuestion • Informe Narrativo &amp; Storyboard</div>
      <h1>${escapeHtml(title)}</h1>
      <div class="subtitle">${escapeHtml(subtitle)}</div>
      
      <div class="meta-bar">
        <div><strong>Pregunta:</strong> ${escapeHtml(question)}</div>
        <div><strong>Audiencia:</strong> ${escapeHtml(targetAudience)}</div>
        <div><strong>Lectura estimada:</strong> ${estimatedReadMinutes} min</div>
      </div>

      <div class="arc-summary-box">
        <strong>Arco Narrativo:</strong> ${escapeHtml(narrativeArcSummary)}
      </div>
    </header>

    <main>
      ${scenes
        .map((scene) => {
          const typeName = sceneTypeLabels[scene.sceneType] ?? scene.sceneType;
          const nuanceHtml = renderNuanceBadges(scene);

          const sceneFigures = scene.boundFigureIds
            .map((id) => figureMap.get(id))
            .filter((f): f is Figure => Boolean(f));

          return `
      <section class="scene-card" id="${escapeHtml(scene.id)}">
        <div class="scene-header">
          <div>
            <div class="scene-number">Escena ${scene.sceneNumber}</div>
            <h2 class="scene-title">${escapeHtml(scene.title)}</h2>
          </div>
          <div class="badge-group">
            <span class="badge badge-type">${escapeHtml(typeName)}</span>
            ${nuanceHtml}
          </div>
        </div>

        <div class="narration">
          ${scene.narrationParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("\n")}
        </div>

        <div class="takeaway-box">
          <strong>Clave estratégica:</strong> ${escapeHtml(scene.keyTakeaway)}
        </div>

        ${
          sceneFigures.length > 0
            ? `
        <div class="figures-grid">
          ${sceneFigures
            .map((fig) => {
              const projBadge = fig.isProjection
                ? '<span class="badge badge-proj">Proyección</span>'
                : '<span class="badge badge-med">Medición</span>';
              const singleBadge = fig.isSingleSource
                ? '<span class="badge badge-single">Fuente única</span>'
                : "";

              return `
            <div class="figure-card">
              <div>${projBadge} ${singleBadge}</div>
              <div class="figure-val">${escapeHtml(String(fig.value))}${fig.unit ? ` ${escapeHtml(fig.unit)}` : ""}</div>
              <div><strong>${escapeHtml(fig.metricName)}</strong></div>
              <div class="figure-source">
                Fuente: <a href="${escapeHtml(fig.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(fig.sourceName)}</a>
              </div>
            </div>
          `;
            })
            .join("\n")}
        </div>
        `
            : ""
        }

        <div class="visual-hook-box">
          <div class="visual-hook-title">🎨 Especificación Visual para Scrollytelling (${escapeHtml(scene.visualSpec.visualType)})</div>
          <div>${escapeHtml(scene.visualSpec.accessibleDescription)}</div>
          ${
            scene.visualSpec.scrollSteps.length > 0
              ? `<div><em>Puntos de scroll interactivos: ${scene.visualSpec.scrollSteps.map((s) => `[${s.triggerScrollRatio * 100}%: ${escapeHtml(s.action)}]`).join(" → ")}</em></div>`
              : ""
          }
        </div>
      </section>
      `;
        })
        .join("\n")}
    </main>

    <footer class="sources-section">
      <h2>Fuentes y Referencias Documentadas</h2>
      <ul>
        ${allCitations
          .map(
            (c) => `
          <li>
            <a href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.title || c.domain)}</a>
            <span style="color: var(--muted); font-size: 0.85rem;">(${escapeHtml(c.domain)}${c.isPrimarySource ? " • Fuente Primaria" : ""})</span>
          </li>
        `,
          )
          .join("\n")}
      </ul>
    </footer>
  </div>
</body>
</html>`;
  }
}
