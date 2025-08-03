
'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect, useState, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import type { Subscription, SubscriptionFormData } from '@/app/(main)/dashboard/page';
import { Popover, PopoverContent, PopoverTrigger, PopoverAnchor } from './ui/popover';
import { subscriptionCategories, currencies, commonSubscriptions } from '@/lib/subscriptions-data';
import { Calendar } from './ui/calendar';
import { CalendarIcon, Sparkles } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { getSubscriptionUrl } from '@/ai/flows/get-subscription-url';
import { ScrollArea } from './ui/scroll-area';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';


const subscriptionSchema = z.object({
  name: z.string().min(1, 'Subscription name is required.'),
  originalPrice: z.coerce.number().min(0, 'Price must be a positive number.'),
  originalCurrency: z.string().min(1, "Currency is required"),
  billingCycle: z.enum(['monthly', 'yearly']),
  category: z.string().min(1, 'Category is required.'),
  website: z.string().url('Please enter a valid URL.'),
  nextBillingDate: z.string().min(1, 'Next billing date is required'),
  reminder: z.enum(['none', '1day', '2days', '1week']),
});

type SubscriptionDialogProps = {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onSave: (data: SubscriptionFormData, index: number | null) => void;
    subscriptionToEdit: Subscription | null;
    subscriptionIndex: number | null;
    userCurrency: string;
}

export function SubscriptionDialog({ isOpen, onOpenChange, onSave, subscriptionToEdit, subscriptionIndex, userCurrency }: SubscriptionDialogProps) {
  const { toast } = useToast();
  const isEditMode = subscriptionToEdit !== null;
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);

  const defaultValues = {
      name: '',
      originalPrice: 0,
      originalCurrency: userCurrency,
      billingCycle: 'monthly' as const,
      category: '',
      website: '',
      nextBillingDate: new Date().toISOString(),
      reminder: 'none' as const,
  };

  const form = useForm<SubscriptionFormData>({
    resolver: zodResolver(subscriptionSchema),
    defaultValues,
    mode: 'onBlur',
  });
  
  const nameFieldValue = form.watch('name');
  const categoryFieldValue = form.watch('category');
  
  const filteredSubscriptions = useMemo(() => {
    if (!nameFieldValue) return [];
    return commonSubscriptions.filter(sub => 
        sub.name.toLowerCase().includes(nameFieldValue.toLowerCase())
    ).slice(0, 10);
  }, [nameFieldValue]);


  useEffect(() => {
    if (subscriptionToEdit) {
      form.reset({
        name: subscriptionToEdit.name,
        originalPrice: subscriptionToEdit.originalPrice,
        originalCurrency: subscriptionToEdit.originalCurrency,
        billingCycle: subscriptionToEdit.billingCycle,
        category: subscriptionToEdit.category,
        website: subscriptionToEdit.website,
        nextBillingDate: subscriptionToEdit.nextBillingDate,
        reminder: subscriptionToEdit.reminder,
      });
    } else {
      form.reset({...defaultValues, originalCurrency: userCurrency});
    }
  }, [subscriptionToEdit, form, isOpen, userCurrency]);


  function capitalizeWords(str: string) {
    return str
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  async function onSubmit(values: SubscriptionFormData) {
    const formattedValues = {
        ...values,
        name: capitalizeWords(values.name),
    }

    try {
        const appDocRef = doc(db, 'apps', formattedValues.name.toLowerCase());
        await setDoc(appDocRef, {
            name: formattedValues.name,
            website: formattedValues.website,
            category: formattedValues.category,
            icon: `https://www.google.com/s2/favicons?domain=${new URL(formattedValues.website).hostname}&sz=64`
        }, { merge: true });

        onSave(formattedValues, subscriptionIndex);
        
        toast({
          title: `Subscription ${isEditMode ? 'Updated' : 'Added'}!`,
          description: `${formattedValues.name} has been ${isEditMode ? 'updated' : 'added'}.`,
        });
        
        onOpenChange(false);
    } catch (error) {
        console.error("Error saving subscription or app data:", error);
        toast({
            variant: "destructive",
            title: "Save Failed",
            description: "Could not save the subscription details. Please check your connection and try again."
        })
    }
  }

  const handleFetchUrl = async () => {
    if (!nameFieldValue) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'Please enter a name before fetching the URL.',
      });
      return;
    }
    
    const categoryToUse = categoryFieldValue || 'Software';

    setIsFetchingUrl(true);

    try {
      const result = await getSubscriptionUrl({
        subscriptionName: nameFieldValue,
        category: categoryToUse,
      });

      form.setValue('website', result.url, { shouldValidate: true });
      if (!categoryFieldValue) {
          form.setValue('category', categoryToUse, { shouldValidate: true });
      }

      const appDocRef = doc(db, 'apps', nameFieldValue.toLowerCase());
      await setDoc(appDocRef, {
        name: capitalizeWords(nameFieldValue),
        website: result.url,
        category: categoryToUse,
        icon: `https://www.google.com/s2/favicons?domain=${new URL(result.url).hostname}&sz=64`
      }, { merge: true });

      toast({
        title: 'URL Fetched!',
        description: `Found and cached URL for ${nameFieldValue}.`,
      });
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Error Fetching URL',
        description: 'Could not automatically find the URL. Please enter it manually.',
      });
    } finally {
      setIsFetchingUrl(false);
    }
  };
  
  const handleSuggestionClick = async (sub: typeof commonSubscriptions[0]) => {
      form.setValue('name', sub.name);
      form.setValue('website', sub.website, { shouldValidate: true });
      form.setValue('category', sub.category, { shouldValidate: true });
      setIsSuggestionsOpen(false);

      try {
        const appDocRef = doc(db, 'apps', sub.name.toLowerCase());
        await setDoc(appDocRef, {
            name: sub.name,
            website: sub.website,
            category: sub.category,
            icon: `https://www.google.com/s2/favicons?domain=${new URL(sub.website).hostname}&sz=64`
        }, { merge: true });
      } catch (error) {
        // Fail silently on this optimization
        console.warn(`Could not pre-cache app data for ${sub.name}`, error);
      }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit Subscription' : 'Add New Subscription'}</DialogTitle>
          <DialogDescription>
            {isEditMode ? 'Update the details of your subscription.' : 'Enter the details of your new subscription below.'}
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[70vh] pr-6 -mr-2">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <Popover open={isSuggestionsOpen && filteredSubscriptions.length > 0} onOpenChange={setIsSuggestionsOpen}>
                       <PopoverAnchor asChild>
                          <FormControl>
                            <Input 
                                placeholder="e.g. Netflix" 
                                {...field} 
                                onFocus={() => setIsSuggestionsOpen(true)}
                                autoComplete="off"
                            />
                          </FormControl>
                       </PopoverAnchor>
                       <PopoverContent 
                            className="w-[var(--radix-popover-trigger-width)] p-0"
                            onWheel={(event) => event.stopPropagation()}
                        >
                          <ScrollArea className="h-48">
                            <div className="p-1">
                                <div className="flex flex-col space-y-1">
                                    {filteredSubscriptions.map(sub => (
                                        <Button 
                                            key={sub.name} 
                                            variant="ghost" 
                                            className="justify-start font-normal"
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                handleSuggestionClick(sub);
                                            }}
                                        >
                                            {sub.name}
                                        </Button>
                                    ))}
                                </div>
                            </div>
                          </ScrollArea>
                       </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
                
              <FormField
                control={form.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel>Website</FormLabel>
                      {nameFieldValue && (
                        <Button
                          type="button"
                          variant="link"
                          size="sm"
                          className="h-auto p-0 text-xs"
                          onClick={handleFetchUrl}
                          disabled={isFetchingUrl}
                        >
                          <Sparkles className="mr-1" />
                          {isFetchingUrl ? 'Fetching...' : 'Fetch URL with AI'}
                        </Button>
                      )}
                    </div>
                    <FormControl>
                      <Input placeholder="e.g. https://netflix.com" {...field} />
                    </FormControl>
                    <FormDescription>
                      The website is used to fetch the subscription's logo.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                 <FormField
                  control={form.control}
                  name="originalPrice"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Price</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="originalCurrency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Currency</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {currencies.map((c) => (
                            <SelectItem key={c.code} value={c.code}>
                              {c.code}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

               <FormField
                  control={form.control}
                  name="billingCycle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Billing Cycle</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a cycle" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="yearly">Yearly</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
             
              <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                           <ScrollArea className="h-72">
                            {subscriptionCategories.map((category) => (
                              <SelectItem key={category} value={category}>
                                {category}
                              </SelectItem>
                            ))}
                          </ScrollArea>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              <FormField
                  control={form.control}
                  name="nextBillingDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Next Billing Date</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={cn(
                                "w-full pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? (
                                format(new Date(field.value), "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value ? new Date(field.value) : undefined}
                            onSelect={(date) => field.onChange(date?.toISOString())}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="reminder"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Reminder</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Set a reminder" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">No reminder</SelectItem>
                          <SelectItem value="1day">1 day before</SelectItem>
                          <SelectItem value="2days">2 days before</SelectItem>
                          <SelectItem value="1week">1 week before</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              <DialogFooter className="pt-4">
                <Button type="submit">{isEditMode ? 'Save Changes' : 'Add Subscription'}</Button>
              </DialogFooter>
            </form>
          </Form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
