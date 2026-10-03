import { generateUnguessableId } from "../adapters/storage/job-store.js";
import type { BuiltStoryArtifact, StoryBuilder } from "../domain/artifact.js";
import type {
  EvidenceBase,
  Figure,
  SourceReference,
} from "../domain/evidence.js";
import type { RevisionRequest } from "../domain/review.js";
import type {
  SceneDefinition,
  Storyboard,
  VisualSpec,
  VisualStateStep,
} from "../domain/storyboard.js";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export class DefaultStoryBuilder implements StoryBuilder {
  async build(
    storyboard: Storyboard,
    evidence: EvidenceBase,
  ): Promise<BuiltStoryArtifact> {
    const storyId = generateUnguessableId();
    const figuresMap = new Map<string, Figure>();
    for (const f of evidence.figures) {
      figuresMap.set(f.id, f);
    }

    const cssInline = this.renderStyles();
    const jsInline = this.renderScript();

    const scenesHtml = storyboard.scenes
      .map((scene) => this.renderScene(scene, figuresMap))
      .join("\n");

    const citationsHtml = this.renderCitationsSection(
      storyboard.allCitations,
      evidence.figures,
    );

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title>${escapeHtml(storyboard.title)}</title>
  <style>
${cssInline}
  </style>
</head>
<body>
  <header class="story-header">
    <div class="header-inner">
      <div class="badge-tag">GoodQuestion Visual Story</div>
      <h1 class="story-title">${escapeHtml(storyboard.title)}</h1>
      <p class="story-subtitle">${escapeHtml(storyboard.subtitle)}</p>
      
      <div class="question-callout">
        <span class="question-label">Pregunta Investigada</span>
        <h2 class="question-text">${escapeHtml(storyboard.question)}</h2>
      </div>

      <div class="header-meta">
        <span class="meta-item"><strong>Audiencia:</strong> ${escapeHtml(storyboard.targetAudience)}</span>
        <span class="meta-item"><strong>Lectura estimada:</strong> ${storyboard.estimatedReadMinutes} min</span>
        <span class="meta-item"><strong>Escenas:</strong> ${storyboard.scenes.length}</span>
      </div>

      <p class="arc-summary">${escapeHtml(storyboard.narrativeArcSummary)}</p>
      <div class="scroll-prompt">
        <span>Desplaza hacia abajo para iniciar la historia</span>
        <div class="scroll-arrow">↓</div>
      </div>
    </div>
  </header>

  <main class="story-flow">
${scenesHtml}
  </main>

  <footer class="story-citations">
${citationsHtml}
  </footer>

  <script>
${jsInline}
  </script>
</body>
</html>`;

    return {
      storyId,
      title: storyboard.title,
      html,
      assets: {
        cssInline,
        jsInline,
      },
      stats: {
        sceneCount: storyboard.scenes.length,
        visualCount: storyboard.scenes.filter(
          (s) => s.visualSpec && s.visualSpec.visualType,
        ).length,
        citationCount: storyboard.allCitations.length,
        builtAt: new Date(),
      },
    };
  }

  private renderScene(
    scene: SceneDefinition,
    figuresMap: Map<string, Figure>,
  ): string {
    const boundFigures = scene.boundFigureIds
      .map((id) => figuresMap.get(id))
      .filter((f): f is Figure => Boolean(f));

    const visualHtml = this.renderVisualComponent(
      scene.id,
      scene.visualSpec,
      boundFigures,
    );

    const stepsHtml = this.renderNarrativeSteps(scene, boundFigures);

    return `    <section class="story-scene" id="${scene.id}" data-scene="${scene.id}" data-scene-number="${scene.sceneNumber}">
      <div class="scrolly-container">
        <div class="sticky-visual-container">
          <div class="visual-canvas" id="visual-${scene.id}" role="region" aria-label="${escapeHtml(scene.visualSpec.accessibleDescription)}">
            ${visualHtml}
          </div>
          <div class="visual-caption" id="caption-${scene.id}">
            ${escapeHtml(scene.visualSpec.scrollSteps[0]?.caption || scene.visualSpec.accessibleDescription)}
          </div>
        </div>
        <div class="scrolling-narrative-container">
          ${stepsHtml}
        </div>
      </div>
    </section>`;
  }

  private renderNarrativeSteps(
    scene: SceneDefinition,
    boundFigures: Figure[],
  ): string {
    const steps =
      scene.visualSpec.scrollSteps.length > 0
        ? scene.visualSpec.scrollSteps
        : [
            {
              stepIndex: 0,
              triggerScrollRatio: 0.2,
              action: "default_view",
              highlightedFigureIds: scene.boundFigureIds,
              visualDataPatch: {},
              caption: scene.visualSpec.accessibleDescription,
            },
          ];

    return steps
      .map((step, idx) => {
        // Distribute narration paragraphs across steps
        const stepParagraphs =
          steps.length === 1
            ? scene.narrationParagraphs
            : scene.narrationParagraphs.slice(
                Math.floor(
                  (idx * scene.narrationParagraphs.length) / steps.length,
                ),
                Math.floor(
                  ((idx + 1) * scene.narrationParagraphs.length) / steps.length,
                ) || scene.narrationParagraphs.length,
              );

        const paragraphsHtml = (
          stepParagraphs.length > 0 ? stepParagraphs : scene.narrationParagraphs
        )
          .map((p) => `<p class="narrative-paragraph">${escapeHtml(p)}</p>`)
          .join("\n");

        const figuresHtml =
          boundFigures.length > 0 ? this.renderStepFigures(boundFigures) : "";

        const sceneBadges = this.renderSceneBadges(scene);

        return `          <div class="narrative-step"
               data-scene-id="${scene.id}"
               data-step="${step.stepIndex}"
               data-action="${escapeHtml(step.action)}"
               data-trigger-ratio="${step.triggerScrollRatio}"
               data-patch='${escapeHtml(JSON.stringify(step.visualDataPatch))}'
               data-caption="${escapeHtml(step.caption || "")}">
            <div class="step-header">
              <span class="step-num">Escena ${scene.sceneNumber} · Paso ${idx + 1}</span>
              ${sceneBadges}
            </div>
            <h3 class="step-title">${escapeHtml(scene.title)}</h3>
            <div class="step-paragraphs">
              ${paragraphsHtml}
            </div>
            <div class="step-takeaway">
              <strong>Clave:</strong> ${escapeHtml(scene.keyTakeaway)}
            </div>
            ${figuresHtml}
          </div>`;
      })
      .join("\n");
  }

  private renderStepFigures(figures: Figure[]): string {
    const list = figures
      .map((f) => {
        const badges: string[] = [];
        if (f.isProjection) {
          badges.push(
            '<span class="badge badge-projection">[Proyección]</span>',
          );
        } else {
          badges.push(
            '<span class="badge badge-measurement">[Medición]</span>',
          );
        }

        if (f.isSingleSource) {
          badges.push(
            '<span class="badge badge-single-source">[Fuente única]</span>',
          );
        }

        if (f.sourceUrl.startsWith("client:")) {
          badges.push(
            '<span class="badge badge-client-data">[Dato del cliente]</span>',
          );
        }

        const sourceLink = f.sourceUrl.startsWith("client:")
          ? `<span class="source-link client-source">${escapeHtml(f.sourceName)}</span>`
          : `<a href="${escapeHtml(f.sourceUrl)}" target="_blank" rel="noopener noreferrer" class="source-citation-link">${escapeHtml(f.sourceName)} ↗</a>`;

        return `              <div class="figure-card" data-figure-id="${f.id}">
                <div class="figure-badges">${badges.join(" ")}</div>
                <div class="figure-main">
                  <span class="figure-metric">${escapeHtml(f.metricName)}:</span>
                  <span class="figure-value">${escapeHtml(String(f.value))}${f.unit ? ` ${escapeHtml(f.unit)}` : ""}</span>
                </div>
                <div class="figure-source">Fuente: ${sourceLink}</div>
              </div>`;
      })
      .join("\n");

    return `            <div class="step-figures">
              <h4 class="figures-heading">Evidencia y Cifras Vinculadas:</h4>
              ${list}
            </div>`;
  }

  private renderSceneBadges(scene: SceneDefinition): string {
    const badges: string[] = [];
    if (scene.nuanceFlags.containsDisagreement) {
      badges.push('<span class="badge badge-disagreement">[En debate]</span>');
    }
    if (scene.nuanceFlags.containsProjections) {
      badges.push('<span class="badge badge-projection">[Proyección]</span>');
    }
    if (scene.nuanceFlags.containsSingleSource) {
      badges.push(
        '<span class="badge badge-single-source">[Fuente única]</span>',
      );
    }
    if (scene.nuanceFlags.containsClientData) {
      badges.push(
        '<span class="badge badge-client-data">[Dato del cliente]</span>',
      );
    }
    return badges.length > 0
      ? `<div class="scene-badges">${badges.join(" ")}</div>`
      : "";
  }

  private renderVisualComponent(
    sceneId: string,
    spec: VisualSpec,
    boundFigures: Figure[],
  ): string {
    switch (spec.visualType) {
      case "metric_cards":
        return this.renderMetricCards(spec, boundFigures);
      case "comparison_bars":
        return this.renderComparisonBars(spec, boundFigures);
      case "timeline_evolution":
        return this.renderTimelineEvolution(spec, boundFigures);
      case "tension_balance":
        return this.renderTensionBalance(spec);
      case "quadrant_matrix":
        return this.renderQuadrantMatrix(spec);
      case "network_flow":
        return this.renderNetworkFlow(spec);
      default:
        return `<div class="visual-generic" data-type="${escapeHtml(spec.visualType)}"><p>${escapeHtml(spec.accessibleDescription)}</p></div>`;
    }
  }

  private renderMetricCards(spec: VisualSpec, boundFigures: Figure[]): string {
    const initialMetrics =
      (spec.initialData.metrics as Array<{
        label: string;
        value: string | number;
        unit?: string;
      }>) || [];
    const metricsToRender =
      initialMetrics.length > 0
        ? initialMetrics
        : boundFigures.map((f) => ({
            label: f.metricName,
            value: f.value,
            unit: f.unit,
          }));

    const cardsHtml = metricsToRender
      .map(
        (m, idx) => `
        <div class="metric-card-item" data-metric-index="${idx}">
          <div class="metric-card-value">${escapeHtml(String(m.value))}${m.unit ? ` <span class="metric-unit">${escapeHtml(m.unit)}</span>` : ""}</div>
          <div class="metric-card-label">${escapeHtml(m.label)}</div>
        </div>`,
      )
      .join("\n");

    return `<div class="visual-metric-cards">
      <div class="cards-grid">
        ${cardsHtml}
      </div>
    </div>`;
  }

  private renderComparisonBars(
    spec: VisualSpec,
    boundFigures: Figure[],
  ): string {
    const categories =
      (spec.initialData.categories as string[]) ||
      boundFigures.map((f) => f.metricName);
    const rawValues =
      (spec.initialData.values as Array<number | string>) ||
      boundFigures.map((f) => f.value);
    const unit = (spec.initialData.unit as string) || "";

    const numericValues = rawValues.map((v) => {
      if (typeof v === "number") return v;
      const parsed = parseFloat(String(v).replace(/[^0-9.-]/g, ""));
      return isNaN(parsed) ? 10 : parsed;
    });

    const maxValue = Math.max(...numericValues, 1);
    const barWidthMax = 320;

    const barsHtml = categories
      .map((cat, idx) => {
        const val = numericValues[idx] || 0;
        const displayVal = rawValues[idx];
        const barWidth = Math.max(
          20,
          Math.round((val / maxValue) * barWidthMax),
        );
        const yPos = 40 + idx * 70;

        return `
        <g class="bar-group" data-category="${escapeHtml(cat)}" data-index="${idx}">
          <text x="30" y="${yPos + 18}" class="bar-label">${escapeHtml(cat)}</text>
          <rect class="bar-rect" x="120" y="${yPos}" width="${barWidth}" height="28" rx="6" data-value="${val}" />
          <text x="${130 + barWidth}" y="${yPos + 20}" class="bar-value-text">${escapeHtml(String(displayVal))}${unit ? ` ${escapeHtml(unit)}` : ""}</text>
        </g>`;
      })
      .join("\n");

    return `<div class="visual-comparison-bars">
      <svg viewBox="0 0 520 220" class="bars-svg" role="img" aria-label="${escapeHtml(spec.accessibleDescription)}">
        <line x1="120" y1="20" x2="120" y2="190" class="axis-line" />
        ${barsHtml}
      </svg>
    </div>`;
  }

  private renderTimelineEvolution(
    spec: VisualSpec,
    boundFigures: Figure[],
  ): string {
    const rawSeries =
      (spec.initialData.series as Array<{
        name: string;
        val: string | number;
        isProjection?: boolean;
      }>) || [];
    const items =
      rawSeries.length > 0
        ? rawSeries
        : boundFigures.map((f) => ({
            name: f.metricName,
            val: f.value,
            isProjection: f.isProjection,
          }));

    const nodesHtml = items
      .map((item, idx) => {
        const xPos = 60 + idx * 160;
        const isProj = Boolean(item.isProjection);
        const nodeClass = isProj
          ? "timeline-node projection"
          : "timeline-node measurement";
        const badgeLabel = isProj ? "[Proyección]" : "[Medición]";

        return `
        <g class="${nodeClass}" data-index="${idx}">
          <circle cx="${xPos}" cy="80" r="14" class="node-circle" />
          <text x="${xPos}" y="85" text-anchor="middle" class="node-icon">${isProj ? "⚡" : "●"}</text>
          <text x="${xPos}" y="125" text-anchor="middle" class="node-label">${escapeHtml(item.name)}</text>
          <text x="${xPos}" y="145" text-anchor="middle" class="node-val">${escapeHtml(String(item.val))}</text>
          <text x="${xPos}" y="165" text-anchor="middle" class="node-badge">${badgeLabel}</text>
        </g>`;
      })
      .join("\n");

    return `<div class="visual-timeline">
      <svg viewBox="0 0 520 200" class="timeline-svg" role="img" aria-label="${escapeHtml(spec.accessibleDescription)}">
        <line x1="40" y1="80" x2="480" y2="80" class="timeline-axis" />
        ${nodesHtml}
      </svg>
    </div>`;
  }

  private renderTensionBalance(spec: VisualSpec): string {
    const topic = (spec.initialData.topic as string) || "Debate de Posiciones";
    const sideA = (spec.initialData.sideA as {
      name?: string;
      claim?: string;
    }) || {
      name: "Posición A",
      claim: "Argumento A",
    };
    const sideB = (spec.initialData.sideB as {
      name?: string;
      claim?: string;
    }) || {
      name: "Posición B",
      claim: "Argumento B",
    };

    return `<div class="visual-tension-balance">
      <div class="balance-topic">${escapeHtml(topic)}</div>
      <div class="balance-scale-wrapper">
        <svg viewBox="0 0 500 240" class="balance-svg" role="img" aria-label="${escapeHtml(spec.accessibleDescription)}">
          <!-- Fulcrum -->
          <polygon points="250,180 230,220 270,220" class="fulcrum" />
          <!-- Beam -->
          <g class="balance-beam-group">
            <line x1="80" y1="120" x2="420" y2="120" class="balance-beam" />
            <circle cx="250" cy="120" r="6" class="pivot-pin" />
            <!-- Pan A -->
            <line x1="120" y1="120" x2="120" y2="160" class="pan-string" />
            <path d="M 80,160 Q 120,180 160,160 Z" class="pan-plate pan-a" />
            <!-- Pan B -->
            <line x1="380" y1="120" x2="380" y2="160" class="pan-string" />
            <path d="M 340,160 Q 380,180 420,160 Z" class="pan-plate pan-b" />
          </g>
        </svg>
      </div>
      <div class="balance-sides-grid">
        <div class="side-card side-a">
          <div class="side-name">${escapeHtml(sideA.name || "Posición A")}</div>
          <div class="side-claim">"${escapeHtml(sideA.claim || "")}"</div>
        </div>
        <div class="side-card side-b">
          <div class="side-name">${escapeHtml(sideB.name || "Posición B")}</div>
          <div class="side-claim">"${escapeHtml(sideB.claim || "")}"</div>
        </div>
      </div>
    </div>`;
  }

  private renderQuadrantMatrix(spec: VisualSpec): string {
    const verdict =
      (spec.initialData.verdict as string) || "Posicionamiento Asimétrico";
    const summary =
      (spec.initialData.summary as string) || spec.accessibleDescription;

    return `<div class="visual-quadrant-matrix">
      <div class="quadrant-container">
        <div class="quadrant-grid">
          <div class="quadrant-cell q-tl">
            <span class="q-label">I. Capital Concentrado</span>
            <span class="q-desc">Supercómputo &amp; Inversión Masiva</span>
          </div>
          <div class="quadrant-cell q-tr active-verdict">
            <span class="q-badge">Veredicto</span>
            <span class="q-label">II. Asimetría Estratégica</span>
            <span class="q-desc">Talento de Élite &amp; Pesos Abiertos</span>
          </div>
          <div class="quadrant-cell q-bl">
            <span class="q-label">III. Rezago Estructural</span>
            <span class="q-desc">Dependencia Tecnológica Externa</span>
          </div>
          <div class="quadrant-cell q-br">
            <span class="q-label">IV. Aplicación Vertical</span>
            <span class="q-desc">Adopción en Industria Especializada</span>
          </div>
        </div>
        <div class="matrix-axes">
          <div class="axis-y-label">↑ Excelencia de Investigación</div>
          <div class="axis-x-label">Inversión Agregada de Capital →</div>
        </div>
        <div class="verdict-summary-callout">
          <strong>Síntesis del Veredicto:</strong> ${escapeHtml(summary)}
        </div>
      </div>
    </div>`;
  }

  private renderNetworkFlow(spec: VisualSpec): string {
    return `<div class="visual-network-flow">
      <svg viewBox="0 0 500 200" class="network-svg" role="img" aria-label="${escapeHtml(spec.accessibleDescription)}">
        <line x1="80" y1="100" x2="250" y2="60" class="flow-link" />
        <line x1="250" y1="60" x2="420" y2="100" class="flow-link" />
        <line x1="80" y1="100" x2="250" y2="140" class="flow-link" />
        <line x1="250" y1="140" x2="420" y2="100" class="flow-link" />
        <circle cx="80" cy="100" r="22" class="flow-node" />
        <circle cx="250" cy="60" r="22" class="flow-node active" />
        <circle cx="250" cy="140" r="22" class="flow-node" />
        <circle cx="420" cy="100" r="22" class="flow-node" />
        <text x="80" y="105" text-anchor="middle" class="node-text">Origen</text>
        <text x="250" y="65" text-anchor="middle" class="node-text">Talento</text>
        <text x="250" y="145" text-anchor="middle" class="node-text">Modelos</text>
        <text x="420" y="105" text-anchor="middle" class="node-text">Mercado</text>
      </svg>
    </div>`;
  }

  private renderCitationsSection(
    citations: SourceReference[],
    figures: Figure[],
  ): string {
    const citationsList = citations
      .map(
        (c) => `
        <li class="citation-item">
          <div class="citation-title">${escapeHtml(c.title || c.domain)}</div>
          <div class="citation-link">
            <a href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.url)}</a>
          </div>
          <div class="citation-meta">
            ${c.authorOrOrg ? `<span>Organismo: ${escapeHtml(c.authorOrOrg)}</span> · ` : ""}
            <span>Dominio: ${escapeHtml(c.domain)}</span>
            ${c.isPrimarySource ? ' · <span class="badge-primary">[Fuente Primaria]</span>' : ""}
          </div>
        </li>`,
      )
      .join("\n");

    return `    <div class="citations-container">
      <h3 class="citations-heading">Transparencia y Procedencia de Fuentes</h3>
      <p class="citations-intro">Todas las cifras y afirmaciones de esta historia proceden de investigación documental verificable:</p>
      <ul class="citations-list">
        ${citationsList}
      </ul>
    </div>`;
  }

  private renderStyles(): string {
    return `
    :root {
      --font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      --bg-color: #0f172a;
      --surface-color: #1e293b;
      --surface-card: #243248;
      --border-color: rgba(255, 255, 255, 0.1);
      --text-main: #f8fafc;
      --text-muted: #94a3b8;
      --primary: #38bdf8;
      --primary-accent: #0284c7;
      --accent-projection: #a855f7;
      --accent-measurement: #10b981;
      --accent-single-source: #f59e0b;
      --accent-client: #3b82f6;
      --accent-disagreement: #ef4444;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: var(--font-family);
      background-color: var(--bg-color);
      color: var(--text-main);
      line-height: 1.6;
      overflow-x: hidden;
    }

    /* Header */
    .story-header {
      padding: 5rem 1.5rem 4rem;
      max-width: 900px;
      margin: 0 auto;
      text-align: center;
    }

    .badge-tag {
      display: inline-block;
      background: rgba(56, 189, 248, 0.15);
      color: var(--primary);
      padding: 0.35rem 0.85rem;
      border-radius: 999px;
      font-size: 0.85rem;
      font-weight: 600;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      margin-bottom: 1.5rem;
    }

    .story-title {
      font-size: 2.75rem;
      font-weight: 800;
      line-height: 1.2;
      margin-bottom: 1rem;
      background: linear-gradient(135deg, #ffffff 0%, #cbd5e1 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .story-subtitle {
      font-size: 1.25rem;
      color: var(--text-muted);
      margin-bottom: 2.5rem;
    }

    .question-callout {
      background: var(--surface-color);
      border: 1px solid var(--border-color);
      border-left: 4px solid var(--primary);
      border-radius: 12px;
      padding: 1.5rem;
      text-align: left;
      margin-bottom: 2rem;
    }

    .question-label {
      font-size: 0.8rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--primary);
      font-weight: 700;
      display: block;
      margin-bottom: 0.5rem;
    }

    .question-text {
      font-size: 1.35rem;
      font-weight: 600;
      color: #fff;
    }

    .header-meta {
      display: flex;
      justify-content: center;
      gap: 1.5rem;
      font-size: 0.95rem;
      color: var(--text-muted);
      margin-bottom: 2rem;
      flex-wrap: wrap;
    }

    .arc-summary {
      font-size: 1.1rem;
      color: #cbd5e1;
      max-width: 700px;
      margin: 0 auto 3rem;
    }

    .scroll-prompt {
      color: var(--primary);
      font-weight: 500;
      font-size: 0.95rem;
    }

    .scroll-arrow {
      font-size: 1.5rem;
      animation: bounce 1.8s infinite;
      margin-top: 0.5rem;
    }

    @keyframes bounce {
      0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
      40% { transform: translateY(8px); }
      60% { transform: translateY(4px); }
    }

    /* Scrollytelling Section Layout */
    .story-flow {
      max-width: 1300px;
      margin: 0 auto;
      padding: 0 1.5rem;
    }

    .story-scene {
      position: relative;
      margin-bottom: 8rem;
      padding: 2rem 0;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
    }

    .scrolly-container {
      display: flex;
      flex-direction: row;
      gap: 3rem;
      align-items: flex-start;
      position: relative;
    }

    /* Sticky Visual Container */
    .sticky-visual-container {
      position: sticky;
      top: 15vh;
      flex: 1 1 52%;
      height: 70vh;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      background: var(--surface-color);
      border: 1px solid var(--border-color);
      border-radius: 16px;
      padding: 2rem;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
      z-index: 10;
    }

    .visual-canvas {
      width: 100%;
      height: calc(100% - 40px);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      transition: all 0.4s ease;
    }

    .visual-caption {
      margin-top: 1rem;
      font-size: 0.9rem;
      color: var(--text-muted);
      text-align: center;
      min-height: 24px;
      font-style: italic;
    }

    /* Scrolling Narrative Container */
    .scrolling-narrative-container {
      flex: 1 1 48%;
      display: flex;
      flex-direction: column;
      gap: 6rem;
      padding: 15vh 0;
      z-index: 20;
    }

    .narrative-step {
      min-height: 60vh;
      display: flex;
      flex-direction: column;
      justify-content: center;
      background: rgba(30, 41, 59, 0.92);
      backdrop-filter: blur(12px);
      border: 1px solid var(--border-color);
      border-radius: 16px;
      padding: 2.25rem;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
      transition: transform 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
    }

    .narrative-step.is-active {
      border-color: var(--primary);
      box-shadow: 0 12px 35px rgba(56, 189, 248, 0.15);
      transform: scale(1.01);
    }

    .step-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .step-num {
      font-size: 0.8rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--primary);
    }

    .step-title {
      font-size: 1.5rem;
      font-weight: 700;
      margin-bottom: 1rem;
      color: #fff;
    }

    .step-paragraphs p {
      font-size: 1.05rem;
      line-height: 1.7;
      color: #cbd5e1;
      margin-bottom: 1rem;
    }

    .step-takeaway {
      background: rgba(56, 189, 248, 0.08);
      border-left: 3px solid var(--primary);
      padding: 0.85rem 1.15rem;
      border-radius: 6px;
      font-size: 0.95rem;
      color: #e2e8f0;
      margin: 1.25rem 0;
    }

    /* Figures & Badges */
    .step-figures {
      margin-top: 1.5rem;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      padding-top: 1.25rem;
    }

    .figures-heading {
      font-size: 0.85rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted);
      margin-bottom: 0.75rem;
    }

    .figure-card {
      background: var(--surface-card);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 8px;
      padding: 0.85rem 1.15rem;
      margin-bottom: 0.75rem;
    }

    .figure-badges {
      margin-bottom: 0.4rem;
    }

    .figure-main {
      font-size: 1rem;
      margin-bottom: 0.35rem;
    }

    .figure-metric {
      color: #94a3b8;
    }

    .figure-value {
      font-weight: 700;
      color: #fff;
      margin-left: 0.35rem;
    }

    .figure-source {
      font-size: 0.85rem;
      color: #94a3b8;
    }

    .source-citation-link {
      color: var(--primary);
      text-decoration: underline;
      font-weight: 500;
      transition: color 0.2s ease;
    }

    .source-citation-link:hover {
      color: #7dd3fc;
    }

    /* Badges */
    .badge {
      display: inline-block;
      font-size: 0.75rem;
      font-weight: 700;
      padding: 0.2rem 0.55rem;
      border-radius: 4px;
      margin-right: 0.35rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .badge-projection {
      background: rgba(168, 85, 247, 0.2);
      color: #c084fc;
      border: 1px solid rgba(168, 85, 247, 0.3);
    }

    .badge-measurement {
      background: rgba(16, 185, 129, 0.2);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.3);
    }

    .badge-single-source {
      background: rgba(245, 158, 11, 0.2);
      color: #fbbf24;
      border: 1px solid rgba(245, 158, 11, 0.3);
    }

    .badge-client-data {
      background: rgba(59, 130, 246, 0.2);
      color: #60a5fa;
      border: 1px solid rgba(59, 130, 246, 0.3);
    }

    .badge-disagreement {
      background: rgba(239, 68, 68, 0.2);
      color: #f87171;
      border: 1px solid rgba(239, 68, 68, 0.3);
    }

    /* Visual Components Styling */
    .visual-metric-cards {
      width: 100%;
    }

    .cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 1.5rem;
      width: 100%;
    }

    .metric-card-item {
      background: var(--surface-card);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px;
      padding: 1.5rem;
      text-align: center;
      transition: transform 0.3s ease, border-color 0.3s ease;
    }

    .metric-card-item:hover {
      transform: translateY(-4px);
      border-color: var(--primary);
    }

    .metric-card-value {
      font-size: 2.2rem;
      font-weight: 800;
      color: #fff;
      line-height: 1.1;
      margin-bottom: 0.5rem;
    }

    .metric-unit {
      font-size: 1rem;
      font-weight: 500;
      color: var(--primary);
    }

    .metric-card-label {
      font-size: 0.9rem;
      color: var(--text-muted);
    }

    /* Comparison Bars SVG */
    .visual-comparison-bars {
      width: 100%;
      display: flex;
      justify-content: center;
    }

    .bars-svg {
      width: 100%;
      max-height: 280px;
    }

    .bar-rect {
      fill: var(--primary);
      transition: width 0.8s cubic-bezier(0.16, 1, 0.3, 1), fill 0.3s ease;
    }

    .bar-group:nth-child(even) .bar-rect {
      fill: #3b82f6;
    }

    .bar-label {
      fill: #e2e8f0;
      font-size: 14px;
      font-weight: 600;
    }

    .bar-value-text {
      fill: #fff;
      font-size: 14px;
      font-weight: 700;
    }

    .axis-line {
      stroke: rgba(255, 255, 255, 0.2);
      stroke-width: 2;
    }

    /* Timeline Evolution SVG */
    .visual-timeline {
      width: 100%;
    }

    .timeline-svg {
      width: 100%;
      max-height: 240px;
    }

    .timeline-axis {
      stroke: rgba(255, 255, 255, 0.2);
      stroke-width: 3;
      stroke-dasharray: 6 4;
    }

    .node-circle {
      fill: var(--surface-card);
      stroke: var(--primary);
      stroke-width: 3;
      transition: r 0.3s ease, fill 0.3s ease;
    }

    .timeline-node.projection .node-circle {
      stroke: var(--accent-projection);
      stroke-dasharray: 4 2;
    }

    .timeline-node.measurement .node-circle {
      stroke: var(--accent-measurement);
    }

    .node-icon {
      fill: #fff;
      font-size: 12px;
    }

    .node-label {
      fill: #cbd5e1;
      font-size: 12px;
      font-weight: 500;
    }

    .node-val {
      fill: #fff;
      font-size: 14px;
      font-weight: 700;
    }

    .node-badge {
      fill: var(--text-muted);
      font-size: 10px;
      font-weight: 600;
    }

    /* Tension Balance */
    .visual-tension-balance {
      width: 100%;
      text-align: center;
    }

    .balance-topic {
      font-size: 1.1rem;
      font-weight: 700;
      color: #fff;
      margin-bottom: 0.5rem;
    }

    .balance-svg {
      width: 100%;
      max-height: 180px;
    }

    .fulcrum {
      fill: #64748b;
    }

    .balance-beam {
      stroke: #cbd5e1;
      stroke-width: 6;
      stroke-linecap: round;
      transition: transform 0.6s ease;
    }

    .pivot-pin {
      fill: var(--primary);
    }

    .pan-string {
      stroke: #94a3b8;
      stroke-width: 2;
    }

    .pan-plate {
      fill: var(--surface-card);
      stroke: var(--border-color);
      stroke-width: 2;
    }

    .balance-sides-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
      margin-top: 1rem;
    }

    .side-card {
      background: var(--surface-card);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      padding: 1rem;
      text-align: left;
    }

    .side-name {
      font-weight: 700;
      font-size: 0.95rem;
      color: #fff;
      margin-bottom: 0.35rem;
    }

    .side-claim {
      font-size: 0.85rem;
      color: #cbd5e1;
      font-style: italic;
    }

    /* Quadrant Matrix */
    .visual-quadrant-matrix {
      width: 100%;
    }

    .quadrant-container {
      width: 100%;
    }

    .quadrant-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
    }

    .quadrant-cell {
      background: var(--surface-card);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      padding: 1.25rem;
      min-height: 90px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      position: relative;
      transition: all 0.3s ease;
    }

    .quadrant-cell.active-verdict {
      border-color: var(--primary);
      background: rgba(56, 189, 248, 0.12);
      box-shadow: 0 0 20px rgba(56, 189, 248, 0.2);
    }

    .q-badge {
      position: absolute;
      top: 6px;
      right: 8px;
      font-size: 0.65rem;
      font-weight: 800;
      color: var(--primary);
      text-transform: uppercase;
    }

    .q-label {
      font-weight: 700;
      font-size: 0.95rem;
      color: #fff;
      margin-bottom: 0.25rem;
    }

    .q-desc {
      font-size: 0.8rem;
      color: var(--text-muted);
    }

    .matrix-axes {
      display: flex;
      justify-content: space-between;
      font-size: 0.8rem;
      color: var(--text-muted);
      font-weight: 600;
      margin-bottom: 1rem;
    }

    .verdict-summary-callout {
      background: rgba(2, 132, 199, 0.15);
      border-left: 3px solid var(--primary);
      padding: 0.75rem 1rem;
      border-radius: 6px;
      font-size: 0.85rem;
      color: #e2e8f0;
    }

    /* Network Flow SVG */
    .visual-network-flow {
      width: 100%;
    }

    .network-svg {
      width: 100%;
      max-height: 200px;
    }

    .flow-link {
      stroke: rgba(255, 255, 255, 0.2);
      stroke-width: 2;
      stroke-dasharray: 4 4;
    }

    .flow-node {
      fill: var(--surface-card);
      stroke: var(--primary);
      stroke-width: 3;
    }

    .flow-node.active {
      fill: var(--primary);
      stroke: #fff;
    }

    .node-text {
      fill: #fff;
      font-size: 11px;
      font-weight: 600;
    }

    /* Citations Footer */
    .story-citations {
      background: #090d16;
      border-top: 1px solid var(--border-color);
      padding: 4rem 1.5rem 6rem;
      margin-top: 6rem;
    }

    .citations-container {
      max-width: 900px;
      margin: 0 auto;
    }

    .citations-heading {
      font-size: 1.5rem;
      font-weight: 700;
      color: #fff;
      margin-bottom: 0.5rem;
    }

    .citations-intro {
      font-size: 1rem;
      color: var(--text-muted);
      margin-bottom: 2rem;
    }

    .citations-list {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .citation-item {
      background: var(--surface-color);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      padding: 1.25rem;
    }

    .citation-title {
      font-weight: 600;
      font-size: 1.05rem;
      color: #fff;
      margin-bottom: 0.25rem;
    }

    .citation-link a {
      color: var(--primary);
      word-break: break-all;
      font-size: 0.9rem;
      text-decoration: underline;
    }

    .citation-meta {
      font-size: 0.85rem;
      color: var(--text-muted);
      margin-top: 0.5rem;
    }

    .badge-primary {
      color: #34d399;
      font-weight: 600;
    }

    /* Responsive adjustments */
    @media (max-width: 900px) {
      .scrolly-container {
        flex-direction: column;
        gap: 2rem;
      }

      .sticky-visual-container {
        position: sticky;
        top: 0;
        width: 100%;
        height: 48vh;
        z-index: 30;
      }

      .scrolling-narrative-container {
        width: 100%;
        padding: 2rem 0;
      }

      .narrative-step {
        min-height: 50vh;
      }

      .story-title {
        font-size: 2rem;
      }
    }
`;
  }

  private renderScript(): string {
    return `
    document.addEventListener('DOMContentLoaded', () => {
      const observerOptions = {
        root: null,
        rootMargin: '-15% 0px -25% 0px',
        threshold: [0.2, 0.6]
      };

      const stepObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const step = entry.target;
            const sceneId = step.getAttribute('data-scene-id');
            const action = step.getAttribute('data-action');
            const stepIndex = step.getAttribute('data-step');
            const caption = step.getAttribute('data-caption');
            const rawPatch = step.getAttribute('data-patch');

            // 1. Highlight active narrative step
            document
              .querySelectorAll(\`.narrative-step[data-scene-id="\${sceneId}"]\`)
              .forEach((s) => s.classList.remove('is-active'));
            step.classList.add('is-active');

            // 2. Update visual caption
            const captionEl = document.getElementById(\`caption-\${sceneId}\`);
            if (captionEl && caption) {
              captionEl.textContent = caption;
            }

            // 3. Update canvas state attributes
            const canvas = document.getElementById(\`visual-\${sceneId}\`);
            if (canvas) {
              canvas.setAttribute('data-active-step', stepIndex || '0');
              canvas.setAttribute('data-active-action', action || '');

              let patch = {};
              try {
                if (rawPatch) patch = JSON.parse(rawPatch);
              } catch (e) {
                // ignore
              }

              // Trigger reactive animations
              applyVisualTransition(canvas, action, patch);
            }
          }
        });
      }, observerOptions);

      document.querySelectorAll('.narrative-step').forEach((step) => {
        stepObserver.observe(step);
      });

      function applyVisualTransition(canvas, action, patch) {
        // SVG Bars reaction
        const bars = canvas.querySelectorAll('.bar-rect');
        if (bars.length > 0) {
          if (action === 'reveal_gap') {
            bars.forEach((b, idx) => {
              const origVal = parseFloat(b.getAttribute('data-value') || '10');
              if (idx === 0) {
                b.style.fill = '#38bdf8';
              } else {
                b.style.fill = '#f59e0b';
              }
            });
          }
        }

        // Timeline nodes reaction
        const nodes = canvas.querySelectorAll('.timeline-node');
        if (nodes.length > 0) {
          if (action === 'highlight_projections') {
            nodes.forEach((n) => {
              if (n.classList.contains('projection')) {
                n.style.opacity = '1';
                n.querySelector('.node-circle').style.strokeWidth = '5px';
              } else {
                n.style.opacity = '0.4';
                n.querySelector('.node-circle').style.strokeWidth = '3px';
              }
            });
          } else if (action === 'highlight_talent' || action === 'highlight_measurements') {
            nodes.forEach((n) => {
              if (n.classList.contains('measurement')) {
                n.style.opacity = '1';
                n.querySelector('.node-circle').style.strokeWidth = '5px';
              } else {
                n.style.opacity = '0.4';
                n.querySelector('.node-circle').style.strokeWidth = '3px';
              }
            });
          }
        }

        // Balance scale reaction
        const beam = canvas.querySelector('.balance-beam-group');
        if (beam && action === 'shift_balance') {
          beam.style.transformOrigin = '250px 120px';
          beam.style.transform = 'rotate(-8deg)';
          beam.style.transition = 'transform 0.8s ease';
        }

        // Metric cards reaction
        const cards = canvas.querySelectorAll('.metric-card-item');
        if (cards.length > 0 && action === 'highlight_comparison') {
          cards.forEach((c) => {
            c.style.borderColor = '#38bdf8';
          });
        }
      }
    });
`;
  }

  async reviseArtifact(
    storyboard: Storyboard,
    artifact: BuiltStoryArtifact,
    evidence: EvidenceBase,
    revisions: RevisionRequest[],
  ): Promise<BuiltStoryArtifact> {
    return this.build(storyboard, evidence);
  }
}
