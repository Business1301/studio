'use client';

import { PolarGrid, Radar, RadarChart, PolarAngleAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

const chartConfig = {
  score: {
    label: 'Score',
    color: 'hsl(var(--primary))',
  },
} satisfies ChartConfig;

export default function Scorecard({ scores }: { scores: Record<string, number> }) {
  const chartData = [
    { metric: 'Team', value: scores.team },
    { metric: 'Market', value: scores.market },
    { metric: 'Product', value: scores.product },
    { metric: 'Traction', value: scores.traction },
    { metric: 'Risk', value: scores.risk },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-lg">Startup Scorecard</CardTitle>
        <CardDescription>AI-generated assessment across key verticals (out of 100).</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-[350px]">
          <RadarChart
            data={chartData}
            margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
            >
            <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
            <PolarAngleAxis dataKey="metric" tick={{ fill: 'hsl(var(--foreground))', fontSize: 14 }} />
            <PolarGrid gridType="polygon" />
            <Radar
              name="Score"
              dataKey="value"
              fill="var(--color-score)"
              fillOpacity={0.6}
              stroke="var(--color-score)"
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
            />
          </RadarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
