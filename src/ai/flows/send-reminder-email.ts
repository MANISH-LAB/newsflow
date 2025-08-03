
'use server';
/**
 * @fileOverview Generates and sends a subscription reminder email.
 *
 * - sendReminderEmail - A function that handles the reminder process.
 * - SendReminderEmailInput - The input type for the function.
 * - SendReminderEmailOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import sgMail from '@sendgrid/mail';

const SendReminderEmailInputSchema = z.object({
    subscriptionName: z.string().describe('The name of the subscription service.'),
    nextBillingDate: z.string().describe('The upcoming billing date for the subscription (ISO 8601 format).'),
    price: z.number().describe('The price of the subscription.'),
    billingCycle: z.string().describe('The billing cycle (e.g., monthly, yearly).'),
    userEmail: z.string().email().describe("The user's email address to send the reminder to."),
});
export type SendReminderEmailInput = z.infer<typeof SendReminderEmailInputSchema>;

const SendReminderEmailOutputSchema = z.object({
    success: z.boolean().describe('Whether the email was sent successfully.'),
    message: z.string().describe('A status message.'),
});
export type SendReminderEmailOutput = z.infer<typeof SendReminderEmailOutputSchema>;


const emailGenerationPrompt = ai.definePrompt({
    name: 'emailGenerationPrompt',
    input: { schema: z.object({
        subscriptionName: SendReminderEmailInputSchema.shape.subscriptionName,
        nextBillingDate: SendReminderEmailInputSchema.shape.nextBillingDate,
        price: SendReminderEmailInputSchema.shape.price,
        billingCycle: SendReminderEmailInputSchema.shape.billingCycle,
    })},
    output: { schema: z.object({
        subject: z.string().describe('The subject line of the email.'),
        body: z.string().describe('The HTML body of the email.'),
    })},
    prompt: `You are an assistant that writes subscription reminder emails. Generate a friendly and concise reminder email.

    Use the following information:
    - Subscription: {{{subscriptionName}}}
    - Price: \${{{price}}}
    - Billing Cycle: {{{billingCycle}}}
    - Next Billing Date: {{{nextBillingDate}}}

    The email should be in HTML format. Make it look clean and professional.
    The tone should be helpful and not alarming.
    Make sure to format the date in a human-readable way (e.g., "Month Day, Year").
    The subject line should be clear and to the point.
    `
});

/**
 * Sends an email using SendGrid.
 * You must have a SENDGRID_API_KEY environment variable set.
 * You must also have a verified sender email address in SendGrid.
 */
async function sendEmail(to: string, subject: string, body: string): Promise<{ success: boolean; message: string }> {
  if (!process.env.SENDGRID_API_KEY) {
    console.error('SENDGRID_API_KEY is not set. Email will be logged to console instead.');
    // Fallback to console logging if API key is missing
    console.log('************************************************');
    console.log(`MOCK EMAIL (SendGrid key not found):`);
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log('Body:');
    console.log(body);
    console.log('************************************************');
    return { 
        success: true, 
        message: 'Reminder generated and logged to console (SendGrid API key not configured).' 
    };
  }

  sgMail.setApiKey(process.env.SENDGRID_API_KEY);

  const msg = {
    to: to,
    // IMPORTANT: You must replace this with an email address you have verified in SendGrid.
    from: 'support@yourdomain.com', 
    subject: subject,
    html: body,
  };

  try {
    await sgMail.send(msg);
    return { success: true, message: 'Reminder email sent successfully.' };
  } catch (error) {
    console.error('SendGrid Error:', error);
    return { success: false, message: 'Failed to send reminder email via SendGrid.' };
  }
}


const sendReminderEmailFlow = ai.defineFlow(
  {
    name: 'sendReminderEmailFlow',
    inputSchema: SendReminderEmailInputSchema,
    outputSchema: SendReminderEmailOutputSchema,
  },
  async (input) => {
    const { output: emailContent } = await emailGenerationPrompt({
        subscriptionName: input.subscriptionName,
        nextBillingDate: input.nextBillingDate,
        price: input.price,
        billingCycle: input.billingCycle
    });

    if (!emailContent) {
        throw new Error("Failed to generate email content.");
    }
    
    const sendResult = await sendEmail(input.userEmail, emailContent.subject, emailContent.body);

    return { 
        success: sendResult.success, 
        message: sendResult.message
    };
  }
);

export async function sendReminderEmail(input: SendReminderEmailInput): Promise<SendReminderEmailOutput> {
  return sendReminderEmailFlow(input);
}
