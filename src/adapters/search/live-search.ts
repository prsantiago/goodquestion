import type {
  FetchedPage,
  PageFetcher,
  SearchQueryOptions,
  SearchResultItem,
  SearchTool,
} from "../../domain/search.js";

export interface LiveSearchOptions {
  apiKey?: string;
  endpoint?: string;
  provider?: "exa" | "brave" | "tavily" | "serper" | "searxng" | "custom";
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

export class LiveSearchTool implements SearchTool {
  private apiKey: string;
  private endpoint?: string;
  private provider:
    "exa" | "brave" | "tavily" | "serper" | "searxng" | "custom";
  private fetchFn: typeof fetch;
  private timeoutMs: number;

  constructor(options?: LiveSearchOptions) {
    this.apiKey =
      options?.apiKey ??
      [
        process.env.EXA_API_KEY,
        process.env.TAVILY_API_KEY,
        process.env.BRAVE_SEARCH_API_KEY,
        process.env.BRAVE_API_KEY,
        process.env.SERPER_API_KEY,
      ]
        .map((key) => key?.trim())
        .find(Boolean) ??
      "";

    this.provider =
      options?.provider ??
      (process.env.EXA_API_KEY?.trim()
        ? "exa"
        : process.env.TAVILY_API_KEY?.trim() ||
            options?.apiKey?.startsWith("tvly-")
          ? "tavily"
          : process.env.BRAVE_SEARCH_API_KEY?.trim() ||
              process.env.BRAVE_API_KEY?.trim()
            ? "brave"
            : process.env.SERPER_API_KEY?.trim()
              ? "serper"
              : options?.endpoint
                ? "custom"
                : "brave");

    this.endpoint = options?.endpoint;
    this.fetchFn = options?.fetchFn ?? globalThis.fetch;
    this.timeoutMs = options?.timeoutMs ?? 10000;
  }

  async search(
    query: string,
    options?: SearchQueryOptions,
  ): Promise<SearchResultItem[]> {
    const limit = options?.maxResults ?? 5;

    try {
      if (this.provider === "exa") {
        return await this.searchExa(query, limit);
      }
      if (this.provider === "tavily") {
        return await this.searchTavily(query, limit);
      }
      if (this.provider === "serper") {
        return await this.searchSerper(query, limit);
      }
      if (
        this.provider === "searxng" ||
        (this.provider === "custom" && this.endpoint)
      ) {
        return await this.searchCustom(query, limit);
      }
      // Default to Brave
      return await this.searchBrave(query, limit);
    } catch (err) {
      console.warn(`[LiveSearchTool] Search failed for query "${query}":`, err);
      return [];
    }
  }

  private async searchExa(
    query: string,
    limit: number,
  ): Promise<SearchResultItem[]> {
    if (!this.apiKey) {
      return [];
    }

    const res = await this.fetchFn(
      this.endpoint ?? "https://api.exa.ai/search",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": this.apiKey,
        },
        body: JSON.stringify({
          query,
          type: "auto",
          numResults: limit,
          contents: { highlights: true },
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      },
    );

    if (!res.ok) {
      throw new Error(
        `Exa Search API error (${res.status}): ${await res.text()}`,
      );
    }

    const data = (await res.json()) as {
      results?: Array<{
        title?: string;
        url: string;
        publishedDate?: string;
        highlights?: string[];
      }>;
    };

    return (data.results ?? []).slice(0, limit).map((result) => ({
      title: result.title ?? result.url,
      url: result.url,
      snippet: result.highlights?.join("\n") ?? "",
      publishedDate: result.publishedDate,
      sourceDomain: extractDomain(result.url),
    }));
  }

  private async searchBrave(
    query: string,
    limit: number,
  ): Promise<SearchResultItem[]> {
    if (!this.apiKey) {
      return [];
    }

    const url = new URL(
      this.endpoint ?? "https://api.search.brave.com/res/v1/web/search",
    );
    url.searchParams.set("q", query);
    url.searchParams.set("count", String(Math.min(limit, 20)));

    const res = await this.fetchFn(url.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
        "X-Subscription-Token": this.apiKey,
      },
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!res.ok) {
      throw new Error(
        `Brave Search API error (${res.status}): ${await res.text()}`,
      );
    }

    const data = (await res.json()) as {
      web?: {
        results?: Array<{
          title: string;
          url: string;
          description: string;
          page_age?: string;
        }>;
      };
    };

    const results = data.web?.results ?? [];
    return results.slice(0, limit).map((r) => ({
      title: r.title,
      url: r.url,
      snippet: r.description,
      publishedDate: r.page_age,
      sourceDomain: extractDomain(r.url),
    }));
  }

  private async searchTavily(
    query: string,
    limit: number,
  ): Promise<SearchResultItem[]> {
    if (!this.apiKey) {
      return [];
    }

    const endpoint = this.endpoint ?? "https://api.tavily.com/search";
    const res = await this.fetchFn(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        api_key: this.apiKey,
        query,
        max_results: limit,
        search_depth: "basic",
      }),
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!res.ok) {
      throw new Error(
        `Tavily Search API error (${res.status}): ${await res.text()}`,
      );
    }

    const data = (await res.json()) as {
      results?: Array<{
        title: string;
        url: string;
        content: string;
        published_date?: string;
      }>;
    };

    const results = data.results ?? [];
    return results.slice(0, limit).map((r) => ({
      title: r.title,
      url: r.url,
      snippet: r.content,
      publishedDate: r.published_date,
      sourceDomain: extractDomain(r.url),
    }));
  }

  private async searchSerper(
    query: string,
    limit: number,
  ): Promise<SearchResultItem[]> {
    if (!this.apiKey) {
      return [];
    }

    const endpoint = this.endpoint ?? "https://google.serper.dev/search";
    const res = await this.fetchFn(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": this.apiKey,
      },
      body: JSON.stringify({
        q: query,
        num: limit,
      }),
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!res.ok) {
      throw new Error(`Serper API error (${res.status}): ${await res.text()}`);
    }

    const data = (await res.json()) as {
      organic?: Array<{
        title: string;
        link: string;
        snippet: string;
        date?: string;
      }>;
    };

    const results = data.organic ?? [];
    return results.slice(0, limit).map((r) => ({
      title: r.title,
      url: r.link,
      snippet: r.snippet,
      publishedDate: r.date,
      sourceDomain: extractDomain(r.link),
    }));
  }

  private async searchCustom(
    query: string,
    limit: number,
  ): Promise<SearchResultItem[]> {
    if (!this.endpoint) {
      return [];
    }

    const url = new URL(this.endpoint);
    url.searchParams.set("q", query);
    url.searchParams.set("format", "json");

    const headers: Record<string, string> = {
      Accept: "application/json",
    };
    if (this.apiKey) {
      headers["Authorization"] = `Bearer ${this.apiKey}`;
    }

    const res = await this.fetchFn(url.toString(), {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!res.ok) {
      throw new Error(
        `Custom search error (${res.status}): ${await res.text()}`,
      );
    }

    const data = (await res.json()) as {
      results?: Array<{
        title?: string;
        url?: string;
        content?: string;
        snippet?: string;
      }>;
    };

    const results = data.results ?? [];
    return results.slice(0, limit).map((r) => ({
      title: r.title ?? "Untitled",
      url: r.url ?? "",
      snippet: r.content ?? r.snippet ?? "",
      sourceDomain: extractDomain(r.url ?? ""),
    }));
  }
}

export interface LivePageFetcherOptions {
  timeoutMs?: number;
  userAgent?: string;
  fetchFn?: typeof fetch;
  maxContentLength?: number;
}

export class LivePageFetcher implements PageFetcher {
  private timeoutMs: number;
  private userAgent: string;
  private fetchFn: typeof fetch;
  private maxContentLength: number;

  constructor(options?: LivePageFetcherOptions) {
    this.timeoutMs = options?.timeoutMs ?? 10000;
    this.userAgent =
      options?.userAgent ??
      "GoodQuestion-Bot/1.0 (+https://goodquestion.ai; research and factual synthesis)";
    this.fetchFn = options?.fetchFn ?? globalThis.fetch;
    this.maxContentLength = options?.maxContentLength ?? 50000;
  }

  async fetchPage(url: string): Promise<FetchedPage> {
    try {
      const res = await this.fetchFn(url, {
        method: "GET",
        headers: {
          "User-Agent": this.userAgent,
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "es,en;q=0.9",
        },
        signal: AbortSignal.timeout(this.timeoutMs),
      });

      if (!res.ok) {
        return {
          url,
          title: `HTTP ${res.status}`,
          content: "",
          fetchedAt: new Date(),
          httpStatus: res.status,
        };
      }

      const rawHtml = await res.text();
      const title = extractHtmlTitle(rawHtml) || extractDomain(url);
      const textContent = cleanHtmlToText(rawHtml).slice(
        0,
        this.maxContentLength,
      );

      return {
        url,
        title,
        content: textContent,
        fetchedAt: new Date(),
        httpStatus: res.status,
      };
    } catch (err) {
      return {
        url,
        title: "Error de conexión",
        content: "",
        fetchedAt: new Date(),
        httpStatus: 500,
      };
    }
  }
}

function extractDomain(urlStr: string): string {
  try {
    const parsed = new URL(urlStr);
    return parsed.hostname;
  } catch {
    return urlStr;
  }
}

function extractHtmlTitle(html: string): string {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match) return "";
  return decodeHtmlEntities(match[1].trim());
}

function cleanHtmlToText(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, " ")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, " ")
    .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, " ")
    .replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, " ")
    .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, " ")
    .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, " ")
    .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#039;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#039;/gi, "'")
    .replace(/&nbsp;/gi, " ");
}
