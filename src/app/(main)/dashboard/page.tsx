
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { SubscriptionCard } from '@/components/subscription-card';
import { SubscriptionDialog } from '@/components/subscription-dialog';
import { Button } from '@/components/ui/button';
import { PlusCircle, Info, Star, TrendingUp, CalendarClock, Coins } from 'lucide-react';
import { SubscriptionDetailDialog } from '@/components/subscription-detail-dialog';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useAuth } from '@/hooks/use-auth';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { getCurrencySymbol } from '@/lib/utils';
import { getExchangeRate } from '@/ai/flows/get-exchange-rate';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import { format } from 'date-fns';
import { UpcomingPayments } from '@/components/upcoming-payments';
import { CategorySelector } from '@/components/category-selector';
import { subscriptionCategories } from '@/lib/subscriptions-data';


export type Subscription = {
  name: string;
  price: number | null;
  originalPrice: number;
  originalCurrency: string;
  billingCycle: 'monthly' | 'yearly';
  icon: string;
  category: string;
  website: string;
  nextBillingDate: string; // ISO 8601 string
  reminder: 'none' | '1day' | '2days' | '1week';
  monthlyCost?: number | null;
};

export type SubscriptionFormData = Omit<Subscription, 'icon' | 'price' | 'monthlyCost'>;

const LoadingSkeleton = () => (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-[140px] w-full" />
        ))}
    </div>
);

// Simple cache for exchange rates to avoid repeated API calls
const exchangeRateCache = new Map<string, { rate: number, timestamp: number }>();
const CACHE_TTL = 1000 * 60 * 60; // 1 hour

const FREE_PLAN_LIMIT = 5;

export default function DashboardPage() {
  const { user, userProfile, loading } = useAuth();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [isAddEditDialogOpen, setIsAddEditDialogOpen] = useState(false);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null);
  const [editingSubscriptionIndex, setEditingSubscriptionIndex] = useState<number | null>(null);
  const [selectedSubscription, setSelectedSubscription] = useState<Subscription | null>(null);
  const [isDuplicateAlertOpen, setIsDuplicateAlertOpen] = useState(false);
  const [isUpgradeAlertOpen, setIsUpgradeAlertOpen] = useState(false);
  const [pendingSubscription, setPendingSubscription] = useState<SubscriptionFormData | null>(null);
  const [isConverting, setIsConverting] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());

  const displayCurrency = userProfile?.currency || 'USD';
  const currencySymbol = getCurrencySymbol(displayCurrency);
  const firstName = userProfile?.displayName?.split(' ')[0];


  const migrateAndConvertSubscriptions = useCallback(async (subs: Subscription[], targetCurrency: string) => {
    if (!subs || subs.length === 0) {
      setSubscriptions([]);
      return;
    }
    
    setIsConverting(true);
    let needsUpdate = false;

    // One-time migration for old data structure
    const migratedSubs = subs.map(sub => {
      if (sub.originalPrice === undefined || sub.originalCurrency === undefined) {
        needsUpdate = true;
        return {
          ...sub,
          originalPrice: sub.price || 0,
          originalCurrency: 'USD', // Assume old data was in USD
        };
      }
      return sub;
    });

    if (needsUpdate && user) {
       const userDocRef = doc(db, 'users', user.uid);
       // This is a "fire and forget" update. The UI will proceed with the migrated data optimistically.
       updateDoc(userDocRef, { subscriptions: migratedSubs }).catch(console.error);
    }

    const convertedSubs = await Promise.all(
        migratedSubs.map(async (sub) => {
            const priceInTargetCurrency = async () => {
                if (sub.originalCurrency === targetCurrency) {
                    return sub.originalPrice;
                }

                const cacheKey = `${sub.originalCurrency}-${targetCurrency}`;
                const cached = exchangeRateCache.get(cacheKey);

                if (cached && (Date.now() - cached.timestamp < CACHE_TTL)) {
                    return sub.originalPrice * cached.rate;
                }

                try {
                    const result = await getExchangeRate({ fromCurrency: sub.originalCurrency, toCurrency: targetCurrency });
                    const rate = result.rate;
                    exchangeRateCache.set(cacheKey, { rate, timestamp: Date.now() });
                    return sub.originalPrice * rate;
                } catch (error) {
                    console.error(`Failed to fetch exchange rate for ${sub.originalCurrency}-${targetCurrency}`, error);
                    return sub.originalPrice; // Fallback to original price on error
                }
            };
            
            const newPrice = await priceInTargetCurrency();
            const monthlyCost = sub.billingCycle === 'yearly' ? newPrice / 12 : newPrice;

            return { ...sub, price: newPrice, monthlyCost };
        })
    );

    setSubscriptions(convertedSubs);
    setIsConverting(false);

  }, [user]);

  useEffect(() => {
    if (userProfile) {
      const subsWithDefaults = (userProfile.subscriptions || []).map(sub => ({
        price: sub.price ?? 0,
        monthlyCost: sub.monthlyCost ?? null,
        ...sub,
        nextBillingDate: sub.nextBillingDate || new Date().toISOString(),
        reminder: sub.reminder || 'none',
      }));
      migrateAndConvertSubscriptions(subsWithDefaults, displayCurrency);
    }
  }, [userProfile, displayCurrency, migrateAndConvertSubscriptions]);


  const totalMonthlyCost = useMemo(() => {
    return subscriptions.reduce((total, sub) => total + (sub.monthlyCost ?? 0), 0);
  }, [subscriptions]);
  
  const totalAnnualCost = totalMonthlyCost * 12;

  const nextPayment = useMemo(() => {
    if (subscriptions.length === 0) return null;
    const upcoming = [...subscriptions]
      .filter(s => new Date(s.nextBillingDate) >= new Date())
      .sort((a, b) => new Date(a.nextBillingDate).getTime() - new Date(b.nextBillingDate).getTime());
    return upcoming[0] || null;
  }, [subscriptions]);

  const filteredSubscriptions = useMemo(() => {
    if (selectedCategories.size === 0) {
        return subscriptions;
    }
    return subscriptions.filter(sub => selectedCategories.has(sub.category));
  }, [subscriptions, selectedCategories]);


  const handleAddClick = () => {
    if (userProfile?.plan === 'free' && subscriptions.length >= FREE_PLAN_LIMIT) {
        setIsUpgradeAlertOpen(true);
        return;
    }
    setEditingSubscription(null);
    setEditingSubscriptionIndex(null);
    setIsAddEditDialogOpen(true);
  }

  const handleEditClick = (sub: Subscription, index: number) => {
    setEditingSubscription(sub);
    setEditingSubscriptionIndex(index);
    setIsAddEditDialogOpen(true);
  }
  
  const handleCardClick = (sub: Subscription) => {
    setSelectedSubscription(sub);
    setIsDetailDialogOpen(true);
  }
  
  const completeSaveSubscription = async (data: SubscriptionFormData, index: number | null) => {
    if (!user) return;
  
    const userDocRef = doc(db, 'users', user.uid);
    let updatedSubscriptions = [...(userProfile?.subscriptions || [])];
  
    if (index !== null) {
      // Editing existing subscription
      const absoluteIndex = (userProfile?.subscriptions || []).findIndex(s => s.name === subscriptions[index].name && s.website === subscriptions[index].website);
      if (absoluteIndex !== -1) {
        const { ...subscriptionDataToSave } = data;
        const updatedSub = {
          ...updatedSubscriptions[absoluteIndex],
          ...subscriptionDataToSave,
          icon: `https://www.google.com/s2/favicons?domain=${new URL(data.website).hostname}&sz=64`
        };
        updatedSubscriptions[absoluteIndex] = updatedSub;
      }
    } else {
      const { ...subscriptionDataToSave } = data;
      const newSub: Omit<Subscription, 'price' | 'monthlyCost'> & { price: null, monthlyCost: null } = {
        ...subscriptionDataToSave,
        icon: `https://www.google.com/s2/favicons?domain=${new URL(data.website).hostname}&sz=64`,
        price: null, 
        monthlyCost: null
      };
      updatedSubscriptions.push(newSub as any);
    }
  
    await updateDoc(userDocRef, { subscriptions: updatedSubscriptions });
  }

  const saveSubscription = async (data: SubscriptionFormData, index: number | null) => {
    if (index !== null) {
        completeSaveSubscription(data, index);
        return;
    }

    const isDuplicate = (userProfile?.subscriptions || []).some(sub => sub.name.toLowerCase() === data.name.toLowerCase());

    if (isDuplicate) {
        setPendingSubscription(data);
        setIsDuplicateAlertOpen(true);
    } else {
        completeSaveSubscription(data, null);
    }
  }

  const handleConfirmAddDuplicate = () => {
    if (pendingSubscription) {
        completeSaveSubscription(pendingSubscription, null);
    }
    setPendingSubscription(null);
    setIsDuplicateAlertOpen(false);
  }

  const findOriginalIndex = (subscriptionToFind: Subscription) => {
    return subscriptions.findIndex(sub => sub.name === subscriptionToFind.name && sub.website === subscriptionToFind.website);
  }
  
  const deleteSubscription = async (index: number) => {
    if (!user || !userProfile?.subscriptions) return;
    const userDocRef = doc(db, 'users', user.uid);
    const subToDelete = subscriptions[index];
    const updatedSubscriptions = userProfile.subscriptions.filter(s => s.name !== subToDelete.name || s.website !== subToDelete.website);
    await updateDoc(userDocRef, { subscriptions: updatedSubscriptions });
  }

  return (
    <div className="flex flex-col gap-8">
       <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
           <h1 className="text-3xl font-bold tracking-tight">
              Welcome back, {firstName ? firstName : 'friend'}!
            </h1>
            <p className="text-muted-foreground">
                Here is your subscription dashboard. Let's get things organized.
            </p>
        </div>
      </div>
      
       <Accordion type="single" collapsible defaultValue="at-a-glance" className="w-full">
        <AccordionItem value="at-a-glance" className="border-none">
          <AccordionTrigger className="text-xl font-semibold tracking-tight p-4 bg-card rounded-lg hover:no-underline border">
              At a Glance
          </AccordionTrigger>
          <AccordionContent className="pt-2">
            <Card className="border-0 shadow-none -mt-4">
              <CardContent className="p-4">
                  <div className="grid gap-4 md:grid-cols-3">
                      <div className="flex items-center space-x-4 rounded-md border p-4">
                          <div className="flex-shrink-0">
                              <Coins className="h-8 w-8 text-muted-foreground" />
                          </div>
                          <div className="flex-1 space-y-1">
                              <p className="text-sm font-medium text-muted-foreground">Monthly Spend</p>
                              <div className="text-2xl font-bold">
                                  {isConverting ? <Skeleton className="h-8 w-32" /> : `${currencySymbol}${totalMonthlyCost.toFixed(2)}`}
                              </div>
                          </div>
                      </div>
                      <div className="flex items-center space-x-4 rounded-md border p-4">
                          <div className="flex-shrink-0">
                              <TrendingUp className="h-8 w-8 text-muted-foreground" />
                          </div>
                          <div className="flex-1 space-y-1">
                              <p className="text-sm font-medium text-muted-foreground">Annual Spend</p>
                              <div className="text-2xl font-bold">
                                  {isConverting ? <Skeleton className="h-8 w-32" /> : `${currencySymbol}${totalAnnualCost.toFixed(2)}`}
                              </div>
                          </div>
                      </div>
                      <div className="flex items-center space-x-4 rounded-md border p-4">
                          <div className="flex-shrink-0">
                              <CalendarClock className="h-8 w-8 text-muted-foreground" />
                          </div>
                          <div className="flex-1 space-y-1">
                              <p className="text-sm font-medium text-muted-foreground">Next Payment</p>
                              {nextPayment && nextPayment.price !== null ? (
                                  <div className="text-lg font-bold">
                                      {isConverting ? <Skeleton className="h-8 w-24" /> : `${currencySymbol}${nextPayment.price.toFixed(2)} on ${format(new Date(nextPayment.nextBillingDate), "MMM dd")}`}
                                  </div>
                              ) : (
                                  <div className="text-2xl font-bold">-</div>
                              )}
                          </div>
                      </div>
                  </div>
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>
      </Accordion>


       {subscriptions && subscriptions.length > 0 && (
         <Accordion type="single" collapsible defaultValue="upcoming-bills" className="w-full">
            <AccordionItem value="upcoming-bills" className="border-none">
              <AccordionTrigger className="text-xl font-semibold tracking-tight p-4 bg-card rounded-lg hover:no-underline border">
                Upcoming Bills
              </AccordionTrigger>
              <AccordionContent className="pt-4">
                  <UpcomingPayments 
                      subscriptions={subscriptions} 
                      currencySymbol={currencySymbol} 
                  />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
      )}

      <div className="flex items-center justify-between mt-8">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Your Subscriptions</h2>
        </div>
        <Button onClick={handleAddClick}>
          <PlusCircle />
          Add Subscription
        </Button>
      </div>
      
      {subscriptions.length > 0 && (
        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="category-filter" className="border-none">
            <AccordionTrigger className="text-xl font-semibold tracking-tight p-4 bg-card rounded-lg hover:no-underline border">
              Filter by Category
            </AccordionTrigger>
            <AccordionContent className="pt-2">
              <Card className="border-0 shadow-none -mt-4">
                <CardContent className="p-4">
                  <CategorySelector
                    availableCategories={subscriptionCategories}
                    defaultSelectedCategories={[]}
                    onSelectionChange={setSelectedCategories}
                  />
                </CardContent>
              </Card>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      )}


       {isConverting && subscriptions.length > 0 && (
          <Alert>
              <Info className="h-4 w-4" />
              <AlertTitle>Updating Prices</AlertTitle>
              <AlertDescription>
                  Fetching latest exchange rates and converting your subscription costs...
              </AlertDescription>
          </Alert>
       )}

      <SubscriptionDialog 
        isOpen={isAddEditDialogOpen}
        onOpenChange={setIsAddEditDialogOpen}
        onSave={saveSubscription}
        subscriptionToEdit={editingSubscription}
        subscriptionIndex={editingSubscriptionIndex}
        userCurrency={displayCurrency}
      />

      <SubscriptionDetailDialog
        isOpen={isDetailDialogOpen}
        onOpenChange={setIsDetailDialogOpen}
        subscription={selectedSubscription}
      />

       <AlertDialog open={isUpgradeAlertOpen} onOpenChange={setIsUpgradeAlertOpen}>
          <AlertDialogContent>
              <AlertDialogHeader>
                  <AlertDialogTitle>Upgrade to Pro</AlertDialogTitle>
                  <AlertDialogDescription>
                      You have reached the limit of {FREE_PLAN_LIMIT} subscriptions on the free plan. Please upgrade to Pro to add more subscriptions and unlock advanced features.
                  </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                  <AlertDialogCancel>Maybe Later</AlertDialogCancel>
                  <AlertDialogAction asChild>
                    <Link href="/pricing">
                      <Star className="mr-2"/>
                      Upgrade
                    </Link>
                  </AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isDuplicateAlertOpen} onOpenChange={setIsDuplicateAlertOpen}>
          <AlertDialogContent>
              <AlertDialogHeader>
                  <AlertDialogTitle>Duplicate Subscription</AlertDialogTitle>
                  <AlertDialogDescription>
                      A subscription named "{pendingSubscription?.name}" already exists. Are you sure you want to add another one?
                  </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                  <AlertDialogCancel onClick={() => setPendingSubscription(null)}>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleConfirmAddDuplicate}>Add Anyway</AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>

      {(loading || (isConverting && subscriptions.length > 0)) && subscriptions.length === 0 ? <LoadingSkeleton /> : (
        filteredSubscriptions.length === 0 ? (
          <Card className="flex flex-col items-center justify-center p-12 text-center mt-4">
            <CardHeader>
              <CardTitle>
                {subscriptions.length > 0 ? 'No Matching Subscriptions' : 'No Subscriptions Yet'}
              </CardTitle>
              <CardDescription>
                {subscriptions.length > 0
                  ? 'Clear your category selection to see all subscriptions.'
                  : 'Click "Add Subscription" to start tracking your expenses.'}
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-4">
            {filteredSubscriptions.map((sub) => {
              const originalIndex = findOriginalIndex(sub);
              return (
                <SubscriptionCard 
                  key={`${sub.name}-${originalIndex}`}
                  subscription={sub}
                  currencySymbol={currencySymbol}
                  onEdit={() => handleEditClick(sub, originalIndex)}
                  onDelete={() => deleteSubscription(originalIndex)}
                  onCardClick={() => handleCardClick(sub)}
                />
              )
            })}
          </div>
        )
      )}
    </div>
  );
}
