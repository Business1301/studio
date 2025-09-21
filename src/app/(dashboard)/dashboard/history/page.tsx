'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { getAnalysisHistory, AnalysisRecord } from '@/app/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, FileText, ChevronRight, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function HistoryPage() {
  const { user } = useAuth();
  const [history, setHistory] = useState<AnalysisRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      const fetchHistory = async () => {
        setLoading(true);
        const response = await getAnalysisHistory(user.uid);
        if (response.success) {
          setHistory(response.data);
        } else {
          setError(response.error);
        }
        setLoading(false);
      };
      fetchHistory();
    }
  }, [user]);

  return (
    <div className="p-4 md:p-8">
        <Link href="/dashboard" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-2">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
        </Link>
        <h1 className="text-3xl font-bold font-headline mb-6">Analysis History</h1>

      <Card>
        <CardHeader>
          <CardTitle>Your Past Analyses</CardTitle>
          <CardDescription>
            {loading ? 'Loading your analysis history...' : `You have ${history.length} saved analyses.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center h-40">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : error ? (
            <div className="text-destructive">{error}</div>
          ) : history.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground">You haven't performed any analyses yet.</p>
              <Link href="/dashboard" className="mt-4 inline-block">
                <Button>Run First Analysis</Button>
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {history.map((item) => (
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}
