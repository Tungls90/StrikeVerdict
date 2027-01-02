import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const collections = {
  guides: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/guides' }),
    schema: z.object({ title: z.string(), description: z.string(), seoTitle: z.string().optional(), seoDescription: z.string().optional(), order: z.number(), updated: z.string() }),
  }),
  // Our own articles. `rates` names the saved file in src/data/rates that the chart uses. `bars` are amounts in millions of US dollars, or plain numbers with `barUnit: number`.
  news: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/news' }),
    schema: z.object({ title: z.string(), seoTitle: z.string().max(60).optional(), description: z.string(), date: z.string().regex(/^\d{4}-\d\d-\d\d$/), order: z.number().default(1), pair: z.enum(['EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD', 'USD/CAD', 'USD/CHF', 'EUR/GBP', 'EUR/JPY', 'GBP/JPY']).optional(), rates: z.string().optional(), growth: z.number().optional(), count: z.tuple([z.number().int().min(2).max(400), z.string()]).optional(), bars: z.array(z.tuple([z.string(), z.number().positive()])).min(2).max(8).optional(), barUnit: z.enum(['usd', 'number']).default('usd'), chartTitle: z.string().optional(), caption: z.string(), events: z.array(z.tuple([z.string(), z.string()])).default([]), levels: z.array(z.tuple([z.number(), z.string()])).default([]), sources: z.array(z.tuple([z.string(), z.string()])) })
      .refine((d) => (d.pair ? !!d.rates : !!(d.growth || d.bars) && !!d.chartTitle), 'Give pair and rates, or chartTitle with growth or bars'),
  }),
  strategies: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/strategies' }),
    schema: z.object({ title: z.string(), description: z.string(), seoTitle: z.string().optional(), seoDescription: z.string().optional(), order: z.number(), updated: z.string(), chart: z.enum(['ranges', 'trend', 'range', 'breakout', 'news', 'short', 'stakes']), caption: z.string(), facts: z.array(z.tuple([z.string(), z.string()])), brokers: z.array(z.string()) }),
  }),
};
