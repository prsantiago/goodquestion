import { CLIENT_SOURCE_URL } from "../domain/evidence.js";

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

export function SourceAttribution({
  sourceUrl,
  sourceTitles,
  prefix = "",
  clientText,
  linkClassName,
  metaClassName,
  stopPropagation = false,
}: {
  sourceUrl: string;
  sourceTitles: ReadonlyMap<string, string>;
  prefix?: string;
  clientText?: string;
  linkClassName?: string;
  metaClassName?: string;
  stopPropagation?: boolean;
}) {
  if (sourceUrl === CLIENT_SOURCE_URL) {
    return (
      <span className={metaClassName}>
        {clientText ?? `${prefix}Client evidence`}
      </span>
    );
  }
  return (
    <a
      href={sourceUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={linkClassName}
      onClick={stopPropagation ? (e) => e.stopPropagation() : undefined}
    >
      {prefix}
      {sourceLabelByUrl(sourceTitles, sourceUrl)}
    </a>
  );
}
