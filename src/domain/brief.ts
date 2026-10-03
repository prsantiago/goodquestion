export interface RawSubmission {
  rawText: string;
  submittedAt?: Date;
  metadata?: {
    clientIp?: string;
    locale?: string;
    userAgent?: string;
  };
}

export interface ClientEvidenceData {
  id: string;
  format: "csv" | "markdown_table" | "key_values" | "unstructured";
  rawSnippet: string;
  parsedHeaders?: string[];
  parsedRows?: string[][];
  description?: string;
}

export interface IngestedBrief {
  id: string;
  rawText: string;
  primaryQuestion: string;
  backgroundContext: string;
  targetAudience?: string;
  geographicScope?: string;
  temporalScope?: string;
  clientEvidence: ClientEvidenceData[];
  detectedPremises: string[];
  createdAt: Date;
}

export interface InputParser {
  parse(submission: RawSubmission): Promise<IngestedBrief>;
}
