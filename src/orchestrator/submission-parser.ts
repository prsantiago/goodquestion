import { createHash } from "node:crypto";
import type { ClientEvidence, Submission } from "../domain/brief.js";

const METADATA_LINE_RE =
  /^(?:Audience|Audiencia|Scope|[ÁA]mbito|Period|Timeframe|Per[ií]odo|Temporal|Client(?:\s+data)?|Cliente|Datos propios[^:]*):\s*/i;
const NUMERIC_CELL_RE = /^[€$£+-]?\d[\d.,\s/%A-Za-z-]*$/;
const MARKDOWN_SEP_CELL_RE = /^:?-{2,}:?$/;

function extractField(lines: string[], pattern: RegExp): string | undefined {
  const match = lines.find((line) => pattern.test(line));
  return match?.replace(pattern, "").trim() || undefined;
}

function splitMarkdownRow(line: string): string[] | null {
  if (!line.includes("|")) return null;
  let inner = line.trim();
  if (inner.startsWith("|")) inner = inner.slice(1);
  if (inner.endsWith("|")) inner = inner.slice(0, -1);
  const cells = inner.split("|").map((c) => c.trim());
  return cells.length >= 2 ? cells : null;
}

function isMarkdownSeparatorRow(line: string, expectedCols: number): boolean {
  const cells = splitMarkdownRow(line);
  if (!cells || cells.length !== expectedCols) return false;
  return cells.every((c) => MARKDOWN_SEP_CELL_RE.test(c));
}

function splitCsvRow(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function isPlausibleCsvHeader(cells: string[]): boolean {
  return cells.every(
    (cell) =>
      cell.length > 0 &&
      cell.length <= 40 &&
      wordCount(cell) <= 4 &&
      !/[.?!;:]$/.test(cell) &&
      !cell.includes(":"),
  );
}

function isPlausibleCsvDataRow(cells: string[]): boolean {
  return cells.every((cell) => {
    if (cell.length > 60 || wordCount(cell) > 6) return false;
    if (wordCount(cell) > 1 && /[.?!;]$/.test(cell)) return false;
    return true;
  });
}

function isPlausibleCsvTable(rows: string[][]): boolean {
  if (rows.length < 2) return false;
  const cols = rows[0].length;
  if (cols < 2 || !rows.every((r) => r.length === cols)) return false;
  const [header, ...dataRows] = rows;
  if (!isPlausibleCsvHeader(header)) return false;
  if (!dataRows.every(isPlausibleCsvDataRow)) return false;

  const hasNumericValue = dataRows.some((row) =>
    row.some((cell) => NUMERIC_CELL_RE.test(cell)),
  );
  if (hasNumericValue) return true;

  return rows.every((row) =>
    row.every((cell) => cell.length <= 25 && wordCount(cell) <= 2),
  );
}

function extractMarkdownTables(
  rawLines: string[],
  consumed: Set<number>,
): ClientEvidence[] {
  const results: ClientEvidence[] = [];
  let i = 0;
  while (i < rawLines.length - 2) {
    const headerLine = rawLines[i].trim();
    const sepLine = rawLines[i + 1].trim();
    const headerCells = splitMarkdownRow(headerLine);
    if (
      headerCells &&
      headerCells.some((c) => c.length > 0) &&
      isMarkdownSeparatorRow(sepLine, headerCells.length)
    ) {
      const tableIndices = [i, i + 1];
      const parsedRows: string[][] = [];
      let j = i + 2;
      while (j < rawLines.length) {
        const rowCells = splitMarkdownRow(rawLines[j].trim());
        if (!rowCells || rowCells.length !== headerCells.length) break;
        parsedRows.push(rowCells);
        tableIndices.push(j);
        j++;
      }
      if (parsedRows.length >= 1) {
        for (const idx of tableIndices) consumed.add(idx);
        results.push({
          id: `client-table-${results.length + 1}`,
          format: "markdown_table",
          rawSnippet: tableIndices
            .map((idx) => rawLines[idx].trim())
            .join("\n"),
          parsedHeaders: headerCells,
          parsedRows,
          description: "Tabla Markdown aportada en el encargo",
        });
        i = j;
        continue;
      }
    }
    i++;
  }
  return results;
}

function extractCsvBlocks(
  rawLines: string[],
  consumed: Set<number>,
): ClientEvidence[] {
  const results: ClientEvidence[] = [];
  let i = 0;
  while (i < rawLines.length) {
    if (consumed.has(i)) {
      i++;
      continue;
    }
    const line = rawLines[i].trim();
    if (!line || !line.includes(",") || METADATA_LINE_RE.test(line)) {
      i++;
      continue;
    }
    const firstRow = splitCsvRow(line);
    if (firstRow.length < 2 || !isPlausibleCsvHeader(firstRow)) {
      i++;
      continue;
    }
    const blockIndices = [i];
    const parsed: string[][] = [firstRow];
    let j = i + 1;
    while (j < rawLines.length && !consumed.has(j)) {
      const next = rawLines[j].trim();
      if (!next || !next.includes(",") || METADATA_LINE_RE.test(next)) break;
      const row = splitCsvRow(next);
      if (row.length !== firstRow.length) break;
      parsed.push(row);
      blockIndices.push(j);
      j++;
    }
    if (isPlausibleCsvTable(parsed)) {
      for (const idx of blockIndices) consumed.add(idx);
      results.push({
        id: `client-csv-${results.length + 1}`,
        format: "csv",
        rawSnippet: blockIndices.map((idx) => rawLines[idx].trim()).join("\n"),
        parsedHeaders: parsed[0],
        parsedRows: parsed.slice(1),
        description: "Tabla CSV aportada en el encargo",
      });
      i = j;
    } else {
      i++;
    }
  }
  return results;
}

export function parseSubmission(rawText: string): Submission {
  const trimmed = rawText.trim();
  const rawLines = trimmed.split(/\r?\n/);
  const lines = rawLines.map((l) => l.trim()).filter(Boolean);

  const primaryQuestion =
    lines.find((l) => l.endsWith("?")) ?? lines[0] ?? trimmed;
  const targetAudience = extractField(lines, /^(?:Audience|Audiencia):\s*/i);
  const geographicScope = extractField(lines, /^(?:Scope|[ÁA]mbito):\s*/i);
  const temporalScope = extractField(
    lines,
    /^(?:Period|Timeframe|Per[ií]odo|Temporal):\s*/i,
  );

  const consumed = new Set<number>();
  const clientEvidence: ClientEvidence[] = [
    ...extractMarkdownTables(rawLines, consumed),
    ...extractCsvBlocks(rawLines, consumed),
  ];

  const clientLines = lines.filter((l) =>
    /^(?:Client(?:\s+data)?|Cliente|Datos propios[^:]*):\s*/i.test(l),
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
