
'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import type { Subscription } from '@/app/(main)/dashboard/page';
import Image from 'next/image';
import { getSubscriptionInsights, GetSubscriptionInsightsOutput } from '@/ai/flows/get-subscription-insights';
import { generateBanner } from '@/ai/flows/generate-banner-flow';
import { AlertCircle, Newspaper, Lightbulb, BellRing, ExternalLink, HelpCircle, Replace } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { useAuth } from '@/hooks/use-auth';
import { getCurrencySymbol, cn } from '@/lib/utils';
import { format, differenceInDays } from 'date-fns';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';
import { sendReminderEmail } from '@/ai/flows/send-reminder-email';
import { AlternativeDetailDialog, type Alternative } from './alternative-detail-dialog';
import { CancellationInstructionsDialog } from './cancellation-instructions-dialog';
import Link from 'next/link';
import { doc, getDoc, setDoc, FirestoreError } from 'firebase/firestore';
import { db } from '@/lib/firebase';


type SubscriptionDetailDialogProps = {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    subscription: Subscription | null;
}

const reminderMap = {
  'none': 'No reminder set',
  '1day': '1 day before',
  '2days': '2 days before',
  '1week': '1 week before'
}

const getBillingDateColor = (dateString: string | undefined | null): string => {
    if (!dateString) return '';
    const daysUntil = differenceInDays(new Date(dateString), new Date());
    if (daysUntil <= 3) return 'text-destructive bg-destructive/10 border-destructive/20';
    if (daysUntil <= 7) return 'text-orange-500 bg-orange-500/10 border-orange-500/20';
    return ''; // Default color
};

type AppData = {
    insights?: {
        [currency: string]: GetSubscriptionInsightsOutput;
    },
    insightsTimestamp?: number;
    bannerUrl?: string;
}

const CACHE_DURATION = 1000 * 60 * 60 * 24; // 24 hours

export function SubscriptionDetailDialog({ isOpen, onOpenChange, subscription }: SubscriptionDetailDialogProps) {
  const [insights, setInsights] = useState<GetSubscriptionInsightsOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSendingReminder, setIsSendingReminder] = useState(false);
  const [selectedAlternative, setSelectedAlternative] = useState<Alternative | null>(null);
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [currentBanner, setCurrentBanner] = useState<string | null>(null);

  const { user, userProfile } = useAuth();
  const { toast } = useToast();

  const displayCurrency = userProfile?.currency || 'USD';
  const currencySymbol = getCurrencySymbol(displayCurrency);

  useEffect(() => {
    if (isOpen && subscription) {
      setInsights(null);
      setError(null);
      setCurrentBanner(null);

      const fetchDetails = async () => {
        setIsLoading(true);
        
        const appDocRef = doc(db, "apps", subscription.name.toLowerCase());
        
        try {
          let insightsFromCache = false;
          let appData: AppData | null = null;

          // --- Attempt to read from cache first ---
          try {
            const appDocSnap = await getDoc(appDocRef);
            if (appDocSnap.exists()) {
              appData = appDocSnap.data() as AppData;
              
              if (appData.bannerUrl) {
                setCurrentBanner(appData.bannerUrl);
              }

              const insightsCacheKey = displayCurrency;
              const cachedInsights = appData?.insights?.[insightsCacheKey];
              const isInsightsStale = !appData?.insightsTimestamp || (Date.now() - appData.insightsTimestamp > CACHE_DURATION);

              if (cachedInsights && !isInsightsStale) {
                  setInsights(cachedInsights);
                  insightsFromCache = true;
              }
            }
          } catch (e) {
             if (e instanceof FirestoreError && e.code === 'permission-denied') {
                console.warn("Firestore permission-denied: Skipping cache read. The app will fetch live data instead.");
             } else {
                console.error("Error reading from cache:", e);
             }
          }

          // --- Fetch new data if not cached or stale ---
          let freshInsights: GetSubscriptionInsightsOutput | null = null;
          if (!insightsFromCache) {
             freshInsights = await getSubscriptionInsights({
                  subscriptionName: subscription.name,
                  category: subscription.category,
                  userCurrency: displayCurrency
              });
              setInsights(freshInsights);
          }
          
          let bannerUrlToCache = currentBanner;
          if (!bannerUrlToCache) {
             const bannerResult = await generateBanner({
                  prompt: `Banner for ${subscription.name} in the ${subscription.category} category.`
              });
              bannerUrlToCache = bannerResult.bannerDataUri;
              setCurrentBanner(bannerUrlToCache);
          }

          // --- Attempt to write back to cache ---
          if (freshInsights || (bannerUrlToCache && bannerUrlToCache !== appData?.bannerUrl)) {
             try {
                const updateData: Partial<AppData> = {};
                 if (freshInsights) {
                    updateData.insights = {
                        ...(appData?.insights || {}),
                        [displayCurrency]: freshInsights,
                    };
                    updateData.insightsTimestamp = Date.now();
                 }
                 if(bannerUrlToCache && !appData?.bannerUrl) {
                    updateData.bannerUrl = bannerUrlToCache;
                 }
                 if (Object.keys(updateData).length > 0) {
                    await setDoc(appDocRef, updateData, { merge: true });
                 }
             } catch (e) {
                if (e instanceof FirestoreError && e.code === 'permission-denied') {
                    console.warn("Firestore permission-denied: Skipping cache write.");
                } else {
                    console.error("Could not write to cache:", e);
                }
             }
          }

        } catch (err) {
            console.error("Error fetching subscription details:", err);
            setError('Could not load subscription insights. Please try again later.');
        } finally {
            setIsLoading(false);
        }
      };

      fetchDetails();
    }
  }, [isOpen, subscription, displayCurrency]);

  const handleSendReminder = async () => {
    if (!subscription || !userProfile?.email || !user) return;

    setIsSendingReminder(true);
    try {
        await sendReminderEmail({
            subscriptionName: subscription.name,
            nextBillingDate: subscription.nextBillingDate,
            price: subscription.price,
            billingCycle: subscription.billingCycle,
            userEmail: userProfile.email,
        });

        toast({
            title: "Reminder Sent!",
            description: `A test reminder email for ${subscription.name} has been generated. Check your server console for the output.`
        });
    } catch (err) {
        console.error(err);
        toast({
            variant: "destructive",
            title: "Error Sending Reminder",
            description: "Could not send the reminder email. Please try again."
        })
    } finally {
        setIsSendingReminder(false);
    }
  }


  if (!subscription) {
    return null;
  }

  const renderLoading = () => (
    <div className="space-y-4">
        <Accordion type="multiple" className="w-full">
            <AccordionItem value="item1"><Skeleton className="h-12 w-full" /></AccordionItem>
            <AccordionItem value="item2"><Skeleton className="h-12 w-full" /></AccordionItem>
            <AccordionItem value="item3"><Skeleton className="h-12 w-full" /></AccordionItem>
        </Accordion>
    </div>
  )

  const renderHeader = () => {
    const bannerUrl = currentBanner;
    const headerStyle = bannerUrl ? { backgroundImage: `url(${bannerUrl})` } : {};
    const headerClasses = cn(
        "p-6 pb-4 bg-cover bg-center relative rounded-t-lg transition-all duration-500",
        !bannerUrl && 'bg-muted'
    );
    
    return (
      <DialogHeader className={headerClasses} style={headerStyle} data-ai-hint="banner background">
        {bannerUrl && <div className="absolute inset-0 bg-black/60 rounded-t-lg" />}
        {!bannerUrl && isLoading && <Skeleton className="absolute inset-0" />}
        <div className="relative z-10">
            <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                    <DialogTitle className={cn("flex items-center gap-4 text-2xl", bannerUrl ? 'text-primary-foreground' : 'text-foreground')}>
                        <Link href={subscription.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 group">
                            <Image src={subscription.icon} alt={`${subscription.name} icon`} width={40} height={40} className="rounded-lg bg-white p-1" />
                            <span className="group-hover:underline">{subscription.name}</span>
                        </Link>
                    </DialogTitle>
                    <DialogDescription className={cn(bannerUrl ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
                        Subscription Details & Insights
                    </DialogDescription>
                </div>
            </div>
        </div>
      </DialogHeader>
    );
  };


  return (
    <>
    <AlternativeDetailDialog 
        alternative={selectedAlternative}
        isOpen={!!selectedAlternative}
        onOpenChange={(open) => {
            if (!open) {
                setSelectedAlternative(null);
            }
        }}
    />
    <CancellationInstructionsDialog 
        isOpen={isCancelDialogOpen}
        onOpenChange={setIsCancelDialogOpen}
        subscriptionName={subscription.name}
        subscriptionUrl={subscription.website}
    />
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent 
        className="sm:max-w-lg p-0"
        >
        {renderHeader()}
        <ScrollArea className="max-h-[60vh]">
          <div className="p-6 pt-0 space-y-4">
              <div className="flex justify-between items-baseline">
                  <span className="text-muted-foreground">Price</span>
                  <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-bold tracking-tight">{currencySymbol}{subscription.price.toFixed(2)}</span>
                      <span className="text-sm text-muted-foreground">/{subscription.billingCycle === 'monthly' ? 'mo' : 'yr'}</span>
                  </div>
              </div>
              <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Next Billing Date</span>
                   <Badge variant="outline" className={cn('transition-colors', getBillingDateColor(subscription.nextBillingDate))}>
                    {subscription.nextBillingDate ? format(new Date(subscription.nextBillingDate), "MMM dd, yyyy") : 'N/A'}
                   </Badge>
              </div>
               <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Reminder</span>
                   <Badge variant="outline">{reminderMap[subscription.reminder]}</Badge>
              </div>
              <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Website</span>
                  <a href={subscription.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                      Visit Site <ExternalLink className="h-3 w-3" />
                  </a>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={handleSendReminder} disabled={isSendingReminder} variant="outline">
                    <BellRing className="mr-2" />
                    {isSendingReminder ? "Sending..." : "Test Reminder"}
                </Button>
                 <Button onClick={() => setIsCancelDialogOpen(true)}>
                    <HelpCircle className="mr-2" />
                    Cancellation Help
                </Button>
              </div>
              
              <div className='mt-4'>
                  <h3 className="text-lg font-semibold mb-2 text-foreground">Enhanced Information</h3>
                  {isLoading && !insights && renderLoading()}
                  {error && (
                      <div className="text-destructive flex items-center gap-2">
                          <AlertCircle className="h-4 w-4" />
                          <p>{error}</p>
                      </div>
                  )}
                  {insights && (
                    <Accordion type="multiple" defaultValue={['news']} className="w-full">
                        <AccordionItem value="news">
                          <AccordionTrigger><Newspaper className="mr-2 text-blue-500" /> Latest News & Updates</AccordionTrigger>
                          <AccordionContent>
                          <ul className="space-y-4">
                                  {insights.latestNews.map((item, i) => (
                                      <li key={i} className="text-sm">
                                          <a href={item.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">{item.title}</a>
                                          <p className="text-muted-foreground text-xs mt-1">{item.summary}</p>
                                           <p className="text-xs text-muted-foreground/80 mt-1">Source: {item.source}</p>
                                      </li>
                                  ))}
                          </ul>
                          </AccordionContent>
                        </AccordionItem>
                        <AccordionItem value="tips">
                          <AccordionTrigger><Lightbulb className="mr-2 text-yellow-500" /> Usage Tips</AccordionTrigger>
                          <AccordionContent>
                              <ul className="space-y-2 text-sm text-muted-foreground">
                                  {insights.usageTips.map((tip, i) => (
                                      <li key={i} className="flex items-start gap-2">
                                        <Lightbulb className="h-3.5 w-3.5 mt-1 shrink-0 text-primary/80"/>
                                        <span>{tip}</span>
                                      </li>
                                  ))}
                              </ul>
                          </AccordionContent>
                        </AccordionItem>
                        {insights?.alternatives && insights.alternatives.length > 0 && (
                             <AccordionItem value="alternatives">
                                <AccordionTrigger><Replace className="mr-2 text-green-500" /> Suggested Alternatives</AccordionTrigger>
                                <AccordionContent>
                                    <div className="space-y-2">
                                        {insights.alternatives.map((item, i) => (
                                            <button 
                                                key={i} 
                                                className="w-full text-left p-3 rounded-md hover:bg-muted/50 transition-colors flex justify-between items-center border"
                                                onClick={() => setSelectedAlternative(item)}
                                            >
                                                <div>
                                                    <p className="font-semibold text-foreground">{item.name}</p>
                                                    <p className="text-sm text-muted-foreground">{item.reason}</p>
                                                </div>
                                                <Badge className="bg-green-600 text-white hover:bg-green-700">{item.monthlyPrice}</Badge>
                                            </button>
                                        ))}
                                    </div>
                                </AccordionContent>
                             </AccordionItem>
                        )}
                    </Accordion>
                  )}
              </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
    </>
  );
}
