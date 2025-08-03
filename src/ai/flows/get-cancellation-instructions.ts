'use server';

/**
 * @fileOverview Provides detailed, multi-platform cancellation instructions for a subscription service.
 *
 * - getCancellationInstructions - A function that fetches cancellation instructions.
 * - GetCancellationInstructionsInput - The input type for the function.
 * - GetCancellationInstructionsOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GetCancellationInstructionsInputSchema = z.object({
  subscriptionName: z
    .string()
    .describe('The name of the subscription service (e.g., Netflix, Spotify).'),
});
export type GetCancellationInstructionsInput = z.infer<
  typeof GetCancellationInstructionsInputSchema
>;

const GetCancellationInstructionsOutputSchema = z.object({
  website: z
    .object({
      url: z
        .string()
        .describe(
          "The direct URL to the subscription management or account page on the service's website."
        ),
      steps: z
        .array(z.string())
        .describe(
          'A list of step-by-step instructions for cancelling on the website.'
        ),
    })
    .describe('Instructions for cancelling via the official website.'),
  appStore: z
    .object({
      steps: z
        .array(z.string())
        .describe(
          'A list of step-by-step instructions for cancelling via the Apple App Store on iOS or macOS.'
        ),
    })
    .describe('Instructions for cancelling on an Apple device.'),
  googlePlay: z
    .object({
      steps: z
        .array(z.string())
        .describe(
          'A list of step-by-step instructions for cancelling via the Google Play Store on an Android device.'
        ),
    })
    .describe('Instructions for cancelling on an Android device.'),
});
export type GetCancellationInstructionsOutput = z.infer<
  typeof GetCancellationInstructionsOutputSchema
>;

export async function getCancellationInstructions(
  input: GetCancellationInstructionsInput
): Promise<GetCancellationInstructionsOutput> {
  return getCancellationInstructionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'getCancellationInstructionsPrompt',
  input: {schema: GetCancellationInstructionsInputSchema},
  output: {schema: GetCancellationInstructionsOutputSchema},
  prompt: `I need to find the cancellation page for my {{subscriptionName}} premium subscription. I am not sure if I subscribed on their website, the Apple App Store, or the Google Play Store.

Please provide clear, step-by-step cancellation instructions for all three methods.
- For the website method, provide the most direct URL to the account management or subscription page.
- For App Store and Google Play, provide the generic steps a user would follow on their device.
- Keep the steps concise and clear.
`,
});

const getCancellationInstructionsFlow = ai.defineFlow(
  {
    name: 'getCancellationInstructionsFlow',
    inputSchema: GetCancellationInstructionsInputSchema,
    outputSchema: GetCancellationInstructionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
