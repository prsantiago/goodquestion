import { z } from "zod";

export const SearchResultItemSchema = z.object({
  title: z.string(),
  url: z.string().url(),
  snippet: z.string(),
  highlights: z.array(z.string()),
  publishedDate: z.string().optional(),
  author: z.string().optional(),
  sourceDomain: z.string(),
});

export type SearchResultItem = z.infer<typeof SearchResultItemSchema>;

export interface SearchQueryOptions {
  maxResults?: number;
  searchType?: "general" | "academic" | "news";
  maxHighlightChars?: number;
}

export interface SearchTool {
  search(
    query: string,
    options?: SearchQueryOptions,
  ): Promise<SearchResultItem[]>;
}
