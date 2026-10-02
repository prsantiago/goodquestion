import { createApp } from './app.js';
import { ResearchPipeline } from '../orchestrator/pipeline.js';
import { InMemoryJobStore } from '../adapters/storage/job-store.js';
import { MockEmailTransport } from '../adapters/email/index.js';
import { getServerConfig } from './config.js';
import { MockSearchTool, MockPageFetcher } from '../adapters/search/mock-search.js';
import { LiveSearchTool, LivePageFetcher } from '../adapters/search/live-search.js';
import { AnthropicModel, FetchModel } from '../adapters/llm/live-model.js';
import type { ModelAdapter } from '../domain/model.js';

export function startServer() {
  // In local manual development, default to a sample email if not set in environment
  if (!process.env.GOODQUESTION_DELIVERY_EMAIL) {
    process.env.GOODQUESTION_DELIVERY_EMAIL = 'tucorreo@ejemplo.com';
  }
  const config = getServerConfig();
  const store = new InMemoryJobStore();

  // Search & Fetch tooling: live if keys are provided, otherwise fixture-backed mock
  const hasLiveSearch = Boolean(
    process.env.EXA_API_KEY?.trim() ||
      process.env.BRAVE_SEARCH_API_KEY?.trim() ||
      process.env.TAVILY_API_KEY?.trim() ||
      process.env.SERPER_API_KEY?.trim()
  );
  const searchTool = hasLiveSearch ? new LiveSearchTool() : new MockSearchTool();
  const pageFetcher = hasLiveSearch ? new LivePageFetcher() : new MockPageFetcher();

  // LLM Model: live if token is available
  let model: ModelAdapter | undefined;
  if (process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_API_KEY) {
    model = new AnthropicModel({
      apiKey: process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_API_KEY,
    });
  } else if (process.env.OPENAI_API_KEY) {
    model = new FetchModel({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  const pipeline = new ResearchPipeline({
    searchTool,
    pageFetcher,
    model,
  });

  // Email transport: logs to console in development / mock mode so the story URL is clickable
  const emailTransport = new MockEmailTransport();

  const server = createApp({
    store,
    emailTransport,
    pipeline,
    config,
  });

  server.listen(config.port, () => {
    console.log('\n======================================================');
    console.log(`🚀 GoodQuestion MVP Server activo en: http://localhost:${config.port}`);
    console.log(`📧 Destinatario configurado: ${config.deliveryEmail}`);
    const searchProvider = process.env.EXA_API_KEY?.trim() ? 'Exa' : 'Live Web Search';
    console.log(`🔎 Motor de búsqueda: ${hasLiveSearch ? searchProvider : 'Mock Search Fixtures'}`);
    console.log(`🤖 Modelo LLM: ${model ? 'Live AI Model' : 'Deterministic Rule Engine'}`);
    console.log('======================================================\n');
    console.log('Para probar la aplicación:');
    console.log(`1. Abre http://localhost:${config.port} en tu navegador.`);
    console.log('2. Escribe una pregunta y haz clic en "Iniciar Investigación".');
    console.log('3. En unos instantes verás el enlace de la historia visual aquí en la consola.\n');
  });

  return server;
}

// Start if executed directly
startServer();
