
'use client';

import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart, Cpu, ShoppingCart, Loader2, ArrowLeft, CheckCircle, ListTodo } from 'lucide-react';
import { Bar, BarChart as RechartsBarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';

const mockData = {
    marketing: {
        id: 'marketing', name: 'Marketing Team', icon: <BarChart className="w-8 h-8" />, budget: 50000, spent: 22500, description: 'Driving brand awareness and lead generation.',
        tasks: [
            { id: 1, text: 'Launch Q3 social media campaign', status: 'completed' },
            { id: 2, text: 'Finalize SEO strategy for new feature', status: 'in-progress' },
            { id: 3, text: 'Draft content for upcoming webinar', status: 'in-progress' },
        ],
        spending: [
            { name: 'Google Ads', spent: 10000 },
            { name: 'Facebook Ads', spent: 7500 },
            { name: 'Content Freelancers', spent: 3000 },
            { name: 'SEO Tools', spent: 2000 },
        ]
    },
    technology: {
        id: 'technology', name: 'Technology Team', icon: <Cpu className="w-8 h-8" />, budget: 120000, spent: 65000, description: 'Building and maintaining the core product.',
        tasks: [
            { id: 1, text: 'Deploy microservice for user authentication', status: 'completed' },
            { id: 2, text: 'Refactor legacy codebase for performance', status: 'in-progress' },
            { id: 3, text: 'Develop prototype for new AI feature', status: 'in-progress' },
        ],
        spending: [
            { name: 'Cloud Hosting (AWS)', spent: 45000 },
            { name: 'Software Licenses', spent: 15000 },
            { name: 'API Services', spent: 5000 },
        ]
    },
    sales: {
        id: 'sales', name: 'Sales Team', icon: <ShoppingCart className="w-8 h-8" />, budget: 75000, spent: 30000, description: 'Closing deals and generating revenue.',
        tasks: [
            { id: 1, text: 'Follow up with leads from conference', status: 'completed' },
            { id: 2, text: 'Prepare demos for enterprise clients', status: 'in-progress' },
            { id: 3, text: 'Update CRM with Q2 pipeline', status: 'in-progress' },
        ],
        spending: [
            { name: 'CRM Subscription', spent: 10000 },
            { name: 'Commissions', spent: 15000 },
            { name: 'Travel & Entertainment', spent: 5000 },
        ]
    },
};

type TeamData = typeof mockData.marketing;

export default function TeamDetailPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const params = useParams();
    const teamId = params.teamId as keyof typeof mockData;
    const team = mockData[teamId];

    if (authLoading || !user) {
        return <div className="flex h-screen items-center justify-center"><Loader2 className="w-8 h-8 animate-spin" /></div>;
    }
    
    if (user.role !== 'startup') {
      router.push('/dashboard');
      return null;
    }

    if (!team) {
        return (
            <div className="p-8">
                <h1 className="text-2xl font-bold">Team not found</h1>
                <Link href="/dashboard/my-teams">
                    <Button variant="link">Go back to teams</Button>
                </Link>
            </div>
        );
    }
    
    const formatCurrency = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);

    return (
        <div className="p-4 md:p-8">
            <div className="mb-6">
                <Link href="/dashboard/my-teams" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-2">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to My Teams
                </Link>
                <div className="flex items-center gap-4">
                     <div className="p-3 rounded-full bg-primary/10 text-primary">{team.icon}</div>
                    <h1 className="text-3xl font-bold font-headline">{team.name}</h1>
                </div>
            </div>

            <div className="grid gap-8 lg:grid-cols-3">
                <div className="lg:col-span-1 space-y-8">
                    <Card>
                        <CardHeader>
                            <CardTitle>Budget Overview</CardTitle>
                            <CardDescription>Total budget allocation and current spending.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <div className="flex justify-between items-baseline mb-2">
                                    <span className="text-2xl font-bold text-primary">{formatCurrency(team.spent)}</span>
                                    <span className="text-sm text-muted-foreground">of {formatCurrency(team.budget)}</span>
                                </div>
                                <Progress value={(team.spent / team.budget) * 100} className="h-3" />
                            </div>
                             <Button disabled className="w-full">Adjust Budget</Button>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Current Tasks</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-4">
                                {team.tasks.map(task => (
                                    <li key={task.id} className="flex items-start gap-3">
                                        {task.status === 'completed' 
                                            ? <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" /> 
                                            : <ListTodo className="w-5 h-5 text-yellow-500 mt-0.5" />
                                        }
                                        <p className="flex-1 text-sm">{task.text}</p>
                                    </li>
                                ))}
                            </ul>
                            <Button disabled variant="outline" className="w-full mt-4">Add Task</Button>
                        </CardContent>
                    </Card>
                </div>

                <div className="lg:col-span-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Spending Breakdown</CardTitle>
                            <CardDescription>Detailed view of where the budget is being allocated.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <ResponsiveContainer width="100%" height={250}>
                                <RechartsBarChart data={team.spending} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                    <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${'${Number(value) / 1000}'}k`} />
                                    <Tooltip
                                        cursor={{ fill: 'hsl(var(--muted))' }}
                                        content={({ active, payload }) => {
                                            if (active && payload && payload.length) {
                                                return (
                                                <div className="rounded-lg border bg-background p-2 shadow-sm">
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <div className="flex flex-col">
                                                            <span className="text-[0.70rem] uppercase text-muted-foreground">Category</span>
                                                            <span className="font-bold text-muted-foreground">{payload[0].payload.name}</span>
                                                        </div>
                                                        <div className="flex flex-col">
                                                            <span className="text-[0.70rem] uppercase text-muted-foreground">Spent</span>
                                                            <span className="font-bold">{formatCurrency(payload[0].value as number)}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                );
                                            }
                                            return null;
                                        }}
                                    />
                                    <Bar dataKey="spent" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                                </RechartsBarChart>
                            </ResponsiveContainer>
                            <div className="mt-4">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Category</TableHead>
                                            <TableHead className="text-right">Amount</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {team.spending.map(item => (
                                            <TableRow key={item.name}>
                                                <TableCell className="font-medium">{item.name}</TableCell>
                                                <TableCell className="text-right">{formatCurrency(item.spent)}</TableCell>
                                            </TableRow>
                                        ))}
                                        <TableRow className="bg-muted/50 font-bold">
                                            <TableCell>Total Spent</TableCell>
                                            <TableCell className="text-right">{formatCurrency(team.spent)}</TableCell>
                                        </TableRow>
                                    </TableBody>
                                </Table>
                                <Button disabled className="w-full mt-4">Add Expense</Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
