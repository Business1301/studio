
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { getPublicStartupById, PublicStartup } from '@/app/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft, Building, Users, Target, Lightbulb, Link as LinkIcon } from 'lucide-react';
import Link from 'next/link';

export default function PublicStartupDetailPage() {
  const { user, loading: authLoading } = useAuth();
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [startup, setStartup] = useState<PublicStartup | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Redirect if not an investor
    if (!authLoading && user && user.role !== 'investor') {
      router.push('/dashboard');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user && user.role === 'investor' && id) {
      const fetchStartup = async () => {
        setLoading(true);
        const response = await getPublicStartupById(id);
        if (response.success) {
          setStartup(response.data);
        } else {
          setError(response.error);
        }
        setLoading(false);
      };
      fetchStartup();
    }
  }, [user, id, router]);

  if (authLoading || !user || user.role !== 'investor') {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }
  
  const InfoCard = ({ icon, title, children }: { icon: React.ReactNode, title: string, children: React.ReactNode }) => (
    <Card>
      <CardHeader className="flex flex-row items-center gap-4 space-y-0 pb-2">
        {icon}
        <CardTitle className="text-lg font-medium font-headline">{title}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        {children}
      </CardContent>
    </Card>
  );

  return (
    <div className="p-4 md:p-8">
      <div className="mb-6">
        <Link href="/dashboard/discover" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-2">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Discover
        </Link>
        {loading ? (
           <div className="h-10 w-64 bg-muted rounded-md animate-pulse mt-1" />
        ) : startup ? (
          <h1 className="text-3xl font-bold font-headline">{startup.companyName}</h1>
        ) : null}
      </div>

       {loading ? (
        <div className="flex justify-center items-center h-60">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : error ? (
        <Card className="bg-destructive/10 border-destructive">
            <CardHeader>
                <CardTitle>Error Loading Startup</CardTitle>
                <CardDescription>{error}</CardDescription>
            </CardHeader>
        </Card>
      ) : startup ? (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <Building className="w-10 h-10 text-primary mb-2" />
                    <CardTitle className="text-2xl font-headline">{startup.companyName}</CardTitle>
                    <CardDescription className="text-lg">{startup.tagline}</CardDescription>
                </CardHeader>
                <CardContent>
                    <p>{startup.description}</p>
                </CardContent>
            </Card>

            <div className="grid md:grid-cols-2 gap-8">
                <InfoCard icon={<Target className="w-6 h-6 text-primary" />} title="Problem">
                    <p>{startup.problem}</p>
                </InfoCard>
                 <InfoCard icon={<Lightbulb className="w-6 h-6 text-primary" />} title="Solution">
                    <p>{startup.solution}</p>
                </InfoCard>
            </div>
            
             <InfoCard icon={<Users className="w-6 h-6 text-primary" />} title="Founders">
                <ul className="space-y-4">
                    {startup.founders.map(founder => (
                        <li key={founder.id} className="flex flex-col sm:flex-row gap-4">
                            <div className="flex-grow">
                                <p className="font-semibold text-foreground">{founder.name}</p>
                                <p className="mt-1">{founder.bio}</p>
                            </div>
                            <Button variant="outline" size="sm" asChild>
                                <a href={founder.linkedIn} target="_blank" rel="noopener noreferrer">
                                    <LinkIcon className="mr-2" /> LinkedIn
                                </a>
                            </Button>
                        </li>
                    ))}
                </ul>
            </InfoCard>

            <div className="text-center pt-4">
                <Button size="lg" disabled>Request Full Analysis Deck</Button>
                 <p className="text-xs text-muted-foreground mt-2">This feature will be available in a future update.</p>
            </div>
        </div>
      ) : null}

    </div>
  );
}
