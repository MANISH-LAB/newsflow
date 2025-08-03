
'use server';

/**
 * @fileOverview Provides an exchange rate between two currencies.
 *
 * - getExchangeRate - A function that returns the exchange rate.
 * - GetExchangeRateInput - The input type for the function.
 * - GetExchangeRateOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GetExchangeRateInputSchema = z.object({
  fromCurrency: z
    .string()
    .describe('The currency to convert from (e.g., USD).'),
  toCurrency: z
    .string()
    .describe('The currency to convert to (e.g., EUR).'),
});
export type GetExchangeRateInput = z.infer<typeof GetExchangeRateInputSchema>;

const GetExchangeRateOutputSchema = z.object({
  rate: z.number().describe('The exchange rate.'),
});
export type GetExchangeRateOutput = z.infer<typeof GetExchangeRateOutputSchema>;

export async function getExchangeRate(
  input: GetExchangeRateInput
): Promise<GetExchangeRateOutput> {
  return getExchangeRateFlow(input);
}

const prompt = ai.definePrompt({
  name: 'getExchangeRatePrompt',
  input: {schema: GetExchangeRateInputSchema},
  output: {schema: GetExchangeRateOutputSchema},
  prompt: `What is the current exchange rate from {{{fromCurrency}}} to {{{toCurrency}}}? Provide only the numerical rate.`,
});

const getExchangeRateFlow = ai.defineFlow(
  {
    name: 'getExchangeRateFlow',
    inputSchema: GetExchangeRateInputSchema,
    outputSchema: GetExchangeRateOutputSchema,
  },
  async input => {
    if (input.fromCurrency === input.toCurrency) {
      return {rate: 1};
    }
    const {output} = await prompt(input);
    return output!;
  }
);
