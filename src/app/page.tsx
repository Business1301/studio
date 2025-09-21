'use client';

import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Home() {
  const { user, loading, signIn } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // If the user is logged in, redirect them to the appropriate page.
    if (!loading && user) {
      if (user.role) {
        router.push('/dashboard');
      } else {
        router.push('/welcome');
      }
    }
  }, [user, loading, router]);
  
  if (loading || user) {
    return (
        <div className="flex h-screen w-full items-center justify-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="ml-4 text-lg">Loading...</p>
        </div>
    );
  }

  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <div className="text-center">
        <h1 className="text-4xl font-bold font-headline">Welcome to AnalystAI</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Click below to get started.
        </p>
        <Button onClick={signIn} size="lg" className="mt-8">
          Get Started
        </Button>
      </div>
    </div>
  );
}
