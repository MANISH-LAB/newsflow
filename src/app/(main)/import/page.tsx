
'use client';

import { useState, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { scanEmailsForSubscriptions, ScanEmailsForSubscriptionsOutput } from '@/ai/flows/scan-emails-for-subscriptions';
import { FileText, Loader2, AlertCircle, Inbox, CheckCircle, ChevronDown } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

type Payment = ScanEmailsForSubscriptionsOutput['subscriptions'][0];

type GroupedSubscription = {
    serviceName: string;
    payments: Payment[];
    lastPaymentDate: string;
    totalAmount: number;
    currencySymbol: string;
};


export default function ImportPage() {
  const { signInForGmailScan } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanCompleted, setScanCompleted] = useState(false);
  const [groupedSubscriptions, setGroupedSubscriptions] = useState<GroupedSubscription[]>([]);

  const processAndGroupSubscriptions = (subscriptions: Payment[]) => {
      if (!subscriptions) return [];

      const groups: Record<string, Payment[]> = subscriptions.reduce((acc, sub) => {
          const key = sub.serviceName.toLowerCase();
          if (!acc[key]) {
              acc[key] = [];
          }
          acc[key].push(sub);
          return acc;
      }, {} as Record<string, Payment[]>);

      return Object.values(groups).map((payments) => {
          const sortedPayments = payments.sort((a,b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime());
          const firstPayment = sortedPayments[0];
          const priceString = firstPayment.price.replace(/[^0-9.]/g, '');
          const currencySymbol = firstPayment.price.replace(/[0-9.]/g, '');

          return {
              serviceName: firstPayment.serviceName,
              payments: sortedPayments,
              lastPaymentDate: firstPayment.transactionDate,
              totalAmount: sortedPayments.reduce((sum, p) => sum + parseFloat(p.price.replace(/[^0-9.]/g, '')), 0),
              currencySymbol,
          };
      }).sort((a,b) => new Date(b.lastPaymentDate).getTime() - new Date(a.lastPaymentDate).getTime());
  };

  const handleScanEmails = async () => {
    setIsLoading(true);
    setError(null);
    setGroupedSubscriptions([]);
    setScanCompleted(false);

    try {
      const accessToken = await signInForGmailScan();
      if (!accessToken) {
        throw new Error("Failed to get access token for Gmail.");
      }
      
      const result = await scanEmailsForSubscriptions({ accessToken });
      setGroupedSubscriptions(processAndGroupSubscriptions(result.subscriptions));

    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(`Failed to scan emails: ${errorMessage}`);
    } finally {
      setIsLoading(false);
      setScanCompleted(true);
    }
  };

  const renderLoadingState = () => (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Skeleton className="h-12 w-12 rounded-lg" />
        <div className="space-y-2">
            <Skeleton className="h-4 w-[250px]" />
            <Skeleton className="h-4 w-[200px]" />
        </div>
      </div>
      <div className="flex items-center gap-4">
        <Skeleton className="h-12 w-12 rounded-lg" />
        <div className="space-y-2">
            <Skeleton className="h-4 w-[250px]" />
            <Skeleton className="h-4 w-[200px]" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Import Subscriptions</h1>
        <p className="text-muted-foreground">
          Automatically find subscriptions by scanning your Gmail inbox.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Scan Gmail</CardTitle>
          <CardDescription>
            Grant one-time, read-only access to scan recent emails for subscription receipts. We only look for billing confirmations and never store your emails.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button onClick={handleScanEmails} disabled={isLoading}>
            {isLoading ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Scanning...
                </>
            ) : (
                <>
                    <FileText className="mr-2" />
                    Scan my Gmail for Subscriptions
                </>
            )}
          </Button>
        </CardFooter>
      </Card>

      {isLoading && (
        <Card>
          <CardHeader>
            <CardTitle>Analyzing your inbox...</CardTitle>
            <CardDescription>
                This may take a minute. Our AI is securely looking for receipts.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {renderLoadingState()}
          </CardContent>
        </Card>
      )}

      {error && (
        <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Scan Failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {scanCompleted && !isLoading && !error && (
        <Card>
          <CardHeader>
             {groupedSubscriptions.length > 0 ? (
                 <>
                    <CardTitle className="flex items-center gap-2"><CheckCircle className="text-green-500"/>Scan Complete!</CardTitle>
                    <CardDescription>
                        We found {groupedSubscriptions.length} unique subscriptions. Review them below.
                    </CardDescription>
                 </>
             ) : (
                <>
                    <CardTitle className="flex items-center gap-2"><Inbox/>No Subscriptions Found</CardTitle>
                    <CardDescription>
                        Our scan of your recent emails didn't find any common subscription receipts. You can still add them manually.
                    </CardDescription>
                </>
             )}
          </CardHeader>
          {groupedSubscriptions.length > 0 && (
            <CardContent className="space-y-2">
              <Accordion type="single" collapsible className="w-full">
                {groupedSubscriptions.map((group) => (
                    group.payments.length > 1 ? (
                        <AccordionItem value={group.serviceName} key={group.serviceName}>
                             <AccordionTrigger className="p-4 border rounded-lg flex justify-between items-center hover:no-underline">
                                <div className="flex-grow text-left">
                                    <p className="font-semibold">{group.serviceName}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {group.payments.length} payments found
                                    </p>
                                </div>
                                <div className="flex items-center gap-4">
                                  <div className="text-right">
                                      <p className="font-semibold text-lg">{group.payments[0].price}</p>
                                      <Badge variant="outline">{group.payments[0].billingCycle}</Badge>
                                  </div>
                                  {/* This div is to align the chevron with the rest of the AccordionTrigger styling */}
                                  <div className="flex items-center h-full">
                                    <ChevronDown className="h-4 w-4 shrink-0 transition-transform duration-200" />
                                  </div>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="p-0">
                               <div className="border-x border-b rounded-b-lg p-4 space-y-3">
                                 {group.payments.map((payment, pIndex) => (
                                     <div key={pIndex} className="flex justify-between items-center text-sm">
                                         <span className="text-muted-foreground">
                                            {new Date(payment.transactionDate).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                                         </span>
                                         <span className="font-medium">{payment.price}</span>
                                     </div>
                                 ))}
                               </div>
                            </AccordionContent>
                        </AccordionItem>
                    ) : (
                         <div key={group.serviceName} className="p-4 border rounded-lg flex justify-between items-center">
                            <div>
                                <p className="font-semibold">{group.serviceName}</p>
                                <p className="text-sm text-muted-foreground">
                                    Found on {new Date(group.lastPaymentDate).toLocaleDateString()}
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="font-semibold text-lg">{group.payments[0].price}</p>
                                <Badge variant="outline">{group.payments[0].billingCycle}</Badge>
                            </div>
                        </div>
                    )
                ))}
              </Accordion>
            </CardContent>
          )}
        </Card>
      )}

    </div>
  );
}
