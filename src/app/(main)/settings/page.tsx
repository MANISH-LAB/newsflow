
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/use-auth';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useState, useEffect } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { currencies } from '@/lib/subscriptions-data';

export default function SettingsPage() {
  const { user, userProfile } = useAuth();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setName(userProfile.displayName || '');
      setCurrency(userProfile.currency || 'USD');
    }
  }, [userProfile]);

  const handleSaveChanges = async () => {
    if (!user || !userProfile) return;
    
    setIsSaving(true);
    
    const originalState = {
      displayName: userProfile.displayName,
      currency: userProfile.currency
    };

    try {
      const userDocRef = doc(db, 'users', user.uid);
      await updateDoc(userDocRef, {
        displayName: name,
        currency: currency,
      });
      toast({
        title: 'Success',
        description: 'Your settings have been updated.',
      });
    } catch (error) {
      // Revert optimistic UI update on error
      setName(originalState.displayName || '');
      setCurrency(originalState.currency || 'USD');

      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to update settings. Please try again.',
      });
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  const hasChanges = userProfile ? (name !== userProfile.displayName) || (currency !== userProfile.currency) : false;

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account and preferences.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Account Settings</CardTitle>
          <CardDescription>
            Update your name and preferred currency.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={!userProfile || isSaving}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={userProfile?.email || ''}
              disabled
            />
          </div>
           <div className="space-y-2">
            <Label htmlFor="currency">Currency</Label>
             <Select
                value={currency}
                onValueChange={setCurrency}
                disabled={!userProfile || isSaving}
              >
                <SelectTrigger className="w-full md:w-[280px]">
                  <SelectValue placeholder="Select a currency" />
                </SelectTrigger>
                <SelectContent>
                  {currencies.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.name} ({c.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
           </div>
        </CardContent>
        <CardFooter className="border-t px-6 py-4">
          <Button onClick={handleSaveChanges} disabled={isSaving || !hasChanges}>
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
