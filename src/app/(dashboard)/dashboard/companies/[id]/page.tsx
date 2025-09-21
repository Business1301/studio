
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { getCompanyById, Company, getAnalysisById, AnalysisRecord } from '@/app/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft, Building, Link as LinkIcon, Calendar, PenSquare, FileText, ChevronRight, PlusCircle } from 'lucide-react';
import Link from 'next/link';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function CompanyDetailPage() {
  const { user, loading: authLoading } = useAuth();
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [company, setCompany] = useState<Company | null>(null);
  const [analyses, setAnalyses] = useState<AnalysisRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user && id) {
      const fetchCompanyData = async () => {
        setLoading(true);
        const companyResponse = await getCompanyById(user.uid, id);
        if (companyResponse.success) {
          const companyData = companyResponse.data;
          setCompany(companyData);
          
          // Fetch related analyses
          const analysesPromises = companyData.analysisIds.map(analysisId => getAnalysisById(user.uid, analysisId));
          const analysesResults = await Promise.all(analysesPromises);
          const successfulAnalyses = analysesResults
            .filter(res => res.success)
            .map(res => (res as {success: true, data: AnalysisRecord}).data);
          setAnalyses(successfulAnalyses);

        } else {
          setError(companyResponse.error);
        }
        setLoading(false);
      };
      fetchCompanyData();
    }
  }, [user, id]);
  
  if (authLoading || !user || user.role !== 'investor') {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
       <div className="mb-6">
          <Link href="/dashboard/companies" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-2">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Companies
          </Link>
          {loading ? (
             <div className="h-10 w-48 bg-muted rounded-md animate-pulse mt-1" />
          ) : company ? (
            <h1 className="text-3xl font-bold font-headline">{company.name}</h1>
          ) : null}
        </div>
      
      {loading ? (
        <div className="flex justify-center items-center h-60">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : error ? (
        <Card className="bg-destructive/10 border-destructive">
            <CardHeader>
                <CardTitle>Error Loading Company</CardTitle>
                <CardDescription>{error}</CardDescription>
            </CardHeader>
        </Card>
      ) : company ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 space-y-6">
                <Card>
                    <CardHeader className="flex flex-row items-start justify-between">
                        <div>
                            <CardTitle className="font-headline text-lg">{company.name}</CardTitle>
                            <CardDescription>{company.tagline}</CardDescription>
                        </div>
                        <Building className="w-6 h-6 text-primary" />
                    </CardHeader>
                    <CardContent className="space-y-4 text-sm">
                        <div className="flex items-center gap-3">
                            <LinkIcon className="w-5 h-5 text-muted-foreground" />
                            <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{company.website}</a>
                        </div>
                         <div className="flex items-center gap-3">
                            <Calendar className="w-5 h-5 text-muted-foreground" />
                            <p>Invested on {new Date(company.investedAt).toLocaleDateString()}</p>
                        </div>
                    </CardContent>
                </Card>
            </div>
            <div className="lg:col-span-2">
                <Tabs defaultValue="overview">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="overview">Overview</TabsTrigger>
                        <TabsTrigger value="updates">Updates</TabsTrigger>
                        <TabsTrigger value="analyses">Analyses</TabsTrigger>
                    </TabsList>
                    <TabsContent value="overview" className="mt-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Company Overview</CardTitle>
                                <CardDescription>Key details about the company. You can edit these fields.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-1">
                                    <Label htmlFor="description">Description</Label>
                                    <Textarea id="description" defaultValue={company.description} rows={4} />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="website">Website</Label>
                                    <Input id="website" defaultValue={company.website} />
                                </div>
                                <Button disabled><PenSquare className="mr-2" />Save Changes</Button>
                            </CardContent>
                        </Card>
                    </TabsContent>
                    <TabsContent value="updates" className="mt-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Company Updates</CardTitle>
                                <CardDescription>Log progress, notes, and key events.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="space-y-2">
                                     <Label htmlFor="new-update">New Update</Label>
                                     <Textarea id="new-update" placeholder="e.g., 'Closed a new pilot program...'" />
                                     <Button disabled><PlusCircle className="mr-2" />Add Update</Button>
                                </div>
                                <div className="space-y-4">
                                    <h4 className="font-medium">Recent Updates</h4>
                                    {company.updates.length > 0 ? (
                                        <ul className="space-y-4">
                                            {company.updates.map(update => (
                                                <li key={update.id} className="border-l-2 border-primary pl-4">
                                                    <p className="text-sm text-muted-foreground">{new Date(update.date).toLocaleDateString()}</p>
                                                    <p>{update.text}</p>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">No updates logged yet.</p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                    <TabsContent value="analyses" className="mt-4">
                         <Card>
                            <CardHeader>
                                <CardTitle>Linked Analyses</CardTitle>
                                <CardDescription>AI-powered analyses associated with this company.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {analyses.length > 0 ? (
                                    <ul className="space-y-4">
                                    {analyses.map((item) => (
                                        <li key={item.id}>
                                            <Link href={`/dashboard/history/${item.id}`} className="block border p-4 rounded-lg flex items-center justify-between hover:bg-muted/50 transition-colors">
                                                <div className="flex items-center gap-4">
                                                    <FileText className="w-6 h-6 text-primary" />
                                                    <div>
                                                    <p className="font-semibold">{item.pitchDeckFileName}</p>
                                                    <p className="text-sm text-muted-foreground">
                                                        Analyzed on {new Date(item.createdAt).toLocaleDateString()}
                                                    </p>
                                                    </div>
                                                </div>
                                                <ChevronRight className="w-5 h-5 text-muted-foreground" />
                                            </Link>
                                        </li>
                                    ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-muted-foreground text-center py-4">No analyses have been linked to this company.</p>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
      ) : null}
    </div>
  );
}
