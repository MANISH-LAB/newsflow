
'use server';

/**
 * @fileOverview Scans a user's Gmail for subscription receipts using an AI model.
 *
 * - scanEmailsForSubscriptions - A function to find subscriptions from emails.
 * - ScanEmailsForSubscriptionsInput - The input type for the function.
 * - ScanEmailsForSubscriptionsOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const ScanEmailsForSubscriptionsInputSchema = z.object({
  accessToken: z.string().describe('The OAuth2 access token for the Gmail API.'),
});
export type ScanEmailsForSubscriptionsInput = z.infer<typeof ScanEmailsForSubscriptionsInputSchema>;

const ScanEmailsForSubscriptionsOutputSchema = z.object({
  subscriptions: z.array(z.object({
    serviceName: z.string().describe('The name of the subscription service (e.g., "Netflix", "Spotify Premium").'),
    price: z.string().describe('The price found in the email, including currency symbol (e.g., "$15.49", "₹199").'),
    billingCycle: z.string().describe('The billing cycle, determined from the email (e.g., "monthly", "yearly").'),
    transactionDate: z.string().describe('The date the email was received, in ISO 8601 format.'),
  })).describe('A list of subscriptions found in the emails.'),
});
export type ScanEmailsForSubscriptionsOutput = z.infer<typeof ScanEmailsForSubscriptionsOutputSchema>;

export async function scanEmailsForSubscriptions(
  input: ScanEmailsForSubscriptionsInput
): Promise<ScanEmailsForSubscriptionsOutput> {
  return scanEmailsFlow(input);
}

// Helper to fetch recent emails from Gmail API
async function getRecentEmails(accessToken: string): Promise<string[]> {
  try {
    const query = encodeURIComponent('{category:purchases OR category:updates} AND (invoice OR receipt) AND (monthly OR annual OR subscription)');
    const response = await fetch(`https://www.googleapis.com/gmail/v1/users/me/messages?maxResults=50&q=${query}`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Gmail API error: ${error.error.message}`);
    }
    const listResponse = await response.json();
    const messages = listResponse.messages || [];
    
    const emailContents = await Promise.all(messages.map(async (message: { id: string }) => {
      const msgResponse = await fetch(`https://www.googleapis.com/gmail/v1/users/me/messages/${message.id}?format=full`, {
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      if (!msgResponse.ok) return ""; // Skip if fetching a single message fails
      
      const msg = await msgResponse.json();
      const snippet = msg.snippet || '';
      
      let body = '';
      if (msg.payload.mimeType === "text/plain") {
        body = Buffer.from(msg.payload.body.data, 'base64').toString('utf-8');
      } else if (msg.payload.parts) {
        const plainTextPart = msg.payload.parts.find((part: any) => part.mimeType === 'text/plain');
        if (plainTextPart && plainTextPart.body.data) {
          body = Buffer.from(plainTextPart.body.data, 'base64').toString('utf-8');
        }
      }

      // Return a combination of snippet and a truncated body for analysis
      return `Snippet: ${snippet}\n\nBody (partial): ${body.substring(0, 1500)}`;
    }));

    return emailContents.filter(content => content.length > 0);
  } catch (error) {
    console.error("Failed to fetch emails:", error);
    throw error;
  }
}

const emailScanningPrompt = ai.definePrompt({
    name: 'emailScanningPrompt',
    model: 'googleai/gemini-1.5-flash-latest',
    input: { schema: z.object({ emails: z.array(z.string()) }) },
    output: { schema: ScanEmailsForSubscriptionsOutputSchema },
    prompt: `You are a financial assistant that analyzes a batch of user emails to find subscription payments.
    
    Your task is to meticulously scan the provided emails for any indication of recurring payments or subscription confirmations.
    Identify the service name, the full price with currency, the billing cycle (monthly/yearly), and the date of the transaction.
    
    Look for keywords like "receipt", "invoice", "billed", "subscription", "plan", "premium", "plus".
    Ignore promotional emails, newsletters, and one-time purchases. Focus ONLY on recurring subscriptions.
    
    Here are the emails to analyze:
    {{#each emails}}
    --- EMAIL START ---
    {{{this}}}
    --- EMAIL END ---
    {{/each}}
    
    Return a JSON object with a list of all the subscriptions you found. If you find no subscriptions, return an empty list.
    `,
});


const scanEmailsFlow = ai.defineFlow(
  {
    name: 'scanEmailsFlow',
    inputSchema: ScanEmailsForSubscriptionsInputSchema,
    outputSchema: ScanEmailsForSubscriptionsOutputSchema,
  },
  async ({ accessToken }) => {
    // 1. Fetch emails using the access token
    const emails = await getRecentEmails(accessToken);
    
    if (emails.length === 0) {
      return { subscriptions: [] };
    }

    // 2. Pass the emails to the AI for analysis
    const { output } = await emailScanningPrompt({ emails });
    
    if (!output) {
      throw new Error("AI failed to process the emails.");
    }
    
    return output;
  }
);
