import type {
  SearchTool,
  PageFetcher,
  SearchQueryOptions,
  SearchResultItem,
  FetchedPage,
} from "../../domain/search.js";

export interface ToolMetric {
  tool: "exa.search" | "exa.contents";
  input: string;
  status: "completed" | "failed";
  durationMs: number;
  costUsd: number | null;
}
interface ExaDocument {
  url: string;
  title?: string;
  text?: string;
  publishedDate?: string;
}
export class ExaResearchTool implements SearchTool, PageFetcher {
  readonly metrics: ToolMetric[] = [];
  constructor(
    private readonly options: { apiKey: string; fetchFn?: typeof fetch },
  ) {
    if (!options.apiKey.trim()) throw new Error("EXA_API_KEY is required");
  }
  private async request(
    operation: "search" | "contents",
    input: string,
    body: unknown,
  ): Promise<ExaDocument[]> {
    const start = Date.now();
    let costUsd: number | null = null;
    try {
      const res = await (this.options.fetchFn ?? fetch)(
        `https://api.exa.ai/${operation}`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": this.options.apiKey,
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(60000),
        },
      );
      if (!res.ok) throw new Error(`Exa ${operation} failed (${res.status})`);
      const data = (await res.json()) as {
        results?: ExaDocument[];
        costDollars?: { total?: number };
      };
      costUsd = data.costDollars?.total ?? null;
      if (!Array.isArray(data.results))
        throw new Error(`Invalid Exa ${operation} response`);
      this.metrics.push({
        tool: `exa.${operation}`,
        input,
        status: "completed",
        durationMs: Date.now() - start,
        costUsd,
      });
      return data.results;
    } catch (error) {
      this.metrics.push({
        tool: `exa.${operation}`,
        input,
        status: "failed",
        durationMs: Date.now() - start,
        costUsd,
      });
      throw error instanceof Error && error.message.startsWith("Exa ")
        ? error
        : new Error(`Exa ${operation} unavailable`);
    }
  }
  async search(
    query: string,
    options?: SearchQueryOptions,
  ): Promise<SearchResultItem[]> {
    const docs = await this.request("search", query, {
      query,
      type: "auto",
      numResults: options?.maxResults ?? 5,
      contents: { text: true },
    });
    return docs.map((doc) => ({
      url: doc.url,
      title: doc.title ?? doc.url,
      snippet: doc.text ?? "",
      publishedDate: doc.publishedDate,
      sourceDomain: new URL(doc.url).hostname,
    }));
  }
  async fetchPage(url: string): Promise<FetchedPage> {
    if (!/^https?:\/\//.test(url))
      throw new Error("Exa contents requires an HTTP source");
    const docs = await this.request("contents", url, {
      ids: [url],
      text: true,
    });
    const doc = docs.find((d) => d.url === url);
    if (!doc?.text?.trim())
      throw new Error("Exa contents returned no readable document");
    return {
      url,
      title: doc.title ?? url,
      content: doc.text,
      fetchedAt: new Date(),
      httpStatus: 200,
    };
  }
}
