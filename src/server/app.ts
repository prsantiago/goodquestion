import http, {
  type IncomingMessage,
  type ServerResponse,
  type Server,
} from "node:http";
import type { EmailTransport } from "../adapters/email/index.js";
import type { StoryJobStore } from "../adapters/storage/job-store.js";
import { InMemoryJobStore } from "../adapters/storage/job-store.js";
import { MockEmailTransport } from "../adapters/email/index.js";
import type { ResearchPipeline } from "../orchestrator/pipeline.js";
import { AsyncStoryRunner } from "./runner.js";
import { type ServerConfig, getServerConfig } from "./config.js";

export interface AppOptions {
  store?: StoryJobStore;
  emailTransport?: EmailTransport;
  pipeline?: ResearchPipeline;
  runner?: AsyncStoryRunner;
  config?: ServerConfig;
  getConfig?: () => ServerConfig;
}

function parseBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      // Cap at 10MB
      if (raw.length > 10 * 1024 * 1024) {
        req.destroy();
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      const contentType = req.headers["content-type"] || "";
      if (contentType.includes("application/json")) {
        try {
          resolve(JSON.parse(raw));
        } catch {
          resolve({});
        }
      } else if (contentType.includes("application/x-www-form-urlencoded")) {
        const params = new URLSearchParams(raw);
        const obj: Record<string, unknown> = {};
        for (const [key, val] of params.entries()) {
          obj[key] = val;
        }
        resolve(obj);
      } else {
        resolve({ text: raw });
      }
    });
    req.on("error", reject);
  });
}

const LANDING_PAGE_HTML = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GoodQuestion — De una pregunta a una historia visual investigada</title>
  <style>
    :root {
      --bg: #0f172a;
      --card-bg: #1e293b;
      --border: rgba(255, 255, 255, 0.1);
      --text: #f8fafc;
      --text-muted: #94a3b8;
      --primary: #38bdf8;
      --primary-hover: #0284c7;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background-color: var(--bg);
      color: var(--text);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 2rem 1.5rem;
    }
    .container {
      max-width: 680px;
      width: 100%;
    }
    .header {
      margin-bottom: 2rem;
      text-align: center;
    }
    .badge {
      display: inline-block;
      background: rgba(56, 189, 248, 0.15);
      color: var(--primary);
      padding: 0.3rem 0.8rem;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 600;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      margin-bottom: 1rem;
    }
    h1 {
      font-size: 2.2rem;
      font-weight: 800;
      line-height: 1.25;
      margin-bottom: 0.75rem;
      background: linear-gradient(135deg, #ffffff 0%, #cbd5e1 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    p.subtitle {
      color: var(--text-muted);
      font-size: 1.05rem;
      line-height: 1.5;
    }
    .form-card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 1.75rem;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
    }
    label {
      display: block;
      font-size: 0.9rem;
      font-weight: 600;
      color: #cbd5e1;
      margin-bottom: 0.5rem;
    }
    textarea {
      width: 100%;
      min-height: 220px;
      background: #0f172a;
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 1rem;
      font-size: 1rem;
      font-family: inherit;
      color: var(--text);
      line-height: 1.6;
      resize: vertical;
      margin-bottom: 1.25rem;
      outline: none;
      transition: border-color 0.2s;
    }
    textarea:focus {
      border-color: var(--primary);
      box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.2);
    }
    button[type="submit"] {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      padding: 0.9rem 1.5rem;
      background: var(--primary);
      color: #0f172a;
      font-size: 1rem;
      font-weight: 700;
      border: none;
      border-radius: 10px;
      cursor: pointer;
      transition: background-color 0.2s, transform 0.1s;
    }
    button[type="submit"]:hover {
      background: var(--primary-hover);
      color: #fff;
    }
    button[type="submit"]:active {
      transform: scale(0.99);
    }
    .confirmation {
      display: none;
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.3);
      color: #6ee7b7;
      border-radius: 10px;
      padding: 1.25rem;
      margin-top: 1rem;
      text-align: center;
      line-height: 1.5;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="badge">GoodQuestion MVP</div>
      <h1>De una pregunta a una historia visual investigada</h1>
      <p class="subtitle">Escribe tu pregunta, el contexto, la audiencia o pega datos en CSV. Puedes cerrar la ventana inmediatamente tras enviar.</p>
    </div>

    <div class="form-card">
      <form id="submission-form" action="/api/submissions" method="POST">
        <label for="prompt-text">Encargo de investigación:</label>
        <textarea id="prompt-text" name="text" placeholder="Ejemplo:
¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?

Audiencia: Consejo Asesor de Innovación.
Ámbito: Unión Europea y EEUU.
Datos propios de inversiones:
Año,Inversion,Participadas
2023,1200000,4" required></textarea>
        <button type="submit">Iniciar Investigación</button>
      </form>
      <div id="confirmation-box" class="confirmation">
        <strong>Encargo recibido con éxito.</strong><br>
        La investigación continuará en segundo plano. Puedes cerrar esta ventana.
      </div>
    </div>
  </div>

  <script>
    const form = document.getElementById('submission-form');
    const confirmation = document.getElementById('confirmation-box');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = document.getElementById('prompt-text').value;
      if (!text.trim()) return;

      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Enviando...';

      try {
        const res = await fetch('/api/submissions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text })
        });
        if (res.ok) {
          form.style.display = 'none';
          confirmation.style.display = 'block';
        } else {
          alert('Error al enviar el encargo.');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Iniciar Investigación';
        }
      } catch (err) {
        alert('Error de conexión.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Iniciar Investigación';
      }
    });
  </script>
</body>
</html>`;

export function createApp(options: AppOptions = {}): Server {
  const store = options.store ?? new InMemoryJobStore();
  const emailTransport = options.emailTransport ?? new MockEmailTransport();

  const resolveConfig = (): ServerConfig => {
    if (options.getConfig) return options.getConfig();
    if (options.config) return options.config;
    try {
      return getServerConfig();
    } catch {
      return {
        deliveryEmail: "default-recipient@goodquestion.test",
        baseUrl: "http://localhost:3000",
        port: 3000,
      };
    }
  };

  const getRunner = (): AsyncStoryRunner => {
    if (options.runner) return options.runner;
    if (!options.pipeline) {
      throw new Error(
        "AsyncStoryRunner requires a ResearchPipeline when runner is not pre-configured.",
      );
    }
    return new AsyncStoryRunner({
      store,
      emailTransport,
      pipeline: options.pipeline,
      config: resolveConfig(),
    });
  };

  const server = http.createServer(
    async (req: IncomingMessage, res: ServerResponse) => {
      const url = new URL(
        req.url || "/",
        `http://${req.headers.host || "localhost"}`,
      );
      const pathname = url.pathname;
      const method = (req.method || "GET").toUpperCase();

      // 1. GET / HEAD / -> Single-input landing page
      if ((method === "GET" || method === "HEAD") && pathname === "/") {
        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "X-Content-Type-Options": "nosniff",
        });
        if (method === "HEAD") {
          res.end();
          return;
        }
        res.end(LANDING_PAGE_HTML);
        return;
      }

      // 2. POST /api/submissions -> Async submission
      if (method === "POST" && pathname === "/api/submissions") {
        try {
          const body = await parseBody(req);
          const text = typeof body.text === "string" ? body.text.trim() : "";

          if (!text) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(
              JSON.stringify({ error: "El encargo no puede estar vacío." }),
            );
            return;
          }

          const runner = getRunner();
          const job = await runner.enqueue(text);

          res.writeHead(202, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              jobId: job.id,
              status: "queued",
              message: "Encargo recibido y en proceso.",
            }),
          );
        } catch (err) {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Internal server error" }));
        }
        return;
      }

      // 3. GET / HEAD /s/:storyId -> Story display
      const storyMatch = pathname.match(/^\/s\/([^/]+)$/);
      if ((method === "GET" || method === "HEAD") && storyMatch) {
        const storyId = storyMatch[1];
        const artifact = await store.getArtifact(storyId);

        if (!artifact) {
          res.writeHead(404, {
            "Content-Type": "text/html; charset=utf-8",
            "X-Robots-Tag": "noindex, nofollow",
          });
          res.end(
            '<!DOCTYPE html><html><head><meta name="robots" content="noindex, nofollow"><title>Historia no encontrada</title></head><body><h1>404 — Historia no encontrada</h1><p>El enlace solicitado no existe o aún está en preparación.</p></body></html>',
          );
          return;
        }

        // Ensure noindex meta tag is present
        let html = artifact.html;
        if (
          !html.includes('<meta name="robots" content="noindex, nofollow">')
        ) {
          html = html.replace(
            /<head>/i,
            '<head>\n  <meta name="robots" content="noindex, nofollow">',
          );
        }

        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "X-Robots-Tag": "noindex, nofollow",
        });
        if (method === "HEAD") {
          res.end();
          return;
        }
        res.end(html);
        return;
      }

      // 4. All other endpoints (including /stories, /s, /s/) -> 404 Not Found without listing
      res.writeHead(404, {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
      });
      res.end("Not Found");
    },
  );

  return server;
}
