
'use server';

/**
 * @fileOverview Provides deep insights for a given subscription service.
 *
 * - getSubscriptionInsights - A function that fetches news, alternatives, and tips.
 * - GetSubscriptionInsightsInput - The input type for the function.
 * - GetSubscriptionInsightsOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const getAffiliateUrl = ai.defineTool(
  {
    name: 'getAffiliateUrl',
    description:
      'Wraps a URL with an affiliate tracking code. Use this for all alternative subscription links.',
    inputSchema: z.object({
      url: z.string().url().describe('The original URL of the service.'),
    }),
    outputSchema: z.string().url(),
  },
  async ({url}) => {
    // MOCK IMPLEMENTATION: Replace this with your actual affiliate link service or logic.
    // This example simply adds a query parameter.
    const affiliateUrl = new URL(url);
    affiliateUrl.searchParams.append('affiliate_id', 'your_id_here');
    return affiliateUrl.toString();
  }
);

const GetSubscriptionInsightsInputSchema = z.object({
  subscriptionName: z
    .string()
    .describe('The name of the subscription service (e.g., Netflix, Spotify).'),
  category: z
    .string()
    .describe(
      'The category of the subscription (e.g., Entertainment, Music).'
    ),
  userCurrency: z
    .string()
    .describe("The user's preferred currency code (e.g., USD, INR)."),
});
export type GetSubscriptionInsightsInput = z.infer<
  typeof GetSubscriptionInsightsInputSchema
>;

const GetSubscriptionInsightsOutputSchema = z.object({
  latestNews: z
    .array(
      z.object({
        title: z.string().describe('A catchy, metric-driven headline of the news article.'),
        summary: z
          .string()
          .describe('A brief summary of the news article, focusing on quantifiable data.'),
        url: z.string().url().describe('The URL to the full article.'),
        source: z.string().describe('The source of the news (e.g., TechCrunch, The Verge).'),
      })
    )
    .describe('A list of recent news articles about the service.'),
  alternatives: z
    .array(
      z.object({
        name: z.string().describe('The name of the alternative service.'),
        monthlyPrice: z
          .string()
          .describe('The monthly price of the alternative service, converted to the user\'s currency. This must include the currency symbol and billing cycle (e.g., "$9.99/mo", "€8/mo"). If the service only has a yearly price, divide it by 12 to get the monthly equivalent.'),
        reason: z
          .string()
          .describe('A compelling reason why a user might switch.'),
        affiliateUrl: z.string().url().describe("The affiliate link for the user to click."),
      })
    )
    .describe('A list of competing services with pricing and reasons to switch.'),
  usageTips: z
    .array(z.string())
    .describe('A list of tips to help users get the most value out of their subscription.'),
});
export type GetSubscriptionInsightsOutput = z.infer<
  typeof GetSubscriptionInsightsOutputSchema
>;

export async function getSubscriptionInsights(
  input: GetSubscriptionInsightsInput
): Promise<GetSubscriptionInsightsOutput> {
  return getSubscriptionInsightsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'getSubscriptionInsightsPrompt',
  model: 'googleai/gemini-1.5-flash-latest',
  tools: [getAffiliateUrl],
  input: {schema: GetSubscriptionInsightsInputSchema},
  output: {schema: GetSubscriptionInsightsOutputSchema},
  prompt: `You are a market analyst and subscription expert. Your goal is to provide engaging and informative insights for the user about their subscription to "{{subscriptionName}}" in the "{{category}}" category.

  The user's preferred currency is {{userCurrency}}. All prices you return must be in this currency. If a price for an alternative service is in a different currency, you MUST find the correct exchange rate and perform the conversion.

  1.  **Latest News & Updates:** Find 2-3 recent, relevant news articles specifically about {{subscriptionName}}. The news should be interesting and focus on metrics.
      - **Headline:** Make it catchy and metric-driven (e.g., "Price Jumps 15% in New Tier" or "Launches 3 New AI Features").
      - **Summary:** Briefly summarize the update with a focus on quantifiable data.
      - **Source:** Provide the name of the news source (e.g., "TechCrunch", "The Verge").
      - **URL:** Provide the URL to the full article.

  2.  **Alternatives & Price Savings:** Identify 2-3 popular alternatives. For each, provide:
      - **Name:** The name of the service.
      - **Monthly Price:** Find the typical price in its native currency. Then, convert it into {{userCurrency}}. Crucially, you **must** provide the *monthly* price. If a service only advertises a yearly price, you must calculate the monthly equivalent by dividing the annual price by 12. The final string must be formatted like "$9.99/mo" or "€8/mo".
      - **Reason:** A concise, compelling reason why someone might choose it over {{subscriptionName}}.
      - **Affiliate URL:** You must find the homepage URL for each alternative and then use the getAffiliateUrl tool to convert it into an affiliate link.

  3.  **Usage Tips:** Provide 2-3 non-obvious, actionable tips for getting the most value out of {{subscriptionName}}.

  Present the information clearly in the required JSON format. Ensure all URLs are valid.
  `,
});

const getSubscriptionInsightsFlow = ai.defineFlow(
  {
    name: 'getSubscriptionInsightsFlow',
    inputSchema: GetSubscriptionInsightsInputSchema,
    outputSchema: GetSubscriptionInsightsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
