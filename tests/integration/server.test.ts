import { describe, it, expect, beforeEach, afterEach } from "vitest";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { createApp } from "../../src/server/app.js";
import { AsyncStoryRunner } from "../../src/server/runner.js";
import { InMemoryJobStore } from "../../src/adapters/storage/job-store.js";
import { MockEmailTransport } from "../../src/adapters/email/index.js";
import {
  MockSearchTool,
  MockPageFetcher,
} from "../../src/adapters/search/mock-search.js";
import { ResearchPipeline } from "../../src/orchestrator/pipeline.js";
import type { ServerConfig } from "../../src/server/config.js";

describe("Slice 3: HTTP Server & Async Background Runner", () => {
  let server: Server;
  let baseUrl: string;
  let store: InMemoryJobStore;
  let emailTransport: MockEmailTransport;
  let runner: AsyncStoryRunner;
  let config: ServerConfig;

  beforeEach(async () => {
    store = new InMemoryJobStore();
    emailTransport = new MockEmailTransport();

    const searchTool = new MockSearchTool([
      {
        queryPattern: /.*/,
        results: [
          {
            title: "Report on Technology Investment",
            url: "https://example.com/tech-report",
            snippet: "European AI funding was €11B compared to US $67B.",
            sourceDomain: "example.com",
          },
        ],
      },
    ]);

    const pageFetcher = new MockPageFetcher(
      new Map([
        [
          "https://example.com/tech-report",
          {
            url: "https://example.com/tech-report",
            title: "Report on Technology Investment",
            content: "European AI funding reached €11B.",
            fetchedAt: new Date(),
            httpStatus: 200,
          },
        ],
      ]),
    );

    const pipeline = new ResearchPipeline({
      searchTool,
      pageFetcher,
    });

    // Start on port 0 (ephemeral port)
    server = createApp({
      store,
      emailTransport,
      pipeline,
      getConfig: () => config,
    });

    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        config = {
          deliveryEmail: "fixed-delivery@goodquestion.test",
          baseUrl,
          port: addr.port,
        };
        runner = new AsyncStoryRunner({
          store,
          emailTransport,
          pipeline,
          config,
        });
        resolve();
      });
    });
  });

  afterEach(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  describe("GET / (Single Input Landing)", () => {
    it("serves the single-input page with textarea and submit, and no email or account fields", async () => {
      const res = await fetch(`${baseUrl}/`);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toContain("text/html");

      const body = await res.text();
      // Must contain textarea and submit button
      expect(body).toContain("<textarea");
      expect(body).toMatch(
        /<button[^>]*type=["']submit["']|<input[^>]*type=["']submit["']/i,
      );

      // Must NOT contain email field, account/login, or tracking dashboard
      expect(body).not.toContain('type="email"');
      expect(body).not.toContain('name="email"');
      expect(body).not.toContain("Iniciar sesión");
      expect(body).not.toContain("Crear cuenta");
      expect(body).not.toContain("Historial de encargos");
    });
  });

  describe("POST /api/submissions (Async Job Ingestion)", () => {
    it("accepts raw question text and responds with 202 Accepted immediately without blocking", async () => {
      const startTime = Date.now();
      const res = await fetch(`${baseUrl}/api/submissions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "¿Cuál es el estado de la adopción de IA en Europa?",
        }),
      });
      const elapsed = Date.now() - startTime;

      expect(res.status).toBe(202);
      expect(elapsed).toBeLessThan(200); // Immediate non-blocking response

      const data = await res.json();
      expect(data.jobId).toBeDefined();
      expect(data.status).toBe("queued");

      const storedJob = await store.getJob(data.jobId);
      expect(storedJob).toBeDefined();
      expect(storedJob?.rawText).toBe(
        "¿Cuál es el estado de la adopción de IA en Europa?",
      );
    });

    it("rejects submissions with empty or whitespace-only text with 400 Bad Request", async () => {
      const res = await fetch(`${baseUrl}/api/submissions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "   " }),
      });
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBeDefined();
    });
  });

  describe("GET /s/:storyId (Story Delivery & No-Index Directives)", () => {
    it("serves story with X-Robots-Tag: noindex, nofollow and meta robots noindex tag", async () => {
      // Manually seed an artifact in store
      const storyId = "unguessable-story-slug-1234567890";
      await store.saveArtifact(storyId, {
        storyId,
        title: "Historia de Prueba",
        html: "<!DOCTYPE html><html><head><title>Historia</title></head><body><h1>Historia de Prueba</h1></body></html>",
        stats: {
          sceneCount: 3,
          visualCount: 2,
          citationCount: 4,
          builtAt: new Date(),
        },
      });

      const res = await fetch(`${baseUrl}/s/${storyId}`);
      expect(res.status).toBe(200);

      // Verify X-Robots-Tag header
      const robotsHeader = res.headers.get("x-robots-tag");
      expect(robotsHeader).toBeDefined();
      expect(robotsHeader?.toLowerCase()).toContain("noindex");
      expect(robotsHeader?.toLowerCase()).toContain("nofollow");

      // Verify meta tag in HTML content
      const html = await res.text();
      expect(html).toContain(
        '<meta name="robots" content="noindex, nofollow">',
      );
      expect(html).toContain("Historia de Prueba");
    });

    it("returns 404 Not Found for non-existent story ID with noindex header", async () => {
      const res = await fetch(`${baseUrl}/s/non-existent-id-9999`);
      expect(res.status).toBe(404);
      expect(res.headers.get("x-robots-tag")?.toLowerCase()).toContain(
        "noindex",
      );
    });

    it("returns 404 for public listing endpoints (no public directory)", async () => {
      const res1 = await fetch(`${baseUrl}/stories`);
      expect(res1.status).toBe(404);

      const res2 = await fetch(`${baseUrl}/s`);
      expect(res2.status).toBe(404);

      const res3 = await fetch(`${baseUrl}/s/`);
      expect(res3.status).toBe(404);
    });
  });

  describe("Background Runner Execution & Email Dispatch", () => {
    it("executes background pipeline, publishes story at unguessable URL, and emails fixed recipient", async () => {
      const job = await store.createJob(
        "¿Cómo evoluciona la inversión en IA?",
        config.deliveryEmail,
      );

      // Execute runner
      await runner.processJob(job.id);

      // Verify job completed in store
      const completedJob = await store.getJob(job.id);
      expect(completedJob?.status).toBe("completed");
      expect(completedJob?.storyId).toBeDefined();
      expect(completedJob?.storyUrl).toBeDefined();
      expect(completedJob?.storyUrl).toContain(`${baseUrl}/s/`);

      // Verify artifact saved and retrievable
      const storyId = completedJob!.storyId!;
      const artifact = await store.getArtifact(storyId);
      expect(artifact).toBeDefined();
      expect(artifact?.html).toContain('class="story-scene"');

      // Verify email was sent to fixed recipient
      const sentEmails = emailTransport.getSentEmails();
      expect(sentEmails).toHaveLength(1);
      const email = sentEmails[0];
      expect(email.to).toBe(config.deliveryEmail);
      expect(email.subject).toContain("Tu historia visual está lista");
      expect(email.text).toContain(completedJob!.storyUrl!);
      expect(email.html).toContain(completedJob!.storyUrl!);

      // Verify fetching the story URL returns 200 with noindex
      const storyRes = await fetch(completedJob!.storyUrl!);
      expect(storyRes.status).toBe(200);
      expect(storyRes.headers.get("x-robots-tag")?.toLowerCase()).toContain(
        "noindex",
      );
    });
  });
});
