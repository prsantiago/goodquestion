import net from "node:net";
import tls from "node:tls";
import crypto from "node:crypto";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
  from?: string;
}

export interface EmailSendResult {
  messageId: string;
}

export interface EmailTransport {
  sendMail(message: EmailMessage): Promise<EmailSendResult>;
}

export class MockEmailTransport implements EmailTransport {
  private sentEmails: EmailMessage[] = [];

  async sendMail(message: EmailMessage): Promise<EmailSendResult> {
    this.sentEmails.push({ ...message });
    if (process.env.NODE_ENV !== "test") {
      console.log(
        `\n📬 [Simulación Email] Notificación enviada a: ${message.to}`,
      );
      console.log(`📌 Asunto: ${message.subject}`);
      console.log(`🔗 Contenido:\n${message.text}\n`);
    }
    return {
      messageId: `mock-msg-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    };
  }

  getSentEmails(): EmailMessage[] {
    return [...this.sentEmails];
  }

  clear(): void {
    this.sentEmails = [];
  }
}

export interface WebhookEmailTransportOptions {
  endpoint: string;
  apiKey?: string;
  from?: string;
  headers?: Record<string, string>;
  fetchFn?: typeof fetch;
}

export class WebhookEmailTransport implements EmailTransport {
  private endpoint: string;
  private apiKey?: string;
  private defaultFrom: string;
  private customHeaders: Record<string, string>;
  private fetchFn: typeof fetch;

  constructor(options: WebhookEmailTransportOptions) {
    this.endpoint = options.endpoint;
    this.apiKey = options.apiKey;
    this.defaultFrom = options.from ?? "GoodQuestion <noreply@goodquestion.ai>";
    this.customHeaders = options.headers ?? {};
    this.fetchFn = options.fetchFn ?? globalThis.fetch;
  }

  async sendMail(message: EmailMessage): Promise<EmailSendResult> {
    const from = message.from ?? this.defaultFrom;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...this.customHeaders,
    };

    if (this.apiKey) {
      headers["Authorization"] = `Bearer ${this.apiKey}`;
    }

    const payload = {
      from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    };

    const res = await this.fetchFn(this.endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(
        `Webhook email dispatch failed (${res.status}): ${errText}`,
      );
    }

    let messageId = `msg-${Date.now()}`;
    try {
      const json = (await res.json()) as { id?: string; messageId?: string };
      if (json.id || json.messageId) {
        messageId = json.id || json.messageId!;
      }
    } catch {
      // response was not JSON, keep fallback id
    }

    return { messageId };
  }
}

export const ApiEmailTransport = WebhookEmailTransport;

export interface SmtpConfig {
  host: string;
  port?: number;
  secure?: boolean;
  user?: string;
  pass?: string;
  from?: string;
  timeoutMs?: number;
}

export class SmtpEmailTransport implements EmailTransport {
  private config: SmtpConfig;

  constructor(config: SmtpConfig) {
    this.config = {
      port: config.secure ? 465 : (config.port ?? 587),
      secure: config.secure ?? false,
      timeoutMs: config.timeoutMs ?? 10000,
      ...config,
    };
  }

  async sendMail(message: EmailMessage): Promise<EmailSendResult> {
    const from = message.from ?? this.config.from ?? "noreply@goodquestion.ai";
    const messageId = `<${Date.now()}.${crypto.randomBytes(8).toString("hex")}@${this.config.host}>`;

    return new Promise<EmailSendResult>((resolve, reject) => {
      let socket: net.Socket;
      let buffer = "";
      let step = 0;

      const timer = setTimeout(() => {
        socket.destroy();
        reject(
          new Error(
            `SMTP connection timed out after ${this.config.timeoutMs}ms`,
          ),
        );
      }, this.config.timeoutMs);

      const cleanup = () => {
        clearTimeout(timer);
        if (!socket.destroyed) {
          socket.destroy();
        }
      };

      const onError = (err: Error) => {
        cleanup();
        reject(err);
      };

      const sendLine = (line: string) => {
        socket.write(`${line}\r\n`);
      };

      const handleResponse = (code: number, response: string) => {
        if (code >= 400) {
          cleanup();
          reject(new Error(`SMTP error (${code}): ${response}`));
          return;
        }

        switch (step) {
          case 0: // 220 Greeting received
            step++;
            sendLine(`EHLO ${this.config.host}`);
            break;
          case 1: // 250 EHLO response
            if (this.config.user && this.config.pass) {
              step = 2;
              sendLine("AUTH LOGIN");
            } else {
              step = 4;
              sendLine(`MAIL FROM:<${from}>`);
            }
            break;
          case 2: // 334 username prompt
            step = 3;
            sendLine(Buffer.from(this.config.user!).toString("base64"));
            break;
          case 3: // 334 password prompt
            step = 4;
            sendLine(Buffer.from(this.config.pass!).toString("base64"));
            break;
          case 4: // 235 Auth success or 250 MAIL FROM response
            step = 5;
            sendLine(`MAIL FROM:<${from}>`);
            break;
          case 5: // 250 MAIL FROM accepted
            step = 6;
            sendLine(`RCPT TO:<${message.to}>`);
            break;
          case 6: // 250 RCPT TO accepted
            step = 7;
            sendLine("DATA");
            break;
          case 7: // 354 Start mail input
            step = 8;
            const headers = [
              `From: ${from}`,
              `To: ${message.to}`,
              `Subject: ${message.subject}`,
              `Message-ID: ${messageId}`,
              `Date: ${new Date().toUTCString()}`,
              "MIME-Version: 1.0",
              "Content-Type: text/html; charset=UTF-8",
            ].join("\r\n");

            const body = `${headers}\r\n\r\n${message.html}\r\n.`;
            sendLine(body);
            break;
          case 8: // 250 Message accepted for delivery
            step = 9;
            sendLine("QUIT");
            break;
          case 9: // 221 Service closing transmission channel
            cleanup();
            resolve({ messageId });
            break;
        }
      };

      const onData = (data: Buffer) => {
        buffer += data.toString("utf-8");
        const lines = buffer.split("\r\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const match = line.match(/^(\d{3})([ -])(.*)$/);
          if (match) {
            const code = parseInt(match[1], 10);
            const isContinuation = match[2] === "-";
            if (!isContinuation) {
              handleResponse(code, match[3]);
            }
          }
        }
      };

      const port = this.config.port ?? (this.config.secure ? 465 : 587);

      if (this.config.secure) {
        socket = tls.connect(
          {
            host: this.config.host,
            port,
            servername: this.config.host,
          },
          () => {},
        );
      } else {
        socket = net.connect(
          {
            host: this.config.host,
            port,
          },
          () => {},
        );
      }

      socket.on("data", onData);
      socket.on("error", onError);
      socket.on("close", () => {
        cleanup();
        if (step >= 8) {
          resolve({ messageId });
        }
      });
    });
  }
}
