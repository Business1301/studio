
'use client';

import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft, Users, ChevronRight, BarChart, Cpu, ShoppingCart, PlusCircle } from 'lucide-react';
import Link from 'next/link';
import { Progress } from '@/components/ui/progress';

const mockTeams = [
    { id: 'marketing', name: 'Marketing Team', icon: <BarChart className="w-8 h-8" />, budget: 50000, spent: 22500, description: 'Driving brand awareness and lead generation.' },
    { id: 'technology', name: 'Technology Team', icon: <Cpu className="w-8 h-8" />, budget: 120000, spent: 65000, description: 'Building and maintaining the core product.' },
    { id: 'sales', name: 'Sales Team', icon: <ShoppingCart className="w-8 h-8" />, budget: 75000, spent: 30000, description: 'Closing deals and generating revenue.' },
];

export default function MyTeamsPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();

    if (authLoading || !user) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin" />
            </div>
        );
    }
    
    // Redirect if not a startup
    if (user.role !== 'startup') {
      router.push('/dashboard');
      return null;
    }

    const formatCurrency = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);

    return (
        <div className="p-4 md:p-8">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <Link href="/dashboard" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-2">
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back to Dashboard
                    </Link>
                    <h1 className="text-3xl font-bold font-headline">My Teams</h1>
                    <p className="text-muted-foreground">Manage your company's departments.</p>
                </div>
                 <Button disabled>
                    <PlusCircle className="mr-2" />
                    Add Team
                </Button>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {mockTeams.map((team) => (
                    <Card key={team.id} className="flex flex-col">
                        <CardHeader>
                            <div className="flex items-start justify-between">
                                <CardTitle className="font-headline text-xl">{team.name}</CardTitle>
                                <div className="p-3 rounded-full bg-primary/10 text-primary">{team.icon}</div>
                            </div>
                            <CardDescription>{team.description}</CardDescription>
                        </CardHeader>
                        <CardContent className="flex-grow">
                            <div className="space-y-2">
                                <p className="text-sm font-medium">Budget Utilization</p>
                                <Progress value={(team.spent / team.budget) * 100} className="h-2" />
                                <div className="flex justify-between text-xs text-muted-foreground">
                                    <span>{formatCurrency(team.spent)} spent</span>
                                    <span>{formatCurrency(team.budget)} total</span>
                                </div>
                            </div>
                        </CardContent>
                        <div className="p-6 pt-0">
                           <Link href={`/dashboard/my-teams/${team.id}`}>
                                <Button className="w-full">
                                    View Details <ChevronRight className="ml-2" />
                                </Button>
                           </Link>
                        </div>
                    </Card>
                ))}
            </div>
        </div>
    );
}
