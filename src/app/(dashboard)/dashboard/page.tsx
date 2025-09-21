'use client';

import AnalystDashboard from '@/components/analyst-dashboard';
import { useAuth } from '@/contexts/auth-context';

export default function DashboardPage() {
    const { user } = useAuth();

    return (
        <div className="p-4 md:p-8">
            {user?.role === 'investor' && <h1 className='text-3xl font-bold font-headline mb-4'>Investor Dashboard</h1>}
            {user?.role === 'startup' && <h1 className='text-3xl font-bold font-headline mb-4'>Startup Dashboard</h1>}
            <AnalystDashboard />
        </div>
    );
}
