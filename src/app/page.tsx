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
    // If not loading and no user, automatically trigger sign-in
    if (!loading && !user) {
      signInWithGoogle();
    }
    // If the user is logged in, redirect them to the appropriate page.
    else if (!loading && user) {
      if (user.role) {
        router.push('/dashboard');
      } else {
        router.push('/welcome');
      }
    }
  }, [user, loading, signInWithGoogle, router]);

  // Show a loader while authentication is in process.
  return (
    <div className="flex h-screen w-full items-center justify-center">
      <Loader2 className="h-12 w-12 animate-spin text-primary" />
      <p className="ml-4 text-lg">Signing in...</p>
    </div>
  );
}
