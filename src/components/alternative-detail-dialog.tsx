
'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BadgeDollarSign, Info, Sparkles } from 'lucide-react';
import type { GetSubscriptionInsightsOutput } from '@/ai/flows/get-subscription-insights';

export type Alternative = GetSubscriptionInsightsOutput['alternatives'][0];

type AlternativeDetailDialogProps = {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  alternative: Alternative | null;
};

export function AlternativeDetailDialog({
  isOpen,
  onOpenChange,
  alternative,
}: AlternativeDetailDialogProps) {
  if (!alternative) {
    return null;
  }

  const logoUrl = `https://www.google.com/s2/favicons?domain=${new URL(alternative.affiliateUrl).hostname}&sz=64`;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="space-y-4">
            <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                     <div className="p-2 bg-white border rounded-xl shadow-sm">
                        <Image
                            src={logoUrl}
                            alt={`${alternative.name} logo`}
                            width={40}
                            height={40}
                            className="rounded-lg"
                        />
                    </div>
                    <div>
                        <DialogTitle className="text-2xl">{alternative.name}</DialogTitle>
                        <DialogDescription>
                            A suggested alternative to consider.
                        </DialogDescription>
                    </div>
                </div>
                 <Link 
                    href={alternative.affiliateUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="group inline-flex items-center justify-center rounded-lg bg-gradient-to-br from-yellow-300 to-amber-500 p-2 text-sm font-semibold text-amber-900 shadow-md transition-all hover:from-yellow-400 hover:to-amber-600 hover:shadow-lg focus:ring-4 focus:ring-amber-300"
                >
                    <Sparkles className="h-5 w-5 transition-transform group-hover:scale-110" />
                    <span className="sr-only">Try it out</span>
                </Link>
            </div>
        </DialogHeader>
        <div className="space-y-4 py-4">
            <div className="flex justify-between items-center p-3 bg-muted/50 rounded-lg border">
                <div className="flex items-center gap-2">
                    <BadgeDollarSign className="h-5 w-5 text-muted-foreground" />
                    <span className="font-medium text-muted-foreground">Price</span>
                </div>
                <div className="text-lg font-bold text-foreground">
                    {alternative.monthlyPrice}
                </div>
            </div>
            <div className="p-3 bg-muted/50 rounded-lg border space-y-1.5">
                <div className="flex items-center gap-2">
                    <Info className="h-5 w-5 text-muted-foreground" />
                    <p className="font-medium text-muted-foreground">Why switch?</p>
                </div>
                <p className="text-sm text-foreground pl-7">{alternative.reason}</p>
            </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
