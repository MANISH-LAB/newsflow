'use server';

/**
 * @fileOverview This file defines a Genkit flow for aggregating the latest news from various sources based on user-selected categories.
 * It exports the `getLatestNews` function, along with its input and output types.
 *
 * - getLatestNews - A function that aggregates the latest news based on categories.
 * - GetLatestNewsInput - The input type for the getLatestNews function.
 * - GetLatestNewsOutput - The return type for the getLatestNews function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GetLatestNewsInputSchema = z.object({
  categories: z
    .array(z.string())
    .describe('An array of news categories to aggregate news from.'),
  sources: z
    .array(z.string())
    .optional()
    .describe('An optional array of news sources to prioritize.'),
});
export type GetLatestNewsInput = z.infer<typeof GetLatestNewsInputSchema>;

const GetLatestNewsOutputSchema = z.object({
  articles: z.array(
    z.object({
      title: z.string().describe('The title of the news article.'),
      summary: z.string().describe('A brief summary of the news article.'),
      url: z.string().describe('The URL of the news article.'),
      category: z.string().describe('The category of the news article.'),
      source: z.string().describe('The source of the news article.'),
    })
  ).describe('An array of news articles.'),
});
export type GetLatestNewsOutput = z.infer<typeof GetLatestNewsOutputSchema>;

export async function getLatestNews(input: GetLatestNewsInput): Promise<GetLatestNewsOutput> {
  return getLatestNewsFlow(input);
}

const getLatestNewsPrompt = ai.definePrompt({
  name: 'getLatestNewsPrompt',
  input: {schema: GetLatestNewsInputSchema},
  output: {schema: GetLatestNewsOutputSchema},
  prompt: `You are a news aggregator that collects the latest news from various sources based on user-defined categories.

  The user is interested in the following categories:
  {{#each categories}}
  - {{this}}
  {{/each}}

  {{#if sources}}
  Prioritize news from the following sources:
  {{#each sources}}
  - {{this}}
  {{/each}}
  {{/if}}

  Aggregate the latest news from these categories and sources.  Provide a brief summary of each article.

  Ensure that the output is a JSON array of news articles, with each article containing the title, summary, URL, category, and source.
  `,
});

const getLatestNewsFlow = ai.defineFlow(
  {
    name: 'getLatestNewsFlow',
    inputSchema: GetLatestNewsInputSchema,
    outputSchema: GetLatestNewsOutputSchema,
  },
  async input => {
    const {output} = await getLatestNewsPrompt(input);
    return output!;
  }
);
