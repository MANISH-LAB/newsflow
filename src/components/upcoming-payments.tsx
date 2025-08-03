
'use client';

import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import type { Subscription } from '@/app/(main)/dashboard/page';
import { addDays, format, startOfDay } from 'date-fns';
import { Calendar } from './ui/calendar';
import Image from 'next/image';
import { ScrollArea } from './ui/scroll-area';
import { cn } from '@/lib/utils';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Button } from './ui/button';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

type UpcomingPaymentsProps = {
  subscriptions: Subscription[];
  currencySymbol: string;
};

export function UpcomingPayments({ subscriptions, currencySymbol }: UpcomingPaymentsProps) {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();

  const upcomingPayments = useMemo(() => {
    const today = startOfDay(new Date());
    const next30Days = addDays(today, 30);
    return subscriptions
      .filter(sub => {
        const paymentDate = startOfDay(new Date(sub.nextBillingDate));
        return paymentDate >= today && paymentDate <= next30Days;
      })
      .sort((a, b) => new Date(a.nextBillingDate).getTime() - new Date(b.nextBillingDate).getTime());
  }, [subscriptions]);

  const paymentDates = useMemo(() => {
      return upcomingPayments.map(p => new Date(p.nextBillingDate));
  }, [upcomingPayments]);

  const timelinePayments = useMemo(() => {
    if (!selectedDate) return upcomingPayments;
    
    const selectedDay = startOfDay(selectedDate);
    const filtered = upcomingPayments.filter(p => startOfDay(new Date(p.nextBillingDate)).getTime() === selectedDay.getTime());

    // If a date is selected but has no payments (which shouldn't happen with this UI), show all
    return filtered.length > 0 ? filtered : upcomingPayments;

  }, [selectedDate, upcomingPayments]);

  if (upcomingPayments.length === 0) {
    return (
        <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
                No payments due in the next 30 days.
            </CardContent>
        </Card>
    );
  }
  
  const handleDateSelect = (date: Date | undefined) => {
    // Toggle functionality: if the same date is clicked again, deselect it.
    if (date && selectedDate && startOfDay(date).getTime() === startOfDay(selectedDate).getTime()) {
      setSelectedDate(undefined);
    } else {
      setSelectedDate(date);
    }
  }


  return (
    <Card className="col-span-1 lg:col-span-2">
       <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <CardTitle>Payments in the next 30 days</CardTitle>
          <CardDescription>
            Click a date on the calendar to filter the list.
          </CardDescription>
        </div>
        <Button asChild variant="outline" size="sm" className="w-full sm:w-auto">
            <Link href="/analytics">
                More Analytics <ArrowUpRight className="ml-2"/>
            </Link>
        </Button>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
             <h3 className="font-semibold mb-3 text-foreground">
                {selectedDate ? `Payments on ${format(selectedDate, 'MMM dd')}` : 'Timeline View'}
             </h3>
            <ScrollArea className="h-72 pr-4">
              <div className="space-y-4">
                {timelinePayments.length > 0 ? (
                    timelinePayments.map((sub, index) => (
                    <div key={index} className="flex items-center gap-4">
                        <div className="flex-shrink-0 text-center font-semibold p-2 border rounded-md w-16">
                            <div className="text-sm">{format(new Date(sub.nextBillingDate), 'MMM')}</div>
                            <div className="text-xl">{format(new Date(sub.nextBillingDate), 'dd')}</div>
                        </div>
                        <Image
                            src={sub.icon}
                            alt={sub.name}
                            width={40}
                            height={40}
                            className="rounded-lg"
                        />
                        <div className="flex-grow">
                        <p className="font-medium">{sub.name}</p>
                        <p className="text-sm text-muted-foreground">{sub.category}</p>
                        </div>
                        <div className="font-semibold text-lg">
                        {currencySymbol}{sub.price.toFixed(2)}
                        </div>
                    </div>
                    ))
                ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                        <p>No payments on this day.</p>
                    </div>
                )}
              </div>
            </ScrollArea>
          </div>
          <div className="flex flex-col items-center">
            <h3 className="font-semibold mb-3 text-foreground">Calendar View</h3>
             <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={handleDateSelect}
                className="rounded-md border"
                modifiers={{ highlighted: paymentDates }}
                modifiersClassNames={{
                    highlighted: 'bg-primary/20 rounded-full',
                }}
                components={{
                  DayContent: (props) => {
                     const isHighlighted = paymentDates.some(d => startOfDay(d).getTime() === startOfDay(props.date).getTime());
                     const paymentsOnDate = upcomingPayments.filter(p => startOfDay(new Date(p.nextBillingDate)).getTime() === startOfDay(props.date).getTime());
                     if (isHighlighted) {
                        return (
                           <Popover>
                            <PopoverTrigger asChild>
                               <div className={cn("relative flex items-center justify-center h-9 w-9", 
                                    selectedDate && startOfDay(props.date).getTime() === startOfDay(selectedDate).getTime() ? "bg-primary text-primary-foreground rounded-md" : ""
                               )}>
                                    {props.date.getDate()}
                                    <span className="absolute bottom-1 right-1 h-2 w-2 rounded-full bg-destructive" />
                                </div>
                            </PopoverTrigger>
                            <PopoverContent className="w-80">
                                <div className="space-y-2">
                                <h4 className="font-medium leading-none">Payments on {format(props.date, 'MMM dd')}</h4>
                                {paymentsOnDate.map(p => (
                                    <div key={p.name} className="flex justify-between items-center text-sm">
                                        <span>{p.name}</span>
                                        <span className="font-semibold">{currencySymbol}{p.price.toFixed(2)}</span>
                                    </div>
                                ))}
                                </div>
                            </PopoverContent>
                           </Popover>
                        )
                     }
                     return <>{props.date.getDate()}</>
                  }
                }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
