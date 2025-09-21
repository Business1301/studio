
'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Separator } from '@/components/ui/separator';

export default function SignInPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [adminLoading, setAdminLoading] = useState(false);
  const { signIn } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
        await signIn(email, password);
        // The auth context will redirect on successful signin
    } catch (error) {
        // Error is already toasted in the auth context
        setLoading(false);
    }
  };
  
  const handleAdminSignIn = async () => {
    setAdminLoading(true);
    try {
        await signIn('admin@example.com', 'password');
    } catch (error) {
        toast({
            variant: 'destructive',
            title: 'Admin Sign-in Failed',
            description: 'Please sign up with admin@example.com and password first.',
        });
        setAdminLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-headline">Sign In</CardTitle>
          <CardDescription>Enter your credentials to access your account.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignIn} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading || adminLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading || adminLoading}
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading || adminLoading}>
              {loading ? <Loader2 className="animate-spin" /> : 'Sign In'}
            </Button>
          </form>
           <p className="mt-4 text-center text-sm text-muted-foreground">
            Don't have an account?{' '}
            <Link href="/signup" className="font-medium text-primary hover:underline">
              Sign Up
            </Link>
          </p>

          <Separator className="my-4" />

          <Button variant="secondary" className="w-full" onClick={handleAdminSignIn} disabled={adminLoading || loading}>
             {adminLoading ? <Loader2 className="animate-spin" /> : 'Log in as Admin'}
          </Button>

        </CardContent>
      </Card>
      <Button 
        variant="ghost" 
        onClick={() => router.back()}
        className="absolute top-4 left-4"
      >
        <ArrowLeft className="mr-2" />
        Go Back
      </Button>
    </div>
  );
}
