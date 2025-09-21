'use client';

import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import Header from '@/components/header';
import { Button } from '@/components/ui/button';

export default function Home() {
  const { user, loading, signInWithGoogle } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // If the user is logged in, redirect them to the dashboard.
    if (!loading && user) {
      if (user.role) {
        router.push('/dashboard');
      } else {
        router.push('/welcome');
      }
    }
  }, [user, loading, router]);

  // Show a loader ONLY while the initial auth state is being determined OR if a user object exists (which means a redirect is imminent).
  if (loading || user) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  // If not loading and no user, show the landing page.
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 flex flex-col items-center justify-center text-center p-4">
        <h1 className="text-4xl md:text-5xl font-extrabold font-headline tracking-tight mb-4">
          Welcome to AnalystAI
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-8">
          The platform where AI-driven insights connect visionary investors with groundbreaking startups.
        </p>
        <Button size="lg" onClick={signInWithGoogle}>
          Get Started
        </Button>
      </main>
    </div>
  );
}
