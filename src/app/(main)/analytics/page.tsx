
'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Pie, PieChart, Cell } from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
  ChartLegend,
  ChartLegendContent
} from '@/components/ui/chart';
import { useAuth } from '@/hooks/use-auth';
import { getCurrencySymbol } from '@/lib/utils';
import type { Subscription } from '../dashboard/page';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { getExchangeRate } from '@/ai/flows/get-exchange-rate';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { subscriptionCategories } from '@/lib/subscriptions-data';

// Simple cache for exchange rates to avoid repeated API calls
const exchangeRateCache = new Map<string, { rate: number, timestamp: number }>();
const CACHE_TTL = 1000 * 60 * 60; // 1 hour

const CATEGORY_COLORS = [
    'hsl(var(--chart-1))',
    'hsl(var(--chart-2))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-4))',
    'hsl(var(--chart-5))',
    'hsl(24, 70%, 55%)',
    'hsl(300, 65%, 60%)',
    'hsl(120, 50%, 45%)',
    'hsl(210, 80%, 65%)',
    'hsl(60, 75%, 50%)',
];

export default function AnalyticsPage() {
  const { userProfile } = useAuth();
  const rawSubscriptions = userProfile?.subscriptions || [];
  const displayCurrency = userProfile?.currency || 'USD';
  const currencySymbol = getCurrencySymbol(displayCurrency);
  const [convertedSubscriptions, setConvertedSubscriptions] = useState<Subscription[]>([]);
  const [isConverting, setIsConverting] = useState(true);

  const convertSubscriptions = useCallback(async (subs: Subscription[], targetCurrency: string) => {
    setIsConverting(true);
    const converted = await Promise.all(
        subs.map(async (sub) => {
            const originalPrice = sub.originalPrice ?? sub.price;
            const originalCurrency = sub.originalCurrency ?? 'USD';

            if (originalCurrency === targetCurrency) {
                return { ...sub, price: originalPrice, monthlyCost: sub.billingCycle === 'yearly' ? originalPrice / 12 : originalPrice };
            }

            const cacheKey = `${originalCurrency}-${targetCurrency}`;
            const cached = exchangeRateCache.get(cacheKey);

            let rate = 1;
            if (cached && (Date.now() - cached.timestamp < CACHE_TTL)) {
                rate = cached.rate;
            } else {
                 try {
                    const result = await getExchangeRate({ fromCurrency: originalCurrency, toCurrency: targetCurrency });
                    rate = result.rate;
                    exchangeRateCache.set(cacheKey, { rate, timestamp: Date.now() });
                } catch (error) {
                    console.error(`Failed to fetch exchange rate for ${cacheKey}`, error);
                    rate = 1;
                }
            }
            const newPrice = originalPrice * rate;
            return { ...sub, price: newPrice, monthlyCost: sub.billingCycle === 'yearly' ? newPrice / 12 : newPrice };
        })
    );
    setConvertedSubscriptions(converted);
    setIsConverting(false);
  }, []);

  useEffect(() => {
    if (rawSubscriptions.length > 0) {
      convertSubscriptions(rawSubscriptions, displayCurrency);
    } else {
        setIsConverting(false);
    }
  }, [rawSubscriptions, displayCurrency, convertSubscriptions]);


  // --- Data Processing ---
  const spendingByCategory = useMemo(() => {
    return convertedSubscriptions.reduce((acc, sub) => {
      const category = sub.category || 'Other';
      if (!acc[category]) {
        acc[category] = { name: category, value: 0 };
      }
      acc[category].value += sub.monthlyCost ?? 0;
      return acc;
    }, {} as Record<string, {name: string, value: number}>);
  }, [convertedSubscriptions]);

  const categoryData = Object.values(spendingByCategory).map(item => ({...item, value: Math.round(item.value * 100) / 100}));

  const mostExpensiveSubscriptions = useMemo(() => {
    return [...convertedSubscriptions]
      .sort((a, b) => (b.monthlyCost ?? 0) - (a.monthlyCost ?? 0))
      .slice(0, 5);
  }, [convertedSubscriptions]);

  // This is mock data, in a real app you'd calculate this from historical data
  const monthlySpendingData = [
    { month: 'Jan', total: 60.45 },
    { month: 'Feb', total: 60.45 },
    { month: 'Mar', total: 73.44 },
    { month: 'Apr', total: 73.44 },
    { month: 'May', total: 88.43 },
    { month: 'Jun', total: 88.43 },
  ];

  const chartConfig: ChartConfig = useMemo(() => {
    const config: ChartConfig = {
      total: {
        label: 'Total Spending',
        color: 'hsl(var(--primary))',
      },
    };

    // Assign a unique color from our palette to each category
    categoryData.forEach((item, index) => {
        const categoryName = item.name;
        config[categoryName] = {
            label: categoryName,
            color: CATEGORY_COLORS[index % CATEGORY_COLORS.length]
        };
    });

    return config;
  }, [categoryData]);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Your Spending Analytics</h1>
        <p className="text-muted-foreground">
          An overview of your subscription spending habits.
        </p>
      </div>

      {rawSubscriptions.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No Data Yet</CardTitle>
            <CardDescription>
              Add some subscriptions on the dashboard to see your spending analytics.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
            <Card className="lg:col-span-2">
                <CardHeader>
                    <CardTitle>Most Expensive Subscriptions</CardTitle>
                    <CardDescription>
                        These are your top subscriptions by monthly cost.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                   <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Service</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead className="text-right">Monthly Cost</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {mostExpensiveSubscriptions.map((sub, index) => (
                        <TableRow key={index}>
                            <TableCell>
                                <div className="flex items-center gap-3">
                                    <Image
                                        src={sub.icon}
                                        alt={sub.name}
                                        width={24}
                                        height={24}
                                        className="rounded-sm"
                                    />
                                    <span className="font-medium">{sub.name}</span>
                                </div>
                            </TableCell>
                            <TableCell>
                                <Badge variant="outline">{sub.category}</Badge>
                            </TableCell>
                            <TableCell className="text-right font-semibold">
                                {currencySymbol}{(sub.monthlyCost ?? 0).toFixed(2)}
                            </TableCell>
                        </TableRow>
                        ))}
                    </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                <CardTitle>Spending by Category</CardTitle>
                <CardDescription>
                    A breakdown of your monthly subscription costs by category.
                </CardDescription>
                </CardHeader>
                <CardContent>
                <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <PieChart>
                    <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent 
                            hideLabel 
                            formatter={(value) => `${currencySymbol}${value.toFixed(2)} / mo`}
                        />}
                    />
                    <Pie 
                        data={categoryData} 
                        dataKey="value" 
                        nameKey="name" 
                        innerRadius={60}
                        strokeWidth={5}
                    >
                        {categoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={chartConfig[entry.name as keyof typeof chartConfig]?.color || 'hsl(var(--muted-foreground))'} />
                        ))}
                    </Pie>
                    <ChartLegend
                        content={<ChartLegendContent nameKey="name" />}
                        className="-mt-4"
                    />
                    </PieChart>
                </ChartContainer>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                <CardTitle>Monthly Spending Trend (Sample)</CardTitle>
                <CardDescription>
                    Your total subscription costs over the last 6 months.
                </CardDescription>
                </CardHeader>
                <CardContent>
                <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <BarChart accessibilityLayer data={monthlySpendingData}>
                    <CartesianGrid vertical={false} />
                    <XAxis
                        dataKey="month"
                        tickLine={false}
                        tickMargin={10}
                        axisLine={false}
                        stroke="hsl(var(--muted-foreground))"
                    />
                    <YAxis 
                        tickLine={false}
                        axisLine={false}
                        stroke="hsl(var(--muted-foreground))"
                        tickFormatter={(value) => `${currencySymbol}${value}`}
                    />
                    <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent indicator="dot" formatter={(value) => `${currencySymbol}${value}`} />}
                    />
                    <Bar
                        dataKey="total"
                        fill="var(--color-total)"
                        radius={[4, 4, 0, 0]}
                    />
                    </BarChart>
                </ChartContainer>
                </CardContent>
            </Card>
        </div>
      )}
    </div>
  );
}
