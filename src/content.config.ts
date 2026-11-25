import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      category: z.string(),
      /** Cadre affiché en badge : stage, projet universitaire, freelance… */
      context: z.string(),
      period: z.string(),
      team: z.string(),
      role: z.string(),
      summary: z.string(),
      stack: z.array(z.string()),
      features: z.array(z.string()),
      challenges: z.array(z.object({ challenge: z.string(), solution: z.string() })),
      url: z.url().optional(),
      /** Text of the `url` button (default: « Voir le site en ligne »). */
      urlLabel: z.string().optional(),
      repo: z.url().optional(),
      cover: image().optional(),
      coverAlt: z.string().optional(),
      /** Extra screenshots, shown as small thumbnails under the cover; a click opens them full size. */
      gallery: z.array(z.object({ image: image(), alt: z.string() })).default([]),
      order: z.number(),
      /** ASCII shape shown in the viewer while the project is hovered on the home page. */
      shape: z.enum(['garment', 'f1', 'pickaxe']).optional(),
    }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      summary: z.string(),
      tags: z.array(z.string()).default([]),
      /** Shown at the top of the post and as its thumbnail in the lists (blog page, home page). */
      cover: image().optional(),
      coverAlt: z.string().default(''),
      draft: z.boolean().default(false),
    }),
});

export const collections = { projects, blog };
