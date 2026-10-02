import { describe, it, expect } from 'vitest';
import { OpenRouterModel } from '../../src/adapters/llm/openrouter.js';
import { ExaResearchTool } from '../../src/adapters/search/exa.js';

describe('Servicios reales de investigación', () => {
  it('continúa con el fallback tras un fallo del principal y registra el modelo efectivo', async () => {
    const called: string[] = [];
    const model = new OpenRouterModel({ apiKey: 'test', models: ['qwen/qwen3.8-27b:free', 'openai/gpt-6-luna'],
      invoke: async (id) => {
        called.push(id);
        if (called.length === 1) throw new Error('quota');
        return { text: '{"answer":42}', inputTokens: 12, outputTokens: 8, costUsd: 0.002 };
      } });
    expect(await model.generateStructured('Pregunta')).toEqual({ answer: 42 });
    expect(called).toEqual(['qwen/qwen3.8-27b:free', 'openai/gpt-6-luna']);
    expect(model.metrics).toMatchObject([{ status: 'failed' }, { model: 'openai/gpt-6-luna', status: 'completed', inputTokens: 12, costUsd: 0.002 }]);
  });

  it('hace observable el fallo de toda la lista sin respuesta predeterminada', async () => {
    const model = new OpenRouterModel({ apiKey: 'test', invoke: async () => { throw new Error('unavailable'); } });
    await expect(model.generateStructured('Pregunta')).rejects.toThrow('All authorized models failed');
    expect(model.metrics).toHaveLength(2);
  });

  it('usa Exa Auto y lee texto documental, sin convertir errores en búsquedas vacías', async () => {
    const bodies: unknown[] = [];
    const tool = new ExaResearchTool({ apiKey: 'test', fetchFn: async (url, init) => {
      bodies.push(JSON.parse(init!.body as string));
      return new Response(JSON.stringify({ results: [{ url: 'https://example.org/report', title: 'Informe', text: String(url).endsWith('/contents') ? 'La medición de consumo fue 42 kWh en 2025.' : undefined }] }));
    } });
    expect(await tool.search('consumo')).toHaveLength(1);
    expect((await tool.fetchPage('https://example.org/report')).content).toContain('42 kWh');
    expect(bodies).toEqual([{ query: 'consumo', type: 'auto', numResults: 5, contents: { text: true } }, { ids: ['https://example.org/report'], text: true }]);
    const failing = new ExaResearchTool({ apiKey: 'test', fetchFn: async () => new Response('', { status: 503 }) });
    await expect(failing.search('consumo')).rejects.toThrow('Exa search failed (503)');
  });
});
