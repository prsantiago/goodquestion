import { describe, it, expect, beforeEach } from "vitest";
import { MockEmailTransport } from "../../src/adapters/email/index.js";
import { getServerConfig } from "../../src/server/config.js";

describe("Slice 1: Email Transport & Server Config", () => {
  describe("MockEmailTransport", () => {
    it("captures sent email messages in memory", async () => {
      const transport = new MockEmailTransport();
      expect(transport.getSentEmails()).toHaveLength(0);

      const result = await transport.sendMail({
        to: "recipient@example.com",
        subject: "Tu historia visual está lista",
        text: "Tu historia está lista: https://goodquestion.io/s/abc123",
        html: '<p>Tu historia está lista: <a href="https://goodquestion.io/s/abc123">Ver historia</a></p>',
      });

      expect(result.messageId).toBeDefined();
      const sent = transport.getSentEmails();
      expect(sent).toHaveLength(1);
      expect(sent[0].to).toBe("recipient@example.com");
      expect(sent[0].subject).toBe("Tu historia visual está lista");
      expect(sent[0].text).toContain("https://goodquestion.io/s/abc123");
      expect(sent[0].html).toContain("https://goodquestion.io/s/abc123");
    });

    it("clears sent emails when requested", async () => {
      const transport = new MockEmailTransport();
      await transport.sendMail({
        to: "test@example.com",
        subject: "Test",
        text: "Test",
        html: "<p>Test</p>",
      });
      expect(transport.getSentEmails()).toHaveLength(1);

      transport.clear();
      expect(transport.getSentEmails()).toHaveLength(0);
    });
  });

  describe("Server Config", () => {
    const originalEnv = process.env;

    beforeEach(() => {
      process.env = { ...originalEnv };
    });

    it("reads delivery email from GOODQUESTION_DELIVERY_EMAIL environment variable", () => {
      process.env.GOODQUESTION_DELIVERY_EMAIL = "delivery@mvp.internal";
      const config = getServerConfig();
      expect(config.deliveryEmail).toBe("delivery@mvp.internal");
    });

    it("allows changing delivery email via environment without modifying code", () => {
      process.env.GOODQUESTION_DELIVERY_EMAIL = "custom-recipient@example.com";
      const config1 = getServerConfig();
      expect(config1.deliveryEmail).toBe("custom-recipient@example.com");

      process.env.GOODQUESTION_DELIVERY_EMAIL = "another-team@example.org";
      const config2 = getServerConfig();
      expect(config2.deliveryEmail).toBe("another-team@example.org");
    });

    it("supports custom base URL and port configuration", () => {
      process.env.GOODQUESTION_DELIVERY_EMAIL = "test@example.com";
      process.env.GOODQUESTION_BASE_URL = "https://app.goodquestion.ai";
      process.env.PORT = "8080";

      const config = getServerConfig();
      expect(config.baseUrl).toBe("https://app.goodquestion.ai");
      expect(config.port).toBe(8080);
    });

    it("provides sensible defaults when optional environment variables are absent", () => {
      delete process.env.GOODQUESTION_BASE_URL;
      delete process.env.PORT;
      process.env.GOODQUESTION_DELIVERY_EMAIL = "default@goodquestion.internal";

      const config = getServerConfig();
      expect(config.baseUrl).toBe("http://localhost:3000");
      expect(config.port).toBe(3000);
    });

    it("throws or handles missing delivery email cleanly", () => {
      delete process.env.GOODQUESTION_DELIVERY_EMAIL;
      expect(() => getServerConfig()).toThrow(/GOODQUESTION_DELIVERY_EMAIL/);
    });
  });
});
