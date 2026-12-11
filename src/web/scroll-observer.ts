import { useEffect, useState } from "react";

interface ScrollObserverOptions {
  attribute: string;
  rootMargin: string;
  threshold: number | number[];
  pickHighestRatio?: boolean;
}

export function useScrollAttributeObserver(
  ids: string[],
  defaultId: string,
  options: ScrollObserverOptions,
): [string, (id: string) => void] {
  const [activeId, setActiveId] = useState(defaultId);
  const { attribute, rootMargin, threshold, pickHighestRatio = true } = options;

  useEffect(() => {
    setActiveId(defaultId);
  }, [defaultId]);

  useEffect(() => {
    if (
      ids.length === 0 ||
      typeof window === "undefined" ||
      !("IntersectionObserver" in window)
    ) {
      return;
    }
    const elements = ids
      .map((id) => document.querySelector(`[${attribute}="${id}"]`))
      .filter((el): el is Element => el !== null);
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (!visible.length) return;
        const hit = pickHighestRatio
          ? [...visible].sort(
              (a, b) => b.intersectionRatio - a.intersectionRatio,
            )[0]
          : visible[0];
        const id = hit?.target.getAttribute(attribute);
        if (id) setActiveId(id);
      },
      { rootMargin, threshold },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [ids.join("|"), attribute, rootMargin, pickHighestRatio]);

  return [activeId, setActiveId];
}

export function useScrollBeatObserver(
  beatIds: string[],
  defaultId: string,
): [string, (id: string) => void] {
  return useScrollAttributeObserver(beatIds, defaultId, {
    attribute: "data-beat-id",
    rootMargin: "-28% 0px -48% 0px",
    threshold: [0.15, 0.4, 0.7],
    pickHighestRatio: true,
  });
}
