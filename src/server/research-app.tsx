import http, { type IncomingMessage } from 'node:http';
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { ResearchAnswerPipeline, type ResearchAnswer, type ResearchTrace } from '../orchestrator/research-answer.js';
import type { OpenRouterModel, ModelMetric } from '../adapters/llm/openrouter.js';
import type { ExaResearchTool, ToolMetric } from '../adapters/search/exa.js';
import { LandingPage, AnswerPage } from '../web/pages.js';
import { styles } from '../web/styles.js';

export interface ResearchJob { jobId: string; status: string; result?: ResearchAnswer; error?: string;
  research?: ResearchTrace;
  metrics?: { models: ModelMetric[]; tools: ToolMetric[]; durationMs: number; knownCostUsd: number; costComplete: boolean } }
export interface ResearchAppOptions { model: () => OpenRouterModel; planningModel?: () => OpenRouterModel; tools: () => ExaResearchTool; evidenceDir: string; clientPath?: string }
const document = (content: string, hydrate = false) => `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>GoodQuestion · Investigación con fuentes</title><style>${styles}</style></head><body><div id="root">${content}</div>${hydrate ? '<script src="/assets/client.js" defer></script>' : ''}</body></html>`;
async function body(req: IncomingMessage): Promise<{ text: string }> {
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (Buffer.byteLength(raw) > 10 * 1024 * 1024) throw new Error('El encargo supera 10 MB.'); }
  const data = JSON.parse(raw);
  if (typeof data.text !== 'string' || !data.text.trim()) throw new Error('El encargo no puede estar vacío.');
  return { text: data.text };
}
export function createResearchApp(options: ResearchAppOptions) {
  const jobs = new Map<string, ResearchJob>();
  const execute = async (job: ResearchJob, text: string, model: OpenRouterModel, planningModel: OpenRouterModel, tools: ExaResearchTool) => {
    const started = Date.now();
    try {
      const pipeline = new ResearchAnswerPipeline({ model, planningModel, search: tools, fetcher: tools });
      job.research = { submission: text };
      job.result = await pipeline.run(text, stage => { job.status = stage; }, trace => { job.research = { ...job.research!, ...trace }; });
      job.status = 'completed';
    } catch (err) { job.status = 'failed'; job.error = err instanceof Error ? err.message : 'La investigación falló.'; }
    const models = [...new Set([model, planningModel])].flatMap(m => m.metrics);
    const entries = [...models, ...tools.metrics];
    job.metrics = { models, tools: tools.metrics, durationMs: Date.now() - started,
      knownCostUsd: entries.reduce((sum, e) => sum + (e.costUsd ?? 0), 0), costComplete: entries.every(e => e.costUsd !== null) };
    const terminalStatus = job.status;
    job.status = 'saving';
    try {
      await mkdir(options.evidenceDir, { recursive: true });
      const path = join(options.evidenceDir, `${job.jobId}.json`);
      await writeFile(path + '.tmp', JSON.stringify({ ...job, status: terminalStatus }, null, 2), { mode: 0o600 });
      await rename(path + '.tmp', path);
      job.status = terminalStatus;
    } catch { job.status = 'failed'; job.error = 'No se pudo conservar la evidencia de la investigación.'; }
  };
  return http.createServer(async (req, res) => {
    const path = new URL(req.url ?? '/', 'http://localhost').pathname;
    const json = (status: number, data: unknown) => { res.writeHead(status, { 'content-type': 'application/json', 'X-Robots-Tag': 'noindex, nofollow' }); res.end(JSON.stringify(data)); };
    const html = (status: number, content: string) => { res.writeHead(status, { 'content-type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow' }); res.end(req.method === 'HEAD' ? '' : content); };
    try {
      if ((req.method === 'GET' || req.method === 'HEAD') && path === '/') { html(200, document(renderToString(<LandingPage />), true)); return; }
      if (req.method === 'GET' && path === '/assets/client.js') {
        const js = await readFile(options.clientPath ?? new URL('../../web/client.js', import.meta.url), 'utf8');
        res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' }); res.end(js); return;
      }
      if (req.method === 'POST' && path === '/api/submissions') {
        let submission: { text: string };
        try { submission = await body(req); } catch { json(400, { error: 'El encargo debe ser texto no vacío y menor de 10 MB.' }); return; }
        const model = options.model(); const planningModel = options.planningModel?.() ?? model; const tools = options.tools();
        const job: ResearchJob = { jobId: randomBytes(24).toString('hex'), status: 'queued' };
        jobs.set(job.jobId, job);
        void execute(job, submission.text, model, planningModel, tools);
        json(202, { jobId: job.jobId, status: 'queued' }); return;
      }
      const match = path.match(/^\/(api\/submissions|r)\/([a-f0-9]{48})$/);
      if (match && (req.method === 'GET' || req.method === 'HEAD')) {
        let job = jobs.get(match[2]);
        if (!job) {
          try { job = JSON.parse(await readFile(join(options.evidenceDir, `${match[2]}.json`), 'utf8')) as ResearchJob; }
          catch { json(404, { error: 'Investigación no encontrada.' }); return; }
        }
        if (match[1] === 'api/submissions') { json(200, job); return; }
        if (job.status === 'completed' && job.result) { html(200, document(renderToStaticMarkup(<AnswerPage result={job.result} />))); return; }
        html(job.status === 'failed' ? 502 : 202, document(renderToStaticMarkup(<main className="shell"><h1>{job.status === 'failed' ? 'La investigación falló' : 'Investigación en curso'}</h1><p role="status">{job.error ?? job.status}</p><a href="/">Volver al encargo</a></main>))); return;
      }
      json(404, { error: 'No encontrado.' });
    } catch { json(503, { error: 'Los servicios de investigación no están disponibles. Revisa la configuración local.' }); }
  });
}
