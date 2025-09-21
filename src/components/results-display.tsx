'use client';

import type { AnalysisResults } from '@/app/actions';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { FileText, Users, ShieldAlert } from 'lucide-react';

const ResultItem = ({ title, icon, data }: { title: string; icon: React.ReactNode; data: any }) => (
  <AccordionItem value={title}>
    <AccordionTrigger className="text-md font-medium hover:no-underline">
      <div className="flex items-center gap-3">
        {icon}
        {title}
      </div>
    </AccordionTrigger>
    <AccordionContent>
      <pre className="p-4 bg-secondary/50 rounded-md text-sm overflow-x-auto">
        <code>{JSON.stringify(data, null, 2)}</code>
      </pre>
    </AccordionContent>
  </AccordionItem>
);

export default function ResultsDisplay({ results }: { results: AnalysisResults }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-lg">Agent Outputs</CardTitle>
      </CardHeader>
      <CardContent>
        <Accordion type="single" collapsible className="w-full" defaultValue="Pitch Deck Analysis">
          <ResultItem
            title="Pitch Deck Analysis"
            icon={<FileText className="h-5 w-5 text-primary" />}
            data={results.pitchDeck}
          />
          <ResultItem
            title="Team Analyst"
            icon={<Users className="h-5 w-5 text-primary" />}
            data={results.team}
          />
          <ResultItem
            title="Risk Assessment"
            icon={<ShieldAlert className="h-5 w-5 text-primary" />}
            data={results.risk}
          />
        </Accordion>
      </CardContent>
    </Card>
  );
}
