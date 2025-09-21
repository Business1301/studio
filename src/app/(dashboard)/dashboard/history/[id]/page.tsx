'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { getAnalysisById, AnalysisRecord } from '@/app/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft, FileText, Calendar } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import ResultsDisplay from '@/components/results-display';
import Scorecard from '@/components/scorecard';

export default function AnalysisDetailPage() {
  const { user } = useAuth();
  const params = useParams();
  const id = params.id as string;

  const [analysis, setAnalysis] = useState<AnalysisRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user && id) {
      const fetchAnalysis = async () => {
        setLoading(true);
        // User ID is passed for authentication check, even with mock data
        const response = await getAnalysisById(user.uid, id);
        if (response.success) {
          setAnalysis(response.data);
        } else {
          setError(response.error);
        }
        setLoading(false);
      };
      fetchAnalysis();
    }
  }, [user, id]);

  return (
    <div className="p-4 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link href="/dashboard/history" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-2">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to History
          </Link>
          <h1 className="text-3xl font-bold font-headline">Analysis Details</h1>
        </div>
      </div>
      
      {loading ? (
        <div className="flex justify-center items-center h-60">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : error ? (
        <Card className="bg-destructive/10 border-destructive">
            <CardHeader>
                <CardTitle>Error Loading Analysis</CardTitle>
                <CardDescription>{error}</CardDescription>
            </CardHeader>
        </Card>
      ) : analysis ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 space-y-8">
                <Card>
                    <CardHeader>
                        <CardTitle className="font-headline text-lg">Report Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-sm">
                        <div className="flex items-center gap-3">
                            <FileText className="w-5 h-5 text-primary" />
                            <div>
                                <p className="font-medium">File Name</p>
                                <p className="text-muted-foreground">{analysis.pitchDeckFileName}</p>
                            </div>
                        </div>
                         <div className="flex items-center gap-3">
                            <Calendar className="w-5 h-5 text-primary" />
                            <div>
                                <p className="font-medium">Date Analyzed</p>
                                <p className="text-muted-foreground">{new Date(analysis.createdAt).toLocaleString()}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Scorecard scores={analysis.results.scores} />
            </div>
             <div className="lg:col-span-2 space-y-8">
                <ResultsDisplay results={analysis.results} />
             </div>
        </div>
      ) : null}
    </div>
  );
}
