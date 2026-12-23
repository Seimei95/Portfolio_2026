import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const work = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/work' }),
  schema: z.object({
    title: z.string(),
    line: z.string(),
    when: z.string(),
    role: z.string(),
    stack: z.string(),
    areas: z.array(z.enum(['Vision', 'Reinforcement learning', 'Machine learning', 'Software'])),
    order: z.number(),
    demo: z.boolean().default(false),
    figure: z.enum(['distance', 'signals', 'noise', 'bytes', 'parity', 'summary', 'rewards']).optional(),
    link: z.object({ label: z.string(), href: z.string() }).optional(),
  }),
});

export const collections = { work };
