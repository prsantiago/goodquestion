import type {
  SearchTool,
  SearchQueryOptions,
  SearchResultItem,
} from "../../domain/search.js";

const DEFAULT_MAX_HIGHLIGHT_CHARS = 2000;

export interface ToolMetric {
  tool: "exa.search";
  input: string;
  resultsCount: number;
  status: "completed" | "failed";
  durationMs: number;
  costUsd: number | null;
}

interface ExaSearchDocument {
  url: string;
  title?: string;
  publishedDate?: string;
  author?: string;
  highlights?: string[];
  text?: string;
}

function boundHighlights(
  highlights: string[],
  maxChars: number,
): { highlights: string[]; snippet: string } {
  const bounded: string[] = [];
  let remaining = maxChars;
  for (const raw of highlights) {
    const clean = raw.trim();
    if (!clean || remaining <= 0) continue;
    const slice = clean.slice(0, remaining);
    bounded.push(slice);
    remaining -= slice.length + 2;
  }
  const snippet = bounded.join("\n\n").slice(0, maxChars);
  return { highlights: bounded, snippet };
}

export class ExaResearchTool implements SearchTool {
  readonly metrics: ToolMetric[] = [];

  constructor(
    private readonly options: { apiKey: string; fetchFn?: typeof fetch },
  ) {
    if (!options.apiKey.trim()) throw new Error("EXA_API_KEY is required");
  }

  async search(
    query: string,
    options?: SearchQueryOptions,
  ): Promise<SearchResultItem[]> {
    const start = Date.now();
    let costUsd: number | null = null;
    try {
      const res = await (this.options.fetchFn ?? fetch)(
        "https://api.exa.ai/search",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": this.options.apiKey,
          },
          body: JSON.stringify({
            query,
            type: "auto",
            numResults: options?.maxResults ?? 5,
            contents: { highlights: true },
          }),
          signal: AbortSignal.timeout(60000),
        },
      );
      if (!res.ok) throw new Error(`Exa search failed (${res.status})`);
      const data = (await res.json()) as {
        results?: ExaSearchDocument[];
        costDollars?: { total?: number };
      };
      costUsd = data.costDollars?.total ?? null;
      if (!Array.isArray(data.results)) {
        throw new Error("Invalid Exa search response");
      }
      this.metrics.push({
        tool: "exa.search",
        input: query,
        resultsCount: data.results.length,
        status: "completed",
        durationMs: Date.now() - start,
        costUsd,
      });
      const maxChars =
        options?.maxHighlightChars ?? DEFAULT_MAX_HIGHLIGHT_CHARS;
      return data.results.map((doc) => {
        const rawHighlights =
          Array.isArray(doc.highlights) && doc.highlights.length > 0
            ? doc.highlights
            : doc.text
              ? [doc.text]
              : [];
        const { highlights, snippet } = boundHighlights(
          rawHighlights,
          maxChars,
        );
        return {
          url: doc.url,
          title: doc.title ?? doc.url,
          snippet,
          highlights,
          publishedDate: doc.publishedDate,
          author: doc.author,
          sourceDomain: new URL(doc.url).hostname,
        };
      });
    } catch (error) {
      this.metrics.push({
        tool: "exa.search",
        input: query,
        resultsCount: 0,
        status: "failed",
        durationMs: Date.now() - start,
        costUsd,
      });
      const message = error instanceof Error ? error.message : String(error);
      console.error(
        `[${new Date().toISOString()}] [EXA-ERROR] search failed for "${query}": ${message}`,
      );
      throw error instanceof Error && error.message.startsWith("Exa ")
        ? error
        : new Error(`Exa search unavailable: ${message}`, { cause: error });
    }
  }
}
