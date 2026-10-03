export interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  publishedDate?: string;
  sourceDomain: string;
}

export interface SearchQueryOptions {
  maxResults?: number;
  searchType?: "general" | "academic" | "news";
}

export interface SearchTool {
  search(
    query: string,
    options?: SearchQueryOptions,
  ): Promise<SearchResultItem[]>;
}

export interface FetchedPage {
  url: string;
  title: string;
  content: string;
  fetchedAt: Date;
  httpStatus: number;
}

export interface PageFetcher {
  fetchPage(url: string): Promise<FetchedPage>;
}
