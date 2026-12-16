import type { VisualBlock, VisualTone } from "../domain/storyboard.js";

export interface VisualPalette {
  id: string;
  primary: string;
  contrast: string;
  neutral: string;
  caution: string;
  surface: string;
  stageBg: string;
  ink: string;
  muted: string;
  rule: string;
  softFill: string;
}

export interface VisualBlockProps<T extends VisualBlock = VisualBlock> {
  block: T;
  activeFocusIds: string[];
  sourceTitles: ReadonlyMap<string, string>;
  palette: VisualPalette;
}

export const BRIEFING_PALETTE: VisualPalette = {
  id: "gq",
  primary: "#312E81",
  contrast: "#BE123C",
  neutral: "#64748B",
  caution: "#B45309",
  surface: "#FFFFFF",
  stageBg: "#F2F4F7",
  ink: "#161922",
  muted: "#4E5768",
  rule: "#CBD5E1",
  softFill: "#E6E9F2",
};

export function toneColor(palette: VisualPalette, tone: VisualTone): string {
  if (tone === "primary") return palette.primary;
  if (tone === "contrast") return palette.contrast;
  return palette.neutral;
}
