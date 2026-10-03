import type { EvidenceBase } from "../domain/evidence.js";

export class SimpleReportPresenter {
  render(evidence: EvidenceBase): string {
    const {
      plan,
      sources,
      figures,
      claims,
      disagreements,
      clientEvidenceEvaluation,
      coverageSummary,
    } = evidence;

    const escapeHtml = (str: string): string =>
      str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

    const clientClaims = claims.filter((c) => c.isClientProvided);
    const researchClaims = claims.filter((c) => !c.isClientProvided);

    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>GoodQuestion Research: ${escapeHtml(plan.coreQuestion)}</title>
  <style>
    :root {
      --bg: #fafafa;
      --card-bg: #ffffff;
      --text: #1a1a1a;
      --muted: #666666;
      --border: #e0e0e0;
      --primary: #0066cc;
      --badge-med: #2e7d32;
      --badge-proj: #d32f2f;
      --badge-single: #ed6c02;
      --badge-client: #0288d1;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      background-color: var(--bg);
      color: var(--text);
      margin: 0;
      padding: 2rem 1rem;
    }
    .container {
      max-width: 900px;
      margin: 0 auto;
    }
    header {
      background: var(--card-bg);
      padding: 2rem;
      border-radius: 8px;
      border: 1px solid var(--border);
      margin-bottom: 2rem;
    }
    h1 {
      margin-top: 0;
      font-size: 1.8rem;
      line-height: 1.3;
    }
    .verdict-box {
      margin-top: 1rem;
      padding: 1rem;
      background: #f0f4f8;
      border-left: 4px solid var(--primary);
      border-radius: 4px;
    }
    .verdict-tag {
      font-weight: bold;
      text-transform: uppercase;
      font-size: 0.85rem;
      letter-spacing: 0.05em;
    }
    section {
      background: var(--card-bg);
      padding: 1.5rem 2rem;
      border-radius: 8px;
      border: 1px solid var(--border);
      margin-bottom: 2rem;
    }
    h2 {
      font-size: 1.4rem;
      border-bottom: 1px solid var(--border);
      padding-bottom: 0.5rem;
      margin-top: 0;
    }
    .badge {
      display: inline-block;
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 600;
      color: white;
      margin-right: 0.4rem;
    }
    .badge-med { background-color: var(--badge-med); }
    .badge-proj { background-color: var(--badge-proj); }
    .badge-single { background-color: var(--badge-single); }
    .badge-client { background-color: var(--badge-client); }

    .figure-card {
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 1rem;
      margin-bottom: 1rem;
      background: #fafafa;
    }
    .figure-val {
      font-size: 1.6rem;
      font-weight: 700;
      color: var(--primary);
    }
    .figure-meta {
      font-size: 0.85rem;
      color: var(--muted);
      margin-top: 0.4rem;
    }
    .disagreement-card {
      border: 1px solid #ffd591;
      background: #fffbe6;
      border-radius: 6px;
      padding: 1.2rem;
      margin-bottom: 1.5rem;
    }
    .positions-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
      margin-top: 1rem;
    }
    @media (max-width: 600px) {
      .positions-grid { grid-template-columns: 1fr; }
    }
    .position-box {
      background: white;
      padding: 1rem;
      border-radius: 4px;
      border: 1px solid #ffe58f;
    }
    a {
      color: var(--primary);
      text-decoration: underline;
    }
    a:hover {
      text-decoration: none;
    }
    ul {
      padding-left: 1.2rem;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>${escapeHtml(plan.coreQuestion)}</h1>
      <div class="verdict-box">
        <div><span class="verdict-tag">Veredicto de la Premisa:</span> <strong>${escapeHtml(coverageSummary.premiseVerdict)}</strong></div>
        <p>${escapeHtml(coverageSummary.verdictRationale)}</p>
      </div>
    </header>

    <section>
      <h2>Dimensiones Investigadas</h2>
      <ul>
        ${plan.dimensions
          .map(
            (dim) =>
              `<li><strong>${escapeHtml(dim.name)}</strong>: ${escapeHtml(dim.description)}</li>`,
          )
          .join("\n")}
      </ul>
    </section>

    <section>
      <h2>Cifras Verificadas y Respaldo</h2>
      <div class="figures-list">
        ${figures
          .map((fig) => {
            const typeBadge = fig.isProjection
              ? `<span class="badge badge-proj">Proyección</span>`
              : `<span class="badge badge-med">Medición</span>`;
            const singleSourceBadge = fig.isSingleSource
              ? `<span class="badge badge-single">Fuente única</span>`
              : "";

            return `
          <div class="figure-card">
            <div>
              ${typeBadge}
              ${singleSourceBadge}
              <strong>${escapeHtml(fig.metricName)}</strong>
            </div>
            <div class="figure-val">${escapeHtml(String(fig.value))}</div>
            <div class="figure-meta">
              <span>Periodo: ${escapeHtml(fig.timeframe ?? "Reciente")}</span> |
              <span>Fuente: <a href="${escapeHtml(fig.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(fig.sourceName)}</a></span>
            </div>
            ${fig.quoteContext ? `<p class="figure-quote"><em>«${escapeHtml(fig.quoteContext)}»</em></p>` : ""}
          </div>
        `;
          })
          .join("\n")}
      </div>
    </section>

    ${
      disagreements.length > 0
        ? `
    <section>
      <h2>Tensiones y Desacuerdos Relevantes</h2>
      ${disagreements
        .map(
          (dis) => `
        <div class="disagreement-card">
          <h3>${escapeHtml(dis.topic)}</h3>
          <div class="positions-grid">
            <div class="position-box">
              <h4>Posición A (${escapeHtml(dis.positionA.sourceName)})</h4>
              <p>${escapeHtml(dis.positionA.claim)}</p>
              <a href="${escapeHtml(dis.positionA.sourceUrl)}" target="_blank" rel="noopener noreferrer">Ver fuente A</a>
            </div>
            <div class="position-box">
              <h4>Posición B (${escapeHtml(dis.positionB.sourceName)})</h4>
              <p>${escapeHtml(dis.positionB.claim)}</p>
              <a href="${escapeHtml(dis.positionB.sourceUrl)}" target="_blank" rel="noopener noreferrer">Ver fuente B</a>
            </div>
          </div>
          <p style="margin-top: 1rem;"><strong>Síntesis:</strong> ${escapeHtml(dis.synthesisNotes)}</p>
        </div>
      `,
        )
        .join("\n")}
    </section>
    `
        : ""
    }

    ${
      clientClaims.length > 0 ||
      clientEvidenceEvaluation.confirmedPoints.length > 0
        ? `
    <section>
      <h2>Evidencia del Cliente</h2>
      <p>Datos aportados directamente por el usuario integrados en el análisis:</p>
      <ul>
        ${clientEvidenceEvaluation.confirmedPoints.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("\n")}
        ${clientClaims.map((c) => `<li><span class="badge badge-client">Dato del cliente</span> ${escapeHtml(c.statement)}</li>`).join("\n")}
      </ul>
      <p class="figure-meta">${escapeHtml(clientEvidenceEvaluation.contextualizedPoints.join(" "))}</p>
    </section>
    `
        : ""
    }

    <section>
      <h2>Fuentes Consultadas</h2>
      <ul>
        ${sources
          .map(
            (s) => `
          <li>
            <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.title || s.domain)}</a>
            <span class="figure-meta">(${escapeHtml(s.domain)}${s.isPrimarySource ? " - Fuente Primaria" : ""}${s.publishedDate ? ` - ${escapeHtml(s.publishedDate)}` : ""})</span>
          </li>
        `,
          )
          .join("\n")}
      </ul>
    </section>
  </div>
</body>
</html>`;
  }
}
