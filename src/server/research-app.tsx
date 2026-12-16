import http, { type IncomingMessage } from "node:http";
import { readFile } from "node:fs/promises";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { ResearchJobs, type ResearchJobOptions } from "./research-jobs.js";
import { LandingPage } from "../web/pages.js";
import { StoryPage } from "../web/story-page.js";
import { styles } from "../web/styles.js";
import { visualStyles } from "../web/styles-visuals.js";

export interface ResearchAppOptions extends ResearchJobOptions {
  clientPath?: string;
}

const FONT_LINKS =
  '<link rel="preconnect" href="https://fonts.googleapis.com">' +
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
  '<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=Source+Serif+4:wght@600;700&display=swap" rel="stylesheet">';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function serializeJsonForScript(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function renderDocument(options: {
  content: string;
  title?: string;
  hydrate?: boolean;
  storyPayload?: unknown;
}): string {
  const title = escapeHtml(
    options.title ?? "GoodQuestion · Evidence-backed briefing",
  );
  const payloadScript =
    options.storyPayload !== undefined
      ? `<script id="gq-story-data" type="application/json">${serializeJsonForScript(options.storyPayload)}</script>`
      : "";
  const clientScript = options.hydrate
    ? '<script src="/assets/client.js" defer></script>'
    : "";
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>${title}</title>${FONT_LINKS}<style>${styles}\n${visualStyles}</style></head><body><div id="root">${options.content}</div>${payloadScript}${clientScript}</body></html>`;
}

async function body(req: IncomingMessage): Promise<{ text: string }> {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (Buffer.byteLength(raw) > 10 * 1024 * 1024)
      throw new Error("Submission exceeds 10 MB.");
  }
  const data = JSON.parse(raw);
  if (typeof data.text !== "string" || !data.text.trim())
    throw new Error("Submission cannot be empty.");
  return { text: data.text };
}

export function createResearchApp(options: ResearchAppOptions) {
  const jobs = new ResearchJobs(options);
  return http.createServer(async (req, res) => {
    const path = new URL(req.url ?? "/", "http://localhost").pathname;
    const json = (status: number, data: unknown) => {
      res.writeHead(status, {
        "content-type": "application/json",
        "X-Robots-Tag": "noindex, nofollow",
      });
      res.end(JSON.stringify(data));
    };
    const html = (status: number, content: string) => {
      res.writeHead(status, {
        "content-type": "text/html; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
      });
      res.end(req.method === "HEAD" ? "" : content);
    };
    try {
      if ((req.method === "GET" || req.method === "HEAD") && path === "/") {
        html(
          200,
          renderDocument({
            content: renderToString(<LandingPage />),
            hydrate: true,
          }),
        );
        return;
      }
      if (req.method === "GET" && path === "/assets/client.js") {
        const js = await readFile(
          options.clientPath ?? new URL("../../web/client.js", import.meta.url),
          "utf8",
        );
        res.writeHead(200, {
          "content-type": "text/javascript; charset=utf-8",
        });
        res.end(js);
        return;
      }
      if (req.method === "POST" && path === "/api/submissions") {
        let submission: { text: string };
        try {
          submission = await body(req);
        } catch {
          json(400, {
            error: "Submission must be non-empty text under 10 MB.",
          });
          return;
        }
        json(202, jobs.submit(submission.text));
        return;
      }
      const match = path.match(/^\/(api\/submissions|r)\/([a-f0-9]{48})$/);
      if (match && (req.method === "GET" || req.method === "HEAD")) {
        const job = await jobs.get(match[2]);
        if (!job) {
          json(404, { error: "Investigation not found." });
          return;
        }
        if (match[1] === "api/submissions") {
          json(200, job);
          return;
        }
        if (job.status === "completed" && job.result) {
          const storyTitle =
            job.result.storyboard?.brief.headline ?? job.result.evidence.title;
          html(
            200,
            renderDocument({
              content: renderToString(<StoryPage result={job.result} />),
              title: `${storyTitle} · GoodQuestion`,
              hydrate: true,
              storyPayload: job.result,
            }),
          );
          return;
        }
        html(
          job.status === "failed" ? 502 : 202,
          renderDocument({
            content: renderToStaticMarkup(
              <main className="vc-root">
                <header className="vc-topbar">
                  <a className="vc-brand" href="/">
                    GoodQuestion
                  </a>
                </header>
                <section className="vc-desk-box">
                  <h1 className="vc-landing-title">
                    {job.status === "failed"
                      ? "Investigation failed"
                      : "Investigation in progress"}
                  </h1>
                  <p
                    className={
                      job.status === "failed" ? "vc-error" : "vc-status"
                    }
                    role={job.status === "failed" ? "alert" : "status"}
                  >
                    {job.error ?? job.status}
                  </p>
                  <p>
                    <a className="vc-link-btn" href="/">
                      Back to submission
                    </a>
                  </p>
                </section>
              </main>,
            ),
          }),
        );
        return;
      }
      json(404, { error: "Not found." });
    } catch {
      json(503, {
        error:
          "Research services are unavailable. Check your local configuration.",
      });
    }
  });
}
