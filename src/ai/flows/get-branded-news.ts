
'use server';

/**
 * @fileOverview This file defines a Genkit flow for fetching news relevant to a user's subscriptions,
 * including a suggested brand color for each article's primary subject.
 *
 * - getBrandedNews - A function that fetches news and brand colors.
 * - GetBrandedNewsInput - The input type for the function.
 * - GetBrandedNewsOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GetBrandedNewsInputSchema = z.object({
  subscriptionNames: z
    .array(z.string())
    .describe('An array of subscription service names to find relevant news for.'),
});
export type GetBrandedNewsInput = z.infer<typeof GetBrandedNewsInputSchema>;

const GetBrandedNewsOutputSchema = z.object({
  articles: z.array(
    z.object({
      title: z.string().describe('The title of the news article.'),
      summary: z.string().describe('A brief summary of the news article.'),
      url: z.string().describe('The URL of the news article.'),
      source: z.string().describe('The source of the news article (e.g., The Verge, TechCrunch).'),
      primaryBrand: z.string().describe('The primary company or product this news is about.'),
      brandColorHex: z.string().describe('A hex color code representing the primary brand color of the subject company (e.g., #FF0000 for Netflix). It should have good contrast with white text.')
    })
  ).describe('An array of news articles with branding information.'),
});
export type GetBrandedNewsOutput = z.infer<typeof GetBrandedNewsOutputSchema>;

export async function getBrandedNews(input: GetBrandedNewsInput): Promise<GetBrandedNewsOutput> {
  return getBrandedNewsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'getBrandedNewsPrompt',
  model: 'googleai/gemini-1.5-flash-latest',
  input: {schema: GetBrandedNewsInputSchema},
  output: {schema: GetBrandedNewsOutputSchema},
  prompt: `You are a news and branding expert. Your task is to find recent, relevant news articles about the following companies or services.

  User's Subscriptions:
  {{#each subscriptionNames}}
  - {{this}}
  {{/each}}

  Find 5-10 interesting news articles related to these topics. For each article, provide:
  1. A title.
  2. A brief summary.
  3. Its original URL.
  4. The news source (e.g., "TechCrunch").
  5. The primary brand the article is about (e.g., "Netflix", "Spotify").
  6. A hex color code for that brand. The color should be suitable as a background for white text. For example, for Netflix, use a dark red like #B9090B. For Spotify, use a green like #1DB954.

  Return the result as a JSON array of articles.
  `,
});

const getBrandedNewsFlow = ai.defineFlow(
  {
    name: 'getBrandedNewsFlow',
    inputSchema: GetBrandedNewsInputSchema,
    outputSchema: GetBrandedNewsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
