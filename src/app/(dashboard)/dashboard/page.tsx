'use client';

import AnalystDashboard from '@/components/analyst-dashboard';
import { useAuth } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function DashboardPage() {
    const { user } = useAuth();

    return (
        <div className="p-4 md:p-8">
            <div className="flex justify-between items-center mb-4">
                {user?.role === 'investor' && <h1 className='text-2xl font-bold'>Investor Dashboard</h1>}
                {user?.role === 'startup' && <h1 className='text-2xl font-bold'>Startup Dashboard</h1>}
                <Link href="/dashboard/history" passHref>
                    <Button variant="outline">View History</Button>
                </Link>
            </div>
            <AnalystDashboard />
        </div>
    );
}