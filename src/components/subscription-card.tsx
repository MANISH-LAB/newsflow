
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import Image from 'next/image';
import { Button } from './ui/button';
import { MoreVertical, CalendarDays } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import type { Subscription } from '@/app/(main)/dashboard/page';
import Link from 'next/link';
import { format } from 'date-fns';
import { getCurrencySymbol } from '@/lib/utils';

type SubscriptionCardProps = {
  subscription: Subscription;
  currencySymbol: string;
  onEdit: () => void;
  onDelete: () => void;
  onCardClick: () => void;
};

export function SubscriptionCard({ subscription, currencySymbol, onEdit, onDelete, onCardClick }: SubscriptionCardProps) {
  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onEdit();
  }
  
  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete();
  }

  const handleMenuClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  }

  const handleLinkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  }

  const originalCurrencySymbol = getCurrencySymbol(subscription.originalCurrency);
  const isConverted = currencySymbol !== originalCurrencySymbol;
  
  return (
    <Card 
      className="flex flex-col h-full overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1 bg-card cursor-pointer"
      onClick={onCardClick}
    >
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <Link 
          href={subscription.website} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="flex items-center gap-4 group"
          onClick={handleLinkClick}
        >
          <Image src={subscription.icon} alt={`${subscription.name} icon`} width={40} height={40} className="rounded-lg" />
          <div>
            <CardTitle className="text-lg leading-tight group-hover:underline">{subscription.name}</CardTitle>
            <p className="text-sm text-muted-foreground">{subscription.category}</p>
          </div>
        </Link>
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" onClick={handleMenuClick}>
                    <MoreVertical className="h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                <DropdownMenuItem onClick={handleEditClick}>Edit</DropdownMenuItem>
                <DropdownMenuItem onClick={handleDeleteClick} className="text-destructive">Delete</DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>

      </CardHeader>
      <CardContent className="flex-grow flex flex-col justify-end">
        <div className="flex items-baseline gap-1">
            <span className="text-3xl font-bold tracking-tight">{currencySymbol}{subscription.price.toFixed(2)}</span>
            <span className="text-sm text-muted-foreground">/{subscription.billingCycle === 'monthly' ? 'mo' : 'yr'}</span>
        </div>
        {isConverted && (
            <p className="text-xs text-muted-foreground">
                (Original: {originalCurrencySymbol}{subscription.originalPrice.toFixed(2)})
            </p>
        )}
      </CardContent>
       <CardFooter className="text-xs text-muted-foreground flex items-center gap-2 pt-2">
            <CalendarDays className="h-3.5 w-3.5" />
            <span>
              Next payment: {subscription.nextBillingDate ? format(new Date(subscription.nextBillingDate), "MMM dd, yyyy") : 'N/A'}
            </span>
       </CardFooter>
    </Card>
  );
}
