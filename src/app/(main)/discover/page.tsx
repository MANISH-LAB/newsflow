
'use client';

import { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CategorySelector } from '@/components/category-selector';
import {
  getLatestNews,
  GetLatestNewsOutput,
} from '@/ai/flows/get-latest-news';
import { getBrandedNews, GetBrandedNewsOutput } from '@/ai/flows/get-branded-news';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Search, Newspaper, Star } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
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

type Article = GetBrandedNewsOutput['articles'][0] | GetLatestNewsOutput['articles'][0];

const CACHE_TTL = 1000 * 60 * 60; // 1 hour

// --- Client-side Cache ---
let brandedNewsCache: { data: Article[], timestamp: number } | null = null;
let categoryNewsCache: { key: string, data: Article[], timestamp: number } | null = null;


const availableCategories = [
  'Technology',
  'Business',
  'Politics',
  'Health',
  'Sports',
  'Entertainment',
  'World News',
  'Science',
];

const categoryColors: Record<string, string> = {
    Technology: 'bg-blue-500/10',
    Business: 'bg-green-500/10',
    Politics: 'bg-red-500/10',
    Health: 'bg-purple-500/10',
    Sports: 'bg-orange-500/10',
    Entertainment: 'bg-pink-500/10',
    'World News': 'bg-gray-500/10',
    Science: 'bg-indigo-500/10',
    default: 'bg-card'
};

export default function DiscoverPage() {
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(
    new Set()
  );
  const [news, setNews] = useState<Article[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { userProfile } = useAuth();
  const subscriptionNames = userProfile?.subscriptions.map(s => s.name) || [];
  const [isUpgradeAlertOpen, setIsUpgradeAlertOpen] = useState(false);

  const handleFetchNewsForSubscriptions = async () => {
    if (userProfile?.plan === 'free') {
        setIsUpgradeAlertOpen(true);
        return;
    }

    if (subscriptionNames.length === 0) {
      setError('You have no subscriptions to get news for.');
      return;
    }
    
    // Check cache first
    if (brandedNewsCache && (Date.now() - brandedNewsCache.timestamp < CACHE_TTL)) {
      setNews(brandedNewsCache.data);
      return;
    }

    setIsLoading(true);
    setError(null);
    setNews(null);

    try {
      const result = await getBrandedNews({
        subscriptionNames: subscriptionNames,
      });
      setNews(result.articles);
      // Update cache
      brandedNewsCache = { data: result.articles, timestamp: Date.now() };
    } catch (err) {
      console.error(err);
      setError('Failed to fetch news for subscriptions. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFetchNews = async () => {
    if (selectedCategories.size === 0) {
      setError('Please select at least one category.');
      return;
    }
    
    const categoriesArray = Array.from(selectedCategories).sort();
    const cacheKey = categoriesArray.join(',');

    // Check cache first
    if (categoryNewsCache && categoryNewsCache.key === cacheKey && (Date.now() - categoryNewsCache.timestamp < CACHE_TTL)) {
        setNews(categoryNewsCache.data);
        return;
    }

    setIsLoading(true);
    setError(null);
    setNews(null);

    try {
      const result = await getLatestNews({
        categories: categoriesArray,
      });
      setNews(result.articles);
      // Update cache
      categoryNewsCache = { key: cacheKey, data: result.articles, timestamp: Date.now() };
    } catch (err) {
      console.error(err);
      setError('Failed to fetch news. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderLoadingSkeleton = () => (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {[...Array(3)].map((_, i) => (
        <Card key={i}>
          <CardHeader>
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/4" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-5/6" />
          </CardContent>
          <CardFooter>
            <Skeleton className="h-8 w-24" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );
  
  const getCardStyle = (article: Article): React.CSSProperties => {
    if ('brandColorHex' in article && article.brandColorHex) {
      return {
        backgroundColor: article.brandColorHex,
        color: 'white',
      };
    }
    if ('category' in article && categoryColors[article.category]) {
       // This will not be hit if using branded news, but good fallback
       // For this we don't return a style, we let CSS handle it
    }
    return {};
  }
  
  const getCardClassName = (article: Article): string => {
    if ('brandColorHex' in article && article.brandColorHex) {
      return 'transition-all';
    }
    if ('category' in article && article.category) {
        return `transition-colors ${categoryColors[article.category] || categoryColors.default}`;
    }
    return 'transition-colors bg-card';
  }


  return (
    <div className="flex flex-col gap-8">
       <AlertDialog open={isUpgradeAlertOpen} onOpenChange={setIsUpgradeAlertOpen}>
          <AlertDialogContent>
              <AlertDialogHeader>
                  <AlertDialogTitle>Upgrade to Pro to Get Branded News</AlertDialogTitle>
                  <AlertDialogDescription>
                      This is a premium feature. Please upgrade to the Pro plan to get a personalized news feed based on your subscriptions.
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

      <div>
        <h1 className="text-3xl font-bold tracking-tight">Discover News</h1>
        <p className="text-muted-foreground">
          Find the latest news based on your interests.
        </p>
      </div>

       <Card>
        <CardHeader>
          <CardTitle>News For You (Pro Feature)</CardTitle>
          <CardDescription>
            Get a personalized news feed based on your saved subscriptions, complete with custom branding.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button onClick={handleFetchNewsForSubscriptions} disabled={isLoading || subscriptionNames.length === 0}>
            <Newspaper className="mr-2" />
            {isLoading ? 'Fetching...' : 'Get Branded News For My Subscriptions'}
          </Button>
        </CardFooter>
      </Card>

      <Accordion type="single" collapsible className="w-full">
        <AccordionItem value="item-1" className="border-none">
          <AccordionTrigger className="p-4 bg-muted/50 rounded-lg hover:no-underline text-xl font-semibold">
            Find News by Category
          </AccordionTrigger>
          <AccordionContent className="pt-4">
            <Card>
                <CardHeader>
                <CardTitle>Select Categories</CardTitle>
                <CardDescription>
                    Choose the topics you want to see news about.
                </CardDescription>
                </CardHeader>
                <CardContent>
                <CategorySelector
                    availableCategories={availableCategories}
                    defaultSelectedCategories={[]}
                    onSelectionChange={setSelectedCategories}
                />
                </CardContent>
                <CardFooter className="border-t px-6 py-4">
                <Button onClick={handleFetchNews} disabled={isLoading}>
                    <Search className="mr-2" />
                    {isLoading ? 'Searching...' : 'Find News'}
                </Button>
                </CardFooter>
            </Card>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {error && (
        <div className="text-destructive flex items-center gap-2 p-4 bg-destructive/10 rounded-lg">
          <AlertCircle className="h-5 w-5" />
          <p>{error}</p>
        </div>
      )}

      {isLoading && renderLoadingSkeleton()}

      {news && (
        <div>
          <h2 className="text-2xl font-bold tracking-tight mb-4">
            Latest Articles
          </h2>
          {news.length === 0 ? (
            <p className="text-muted-foreground">
              No articles found for the selected topics.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {news.map((article, i) => {
                 const isBranded = 'brandColorHex' in article;
                 return (
                    <Card 
                        key={i} 
                        className={getCardClassName(article)}
                        style={getCardStyle(article)}
                    >
                      <CardHeader>
                        <CardTitle className={`text-lg leading-tight ${isBranded ? 'text-white' : ''}`}>
                          {article.title}
                        </CardTitle>
                        <div className={`text-sm pt-1 flex gap-2 ${isBranded ? 'text-white/80' : 'text-muted-foreground'}`}>
                          <span>{article.source}</span>
                          {'primaryBrand' in article && <Badge variant={isBranded ? 'secondary' : 'outline'}>{article.primaryBrand}</Badge>}
                          {'category' in article && !('primaryBrand' in article) && <Badge variant="outline">{article.category}</Badge>}
                        </div>
                      </CardHeader>
                      <CardContent className="flex-grow">
                        <p className={`text-sm ${isBranded ? 'text-white/90' : 'text-muted-foreground'}`}>
                          {article.summary}
                        </p>
                      </CardContent>
                      <CardFooter>
                        <Button asChild variant={isBranded ? "secondary" : "default"}>
                          <Link
                            href={article.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Read More
                          </Link>
                        </Button>
                      </CardFooter>
                    </Card>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
