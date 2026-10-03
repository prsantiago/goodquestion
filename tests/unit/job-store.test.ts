import { describe, it, expect } from "vitest";
import {
  generateUnguessableId,
  InMemoryJobStore,
} from "../../src/adapters/storage/job-store.js";
import type { BuiltStoryArtifact } from "../../src/domain/artifact.js";

describe("Slice 2: Storage & Unguessable Identifier", () => {
  describe("generateUnguessableId", () => {
    it("generates cryptographically unguessable IDs with >= 128 bits of entropy", () => {
      const id = generateUnguessableId();
      expect(typeof id).toBe("string");
      // 128 bits is 16 bytes: in base64url that is >= 22 characters, or in hex 32 chars
      expect(id.length).toBeGreaterThanOrEqual(22);
      expect(id).toMatch(/^[A-Za-z0-9_-]+$/);
    });

    it("generates unique, non-sequential identifiers across multiple invocations", () => {
      const ids = new Set<string>();
      const iterations = 1000;
      for (let i = 0; i < iterations; i++) {
        ids.add(generateUnguessableId());
      }
      expect(ids.size).toBe(iterations);
    });
  });

  describe("InMemoryJobStore", () => {
    it("creates and retrieves jobs", async () => {
      const store = new InMemoryJobStore();
      const job = await store.createJob(
        "¿Cómo compite Europa en IA?",
        "delivery@goodquestion.test",
      );

      expect(job.id).toBeDefined();
      expect(job.id.length).toBeGreaterThanOrEqual(22);
      expect(job.rawText).toBe("¿Cómo compite Europa en IA?");
      expect(job.recipientEmail).toBe("delivery@goodquestion.test");
      expect(job.status).toBe("queued");
      expect(job.createdAt).toBeInstanceOf(Date);

      const retrieved = await store.getJob(job.id);
      expect(retrieved).toEqual(job);

      const nonExistent = await store.getJob("non-existent-id");
      expect(nonExistent).toBeNull();
    });

    it("updates job progress, status and story reference", async () => {
      const store = new InMemoryJobStore();
      const job = await store.createJob(
        "Pregunta de prueba",
        "test@example.com",
      );

      const updated = await store.updateJob(job.id, {
        status: "completed",
        storyId: "story-xyz-1234567890123456",
        storyUrl: "http://localhost:3000/s/story-xyz-1234567890123456",
        completedAt: new Date(),
      });

      expect(updated.status).toBe("completed");
      expect(updated.storyId).toBe("story-xyz-1234567890123456");
      expect(updated.storyUrl).toBe(
        "http://localhost:3000/s/story-xyz-1234567890123456",
      );
      expect(updated.completedAt).toBeInstanceOf(Date);

      const retrieved = await store.getJob(job.id);
      expect(retrieved?.status).toBe("completed");
      expect(retrieved?.storyUrl).toBe(
        "http://localhost:3000/s/story-xyz-1234567890123456",
      );
    });

    it("throws error when updating non-existent job", async () => {
      const store = new InMemoryJobStore();
      await expect(
        store.updateJob("missing-id", { status: "failed", error: "Not found" }),
      ).rejects.toThrow(/not found/i);
    });

    it("saves and retrieves BuiltStoryArtifacts by storyId", async () => {
      const store = new InMemoryJobStore();
      const storyId = generateUnguessableId();

      const mockArtifact: BuiltStoryArtifact = {
        storyId,
        title: "Posicionamiento Europeo en IA",
        html: "<!DOCTYPE html><html><body>Visual Story</body></html>",
        stats: {
          sceneCount: 5,
          visualCount: 4,
          citationCount: 6,
          builtAt: new Date(),
        },
      };

      await store.saveArtifact(storyId, mockArtifact);

      const retrieved = await store.getArtifact(storyId);
      expect(retrieved).toEqual(mockArtifact);

      const missing = await store.getArtifact("non-existent-story");
      expect(missing).toBeNull();
    });
  });
});
