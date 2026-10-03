import { randomUUID } from "node:crypto";
import type {
  ClientEvidenceData,
  IngestedBrief,
  InputParser,
  RawSubmission,
} from "../domain/brief.js";

export class DefaultInputParser implements InputParser {
  async parse(submission: RawSubmission): Promise<IngestedBrief> {
    const rawText = submission.rawText.trim();
    const submittedAt = submission.submittedAt ?? new Date();

    const clientEvidence: ClientEvidenceData[] = [];
    const detectedPremises: string[] = [];

    const lines = rawText.split(/\r?\n/);
    const remainingLines: string[] = [];

    let i = 0;
    while (i < lines.length) {
      const line = lines[i].trim();

      // Check for Markdown table block (starts and ends with '|')
      if (line.startsWith("|") && line.endsWith("|") && line.length > 2) {
        const tableLines: string[] = [];
        while (
          i < lines.length &&
          lines[i].trim().startsWith("|") &&
          lines[i].trim().endsWith("|")
        ) {
          tableLines.push(lines[i].trim());
          i++;
        }
        if (tableLines.length >= 2) {
          const evidence = this.parseMarkdownTableLines(tableLines);
          if (evidence) {
            clientEvidence.push(evidence);
            continue;
          }
        }
        remainingLines.push(...tableLines);
        continue;
      }

      // Check for CSV block
      if (
        line.includes(",") &&
        !line.startsWith("#") &&
        line.split(",").length >= 2
      ) {
        const csvLines: string[] = [];
        while (
          i < lines.length &&
          lines[i].trim().includes(",") &&
          !lines[i].trim().startsWith("#") &&
          lines[i].trim().split(",").length >= 2
        ) {
          csvLines.push(lines[i].trim());
          i++;
        }
        if (csvLines.length >= 2) {
          const evidence = this.parseCsvLines(csvLines);
          if (evidence) {
            clientEvidence.push(evidence);
            continue;
          }
        }
        remainingLines.push(...csvLines);
        continue;
      }

      remainingLines.push(lines[i]);
      i++;
    }

    const cleanBodyText = remainingLines.join("\n").trim();

    // 3. Extract primary question
    const questionMatch = cleanBodyText.match(/(?:¿[^\n?]+\?|[^\n.?!]+\?)/);
    let primaryQuestion = "";
    if (questionMatch) {
      primaryQuestion = questionMatch[0].trim();
    } else {
      const firstLine = cleanBodyText
        .split(/\r?\n/)
        .find((l) => l.trim().length > 0);
      primaryQuestion = firstLine ? firstLine.trim() : rawText;
    }

    // 4. Extract audience, geographic scope, temporal scope
    let targetAudience: string | undefined;
    const audienceMatch = cleanBodyText.match(
      /(?:Audiencia|Audience|Para):\s*([^\n]+)/i,
    );
    if (audienceMatch) {
      targetAudience = audienceMatch[1].trim();
    }

    let geographicScope: string | undefined;
    const geoMatch = cleanBodyText.match(
      /(?:Ámbito geográfico|Ámbito|Geografía|Geo|Scope):\s*([^\n]+)/i,
    );
    if (geoMatch) {
      geographicScope = geoMatch[1].trim();
    } else {
      const commonRegions = [
        "Europa",
        "EE.UU.",
        "Estados Unidos",
        "China",
        "Latinoamérica",
        "España",
        "Global",
      ];
      const found = commonRegions.filter((r) => cleanBodyText.includes(r));
      if (found.length > 0) {
        geographicScope = found.join(", ");
      }
    }

    let temporalScope: string | undefined;
    const temporalMatch = cleanBodyText.match(
      /(?:Periodo|Temporal|Años|Horizonte):\s*([^\n]+)/i,
    );
    if (temporalMatch) {
      temporalScope = temporalMatch[1].trim();
    } else {
      const year = submittedAt.getFullYear();
      temporalScope = `Contexto reciente (${year})`;
    }

    // 5. Detect potential premises to question
    const premiseTriggers = [
      /(?:se está quedando atrás|se queda atrás)/i,
      /(?:fracasa|fracaso)/i,
      /(?:es rentable|rentabilidad)/i,
      /(?:amenazan|amenaza)/i,
      /(?:impacto negativo|peor|mejor)/i,
    ];
    for (const trigger of premiseTriggers) {
      const match = cleanBodyText.match(trigger);
      if (match) {
        detectedPremises.push(match[0]);
      }
    }

    const backgroundContext = cleanBodyText
      .replace(primaryQuestion, "")
      .replace(/(?:Audiencia|Audience|Para):\s*[^\n]+/gi, "")
      .replace(
        /(?:Ámbito geográfico|Ámbito|Geografía|Geo|Scope):\s*[^\n]+/gi,
        "",
      )
      .replace(/(?:Periodo|Temporal|Años|Horizonte):\s*[^\n]+/gi, "")
      .trim();

    return {
      id: randomUUID(),
      rawText,
      primaryQuestion,
      backgroundContext: backgroundContext || primaryQuestion,
      targetAudience,
      geographicScope,
      temporalScope,
      clientEvidence,
      detectedPremises,
      createdAt: submittedAt,
    };
  }

  private parseMarkdownTableLines(lines: string[]): ClientEvidenceData | null {
    if (lines.length < 2) return null;

    const headers = lines[0]
      .split("|")
      .slice(1, -1)
      .map((h) => h.trim());

    const isSeparatorRow = (l: string) =>
      /^\|[-: ]+\|\s*$/.test(l) || /^\|(?:\s*[-:]+\s*\|)+$/.test(l);

    const rows: string[][] = [];
    const startIndex = isSeparatorRow(lines[1]) ? 2 : 1;

    for (let i = startIndex; i < lines.length; i++) {
      if (isSeparatorRow(lines[i])) continue;
      const cells = lines[i]
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim());
      if (cells.length === headers.length) {
        rows.push(cells);
      }
    }

    if (rows.length === 0) return null;

    return {
      id: randomUUID(),
      format: "markdown_table",
      rawSnippet: lines.join("\n"),
      parsedHeaders: headers,
      parsedRows: rows,
      description: "Markdown table provided as client evidence",
    };
  }

  private parseCsvLines(lines: string[]): ClientEvidenceData | null {
    if (lines.length < 2) return null;

    const headers = lines[0].split(",").map((h) => h.trim());
    const rows: string[][] = [];

    for (let i = 1; i < lines.length; i++) {
      const cells = lines[i].split(",").map((c) => c.trim());
      if (cells.length === headers.length) {
        rows.push(cells);
      }
    }

    if (rows.length === 0) return null;

    return {
      id: randomUUID(),
      format: "csv",
      rawSnippet: lines.join("\n"),
      parsedHeaders: headers,
      parsedRows: rows,
      description: "CSV data provided as client evidence",
    };
  }
}
