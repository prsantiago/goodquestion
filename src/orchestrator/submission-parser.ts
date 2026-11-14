import { createHash } from "node:crypto";
import type { ClientEvidence, Submission } from "../domain/brief.js";

function extractField(lines: string[], pattern: RegExp): string | undefined {
  const match = lines.find((line) => pattern.test(line));
  return match?.replace(pattern, "").trim() || undefined;
}

function parseCsvSnippet(raw: string): {
  headers?: string[];
  rows?: string[][];
} {
  const lines = raw
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.includes(","));
  if (lines.length < 2) return {};
  const headers = lines[0].split(",").map((h) => h.trim());
  const rows = lines.slice(1).map((r) => r.split(",").map((c) => c.trim()));
  return { headers, rows };
}

export function parseSubmission(rawText: string): Submission {
  const trimmed = rawText.trim();
  const lines = trimmed
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const primaryQuestion =
    lines.find((l) => l.endsWith("?")) ?? lines[0] ?? trimmed;
  const targetAudience = extractField(lines, /^Audiencia:\s*/i);
  const geographicScope = extractField(lines, /^[ÁA]mbito:\s*/i);
  const temporalScope = extractField(lines, /^(?:Per[ií]odo|Temporal):\s*/i);

  const clientEvidence: ClientEvidence[] = [];
  const csvLines = lines.filter(
    (l) => l.includes(",") && !/^(?:Audiencia|[ÁA]mbito|Cliente):/i.test(l),
  );
  if (csvLines.length >= 2) {
    const rawSnippet = csvLines.join("\n");
    const parsed = parseCsvSnippet(rawSnippet);
    clientEvidence.push({
      id: "client-csv-1",
      format: "csv",
      rawSnippet,
      parsedHeaders: parsed.headers,
      parsedRows: parsed.rows,
      description: "Tabla CSV aportada en el encargo",
    });
  }

  const clientLines = lines.filter((l) =>
    /^(?:Cliente|Datos propios[^:]*):\s*/i.test(l),
  );
  clientLines.forEach((line, idx) => {
    clientEvidence.push({
      id: `client-note-${idx + 1}`,
      format: "key_values",
      rawSnippet: line,
      description: "Dato aportado por el cliente",
    });
  });

  const id = createHash("sha256").update(trimmed).digest("hex").slice(0, 16);

  return {
    id,
    rawText: trimmed,
    primaryQuestion,
    backgroundContext: trimmed,
    targetAudience,
    geographicScope,
    temporalScope,
    clientEvidence,
    detectedPremises: [],
    createdAt: new Date(),
  };
}
