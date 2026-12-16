import { describe, it, expect } from "vitest";
import {
  estimateTextWidth,
  placeSpanCallout,
  resolveHorizontalLabels,
  resolveVerticalLabels,
  truncateSvgLabel,
} from "../../src/web/svg-layout.js";

describe("SVG collision solver and deterministic text helpers", () => {
  it("separates tightly clustered horizontal labels (e.g. $11B vs $67B on $0-$540B) without overlap or boundary clipping", () => {
    const minX = 20;
    const maxX = 560;
    const minGap = 14;
    const scale = (v: number) => minX + (v / 540) * (maxX - minX);

    const placements = resolveHorizontalLabels(
      [
        {
          id: "a",
          anchorX: scale(11),
          width: estimateTextWidth("$11B", 12, true),
        },
        {
          id: "b",
          anchorX: scale(67),
          width: estimateTextWidth("$67B", 12, true),
        },
        {
          id: "c",
          anchorX: scale(540),
          width: estimateTextWidth("$540B", 12, true),
        },
      ],
      minX,
      maxX,
      minGap,
    );

    expect(placements).toHaveLength(3);
    for (const p of placements) {
      expect(p.leftX).toBeGreaterThanOrEqual(minX);
      expect(p.leftX + p.width).toBeLessThanOrEqual(maxX);
    }
    for (let i = 1; i < placements.length; i++) {
      const prev = placements[i - 1];
      const curr = placements[i];
      expect(curr.leftX - (prev.leftX + prev.width)).toBeGreaterThanOrEqual(
        minGap,
      );
    }
  });

  it("separates identical horizontal anchor values (x1 === x2) cleanly", () => {
    const placements = resolveHorizontalLabels(
      [
        { id: "first", anchorX: 120, width: 48 },
        { id: "second", anchorX: 120, width: 48 },
      ],
      10,
      400,
      14,
    );

    expect(placements).toHaveLength(2);
    expect(
      placements[1].leftX - (placements[0].leftX + placements[0].width),
    ).toBeGreaterThanOrEqual(14);
  });

  it("separates converging vertical series labels with minGap >= 18px inside [minY, maxY]", () => {
    const placements = resolveVerticalLabels(
      [
        { id: "s1", anchorY: 140 },
        { id: "s2", anchorY: 144 },
        { id: "s3", anchorY: 146 },
      ],
      20,
      200,
      18,
    );

    expect(placements).toHaveLength(3);
    for (const p of placements) {
      expect(p.y).toBeGreaterThanOrEqual(20);
      expect(p.y).toBeLessThanOrEqual(200);
    }
    for (let i = 1; i < placements.length; i++) {
      expect(placements[i].y - placements[i - 1].y).toBeGreaterThanOrEqual(18);
    }
  });

  it("places span callouts inside when clearance permits and outside without dot overlap when span is tight", () => {
    const inside = placeSpanCallout({
      xLeft: 60,
      xRight: 420,
      radius: 8,
      pillWidth: 72,
      minX: 20,
      maxX: 560,
    });
    expect(inside.mode).toBe("inside");
    expect(inside.x).toBeGreaterThanOrEqual(60 + 8 + 10);
    expect(inside.x + inside.width).toBeLessThanOrEqual(420 - 8 - 10);

    const after = placeSpanCallout({
      xLeft: 80,
      xRight: 110,
      radius: 8,
      pillWidth: 72,
      minX: 20,
      maxX: 560,
    });
    expect(after.mode).toBe("after");
    expect(after.x).toBeGreaterThanOrEqual(110 + 8 + 10);
    expect(after.x + after.width).toBeLessThanOrEqual(560);

    const before = placeSpanCallout({
      xLeft: 500,
      xRight: 525,
      radius: 8,
      pillWidth: 72,
      minX: 20,
      maxX: 560,
    });
    expect(before.mode).toBe("before");
    expect(before.x + before.width).toBeLessThanOrEqual(500 - 8 - 10);
    expect(before.x).toBeGreaterThanOrEqual(20);
  });

  it("estimates text widths deterministically and truncates overflowing SVG labels with an ellipsis", () => {
    const narrow = estimateTextWidth("iiii", 12);
    const wide = estimateTextWidth("MMMM", 12);
    expect(wide).toBeGreaterThan(narrow);
    expect(estimateTextWidth("Label", 12, true)).toBeGreaterThanOrEqual(
      estimateTextWidth("Label", 12, false),
    );

    expect(truncateSvgLabel("Short", 120, 12)).toBe("Short");
    const truncated = truncateSvgLabel(
      "Very Long Editorial Category Label That Exceeds Column Width",
      90,
      12,
    );
    expect(truncated.endsWith("…")).toBe(true);
    expect(estimateTextWidth(truncated, 12)).toBeLessThanOrEqual(90);
  });
});
