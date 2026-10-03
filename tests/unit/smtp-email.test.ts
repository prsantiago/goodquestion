import net from "node:net";
import { describe, expect, it } from "vitest";
import {
  SmtpEmailTransport,
  WebhookEmailTransport,
} from "../../src/adapters/email/index.js";

describe("Production Email Transports", () => {
  describe("WebhookEmailTransport", () => {
    it("sends POST request with message payload and Authorization header", async () => {
      let requestedUrl = "";
      let requestedHeaders: Record<string, string> = {};
      let requestedBody: any;

      const mockFetch: typeof fetch = async (input, init) => {
        requestedUrl = input.toString();
        requestedHeaders = (init?.headers as Record<string, string>) || {};
        requestedBody = JSON.parse(init?.body as string);

        return {
          ok: true,
          status: 200,
          json: async () => ({ id: "resend_msg_98765" }),
        } as Response;
      };

      const transport = new WebhookEmailTransport({
        endpoint: "https://api.resend.com/emails",
        apiKey: "re_test_12345",
        from: "GoodQuestion <briefs@goodquestion.ai>",
        fetchFn: mockFetch,
      });

      const result = await transport.sendMail({
        to: "director@company.com",
        subject: "Tu historia visual está lista",
        text: "Enlace: https://goodquestion.ai/s/12345",
        html: '<p>Enlace: <a href="https://goodquestion.ai/s/12345">Ver</a></p>',
      });

      expect(requestedUrl).toBe("https://api.resend.com/emails");
      expect(requestedHeaders["Authorization"]).toBe("Bearer re_test_12345");
      expect(requestedBody.to).toBe("director@company.com");
      expect(requestedBody.from).toBe("GoodQuestion <briefs@goodquestion.ai>");
      expect(requestedBody.subject).toBe("Tu historia visual está lista");
      expect(result.messageId).toBe("resend_msg_98765");
    });

    it("throws when webhook responds with non-2xx status", async () => {
      const mockFetch: typeof fetch = async () => {
        return {
          ok: false,
          status: 401,
          text: async () => "Unauthorized API key",
        } as Response;
      };

      const transport = new WebhookEmailTransport({
        endpoint: "https://api.resend.com/emails",
        apiKey: "invalid_key",
        fetchFn: mockFetch,
      });

      await expect(
        transport.sendMail({
          to: "user@example.com",
          subject: "Test",
          text: "Body",
          html: "<p>Body</p>",
        }),
      ).rejects.toThrow(/Webhook email dispatch failed \(401\)/);
    });
  });

  describe("SmtpEmailTransport", () => {
    it("executes SMTP conversation with mock server", async () => {
      const server = net.createServer((socket) => {
        socket.on("error", () => {});
        socket.write("220 smtp.goodquestion.ai ESMTP Service Ready\r\n");

        socket.on("data", (data) => {
          const line = data.toString().trim();
          if (line.startsWith("EHLO")) {
            socket.write("250-smtp.goodquestion.ai\r\n250 AUTH LOGIN\r\n");
          } else if (line === "AUTH LOGIN") {
            socket.write("334 VXNlcm5hbWU6\r\n");
          } else if (line === Buffer.from("testuser").toString("base64")) {
            socket.write("334 UGFzc3dvcmQ6\r\n");
          } else if (line === Buffer.from("testpass").toString("base64")) {
            socket.write("235 2.7.0 Authentication successful\r\n");
          } else if (line.startsWith("MAIL FROM:")) {
            socket.write("250 2.1.0 Ok\r\n");
          } else if (line.startsWith("RCPT TO:")) {
            socket.write("250 2.1.5 Ok\r\n");
          } else if (line === "DATA") {
            socket.write("354 End data with <CR><LF>.<CR><LF>\r\n");
          } else if (line.includes(".")) {
            socket.write("250 2.0.0 Ok: queued as 12345\r\n");
          } else if (line === "QUIT") {
            socket.write("221 2.0.0 Bye\r\n");
            socket.end();
          }
        });
      });

      await new Promise<void>((resolve) =>
        server.listen(0, "127.0.0.1", () => resolve()),
      );
      const address = server.address() as net.AddressInfo;

      const transport = new SmtpEmailTransport({
        host: "127.0.0.1",
        port: address.port,
        secure: false,
        user: "testuser",
        pass: "testpass",
        from: "no-reply@goodquestion.ai",
      });

      try {
        const result = await transport.sendMail({
          to: "recipient@test.com",
          subject: "Test Subject",
          text: "Hello via SMTP",
          html: "<h1>Hello via SMTP</h1>",
        });

        expect(result.messageId).toBeDefined();
        expect(result.messageId).toContain("@127.0.0.1");
      } finally {
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
    });
  });
});
