
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Briefcase, Rocket, Loader2, ShieldCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';

export default function WelcomePage() {
  const { user, selectRole, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState<'investor' | 'startup' | 'admin' | null>(null);
  
  if (authLoading || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin" />
      </div>
    );
  }

  const handleRoleSelect = async (role: 'investor' | 'startup') => {
    setLoading(role);
    await selectRole(role);
    toast({
      title: 'Role selected!',
      description: `You are now set up as a ${role}. Redirecting...`,
    });
    // The selectRole function now handles the redirect
  };
  
  const handleAdminLogin = async () => {
    setLoading('admin');
    await selectRole('investor');
     toast({
      title: 'Admin Role Selected!',
      description: `You are now set up as an investor. Redirecting...`,
    });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-headline">Welcome to AnalystAI</CardTitle>
          <CardDescription>To get started, please tell us who you are.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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
          </div>
          <Separator />
           <Button
            variant="secondary"
            className="h-auto"
            onClick={handleAdminLogin}
            disabled={!!loading}
          >
            {loading === 'admin' ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <ShieldCheck className="h-6 w-6" />
            )}
            Log in as Admin (Investor)
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
