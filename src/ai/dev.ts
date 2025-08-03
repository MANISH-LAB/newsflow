
import { config } from 'dotenv';
config();

import '@/ai/flows/summarize-article.ts';
import '@/ai/flows/get-latest-news.ts';
import '@/ai/flows/classify-article.ts';
import '@/ai/flows/get-subscription-insights.ts';
import '@/ai/flows/generate-banner-flow.ts';
import '@/ai/flows/send-reminder-email.ts';
import '@/ai/flows/get-subscription-url.ts';
import '@/ai/flows/scan-emails-for-subscriptions.ts';
import '@/ai/flows/get-news-for-subscriptions.ts';
import '@/ai/flows/get-branded-news.ts';
import '@/ai/flows/get-cancellation-instructions.ts';
import '@/ai/flows/get-exchange-rate.ts';
