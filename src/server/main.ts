import { createResearchApp } from "./research-app.js";
import {
  OpenRouterModel,
  DEFAULT_MODELS,
  parseReasoningEffort,
} from "../adapters/llm/openrouter.js";
import { ExaResearchTool } from "../adapters/search/exa.js";

export function startServer() {
  const key = (name: string) => {
    const value = process.env[name]?.trim();
    if (!value) throw new Error(`${name} is required`);
    return value;
  };
  const primary = process.env.GOODQUESTION_MODEL?.trim() || DEFAULT_MODELS[0];
  const fallback = process.env.GOODQUESTION_FALLBACK_MODELS?.split(",")
    .map((m) => m.trim())
    .filter(Boolean) ?? [DEFAULT_MODELS[1]];
  const models = [primary, ...fallback];
  const apiKey = key("OPENROUTER_API_KEY");
  const exaKey = key("EXA_API_KEY");
  const stageModels = (
    stage: "planning" | "research" | "storytelling" | "review",
  ) => {
    const override =
      process.env[`GOODQUESTION_${stage.toUpperCase()}_MODEL`]?.trim();
    return override
      ? [override, ...fallback.filter((m) => m !== override)]
      : models;
  };
  const reasoningEffort = parseReasoningEffort(
    process.env.GOODQUESTION_REASONING_EFFORT,
  );
  const model = () =>
    new OpenRouterModel({
      apiKey,
      models: stageModels("research"),
      stage: "research",
      reasoningEffort,
    });
  const planningModel = () =>
    new OpenRouterModel({
      apiKey,
      models: stageModels("planning"),
      stage: "planning",
      reasoningEffort,
    });
  const storytellingModel = () =>
    new OpenRouterModel({
      apiKey,
      models: stageModels("storytelling"),
      stage: "storytelling",
      reasoningEffort,
    });
  const reviewModel = () =>
    new OpenRouterModel({
      apiKey,
      models: stageModels("review"),
      stage: "review",
      reasoningEffort,
    });
  model();
  planningModel();
  storytellingModel();
  reviewModel();
  const server = createResearchApp({
    model,
    planningModel,
    storytellingModel,
    reviewModel,
    tools: () => new ExaResearchTool({ apiKey: exaKey }),
    evidenceDir: process.env.GOODQUESTION_EVIDENCE_DIR ?? "data/research",
    clientPath: "dist/web/client.js",
  });
  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 0 || port > 65535)
    throw new Error("Invalid PORT");
  server.listen(port, () =>
    console.log(
      `GoodQuestion investigación: http://localhost:${port} · ${models.join(" → ")} · Exa Auto`,
    ),
  );
  return server;
}
startServer();
