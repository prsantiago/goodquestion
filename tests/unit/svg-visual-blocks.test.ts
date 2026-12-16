import { createElement } from "react";
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type {
  GapBridgeBlock,
  WaffleShareBlock,
} from "../../src/domain/storyboard.js";
import { BRIEFING_PALETTE } from "../../src/web/svg-palette.js";
import { GapBridgeSvg } from "../../src/web/svg-gap-bridge.js";
import { WaffleShareSvg } from "../../src/web/svg-waffle.js";

const sourceTitles = new Map<string, string>([
  ["https://example.org/report", "Benchmark Report 2025"],
  ["https://example.org/pledge", "Multi-Year Outlook 2026"],
]);

describe("GapBridgeSvg & WaffleShareSvg components", () => {
  it("renders gap_bridge with tight-cluster ($11B vs $67B on $0-$540B) and identical-value (x1 === x2) collision avoidance, distinguishing realized vs pledged", () => {
    const block: GapBridgeBlock = {
      kind: "gap_bridge",
      title: "Capital deployment vs. announced pledges",
      subtitle: "Shared single-unit scale across cohorts",
      unit: "USD billions",
      domainMax: 540,
      footnote: "Solid dots are observed; hollow dots are pledges.",
      pairs: [
        {
          id: "pair-tight",
          label: "Annual realized spend",
          category: "realized",
          leftLabel: "Cohort A",
          leftValue: 11,
          leftDisplay: "$11B",
          rightLabel: "Cohort B",
          rightValue: 67,
          rightDisplay: "$67B",
          deltaLabel: "6.1x gap",
          figureKind: "measurement",
          sourceUrl: "https://example.org/report",
          note: "Observed 2025 totals",
        },
        {
          id: "pair-equal",
          label: "Parity baseline",
          category: "realized",
          leftLabel: "Cohort A",
          leftValue: 120,
          leftDisplay: "$120B",
          rightLabel: "Cohort B",
          rightValue: 120,
          rightDisplay: "$120B",
          deltaLabel: "Parity",
          figureKind: "measurement",
          sourceUrl: "https://example.org/report",
        },
        {
          id: "pair-pledged",
          label: "Multi-year commitment",
          category: "pledged",
          leftLabel: "Cohort A",
          leftValue: 200,
          leftDisplay: "$200B",
          rightLabel: "Cohort B",
          rightValue: 500,
          rightDisplay: "$500B",
          deltaLabel: "+$300B",
          figureKind: "projection",
          sourceUrl: "https://example.org/pledge",
        },
      ],
    };

    const html = renderToStaticMarkup(
      createElement(GapBridgeSvg, {
        block,
        activeFocusIds: ["pair-tight"],
        sourceTitles,
        palette: BRIEFING_PALETTE,
      }),
    );

    expect(html).toContain('data-visual-kind="gap_bridge"');
    expect(html).toContain("Scale: USD billions");
    expect(html).toContain("Cohort A: $11B");
    expect(html).toContain("Cohort B: $67B");
    expect(html).toContain("6.1x gap");
    expect(html).toContain("Parity");
    // Pledged pair renders dashed connector line
    expect(html).toContain('stroke-dasharray="5 4"');
    // Unfocused pairs are dimmed while focused pair remains opacity 1
    expect(html).toContain("opacity:0.3");
    // Endpoint labels for tight & equal pairs get distinct non-overlapping x coordinates
    const labelMatches = [
      ...html.matchAll(
        /<text[^>]*x="([\d.]+)"[^>]*>(Cohort [AB]: \$(?:11|67|120)B)<\/text>/g,
      ),
    ];
    expect(labelMatches.length).toBe(4);
    const tightLeftX = Number(labelMatches[0][1]);
    const tightRightX = Number(labelMatches[1][1]);
    expect(tightRightX - tightLeftX).toBeGreaterThan(40);
    const equalLeftX = Number(labelMatches[2][1]);
    const equalRightX = Number(labelMatches[3][1]);
    expect(equalRightX - equalLeftX).toBeGreaterThan(40);
    // Zero EU/US domain leaks
    expect(html).not.toContain("United States");
    expect(html).not.toContain("EU / benchmark");
  });

  it("renders waffle_share with 100 cells, beat-driven active view, switcher tabs, contextMetrics, and source link", () => {
    const block: WaffleShareBlock = {
      kind: "waffle_share",
      title: "Specialist concentration across sectors",
      subtitle: "Proportional share per 100 specialists",
      footnote: "Each cell equals 1%.",
      views: [
        {
          id: "view-alpha",
          title: "Sector Alpha",
          subtitle: "Share employed in Sector Alpha",
          primaryCount: 34,
          primaryLabel: "Sector Alpha (34%)",
          secondaryCount: 12,
          secondaryLabel: "Transitioning (12%)",
          remainderLabel: "All other sectors (54%)",
          calloutStat: "34%",
          calloutNote: "Roughly a third of specialists work in Sector Alpha.",
          sourceUrl: "https://example.org/report",
        },
        {
          id: "view-beta",
          title: "Sector Beta",
          subtitle: "Share employed in Sector Beta",
          primaryCount: 52,
          primaryLabel: "Sector Beta (52%)",
          remainderLabel: "All other sectors (48%)",
          calloutStat: "52%",
          calloutNote: "Over half of specialists concentrate in Sector Beta.",
          sourceUrl: "https://example.org/pledge",
        },
      ],
      contextMetrics: [
        {
          label: "Annual retention",
          value: "89%",
          tone: "primary",
          sourceUrl: "https://example.org/report",
        },
        {
          label: "Net cross-sector shift",
          value: "+6%",
          tone: "contrast",
          sourceUrl: "https://example.org/pledge",
        },
      ],
    };

    const html = renderToStaticMarkup(
      createElement(WaffleShareSvg, {
        block,
        activeFocusIds: ["view-beta"],
        sourceTitles,
        palette: BRIEFING_PALETTE,
      }),
    );

    expect(html).toContain('data-visual-kind="waffle_share"');
    // 100 SVG rect cells
    const cellRects = html.match(/<rect\s[^>]*width="19"\s+height="19"/g) ?? [];
    expect(cellRects).toHaveLength(100);
    // Beat focus selects view-beta automatically
    expect(html).toContain(
      'aria-selected="true" class="pv-pill is-active">Sector Beta</button>',
    );
    expect(html).toContain("52%");
    expect(html).toContain(
      "Over half of specialists concentrate in Sector Beta.",
    );
    expect(html).toContain('href="https://example.org/pledge"');
    expect(html).toContain("Multi-Year Outlook 2026");
    // Context metrics render
    expect(html).toContain("Annual retention");
    expect(html).toContain("89%");
    expect(html).toContain("Net cross-sector shift");
    expect(html).toContain("+6%");
  });
});
