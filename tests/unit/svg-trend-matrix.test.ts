import { createElement } from "react";
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type {
  ComparativeMatrixBlock,
  TrendTrajectoryBlock,
} from "../../src/domain/storyboard.js";
import { BRIEFING_PALETTE } from "../../src/web/svg-palette.js";
import { VisualBlockView } from "../../src/web/visual-block-view.js";

const sourceTitles = new Map<string, string>([
  ["https://example.org/energy-2025", "IEA Energy Outlook 2025"],
  ["https://example.org/grid-2025", "Grid Bottleneck Report"],
  ["https://example.org/policy-2025", "Regulatory Framework Review"],
]);

describe("TrendTrajectorySvg and ComparativeMatrixSvg", () => {
  it("renders trend_trajectory with solid measurement, dashed projection, uncertainty band, splitYear, calloutBox, and non-overlapping converging series labels (gap >= 18px)", () => {
    const convergingBlock: TrendTrajectoryBlock = {
      kind: "trend_trajectory",
      title: "Data-center share of electricity demand",
      subtitle: "Observed through 2024 vs. 2030 projections",
      unit: "% of total electricity",
      yMax: 15,
      splitYear: 2024,
      footnote: "Measured solid; projected dashed.",
      series: [
        {
          id: "series-a",
          label: "Cluster A",
          tone: "primary",
          sourceUrl: "https://example.org/energy-2025",
          points: [
            { year: 2020, value: 3.0, kind: "measurement" },
            { year: 2024, value: 5.0, kind: "measurement" },
            {
              year: 2030,
              value: 10.0,
              low: 9.2,
              high: 10.8,
              kind: "projection",
            },
          ],
        },
        {
          id: "series-b",
          label: "Cluster B",
          tone: "contrast",
          sourceUrl: "https://example.org/energy-2025",
          points: [
            { year: 2020, value: 2.0, kind: "measurement" },
            { year: 2024, value: 4.5, kind: "measurement" },
            {
              year: 2030,
              value: 9.9,
              low: 9.1,
              high: 10.6,
              kind: "projection",
            },
          ],
        },
        {
          id: "series-c",
          label: "Cluster C",
          tone: "neutral",
          sourceUrl: "https://example.org/energy-2025",
          points: [
            { year: 2020, value: 1.5, kind: "measurement" },
            { year: 2024, value: 4.2, kind: "measurement" },
            {
              year: 2030,
              value: 9.8,
              low: 9.0,
              high: 10.5,
              kind: "projection",
            },
          ],
        },
      ],
      annotations: [
        {
          id: "ann-2024",
          year: 2024,
          value: 5.0,
          label: "2024 baseline",
          detail: "Observed baseline across clusters.",
        },
      ],
      calloutBox: {
        id: "callout-grid",
        label: "Regional bottleneck",
        value: "1.4 GW shortfall",
        detail: "Grid connection delays constrain near-term capacity.",
        sourceUrl: "https://example.org/grid-2025",
      },
    };

    const html = renderToStaticMarkup(
      createElement(VisualBlockView, {
        block: convergingBlock,
        activeFocusIds: ["callout-grid"],
        sourceTitles,
        palette: BRIEFING_PALETTE,
      }),
    );

    expect(html).toContain('data-visual-kind="trend_trajectory"');
    expect(html).toContain('stroke-dasharray="6 4"');
    expect(html).toContain("<polygon");
    expect(html).toContain("Observed");
    expect(html).toContain("Projected");
    expect(html).toContain("Regional bottleneck");
    expect(html).toContain("pv-callout-strip is-highlighted");
    expect(html).toContain("2024 baseline");

    const labelYs = [...html.matchAll(/data-series-label-y="([^"]+)"/g)]
      .map((m) => Number(m[1]))
      .sort((a, b) => a - b);
    expect(labelYs).toHaveLength(3);
    for (let i = 1; i < labelYs.length; i++) {
      expect(labelYs[i] - labelYs[i - 1]).toBeGreaterThanOrEqual(18);
    }
  });

  it("renders comparative_matrix with domain-agnostic columns, semantic badges, and beat spotlighting", () => {
    const matrixBlock: ComparativeMatrixBlock = {
      kind: "comparative_matrix",
      title: "Policy & institutional comparison",
      subtitle: "Qualitative comparison across two operating models",
      leftColumn: "Model A",
      rightColumn: "Model B",
      footnote: "Based on regulatory filings.",
      rows: [
        {
          id: "row-1",
          criterion: "Permitting speed",
          left: {
            status: "advantage",
            tag: "Fast-track",
            detail: "9-month approval cycle.",
          },
          right: {
            status: "tradeoff",
            tag: "Multi-tier",
            detail: "Sequential regional and federal reviews.",
          },
          sourceUrl: "https://example.org/policy-2025",
        },
        {
          id: "row-2",
          criterion: "Open standards",
          left: {
            status: "neutral",
            tag: "Voluntary",
            detail: "Consortium-led interfaces.",
          },
          right: {
            status: "advantage",
            tag: "Mandated",
            detail: "Harmonized interoperability rules.",
          },
          sourceUrl: "https://example.org/policy-2025",
        },
      ],
    };

    const html = renderToStaticMarkup(
      createElement(VisualBlockView, {
        block: matrixBlock,
        activeFocusIds: ["row-1"],
        sourceTitles,
        palette: BRIEFING_PALETTE,
      }),
    );

    expect(html).toContain('data-visual-kind="comparative_matrix"');
    expect(html).toContain("Model A");
    expect(html).toContain("Model B");
    expect(html).toContain("Permitting speed");
    expect(html).toContain("Fast-track");
    expect(html).toContain("Regulatory Framework Review");
    expect(html).toContain("pv-matrix-row is-focused");
    expect(html).toContain("pv-matrix-row is-dim");
  });
});
