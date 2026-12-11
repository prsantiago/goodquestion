import { useEffect, useState } from "react";
import { CLIENT_SOURCE_URL } from "../domain/evidence.js";
import type { VisualTone } from "../domain/storyboard.js";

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

export function sourceLabelByUrl(
  sourceTitles: ReadonlyMap<string, string>,
  sourceUrl: string,
): string {
  if (sourceUrl === CLIENT_SOURCE_URL) return "Client evidence";
  const title = sourceTitles.get(sourceUrl);
  if (title) return title;
  try {
    return new URL(sourceUrl).hostname.replace(/^www\./, "");
  } catch {
    return "Primary source";
  }
}

export function useScrollBeatObserver(
  beatIds: string[],
  defaultId: string,
): [string, (id: string) => void] {
  const [activeId, setActiveId] = useState(defaultId);

  useEffect(() => {
    setActiveId(defaultId);
  }, [defaultId]);

  useEffect(() => {
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
      return;
    }
    const elements = beatIds
      .map((id) => document.querySelector(`[data-beat-id="${id}"]`))
      .filter((el): el is Element => el !== null);
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        const top = visible[0];
        if (top) {
          const id = top.target.getAttribute("data-beat-id");
          if (id) setActiveId(id);
        }
      },
      {
        rootMargin: "-28% 0px -48% 0px",
        threshold: [0.15, 0.4, 0.7],
      },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [beatIds.join("|")]);

  return [activeId, setActiveId];
}
