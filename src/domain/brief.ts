import { z } from "zod";

export const RawSubmissionSchema = z.object({
  rawText: z.string().min(1),
  submittedAt: z.date().optional(),
  metadata: z
    .object({
      clientIp: z.string().optional(),
      locale: z.string().optional(),
      userAgent: z.string().optional(),
    })
    .optional(),
});

export type RawSubmission = z.infer<typeof RawSubmissionSchema>;

export const ClientEvidenceSchema = z.object({
  id: z.string().min(1),
  format: z.enum(["csv", "markdown_table", "key_values", "unstructured"]),
  rawSnippet: z.string().min(1),
  parsedHeaders: z.array(z.string()).optional(),
  parsedRows: z.array(z.array(z.string())).optional(),
  description: z.string().optional(),
});

export type ClientEvidence = z.infer<typeof ClientEvidenceSchema>;
export type ClientEvidenceData = ClientEvidence;

export const SubmissionSchema = z.object({
  id: z.string().min(1),
  rawText: z.string().min(1),
  primaryQuestion: z.string().min(1),
  backgroundContext: z.string(),
  targetAudience: z.string().optional(),
  geographicScope: z.string().optional(),
  temporalScope: z.string().optional(),
  clientEvidence: z.array(ClientEvidenceSchema),
  detectedPremises: z.array(z.string()),
  createdAt: z.date(),
});

export type Submission = z.infer<typeof SubmissionSchema>;
export type IngestedBrief = Submission;

export interface InputParser {
  parse(submission: RawSubmission): Promise<IngestedBrief>;
}
