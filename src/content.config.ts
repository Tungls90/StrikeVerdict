import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const collections = {
  guides: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/guides' }),
    schema: z.object({ title: z.string(), description: z.string(), order: z.number(), updated: z.string() }),
  }),
  strategies: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/strategies' }),
    schema: z.object({ title: z.string(), description: z.string(), order: z.number(), updated: z.string(), chart: z.enum(['ranges', 'trend', 'range', 'breakout', 'news', 'short', 'stakes']), caption: z.string(), facts: z.array(z.tuple([z.string(), z.string()])), brokers: z.array(z.string()) }),
  }),
};
