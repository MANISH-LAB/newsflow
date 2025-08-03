
'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import {
  BarChart2,
  LayoutDashboard,
  Settings,
  Menu,
  Wallet,
  Compass,
  CreditCard,
  Tags,
  FileText,
} from 'lucide-react';

import {
  TooltipProvider,
} from '@/components/ui/tooltip';
import { UserNav } from '@/components/user-nav';
import { ActiveLinkClient } from '@/components/active-link-client';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { AuthProvider } from '@/hooks/use-auth';
import { Skeleton } from '@/components/ui/skeleton';

function FullScreenLoader() {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <Wallet className="h-12 w-12 animate-pulse text-primary" />
        <p className="text-muted-foreground">Loading your experience...</p>
      </div>
    </div>
  );
}

function MainLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // If auth is not loading and there's no user, redirect to login.
    // This is the gatekeeper for all authenticated routes.
    if (!loading && !user) {
      router.push('/login');
    }

    // If the user is loaded and they are somehow still on the login page,
    // push them to the dashboard.
    if (!loading && user && pathname === '/login') {
      router.push('/dashboard');
    }
  }, [user, loading, router, pathname]);

  // While loading, or if there's no user yet, show the loader.
  // This prevents the protected routes from flashing before the redirect can happen.
  if (loading || !user) {
    return <FullScreenLoader />;
  }
  
  // Only render the main layout if the user is authenticated.
  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-14 flex-col border-r bg-card sm:flex">
        <nav className="flex flex-col items-center gap-4 px-2 sm:py-5">
          <Link
            href="/dashboard"
            className="group flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground md:h-8 md:w-8 md:text-base"
          >
            <Wallet className="h-4 w-4 transition-all group-hover:scale-110" />
            <span className="sr-only">NewsFlow</span>
          </Link>
          <TooltipProvider>
            <ActiveLinkClient href="/dashboard" tooltip="Dashboard">
              <LayoutDashboard className="h-5 w-5" />
            </ActiveLinkClient>
            <ActiveLinkClient href="/analytics" tooltip="Analytics">
              <BarChart2 className="h-5 w-5" />
            </ActiveLinkClient>
            <ActiveLinkClient href="/discover" tooltip="Discover">
              <Compass className="h-5 w-5" />
            </ActiveLinkClient>
            <ActiveLinkClient href="/import" tooltip="Import">
                <FileText className="h-5 w-5" />
            </ActiveLinkClient>
            <ActiveLinkClient href="/pricing" tooltip="Pricing">
              <Tags className="h-5 w-5" />
            </ActiveLinkClient>
          </TooltipProvider>
        </nav>
        <nav className="mt-auto flex flex-col items-center gap-4 px-2 sm:py-5">
          <TooltipProvider>
            <ActiveLinkClient href="/settings" tooltip="Settings">
              <Settings className="h-5 w-5" />
            </ActiveLinkClient>
          </TooltipProvider>
        </nav>
      </aside>
      <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b bg-card px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
          <Sheet>
            <SheetTrigger asChild>
              <Button size="icon" variant="outline" className="sm:hidden">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle Menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="sm:max-w-xs">
               <SheetHeader className="text-left mb-6">
                  <SheetTitle>NewsFlow</SheetTitle>
                  <SheetDescription>
                    Navigate through your subscription management dashboard.
                  </SheetDescription>
                </SheetHeader>
              <nav className="grid gap-6 text-lg font-medium">
                <Link
                  href="/dashboard"
                  className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
                >
                  <LayoutDashboard className="h-5 w-5" />
                  Dashboard
                </Link>
                <Link
                  href="/analytics"
                  className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
                >
                  <BarChart2 className="h-5 w-5" />
                  Analytics
                </Link>
                 <Link
                  href="/discover"
                  className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
                >
                  <Compass className="h-5 w-5" />
                  Discover
                </Link>
                <Link
                  href="/import"
                  className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
                >
                  <FileText className="h-5 w-5" />
                  Import
                </Link>
                <Link
                  href="/pricing"
                  className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
                >
                  <Tags className="h-5 w-5" />
                  Pricing
                </Link>
                <Link
                  href="/settings"
                  className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
                >
                  <Settings className="h-5 w-5" />
                  Settings
                </Link>
              </nav>
            </SheetContent>
          </Sheet>

          <div className="relative ml-auto flex-1 md:grow-0">
            {/* Future search bar can go here */}
          </div>
          <UserNav />
        </header>
        <main className="grid flex-1 items-start gap-6 p-4 sm:px-6 sm:py-0 md:gap-8">
          {children}
        </main>
      </div>
    </div>
  );
}


export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <MainLayoutContent>{children}</MainLayoutContent>
    </AuthProvider>
  );
}
