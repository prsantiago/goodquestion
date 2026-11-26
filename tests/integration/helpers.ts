import { expect } from "vitest";
import type { AddressInfo } from "node:net";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createResearchApp } from "../../src/server/research-app.js";
import type { OpenRouterModel } from "../../src/adapters/llm/openrouter.js";
import type { ExaResearchTool } from "../../src/adapters/search/exa.js";

export async function startTestApp(options: {
  model: () => OpenRouterModel;
  planningModel?: () => OpenRouterModel;
  storytellingModel?: () => OpenRouterModel;
  reviewModel?: () => OpenRouterModel;
  tools: () => ExaResearchTool;
  prefix?: string;
}) {
  const evidenceDir = await mkdtemp(
    join(tmpdir(), options.prefix ?? "gq-test-"),
  );
  const server = createResearchApp({
    model: options.model,
    planningModel: options.planningModel,
    storytellingModel: options.storytellingModel,
    reviewModel: options.reviewModel,
    tools: options.tools,
    evidenceDir,
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    evidenceDir,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

export async function submitAndWait(baseUrl: string, text: string) {
  const submitRes = await fetch(`${baseUrl}/api/submissions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text }),
  });
  expect(submitRes.status).toBe(202);
  const { jobId, status, storyUrl } = (await submitRes.json()) as {
    jobId: string;
    status: string;
    storyUrl: string;
  };
  expect(status).toBe("queued");
  expect(storyUrl).toBe(`/r/${jobId}`);

  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${baseUrl}/api/submissions/${jobId}`);
    const job = (await res.json()) as Record<string, unknown>;
    if (job.status === "completed" || job.status === "failed") {
      return { jobId, storyUrl, job };
    }
    await new Promise((r) => setTimeout(r, 15));
  }
  throw new Error("Timed out waiting for job");
}
