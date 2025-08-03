
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { Wallet, Star, Loader2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { GooglePlayBadge } from '@/components/ui/google-play-badge';
import { AppleAppStoreBadge } from '@/components/ui/apple-app-store-badge';
import { Card, CardContent } from '@/components/ui/card';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { FirebaseError } from 'firebase/app';
import { toast } from '@/hooks/use-toast';


const GoogleIcon = () => (
  <svg className="h-5 w-5 mr-3" viewBox="0 0 24 24">
    <path
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      fill="#4285F4"
    />
    <path
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      fill="#34A853"
    />
    <path
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      fill="#FBBC05"
    />
    <path
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      fill="#EA4335"
    />
    <path d="M1 1h22v22H1z" fill="none" />
  </svg>
);

const testimonials = [
    {
        name: 'Sarah J.',
        location: 'New York, USA',
        quote: 'This app is a lifesaver! I had no idea how much I was spending on subscriptions until I saw it all laid out. I saved over $50 in my first month.',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHw0fHx3b21hbiUyMGZyb20lMjB1c3xlbnwwfHx8fDE3NTQxNTU2NTl8MA&ixlib=rb-4.1.0&q=80&w=1080'
    },
    {
        name: 'Carlos M.',
        location: 'London, UK',
        quote: 'Finally, a simple way to track everything. The interface is clean, and the AI insights are surprisingly useful for finding better deals.'
    },
    {
        name: 'Aisha K.',
        location: 'Toronto, Canada',
        quote: 'I was hesitant to link my Gmail, but the import feature worked perfectly. It found subscriptions I had completely forgotten about. Highly recommend!'
    }
];


export default function LoginPage() {
  const { user, signInWithGoogle, loading: authLoading } = useAuth();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const router = useRouter();

  // Redirect to dashboard if user is already logged in
  useEffect(() => {
    if (user) {
      router.push('/dashboard');
    }
  }, [user, router]);


  const handleSignIn = async () => {
    setIsSigningIn(true);
    try {
      await signInWithGoogle();
      // On success, the onAuthStateChanged listener in useAuth will handle the redirect.
    } catch (error) {
      if (error instanceof FirebaseError) {
        if (error.code === 'auth/popup-closed-by-user') {
          // User closed the popup, do nothing (fail silently).
          console.log('Sign-in popup closed by user.');
        } else {
          // Handle other Firebase errors
          toast({
            variant: "destructive",
            title: "Sign-in Failed",
            description: "Could not sign in with Google. Please try again."
          });
        }
      } else {
        // Handle non-Firebase errors
         toast({
            variant: "destructive",
            title: "An Unknown Error Occurred",
            description: "Please check your connection and try again."
          });
      }
    } finally {
      setIsSigningIn(false);
    }
  }

  // Prevent rendering the login page content if we are already authenticated
  // and just waiting for the redirect.
  if (user) {
    return null;
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
       <header className="bg-card shadow-sm sticky top-0 z-10">
         <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
                 <Link href="/" className="flex items-center gap-2">
                    <Wallet className="h-8 w-8 text-primary" />
                    <span className="text-3xl font-bold text-foreground tracking-tighter">NewsFlow</span>
                </Link>
                 <Button
                    onClick={handleSignIn}
                    className="h-10 text-base font-semibold"
                    disabled={isSigningIn || authLoading}
                >
                    {isSigningIn || authLoading ? <Loader2 className="animate-spin" /> : 'Get Started'}
                </Button>
            </div>
         </div>
       </header>

      <main className="flex-grow">
        <div className="w-full">
          <section className="py-20 lg:py-32 bg-background">
             <div className="grid max-w-6xl mx-auto grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8 items-center">
                 <div className="text-center lg:text-left">
                    <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl leading-tight">
                        Stop letting subscriptions drain your wallet.
                    </h1>
                    <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto lg:mx-0">
                        NewsFlow is the smart, simple way to track all your recurring payments clearly, avoid surprises, and take back control of your financial life.
                    </p>
                    <div className="mt-10 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                        <Button
                            onClick={handleSignIn}
                            className="w-full sm:w-auto h-12 text-base font-semibold"
                            size="lg"
                            disabled={isSigningIn || authLoading}
                        >
                            {isSigningIn || authLoading ? (
                                <>
                                    <Loader2 className="mr-2 animate-spin" />
                                    Signing in...
                                </>
                             ) : (
                                <>
                                    <GoogleIcon />
                                    Sign in with Google
                                </>
                            )}
                        </Button>
                    </div>
                </div>

                 <div className="flex items-center justify-center">
                    <Image 
                        src="https://placehold.co/800x600.png"
                        alt="A vibrant, abstract visualization of a financial dashboard showing charts and savings."
                        width={800}
                        height={600}
                        className="rounded-xl object-cover shadow-2xl"
                        data-ai-hint="live dashboard"
                        priority
                    />
                </div>
            </div>
          </section>

          <section className="py-20 bg-card">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                <h2 className="text-3xl font-bold text-center text-foreground mb-12">
                    What Our Users Say
                </h2>
                <Carousel
                    opts={{
                        align: "start",
                        loop: true,
                    }}
                    className="w-full max-w-2xl mx-auto"
                >
                    <CarouselContent>
                        {testimonials.map((testimonial, index) => (
                            <CarouselItem key={index}>
                                <Card className="bg-background">
                                    <CardContent className="p-8 text-center flex flex-col items-center">
                                         <Avatar className="h-16 w-16 mb-4">
                                            <AvatarImage src={testimonial.avatar || 'https://placehold.co/100x100.png'} data-ai-hint="person avatar" alt={testimonial.name} />
                                            <AvatarFallback>{testimonial.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        <p className="text-lg italic text-foreground/80 mb-4">"{testimonial.quote}"</p>
                                        <div className="flex items-center justify-center text-yellow-500 mb-2">
                                            {[...Array(5)].map((_, i) => <Star key={i} className="h-5 w-5 fill-current text-amber-400"/>)}
                                        </div>
                                        <p className="font-semibold text-foreground">{testimonial.name}</p>
                                        <p className="text-sm text-muted-foreground">{testimonial.location}</p>
                                    </CardContent>
                                </Card>
                            </CarouselItem>
                        ))}
                    </CarouselContent>
                    <CarouselPrevious className="absolute left-[-20px] sm:left-[-50px] top-1/2 -translate-y-1/2" />
                    <CarouselNext className="absolute right-[-20px] sm:right-[-50px] top-1/2 -translate-y-1/2" />
                </Carousel>
            </div>
          </section>
           <section className="py-20 bg-background text-center">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
                <h2 className="text-3xl font-bold text-center text-foreground mb-6">
                    Ready to take control?
                </h2>
                 <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
                    Get started for free. No credit card required. Instantly see where your money is going and find savings in seconds.
                </p>
                 <div className="mt-8">
                     <Button
                        onClick={handleSignIn}
                        className="h-12 text-base font-semibold"
                        size="lg"
                        disabled={isSigningIn || authLoading}
                    >
                        {isSigningIn || authLoading ? (
                            <>
                                <Loader2 className="mr-2 animate-spin" />
                                Please wait...
                            </>
                         ) : (
                            <>
                                <GoogleIcon />
                                Sign up with Google for Free
                            </>
                        )}
                    </Button>
                </div>
            </div>
           </section>
        </div>
      </main>
      
       <footer className="bg-foreground text-primary-foreground py-12 text-center">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                <p className="mb-6 text-lg">Start tracking your subscriptions today - download our mobile app</p>
                <div className="flex justify-center items-center gap-4 mb-8">
                    <a href="#"><GooglePlayBadge /></a>
                    <a href="#"><AppleAppStoreBadge /></a>
                </div>
                <p className="text-sm text-muted-foreground">&copy; {new Date().getFullYear()} NewsFlow. All rights reserved.</p>
            </div>
        </footer>
    </div>
  );
}
