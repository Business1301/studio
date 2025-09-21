
'use client';

import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2, LayoutDashboard, History, Telescope, Building, Users } from 'lucide-react';
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
  SidebarFooter,
} from '@/components/ui/sidebar';
import Header from '@/components/header';
import Link from 'next/link';
import { usePathname } from 'next/navigation';


export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/');
    } else if (!loading && user && !user.role) {
      router.push('/welcome');
    }
  }, [user, loading, router]);

  if (loading || !user || !user.role) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin" />
      </div>
    );
  }

  const isActive = (path: string) => pathname === path || pathname.startsWith(`${path}/`);

  return (
    <SidebarProvider>
        <div className="flex min-h-screen flex-col">
            <Header />
            <div className="flex flex-1">
                <Sidebar>
                    <SidebarContent>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <Link href="/dashboard" passHref>
                                    <SidebarMenuButton isActive={isActive('/dashboard')}><LayoutDashboard />Dashboard</SidebarMenuButton>
                                </Link>
                            </SidebarMenuItem>
                            {user.role === 'investor' && (
                                <>
                                    <SidebarMenuItem>
                                        <Link href="/dashboard/companies" passHref>
                                            <SidebarMenuButton isActive={isActive('/dashboard/companies')}><Building />Companies</SidebarMenuButton>
                                        </Link>
                                    </SidebarMenuItem>
                                    <SidebarMenuItem>
                                        <Link href="/dashboard/discover" passHref>
                                            <SidebarMenuButton isActive={isActive('/dashboard/discover')}><Telescope />Discover</SidebarMenuButton>
                                        </Link>
                                    </SidebarMenuItem>
                                     <SidebarMenuItem>
                                        <Link href="/dashboard/history" passHref>
                                            <SidebarMenuButton isActive={isActive('/dashboard/history')}><History />History</SidebarMenuButton>
                                        </Link>
                                    </SidebarMenuItem>
                                </>
                            )}
                             {user.role === 'startup' && (
                                <>
                                    <SidebarMenuItem>
                                        <Link href="/dashboard/my-teams" passHref>
                                            <SidebarMenuButton isActive={isActive('/dashboard/my-teams')}><Users />My Teams</SidebarMenuButton>
                                        </Link>
                                    </SidebarMenuItem>
                                </>
                            )}
                        </SidebarMenu>
                    </SidebarContent>
                </Sidebar>
                <SidebarInset>
                    <main className="flex-1">
                        {children}
                    </main>
                </SidebarInset>
            </div>
        </div>
    </SidebarProvider>
  );
}
