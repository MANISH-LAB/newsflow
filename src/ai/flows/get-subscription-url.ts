
'use server';

/**
 * @fileOverview Finds the official URL for a subscription service using AI.
 *
 * - getSubscriptionUrl - A function that fetches the URL for a service.
 * - GetSubscriptionUrlInput - The input type for the function.
 * - GetSubscriptionUrlOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GetSubscriptionUrlInputSchema = z.object({
  subscriptionName: z.string().describe('The name of the subscription service.'),
  category: z.string().describe('The category of the subscription service.'),
});
export type GetSubscriptionUrlInput = z.infer<
  typeof GetSubscriptionUrlInputSchema
>;

const GetSubscriptionUrlOutputSchema = z.object({
  url: z.string().describe('The official website URL for the subscription service.'),
});
export type GetSubscriptionUrlOutput = z.infer<
  typeof GetSubscriptionUrlOutputSchema
>;

export async function getSubscriptionUrl(
  input: GetSubscriptionUrlInput
): Promise<GetSubscriptionUrlOutput> {
  return getSubscriptionUrlFlow(input);
}

const prompt = ai.definePrompt({
  name: 'getSubscriptionUrlPrompt',
  input: {schema: GetSubscriptionUrlInputSchema},
  output: {schema: GetSubscriptionUrlOutputSchema},
  prompt: `You are an expert at finding official websites for software and services. Based on the provided subscription name and category, find the most likely official URL.

  Subscription Name: {{{subscriptionName}}}
  Category: {{{category}}}

  Return only the URL in the required JSON format. For example, for "Netflix" in "Entertainment", you should return "https://www.netflix.com".
  `,
});

const getSubscriptionUrlFlow = ai.defineFlow(
  {
    name: 'getSubscriptionUrlFlow',
    inputSchema: GetSubscriptionUrlInputSchema,
    outputSchema: GetSubscriptionUrlOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
