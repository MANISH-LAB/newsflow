'use server';

/**
 * @fileOverview Classifies a news article into predefined categories using AI.
 *
 * - classifyArticle - A function that classifies a news article.
 * - ClassifyArticleInput - The input type for the classifyArticle function.
 * - ClassifyArticleOutput - The return type for the classifyArticle function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ClassifyArticleInputSchema = z.object({
  articleContent: z
    .string()
    .describe('The content of the news article to classify.'),
});
export type ClassifyArticleInput = z.infer<typeof ClassifyArticleInputSchema>;

const ClassifyArticleOutputSchema = z.object({
  category: z
    .string()
    .describe(
      'The category the article belongs to (e.g., Technology, Politics, Sports, Business).'
    ),
  confidence: z
    .number()
    .describe('A number between 0 and 1 indicating the confidence level of the classification.'),
});
export type ClassifyArticleOutput = z.infer<typeof ClassifyArticleOutputSchema>;

export async function classifyArticle(input: ClassifyArticleInput): Promise<ClassifyArticleOutput> {
  return classifyArticleFlow(input);
}

const prompt = ai.definePrompt({
  name: 'classifyArticlePrompt',
  input: {schema: ClassifyArticleInputSchema},
  output: {schema: ClassifyArticleOutputSchema},
  prompt: `You are a news classification expert. Given the content of a news article, you will classify it into one of the following categories: Technology, Politics, Sports, Business, Health, Entertainment.

  Article content: {{{articleContent}}}

  Respond with the category and your confidence level (0 to 1).`,
});

const classifyArticleFlow = ai.defineFlow(
  {
    name: 'classifyArticleFlow',
    inputSchema: ClassifyArticleInputSchema,
    outputSchema: ClassifyArticleOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
