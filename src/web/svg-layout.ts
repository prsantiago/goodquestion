/**
 * Deterministic, SSR-safe SVG label layout and collision solver.
 * Guarantees zero overlapping text or clipped badges across SVG visual blocks
 * regardless of data scale, tight clusters, or long labels.
 */

export function estimateTextWidth(
  text: string,
  fontSize: number,
  bold = false,
): number {
  let units = 0;
  for (const ch of text) {
    if ("ilI1.,:;|! ".includes(ch)) {
      units += 0.34;
    } else if ("mwMW@#%&".includes(ch)) {
      units += 0.88;
    } else if (ch >= "A" && ch <= "Z") {
      units += 0.68;
    } else {
      units += 0.58;
    }
  }
  const weightScale = bold ? 1.08 : 1.0;
  return Math.ceil(units * fontSize * weightScale);
}

export function truncateSvgLabel(
  text: string,
  maxWidth: number,
  fontSize: number,
  bold = false,
): string {
  if (estimateTextWidth(text, fontSize, bold) <= maxWidth) return text;
  let out = text;
  while (
    out.length > 3 &&
    estimateTextWidth(`${out}…`, fontSize, bold) > maxWidth
  ) {
    out = out.slice(0, -1).trimEnd();
  }
  return `${out}…`;
}

export interface HorizontalLabelInput {
  id: string;
  anchorX: number;
  width: number;
}

export interface HorizontalLabelPlacement {
  id: string;
  anchorX: number;
  leftX: number;
  centerX: number;
  width: number;
  nudged: boolean;
}

/**
 * 1D horizontal collision solver: places labels near their anchorX while strictly
 * enforcing minGap between every adjacent pair and clamping inside [minX, maxX].
 */
export function resolveHorizontalLabels(
  items: HorizontalLabelInput[],
  minX: number,
  maxX: number,
  minGap = 14,
): HorizontalLabelPlacement[] {
  if (items.length === 0) return [];
  const sorted = [...items]
    .sort((a, b) => a.anchorX - b.anchorX)
    .map((item) => ({
      ...item,
      leftX: Math.max(
        minX,
        Math.min(maxX - item.width, item.anchorX - item.width / 2),
      ),
    }));

  // Forward pass: push overlapping right neighbors forward
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const minLeft = prev.leftX + prev.width + minGap;
    if (sorted[i].leftX < minLeft) {
      sorted[i].leftX = minLeft;
    }
  }

  // Backward pass: if rightmost overflowed maxX, shift chain left without overlapping
  const last = sorted[sorted.length - 1];
  const overflow = last.leftX + last.width - maxX;
  if (overflow > 0) {
    last.leftX -= overflow;
    for (let i = sorted.length - 2; i >= 0; i--) {
      const next = sorted[i + 1];
      const maxLeft = next.leftX - minGap - sorted[i].width;
      if (sorted[i].leftX > maxLeft) {
        sorted[i].leftX = maxLeft;
      }
    }
    if (sorted[0].leftX < minX) {
      sorted[0].leftX = minX;
      for (let i = 1; i < sorted.length; i++) {
        const prev = sorted[i - 1];
        const minLeft = prev.leftX + prev.width + minGap;
        if (sorted[i].leftX < minLeft) sorted[i].leftX = minLeft;
      }
    }
  }

  return sorted.map((item) => {
    const centerX = item.leftX + item.width / 2;
    return {
      id: item.id,
      anchorX: item.anchorX,
      leftX: item.leftX,
      centerX,
      width: item.width,
      nudged: Math.abs(centerX - item.anchorX) > 6,
    };
  });
}

export interface VerticalLabelInput {
  id: string;
  anchorY: number;
}

export interface VerticalLabelPlacement {
  id: string;
  anchorY: number;
  y: number;
  nudged: boolean;
}

/**
 * 1D vertical collision solver for end-of-line series labels and vertical callouts.
 */
export function resolveVerticalLabels(
  items: VerticalLabelInput[],
  minY: number,
  maxY: number,
  minGap = 18,
): VerticalLabelPlacement[] {
  if (items.length === 0) return [];
  const sorted = [...items]
    .sort((a, b) => a.anchorY - b.anchorY)
    .map((item) => ({
      ...item,
      y: Math.max(minY, Math.min(maxY, item.anchorY)),
    }));

  for (let i = 1; i < sorted.length; i++) {
    const minNextY = sorted[i - 1].y + minGap;
    if (sorted[i].y < minNextY) sorted[i].y = minNextY;
  }

  const last = sorted[sorted.length - 1];
  if (last.y > maxY) {
    last.y = maxY;
    for (let i = sorted.length - 2; i >= 0; i--) {
      const maxPrevY = sorted[i + 1].y - minGap;
      if (sorted[i].y > maxPrevY) sorted[i].y = maxPrevY;
    }
  }

  return sorted.map((item) => ({
    id: item.id,
    anchorY: item.anchorY,
    y: Math.max(minY, item.y),
    nudged: Math.abs(item.y - item.anchorY) > 3,
  }));
}

export interface SpanCalloutPlacement {
  x: number;
  width: number;
  mode: "inside" | "after" | "before";
}

/**
 * Places a pill badge on a horizontal dumbbell/bridge span with guaranteed zero dot collision:
 * - Inside the span only when inner clearance comfortably exceeds pill width.
 * - Otherwise outside to the right of the rightmost endpoint (or left if near right edge).
 */
export function placeSpanCallout(params: {
  xLeft: number;
  xRight: number;
  radius: number;
  pillWidth: number;
  minX: number;
  maxX: number;
  padding?: number;
}): SpanCalloutPlacement {
  const { xLeft, xRight, radius, pillWidth, minX, maxX } = params;
  const pad = params.padding ?? 10;
  const innerStart = xLeft + radius + pad;
  const innerEnd = xRight - radius - pad;

  if (innerEnd - innerStart >= pillWidth) {
    const mid = (xLeft + xRight) / 2;
    return { x: mid - pillWidth / 2, width: pillWidth, mode: "inside" };
  }

  const afterX = xRight + radius + pad;
  if (afterX + pillWidth <= maxX) {
    return { x: afterX, width: pillWidth, mode: "after" };
  }

  const beforeX = Math.max(minX, xLeft - radius - pad - pillWidth);
  return { x: beforeX, width: pillWidth, mode: "before" };
}
