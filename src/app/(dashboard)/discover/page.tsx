
'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { getPublicStartups, PublicStartup } from '@/app/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Telescope, Building, ArrowLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';

export default function DiscoverPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [startups, setStartups] = useState<PublicStartup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Redirect if not an investor, but allow mock admin user
    if (!authLoading && user && user.role !== 'investor' && user.uid !== 'admin-user') {
      router.push('/dashboard');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    // Check if the user is authenticated and is either an investor or the special admin user.
    if (!authLoading && user && (user.role === 'investor' || user.uid === 'admin-user')) {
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
    } else if (!authLoading && !user) {
        // Fallback for non-authenticated users
        router.push('/signin');
    }
  }, [user, authLoading, router]);

  if (authLoading || (!user && user?.uid !== 'admin-user')) {
    // Keep showing loader while auth is in progress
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
            <ul className="space-y-4">
              {startups.map((startup) => (
                <li key={startup.id}>
                  <Link href={`/dashboard/discover/${startup.id}`} className="block border p-4 rounded-lg flex items-center justify-between hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-4">
                          <Building className="w-6 h-6 text-primary" />
                          <div>
                              <p className="font-semibold font-headline text-lg">{startup.companyName}</p>
                              <p className="text-sm text-muted-foreground">{startup.tagline}</p>
                          </div>
                      </div>
                      <div className='flex items-center gap-2'>
                        <span className='hidden sm:block text-sm'>View Details</span>
                        <ChevronRight className="w-5 h-5 text-muted-foreground" />
                      </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
