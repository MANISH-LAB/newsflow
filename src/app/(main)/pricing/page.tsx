
'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Check, X, Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';

const freeFeatures = [
  { text: 'Track up to 5 subscriptions', included: true },
  { text: 'Manual category management', included: true },
  { text: 'Basic spending analytics', included: true },
  { text: 'AI-powered subscription insights', included: false },
  { text: 'AI-powered banner generation', included: false },
  { text: 'Priority support', included: false },
];

const proFeatures = [
  { text: 'Track unlimited subscriptions', included: true },
  { text: 'Manual category management', included: true },
  { text: 'Advanced spending analytics', included: true },
  { text: 'AI-powered subscription insights', included: true },
  { text: 'AI-powered banner generation', included: true },
  { text: 'Priority support', included: true },
];

export default function PricingPage() {
  const { userProfile } = useAuth();
  const currentPlan = userProfile?.plan || 'free';

  return (
    <div className="flex flex-col gap-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight">Pricing Plans</h1>
        <p className="text-lg text-muted-foreground mt-2">
          Choose the plan that's right for you.
        </p>
      </div>

      <div className="grid gap-8 md:grid-cols-2 lg:gap-12 items-start">
        <Card className={cn('flex flex-col', currentPlan === 'free' && 'border-primary/50 shadow-lg')}>
          <CardHeader>
            <CardTitle className="text-2xl">Free</CardTitle>
            <CardDescription>
              For individuals getting started with managing their subscriptions.
            </CardDescription>
            <div className="flex items-baseline gap-2 pt-4">
              <span className="text-4xl font-bold">$0</span>
              <span className="text-muted-foreground">/ month</span>
            </div>
          </CardHeader>
          <CardContent className="flex-grow">
            <ul className="space-y-3">
              {freeFeatures.map((feature, i) => (
                <li key={i} className="flex items-center gap-3">
                  {feature.included ? (
                    <Check className="h-5 w-5 text-accent" />
                  ) : (
                    <X className="h-5 w-5 text-muted-foreground" />
                  )}
                  <span className={cn(!feature.included && 'text-muted-foreground line-through')}>
                    {feature.text}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter>
            {currentPlan === 'free' ? (
              <Button disabled className="w-full">
                <Star className="mr-2" /> Your Current Plan
              </Button>
            ) : (
              <Button variant="outline" className="w-full">
                Downgrade to Free
              </Button>
            )}
          </CardFooter>
        </Card>

        <Card className={cn('flex flex-col', currentPlan === 'pro' && 'border-primary shadow-lg ring-2 ring-primary/50')}>
           <CardHeader>
            <CardTitle className="text-2xl">Pro</CardTitle>
            <CardDescription>
              For power users who want AI insights and unlimited tracking.
            </CardDescription>
            <div className="flex items-baseline gap-2 pt-4">
              <span className="text-4xl font-bold">$10</span>
              <span className="text-muted-foreground">/ month</span>
            </div>
          </CardHeader>
          <CardContent className="flex-grow">
             <ul className="space-y-3">
              {proFeatures.map((feature, i) => (
                <li key={i} className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-accent" />
                  <span>{feature.text}</span>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter>
            {currentPlan === 'pro' ? (
                <Button disabled className="w-full">
                  <Star className="mr-2" /> Your Current Plan
                </Button>
            ) : (
                <Button className="w-full">Upgrade to Pro</Button>
            )}
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
