import type {
  ModelAdapter,
  ModelGenerateOptions,
  ModelMessage,
  ModelStructuredOptions,
} from "../../domain/model.js";

export interface MockCallRecord {
  method: "generateText" | "generateStructured";
  prompt: string | ModelMessage[];
  options?: ModelGenerateOptions | ModelStructuredOptions<unknown>;
  timestamp: Date;
}

export interface StructuredMockRule<T = unknown> {
  match: string | RegExp | ((promptText: string) => boolean);
  response: T | ((promptText: string) => T);
}

export interface TextMockRule {
  match: string | RegExp | ((promptText: string) => boolean);
  response: string | ((promptText: string) => string);
}

export class DeterministicMockModel implements ModelAdapter {
  private calls: MockCallRecord[] = [];
  private textRules: TextMockRule[] = [];
  private structuredRules: StructuredMockRule<unknown>[] = [];
  private textQueue: string[] = [];
  private structuredQueue: unknown[] = [];

  constructor(options?: {
    textRules?: TextMockRule[];
    structuredRules?: StructuredMockRule<unknown>[];
  }) {
    if (options?.textRules) {
      this.textRules.push(...options.textRules);
    }
    if (options?.structuredRules) {
      this.structuredRules.push(...options.structuredRules);
    }
  }

  addTextRule(rule: TextMockRule): this {
    this.textRules.push(rule);
    return this;
  }

  addStructuredRule<T>(rule: StructuredMockRule<T>): this {
    this.structuredRules.push(rule as StructuredMockRule<unknown>);
    return this;
  }

  queueText(response: string): this {
    this.textQueue.push(response);
    return this;
  }

  queueStructured<T>(response: T): this {
    this.structuredQueue.push(response);
    return this;
  }

  getCalls(): MockCallRecord[] {
    return [...this.calls];
  }

  clear(): void {
    this.calls = [];
    this.textQueue = [];
    this.structuredQueue = [];
  }

  private extractPromptText(prompt: string | ModelMessage[]): string {
    if (typeof prompt === "string") {
      return prompt;
    }
    return prompt.map((m) => `${m.role}: ${m.content}`).join("\n");
  }

  async generateText(
    prompt: string | ModelMessage[],
    options?: ModelGenerateOptions,
  ): Promise<string> {
    const promptText = this.extractPromptText(prompt);
    this.calls.push({
      method: "generateText",
      prompt,
      options,
      timestamp: new Date(),
    });

    if (this.textQueue.length > 0) {
      return this.textQueue.shift()!;
    }

    for (const rule of this.textRules) {
      const isMatch =
        typeof rule.match === "string"
          ? promptText.toLowerCase().includes(rule.match.toLowerCase())
          : rule.match instanceof RegExp
            ? rule.match.test(promptText)
            : rule.match(promptText);

      if (isMatch) {
        return typeof rule.response === "function"
          ? rule.response(promptText)
          : rule.response;
      }
    }

    return `Deterministic mock response for prompt: "${promptText.slice(0, 50)}..."`;
  }

  async generateStructured<T>(
    prompt: string | ModelMessage[],
    options?: ModelStructuredOptions<T>,
  ): Promise<T> {
    const promptText = this.extractPromptText(prompt);
    this.calls.push({
      method: "generateStructured",
      prompt,
      options,
      timestamp: new Date(),
    });

    if (this.structuredQueue.length > 0) {
      return this.structuredQueue.shift() as T;
    }

    for (const rule of this.structuredRules) {
      const isMatch =
        typeof rule.match === "string"
          ? promptText.toLowerCase().includes(rule.match.toLowerCase())
          : rule.match instanceof RegExp
            ? rule.match.test(promptText)
            : rule.match(promptText);

      if (isMatch) {
        return (
          typeof rule.response === "function"
            ? rule.response(promptText)
            : rule.response
        ) as T;
      }
    }

    // Default generic fallback
    return {} as T;
  }
}
