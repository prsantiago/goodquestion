import type {
  FetchedPage,
  PageFetcher,
  SearchQueryOptions,
  SearchResultItem,
  SearchTool,
} from "../../domain/search.js";

export interface FixtureRule {
  queryPattern: RegExp | string;
  results: SearchResultItem[];
}

export class MockSearchTool implements SearchTool {
  private rules: FixtureRule[];

  constructor(rules: FixtureRule[] = []) {
    this.rules = rules;
  }

  addRule(rule: FixtureRule): void {
    this.rules.push(rule);
  }

  async search(
    query: string,
    options?: SearchQueryOptions,
  ): Promise<SearchResultItem[]> {
    const matchedResults: SearchResultItem[] = [];

    for (const rule of this.rules) {
      const matches =
        typeof rule.queryPattern === "string"
          ? query.toLowerCase().includes(rule.queryPattern.toLowerCase())
          : rule.queryPattern.test(query);

      if (matches) {
        matchedResults.push(...rule.results);
      }
    }

    // Deduplicate by URL
    const unique = Array.from(
      new Map(matchedResults.map((item) => [item.url, item])).values(),
    );
    const limit = options?.maxResults ?? unique.length;
    return unique.slice(0, limit);
  }
}

export class MockPageFetcher implements PageFetcher {
  private pages: Map<string, FetchedPage>;

  constructor(
    initialPages?: Map<string, FetchedPage> | Record<string, FetchedPage>,
  ) {
    if (initialPages instanceof Map) {
      this.pages = new Map(initialPages);
    } else if (initialPages) {
      this.pages = new Map(Object.entries(initialPages));
    } else {
      this.pages = new Map();
    }
  }

  setPage(url: string, page: FetchedPage): void {
    this.pages.set(url, page);
  }

  async fetchPage(url: string): Promise<FetchedPage> {
    const existing = this.pages.get(url);
    if (existing) {
      return existing;
    }

    return {
      url,
      title: "Not Found",
      content: "",
      fetchedAt: new Date(),
      httpStatus: 404,
    };
  }
}
