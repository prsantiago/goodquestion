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

describe("Slice 4: End-to-End Async Delivery & Complex Pilot Acceptance", () => {
  let server: Server;
  let baseUrl: string;
  let store: InMemoryJobStore;
  let emailTransport: MockEmailTransport;
  let runner: AsyncStoryRunner;
  let currentDeliveryEmail: string;

  const searchTool = new MockSearchTool([
    {
      queryPattern: /investment|capital|venture|data report/i,
      results: [
        {
          title: "Stanford HAI AI Index Report 2024: Capital Flows",
          url: "https://aiindex.stanford.edu/2024/investment",
          snippet:
            "US private AI investment reached $67.2B in 2023, while the European Union recorded $11.0B and China $7.8B.",
          sourceDomain: "aiindex.stanford.edu",
          publishedDate: "2024-04-15",
        },
        {
          title: "Gartner Enterprise AI Forecast 2027",
          url: "https://gartner.com/forecasts/ai-2027",
          snippet:
            "Worldwide AI spending is projected to reach $297B by 2027, with Europe capturing 22% of total enterprise adoption.",
          sourceDomain: "gartner.com",
          publishedDate: "2024-02-10",
        },
      ],
    },
    {
      queryPattern: /talent|migration|academic|peer reviewed/i,
      results: [
        {
          title: "OECD AI Talent and Human Capital Observatory",
          url: "https://oecd.ai/talent-migration-2024",
          snippet:
            "European institutions educated 32% of elite global AI researchers, although 48% migrated to US technology firms.",
          sourceDomain: "oecd.ai",
          publishedDate: "2024-03-01",
        },
      ],
    },
    {
      queryPattern:
        /contrarian|debate|strengths|counterarguments|open weights|mistral/i,
      results: [
        {
          title: "Hugging Face & CNRS Open Weights Benchmark",
          url: "https://huggingface.co/blog/eu-open-weights",
          snippet:
            "European AI labs like Mistral AI lead in open-weight models, rivaling proprietary US frontier architectures with superior efficiency.",
          sourceDomain: "huggingface.co",
          publishedDate: "2024-05-12",
        },
      ],
    },
    {
      queryPattern: /benchmark|cost comparison|client/i,
      results: [
        {
          title: "European AI Startup Benchmark Report",
          url: "https://stateofeuropeantech.com/2024",
          snippet:
            "European early-stage AI funding rounds averaged $3.5M in 2023, showing resilience despite macroeconomic headwinds.",
          sourceDomain: "stateofeuropeantech.com",
          publishedDate: "2024-01-20",
        },
      ],
    },
  ]);

  const pageFetcher = new MockPageFetcher(
    new Map([
      [
        "https://aiindex.stanford.edu/2024/investment",
        {
          url: "https://aiindex.stanford.edu/2024/investment",
          title: "Stanford HAI AI Index Report 2024",
          content:
            "Measured empirical figures: US private AI investment reached $67.2B in 2023. European Union invested $11.0B.",
          fetchedAt: new Date(),
          httpStatus: 200,
        },
      ],
      [
        "https://gartner.com/forecasts/ai-2027",
        {
          url: "https://gartner.com/forecasts/ai-2027",
          title: "Gartner Enterprise AI Forecast 2027",
          content:
            "Projection analysis: Global spending projected to reach $297B by 2027.",
          fetchedAt: new Date(),
          httpStatus: 200,
        },
      ],
      [
        "https://oecd.ai/talent-migration-2024",
        {
          url: "https://oecd.ai/talent-migration-2024",
          title: "OECD AI Talent",
          content: "Europe educates 32% of top-tier AI researchers worldwide.",
          fetchedAt: new Date(),
          httpStatus: 200,
        },
      ],
      [
        "https://huggingface.co/blog/eu-open-weights",
        {
          url: "https://huggingface.co/blog/eu-open-weights",
          title: "Open Weights Benchmark",
          content:
            "Open-weight foundation models produced in Europe demonstrate frontier performance.",
          fetchedAt: new Date(),
          httpStatus: 200,
        },
      ],
      [
        "https://stateofeuropeantech.com/2024",
        {
          url: "https://stateofeuropeantech.com/2024",
          title: "State of European Tech",
          content:
            "Early stage startups show strong retention and growing unit economics.",
          fetchedAt: new Date(),
          httpStatus: 200,
        },
      ],
    ]),
  );

  beforeEach(async () => {
    store = new InMemoryJobStore();
    emailTransport = new MockEmailTransport();
    currentDeliveryEmail = "ai-strategy-director@enterprise.test";

    const pipeline = new ResearchPipeline({
      searchTool,
      pageFetcher,
    });

    const getConfig = (): ServerConfig => ({
      deliveryEmail: currentDeliveryEmail,
      baseUrl,
      port: 0,
    });

    runner = new AsyncStoryRunner({
      store,
      emailTransport,
      pipeline,
      config: getConfig,
    });

    server = createApp({
      store,
      emailTransport,
      pipeline,
      runner,
      getConfig,
    });

    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterEach(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  it("validates complete pilot: submit brief, disconnect, background pipeline completes, story delivered by unguessable URL and email", async () => {
    const complexPilotBrief = `¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?

Queremos presentar este análisis al consejo asesor de innovación para orientar nuestra estrategia de inversión y alianzas tecnológicas.
Audiencia: Consejo Asesor de Innovación y Directores de Estrategia.
Ámbito geográfico: Unión Europea, Estados Unidos y China.
Periodo: 2021 a 2024.

Datos propios de nuestra cartera de inversiones piloto en IA en Europa:
Año,Fondo,InversionEur,Participadas
2022,Fondo_Semilla,1200000,4
2023,Fondo_Crecimiento,4500000,3
2024,Fondo_DeepTech,8000000,2

¿Está justificado el pesimismo general sobre la posición europea o existen nichos competitivos relevantes?`;

    // 1. Submit brief to HTTP endpoint
    const postRes = await fetch(`${baseUrl}/api/submissions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: complexPilotBrief }),
    });

    // 2. Immediate non-blocking response confirmed (browser can close now)
    expect(postRes.status).toBe(202);
    const postData = await postRes.json();
    const jobId = postData.jobId;
    expect(jobId).toBeDefined();

    // 3. Await background job processing to completion
    // The background task runs autonomously
    let completedJob = await store.getJob(jobId);
    let attempts = 0;
    while (completedJob?.status !== "completed" && attempts < 50) {
      await new Promise((r) => setTimeout(r, 50));
      completedJob = await store.getJob(jobId);
      attempts++;
    }

    expect(completedJob?.status).toBe("completed");
    const storyId = completedJob!.storyId!;
    const storyUrl = completedJob!.storyUrl!;

    // 4. Unguessable URL verification (cryptographic entropy >= 128 bits)
    expect(storyId.length).toBeGreaterThanOrEqual(22);
    expect(storyUrl).toBe(`${baseUrl}/s/${storyId}`);

    // 5. Email Notification verification
    const sentEmails = emailTransport.getSentEmails();
    expect(sentEmails).toHaveLength(1);
    const email = sentEmails[0];
    expect(email.to).toBe("ai-strategy-director@enterprise.test");
    expect(email.subject).toContain("Tu historia visual está lista");
    expect(email.text).toContain(storyUrl);
    expect(email.html).toContain(storyUrl);

    // 6. Access story directly via the unique URL without authentication or credentials
    const getStoryRes = await fetch(storyUrl);
    expect(getStoryRes.status).toBe(200);
    expect(getStoryRes.headers.get("content-type")).toContain("text/html");

    // 7. No-index Directives Verified (X-Robots-Tag header & meta tag)
    const robotsHeader = getStoryRes.headers.get("x-robots-tag");
    expect(robotsHeader).toBeDefined();
    expect(robotsHeader?.toLowerCase()).toContain("noindex");
    expect(robotsHeader?.toLowerCase()).toContain("nofollow");

    const html = await getStoryRes.text();
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">');

    // 8. Story Content & Narrative Rigor Verified
    // Title, Question, Audience
    expect(html).toContain(
      "¿Por qué la Unión Europea se está quedando atrás en IA frente a EE.UU. y China?",
    );
    expect(html).toContain("Consejo Asesor de Innovación");

    // Primary Sources & Citations with direct links
    expect(html).toContain(
      'href="https://aiindex.stanford.edu/2024/investment"',
    );
    expect(html).toContain('href="https://gartner.com/forecasts/ai-2027"');
    expect(html).toContain('href="https://oecd.ai/talent-migration-2024"');

    // Nuance distinctions: Projections vs Empirical Measurements
    expect(html).toContain("badge-projection");
    expect(html).toContain("Proyección");
    expect(html).toContain("badge-measurement");
    expect(html).toContain("Medición");

    // Client evidence integrated with clear provenance
    expect(html).toContain("badge-client-data");
    expect(html).toContain("Dato del cliente");

    // Disagreements and tensions presented
    expect(html).toContain("badge-disagreement");
    expect(html).toContain("En debate");

    // Scrollytelling structure and components
    expect(html).toContain('class="scrolly-container"');
    expect(html).toContain('class="sticky-visual-container"');
    expect(html).toContain('class="visual-canvas"');
    expect(html).toContain('class="narrative-step"');
    expect(html).toContain("IntersectionObserver");

    // 9. Absence of public listings verified
    const publicList1 = await fetch(`${baseUrl}/stories`);
    expect(publicList1.status).toBe(404);
    const publicList2 = await fetch(`${baseUrl}/s`);
    expect(publicList2.status).toBe(404);
  });

  it("updates recipient email when server environment configuration changes without modifying code", async () => {
    // Change configuration to a new email address
    currentDeliveryEmail = "board-chair@global-investments.org";

    const pipeline = new ResearchPipeline({ searchTool, pageFetcher });
    const dynamicRunner = new AsyncStoryRunner({
      store,
      emailTransport,
      pipeline,
      config: {
        deliveryEmail: currentDeliveryEmail,
        baseUrl,
        port: 0,
      },
    });

    const job = await dynamicRunner.enqueue(
      "¿Cuál es la posición de Europa en IA cuántica?",
    );

    let completed = await store.getJob(job.id);
    let attempts = 0;
    while (completed?.status !== "completed" && attempts < 50) {
      await new Promise((r) => setTimeout(r, 50));
      completed = await store.getJob(job.id);
      attempts++;
    }

    expect(completed?.status).toBe("completed");
    const sent = emailTransport.getSentEmails();
    const lastEmail = sent[sent.length - 1];
    expect(lastEmail.to).toBe("board-chair@global-investments.org");
    expect(lastEmail.text).toContain(completed!.storyUrl!);
  });
});
