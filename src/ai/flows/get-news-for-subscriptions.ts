
'use server';

/**
 * @fileOverview This file defines a Genkit flow for fetching news relevant to a user's subscriptions.
 * It exports the `getNewsForSubscriptions` function, along with its input and output types.
 *
 * - getNewsForSubscriptions - A function that fetches news based on subscription names.
 * - GetNewsForSubscriptionsInput - The input type for the function.
 * - GetNewsForSubscriptionsOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GetNewsForSubscriptionsInputSchema = z.object({
  subscriptionNames: z
    .array(z.string())
    .describe('An array of subscription service names to find relevant news for.'),
});
export type GetNewsForSubscriptionsInput = z.infer<typeof GetNewsForSubscriptionsInputSchema>;

const GetNewsForSubscriptionsOutputSchema = z.object({
  articles: z.array(
    z.object({
      title: z.string().describe('The title of the news article.'),
      summary: z.string().describe('A brief summary of the news article.'),
      url: z.string().describe('The URL of the news article.'),
      category: z.string().describe('The most relevant category for the news article (e.g., Technology, Business, Entertainment).'),
      source: z.string().describe('The source of the news article (e.g., The Verge, TechCrunch).'),
    })
  ).describe('An array of news articles.'),
});
export type GetNewsForSubscriptionsOutput = z.infer<typeof GetNewsForSubscriptionsOutputSchema>;

export async function getNewsForSubscriptions(input: GetNewsForSubscriptionsInput): Promise<GetNewsForSubscriptionsOutput> {
  return getNewsForSubscriptionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'getNewsForSubscriptionsPrompt',
  input: {schema: GetNewsForSubscriptionsInputSchema},
  output: {schema: GetNewsForSubscriptionsOutputSchema},
  prompt: `You are a news aggregator. Your task is to find recent, relevant news articles about the following companies or services. These are the user's subscriptions.

  User's Subscriptions:
  {{#each subscriptionNames}}
  - {{this}}
  {{/each}}

  Find 5-10 interesting news articles related to these topics. For each article, provide a title, a brief summary, its original URL, a relevant category, and the news source.

  Return the result as a JSON array of articles.
  `,
});

const getNewsForSubscriptionsFlow = ai.defineFlow(
  {
    name: 'getNewsForSubscriptionsFlow',
    inputSchema: GetNewsForSubscriptionsInputSchema,
    outputSchema: GetNewsForSubscriptionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
