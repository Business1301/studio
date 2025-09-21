'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Briefcase, Rocket, Loader2 } from 'lucide-react';
import { setUserRole } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';

export default function WelcomePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState<'investor' | 'startup' | null>(null);
  
  if (authLoading || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin" />
      </div>
    );
  }

  const handleRoleSelect = async (role: 'investor' | 'startup') => {
    if (!user) return;
    setLoading(role);

    const result = await setUserRole(user.uid, role);

    if (result.success) {
      toast({
        title: 'Role selected!',
        description: `You are now set up as a ${role}.`,
      });
      // The onSnapshot listener in AuthProvider will handle the redirect
    } else {
      toast({
        variant: 'destructive',
        title: 'Error setting role',
        description: result.error,
      });
      setLoading(null);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-headline">Welcome to AnalystAI</CardTitle>
          <CardDescription>To get started, please tell us who you are.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Button
            variant="outline"
            className="h-auto p-6 flex-col gap-2"
            onClick={() => handleRoleSelect('investor')}
            disabled={!!loading}
          >
            {loading === 'investor' ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : (
              <Briefcase className="h-8 w-8 text-primary" />
            )}
            <span className="font-semibold">I'm an Investor</span>
            <span className="text-xs text-muted-foreground">Analyze startups</span>
          </Button>
          <Button
            variant="outline"
            className="h-auto p-6 flex-col gap-2"
            onClick={() => handleRoleSelect('startup')}
            disabled={!!loading}
          >
            {loading === 'startup' ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : (
              <Rocket className="h-8 w-8 text-primary" />
            )}
            <span className="font-semibold">I'm a Startup</span>
            <span className="text-xs text-muted-foreground">Get my startup analyzed</span>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
