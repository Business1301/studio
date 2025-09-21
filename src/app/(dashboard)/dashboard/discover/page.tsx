'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { getPublicStartups } from '@/app/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Telescope, Building, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function DiscoverPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [startups, setStartups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Redirect if not an investor
    if (!authLoading && user && user.role !== 'investor') {
      router.push('/dashboard');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user && user.role === 'investor') {
      const fetchStartups = async () => {
        setLoading(true);
        const response = await getPublicStartups();
        if (response.success) {
          setStartups(response.data);
        } else {
          setError(response.error);
        }
        setLoading(false);
      };
      fetchStartups();
    }
  }, [user]);

  if (authLoading || !user || user.role !== 'investor') {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
           <Link href="/dashboard" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-2">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Link>
          <h1 className="text-3xl font-bold font-headline">Discover Startups</h1>
          <p className="text-muted-foreground">Browse public startup profiles.</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Public Startup Profiles</CardTitle>
          <CardDescription>
            {loading ? 'Fetching latest startup profiles...' : `Showing ${startups.length} public startups.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center h-40">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : error ? (
            <div className="text-destructive">{error}</div>
          ) : startups.length === 0 ? (
            <div className="text-center py-10">
              <Telescope className="w-12 h-12 mx-auto text-muted-foreground" />
              <p className="mt-4 text-muted-foreground">No public startup profiles available at the moment.</p>
              <p className="text-sm text-muted-foreground">Check back later for new opportunities.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {startups.map((startup) => (
                <Card key={startup.id} className="flex flex-col">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                        <div>
                            <CardTitle className="font-headline text-lg">{startup.companyName}</CardTitle>
                            <CardDescription className="mt-1">{startup.tagline}</CardDescription>
                        </div>
                        <Building className="w-6 h-6 text-primary" />
                    </div>
                  </CardHeader>
                  <CardContent className="flex-grow">
                    <p className="text-sm text-muted-foreground">{startup.description}</p>
                  </CardContent>
                  <div className="p-4 pt-0">
                    <Button variant="outline" className="w-full" disabled>View Details</Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
