import { describe, expect, it } from "vitest";
import {
  LivePageFetcher,
  LiveSearchTool,
} from "../../src/adapters/search/live-search.js";

describe("LiveSearchTool & LivePageFetcher", () => {
  describe("LiveSearchTool", () => {
    it("queries Tavily API and maps results to SearchResultItem", async () => {
      let requestedUrl = "";
      let requestedBody: any;
      let requestedHeaders: Record<string, string> = {};

      const mockFetch: typeof fetch = async (input, init) => {
        requestedUrl = input.toString();
        requestedHeaders = (init?.headers as Record<string, string>) || {};
        requestedBody = JSON.parse(init?.body as string);

        return {
          ok: true,
          status: 200,
          json: async () => ({
            results: [
              {
                title: "European AI Talent Migration",
                url: "https://oecd.ai/talent-2024",
                content:
                  "Europe educates 32% of elite AI researchers worldwide.",
                published_date: "2024-03-15",
              },
            ],
          }),
        } as Response;
      };

      const tool = new LiveSearchTool({
        apiKey: "tvly-test-key-12345",
        provider: "tavily",
        fetchFn: mockFetch,
      });

      const results = await tool.search("European AI talent OECD", {
        maxResults: 3,
      });

      expect(requestedUrl).toBe("https://api.tavily.com/search");
      expect(requestedBody.api_key).toBe("tvly-test-key-12345");
      expect(requestedBody.query).toBe("European AI talent OECD");
      expect(results.length).toBe(1);
      expect(results[0].title).toBe("European AI Talent Migration");
      expect(results[0].sourceDomain).toBe("oecd.ai");
      expect(results[0].snippet).toContain("32%");
    });

    it("queries Brave Search API and maps results with headers", async () => {
      let requestedUrl = "";
      let requestedHeaders: Record<string, string> = {};

      const mockFetch: typeof fetch = async (input, init) => {
        requestedUrl = input.toString();
        requestedHeaders = (init?.headers as Record<string, string>) || {};

        return {
          ok: true,
          status: 200,
          json: async () => ({
            web: {
              results: [
                {
                  title: "Stanford HAI AI Index Report",
                  url: "https://aiindex.stanford.edu/2024",
                  description:
                    "US private AI investment reached $67.2B in 2023.",
                  page_age: "2024-04-10",
                },
              ],
            },
          }),
        } as Response;
      };

      const tool = new LiveSearchTool({
        apiKey: "brave-test-key",
        provider: "brave",
        fetchFn: mockFetch,
      });

      const results = await tool.search("Stanford AI index investment", {
        maxResults: 5,
      });

      expect(requestedUrl).toContain("api.search.brave.com");
      expect(requestedHeaders["X-Subscription-Token"]).toBe("brave-test-key");
      expect(results.length).toBe(1);
      expect(results[0].sourceDomain).toBe("aiindex.stanford.edu");
      expect(results[0].snippet).toContain("$67.2B");
    });

    it("handles HTTP error or empty API key gracefully without throwing", async () => {
      const toolNoKey = new LiveSearchTool({
        apiKey: "",
        provider: "brave",
      });
      const resultsNoKey = await toolNoKey.search("Any query");
      expect(resultsNoKey).toEqual([]);

      const mockErrorFetch: typeof fetch = async () => {
        return {
          ok: false,
          status: 429,
          text: async () => "Rate limit exceeded",
        } as Response;
      };

      const toolError = new LiveSearchTool({
        apiKey: "tvly-fail",
        provider: "tavily",
        fetchFn: mockErrorFetch,
      });
      const resultsError = await toolError.search("Failing query");
      expect(resultsError).toEqual([]);
    });
  });

  describe("LivePageFetcher", () => {
    it("fetches HTML, extracts title, and strips scripts/styles into clean text", async () => {
      const sampleHtml = `
<!DOCTYPE html>
<html>
<head>
  <title>OECD AI Policy Observatory - Talent Report</title>
  <style>.hidden { display: none; }</style>
</head>
<body>
  <header>Navigation bar content</header>
  <main>
    <h1>Talent Trends</h1>
    <p>Europe continues to educate <strong>32%</strong> of top AI minds.</p>
    <script>console.log("analytics tracking code");</script>
  </main>
  <footer>Footer copyright 2024</footer>
</body>
</html>
      `;

      const mockFetch: typeof fetch = async () => {
        return {
          ok: true,
          status: 200,
          text: async () => sampleHtml,
        } as Response;
      };

      const fetcher = new LivePageFetcher({ fetchFn: mockFetch });
      const page = await fetcher.fetchPage("https://oecd.ai/talent");

      expect(page.httpStatus).toBe(200);
      expect(page.title).toBe("OECD AI Policy Observatory - Talent Report");
      expect(page.content).toContain(
        "Europe continues to educate 32% of top AI minds.",
      );
      expect(page.content).not.toContain("analytics tracking code");
      expect(page.content).not.toContain(".hidden");
    });

    it("handles fetch errors (404, network exception) returning error status without throwing", async () => {
      const mock404Fetch: typeof fetch = async () => {
        return {
          ok: false,
          status: 404,
          text: async () => "Not Found",
        } as Response;
      };

      const fetcher404 = new LivePageFetcher({ fetchFn: mock404Fetch });
      const page404 = await fetcher404.fetchPage("https://example.com/missing");

      expect(page404.httpStatus).toBe(404);
      expect(page404.content).toBe("");

      const mockExceptionFetch: typeof fetch = async () => {
        throw new Error("Connection refused: ECONNREFUSED");
      };

      const fetcherErr = new LivePageFetcher({ fetchFn: mockExceptionFetch });
      const pageErr = await fetcherErr.fetchPage("https://broken.invalid");

      expect(pageErr.httpStatus).toBe(500);
      expect(pageErr.title).toBe("Error de conexión");
    });
  });
});
