import { SITE } from "@config";
import { defineCollection, z } from "astro:content";

const blog = defineCollection({
  type: "content",
  schema: ({ image }) =>
    z.object({
      author: z.string().default(SITE.author),
      pubDatetime: z.date(),
      modDatetime: z.date().optional().nullable(),
      title: z.string(),
      featured: z.boolean().optional(),
      draft: z.boolean().optional(),
      tags: z.array(z.string()).default(["others"]),
      ogImage: image()
        .refine(img => img.width >= 1200 && img.height >= 630, {
          message: "OpenGraph image must be at least 1200 X 630 pixels!",
        })
        .or(z.string())
        .optional(),
      description: z.string(),
      canonicalURL: z.string().optional(),
    }),
});

const projects = defineCollection({
  type: "content",
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      role: z.string().optional(),
      organization: z.string().optional(),
      category: z
        .enum(["enterprise", "client", "open-source", "research"])
        .default("open-source"),
      status: z.enum(["active", "shipped", "archived"]).default("shipped"),
      year: z.number(),
      impact: z.string().optional(),
      stack: z.array(z.string()).default([]),
      coverImage: image().optional(),
      coverAlt: z.string().optional(),
      repoUrl: z.string().url().optional(),
      liveUrl: z.string().url().optional(),
      paperUrl: z.string().url().optional(),
      designUrl: z.string().url().optional(),
      writeupSlug: z.string().optional(),
      sandbox: z.enum(["koi", "ntumart", "hydrogen"]).optional(),
      featured: z.boolean().optional(),
      order: z.number().default(100),
      draft: z.boolean().optional(),
    }),
});

const caseStudies = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    domain: z.string(),
    year: z.number(),
    problem: z.string(),
    architecture: z.string(),
    tradeoffs: z.string(),
    impact: z.string(),
    stack: z.array(z.string()).default([]),
    relatedPostSlug: z.string().optional(),
    order: z.number().default(100),
    draft: z.boolean().optional(),
  }),
});

export const collections = {
  blog,
  projects,
  "case-studies": caseStudies,
};
