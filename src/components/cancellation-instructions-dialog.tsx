
'use client';

import { useState, useEffect } from 'react';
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
import { Button } from './ui/button';
import { ExternalLink, Laptop, Apple, ShoppingCart, AlertCircle } from 'lucide-react';
import { getCancellationInstructions, GetCancellationInstructionsOutput } from '@/ai/flows/get-cancellation-instructions';
import { ScrollArea } from './ui/scroll-area';
import Link from 'next/link';

type CancellationInstructionsDialogProps = {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  subscriptionName: string | null;
  subscriptionUrl: string | null;
};

const renderLoading = () => (
    <div className="space-y-4 pt-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
    </div>
);

export function CancellationInstructionsDialog({
  isOpen,
  onOpenChange,
  subscriptionName,
  subscriptionUrl,
}: CancellationInstructionsDialogProps) {
  const [instructions, setInstructions] = useState<GetCancellationInstructionsOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && subscriptionName) {
      const fetchInstructions = async () => {
        setIsLoading(true);
        setError(null);
        setInstructions(null);
        try {
          // AI is still useful for platform-specific (Apple/Google) instructions
          const result = await getCancellationInstructions({ subscriptionName });
          setInstructions(result);
        } catch (err) {
          console.error('Failed to fetch cancellation instructions', err);
          setError('Could not load cancellation instructions at this time. Please try again later.');
        } finally {
          setIsLoading(false);
        }
      };
      fetchInstructions();
    }
  }, [isOpen, subscriptionName]);


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cancellation Help for {subscriptionName}</DialogTitle>
          <DialogDescription>
            Instructions for cancelling your subscription on different platforms.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-4">
          {isLoading && renderLoading()}
          {error && (
            <div className="text-destructive flex items-center gap-2 p-4 bg-destructive/10 rounded-lg">
                <AlertCircle className="h-5 w-5" />
                <p>{error}</p>
            </div>
          )}
          {instructions && (
             <Accordion type="single" collapsible className="w-full" defaultValue="website">
                <AccordionItem value="website">
                    <AccordionTrigger className="text-base"><Laptop className="mr-2"/> On the Website</AccordionTrigger>
                    <AccordionContent className="pt-2 space-y-3">
                        <Button asChild size="sm" variant="outline" className="w-full">
                            <Link href={subscriptionUrl || instructions.website.url} target="_blank" rel="noopener noreferrer">
                                Go to Account Page <ExternalLink className="ml-2"/>
                            </Link>
                        </Button>
                        <ol className="list-decimal pl-5 space-y-1 text-muted-foreground text-sm">
                            {instructions.website.steps.map((step, i) => <li key={i}>{step}</li>)}
                        </ol>
                    </AccordionContent>
                </AccordionItem>
                    <AccordionItem value="appstore">
                    <AccordionTrigger className="text-base"><Apple className="mr-2"/> On iPhone or Mac (App Store)</AccordionTrigger>
                    <AccordionContent className="pt-2">
                        <ol className="list-decimal pl-5 space-y-1 text-muted-foreground text-sm">
                            {instructions.appStore.steps.map((step, i) => <li key={i}>{step}</li>)}
                        </ol>
                    </AccordionContent>
                </AccordionItem>
                    <AccordionItem value="playstore">
                    <AccordionTrigger className="text-base"><ShoppingCart className="mr-2"/> On Android (Google Play)</AccordionTrigger>
                    <AccordionContent className="pt-2">
                        <ol className="list-decimal pl-5 space-y-1 text-muted-foreground text-sm">
                            {instructions.googlePlay.steps.map((step, i) => <li key={i}>{step}</li>)}
                        </ol>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
