import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const currencySymbols: { [key: string]: string } = {
  USD: '$', // United States Dollar
  EUR: '€', // Euro
  JPY: '¥', // Japanese Yen
  GBP: '£', // British Pound Sterling
  INR: '₹', // Indian Rupee
  AUD: 'A$', // Australian Dollar
  CAD: 'C$', // Canadian Dollar
  CHF: 'CHF', // Swiss Franc
  CNY: '¥', // Chinese Yuan
  BRL: 'R$', // Brazilian Real
  RUB: '₽', // Russian Ruble
  KRW: '₩', // South Korean Won
};

export function getCurrencySymbol(currencyCode: string | undefined | null): string {
  if (!currencyCode) {
    return '$';
  }
  return currencySymbols[currencyCode] || '$';
}
