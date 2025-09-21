'use client';

import { useState } from 'react';
import type { AnalysisResults } from '@/app/actions';
import { performAnalysis } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import StartupForm from './startup-form';
import ProgressTracker from './progress-tracker';
import ResultsDisplay from './results-display';
import Scorecard from './scorecard';
import { Card, CardContent } from './ui/card';
import { useAuth } from '@/contexts/auth-context';

export type Agent = 'pitchDeck' | 'team' | 'risk';
export type Status = 'idle' | 'running' | 'success' | 'error';
export type AnalysisState = Record<Agent, { status: Status }>;

const initialAnalysisState: AnalysisState = {
  pitchDeck: { status: 'idle' },
  team: { status: 'idle' },
  risk: { status: 'idle' },
};

export default function AnalystDashboard() {
  const [analysisState, setAnalysisState] = useState<AnalysisState>(initialAnalysisState);
  const [analysisResults, setAnalysisResults] = useState<AnalysisResults | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const handleFormSubmit = async (pitchDeckDataUri: string, linkedInUrls: string[], pitchDeckFile: File | null) => {
    setIsLoading(true);
    setAnalysisResults(null);
    setAnalysisState({
      pitchDeck: { status: 'running' },
      team: { status: 'running' },
      risk: { status: 'running' },
    });

    const response = await performAnalysis(user?.uid ?? null, pitchDeckDataUri, linkedInUrls, pitchDeckFile?.name ?? 'Pitch Deck');
    
    setIsLoading(false);
    if (response.success) {
      setAnalysisState({
        pitchDeck: { status: 'success' },
        team: { status: 'success' },
        risk: { status: 'success' },
      });
      setAnalysisResults(response.results);
      toast({
        title: 'Analysis Complete',
        description: user ? 'Startup assessment saved to your account.' : 'Startup assessment is ready for review.',
      });
    } else {
      setAnalysisState({
        pitchDeck: { status: 'error' },
        team: { status: 'error' },
        risk: { status: 'error' },
      });
      toast({
        variant: 'destructive',
        title: 'Analysis Failed',
        description: response.error,
      });
    }
  };

  const handleReset = () => {
    setAnalysisState(initialAnalysisState);
    setAnalysisResults(null);
    setIsLoading(false);
  };

  return (
    <div className="container mx-auto max-w-7xl">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-8">
          <StartupForm onSubmit={handleFormSubmit} isRunning={isLoading} onReset={handleReset} hasResults={!!analysisResults} />
          <ProgressTracker state={analysisState} />
        </div>
        <div className="lg:col-span-2 space-y-8">
          {analysisResults ? (
            <>
              <Scorecard scores={analysisResults.scores} />
              <ResultsDisplay results={analysisResults} />
            </>
          ) : (
            <Card className="h-full min-h-[500px] flex items-center justify-center bg-card/50 border-2 border-dashed">
                <CardContent className="text-center text-muted-foreground p-6">
                    <h3 className="text-lg font-medium font-headline">Awaiting Analysis</h3>
                    <p className="mt-2 text-sm">Submit startup details to begin the AI assessment. Results will be displayed here.</p>
                </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
