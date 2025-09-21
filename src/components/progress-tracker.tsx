'use client';

import type { AnalysisState, Status, Agent } from './analyst-dashboard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  FileText,
  Users,
  ShieldAlert,
  Loader,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import React from 'react';

const agentConfig: Record<Agent, { label: string; icon: React.ElementType }> = {
  pitchDeck: { label: 'Pitch Deck Analysis', icon: FileText },
  team: { label: 'Team Analyst', icon: Users },
  risk: { label: 'Risk Assessment', icon: ShieldAlert },
};

const statusConfig: Record<Status, { label: string; icon: React.ElementType, className: string }> = {
  idle: { label: 'Pending', icon: Clock, className: 'text-muted-foreground' },
  running: { label: 'In Progress...', icon: Loader, className: 'text-blue-500 animate-spin' },
  success: { label: 'Completed', icon: CheckCircle2, className: 'text-green-500' },
  error: { label: 'Failed', icon: AlertCircle, className: 'text-destructive' },
};

export default function ProgressTracker({ state }: { state: AnalysisState }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-lg">Agent Progress</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-4">
          {(Object.keys(state) as Agent[]).map((agentKey) => {
            const agent = agentConfig[agentKey];
            const statusInfo = statusConfig[state[agentKey].status];
            const AgentIcon = agent.icon;
            const StatusIcon = statusInfo.icon;

            return (
              <li key={agentKey} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AgentIcon className="h-5 w-5 text-primary" />
                  <span className="font-medium">{agent.label}</span>
                </div>
                <div className={cn("flex items-center gap-2 text-sm", statusInfo.className)}>
                  <StatusIcon className="h-4 w-4" />
                  <span>{statusInfo.label}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
