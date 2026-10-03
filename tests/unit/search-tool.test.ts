import { describe, it, expect } from "vitest";
import {
  MockSearchTool,
  MockPageFetcher,
} from "../../src/adapters/search/mock-search.js";

describe("SearchTool and PageFetcher Seam", () => {
  it("returns deterministic fixture results for queries", async () => {
    const searchTool = new MockSearchTool([
      {
        queryPattern: /investment|capital|venture/i,
        results: [
          {
            title: "Stanford AI Index 2024: Global Investment Landscape",
            url: "https://aiindex.stanford.edu/report/2024/investment",
            snippet:
              "US private AI investment reached $67.2B in 2023, compared to $7.8B in China and $11.0B in the European Union.",
            sourceDomain: "stanford.edu",
            publishedDate: "2024-04-15",
          },
        ],
      },
    ]);

    const results = await searchTool.search("AI investment Europe US");

    expect(results).toHaveLength(1);
    expect(results[0].sourceDomain).toBe("stanford.edu");
    expect(results[0].snippet).toContain("$67.2B");
  });

  it("respects maxResults option", async () => {
    const searchTool = new MockSearchTool([
      {
        queryPattern: /talent|research/i,
        results: [
          {
            title: "OECD AI Talent Report",
            url: "https://oecd.org/ai-talent",
            snippet: "Europe produces 32% of top-tier AI researchers.",
            sourceDomain: "oecd.org",
          },
          {
            title: "Nature AI Research Output Index",
            url: "https://nature.com/articles/ai-output",
            snippet:
              "European institutions lead in high-citation open science papers.",
            sourceDomain: "nature.com",
          },
        ],
      },
    ]);

    const results = await searchTool.search("AI talent research", {
      maxResults: 1,
    });

    expect(results).toHaveLength(1);
    expect(results[0].title).toBe("OECD AI Talent Report");
  });

  it("MockPageFetcher returns stored page content for registered URLs", async () => {
    const fetcher = new MockPageFetcher(
      new Map([
        [
          "https://aiindex.stanford.edu/report/2024/investment",
          {
            url: "https://aiindex.stanford.edu/report/2024/investment",
            title: "Stanford AI Index 2024",
            content:
              "# Chapter 1: Investment\nPrivate AI investment in the US totaled $67.2B.",
            fetchedAt: new Date(),
            httpStatus: 200,
          },
        ],
      ]),
    );

    const page = await fetcher.fetchPage(
      "https://aiindex.stanford.edu/report/2024/investment",
    );

    expect(page.httpStatus).toBe(200);
    expect(page.title).toBe("Stanford AI Index 2024");
    expect(page.content).toContain(
      "Private AI investment in the US totaled $67.2B",
    );
  });

  it("MockPageFetcher handles unknown URLs gracefully with 404", async () => {
    const fetcher = new MockPageFetcher();

    const page = await fetcher.fetchPage("https://unknown-domain.org/missing");

    expect(page.httpStatus).toBe(404);
    expect(page.content).toBe("");
  });
});
