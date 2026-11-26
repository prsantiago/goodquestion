import { z } from "zod";

export const BuiltStoryArtifactSchema = z.object({
  storyId: z.string().min(1),
  title: z.string().min(1),
  html: z.string().min(1),
  assets: z
    .object({
      cssInline: z.string().optional(),
      jsInline: z.string().optional(),
    })
    .optional(),
  stats: z.object({
    sceneCount: z.number().int().nonnegative(),
    visualCount: z.number().int().nonnegative(),
    citationCount: z.number().int().nonnegative(),
    builtAt: z.date(),
  }),
});

export type BuiltStoryArtifact = z.infer<typeof BuiltStoryArtifactSchema>;
