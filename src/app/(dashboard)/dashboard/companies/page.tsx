
'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { getInvestorCompanies, Company, addCompany } from '@/app/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft, Building, PlusCircle, ChevronRight, Briefcase } from 'lucide-react';
import Link from 'next/link';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

export default function CompaniesPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanyTagline, setNewCompanyTagline] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    // Redirect if not an investor
    if (!authLoading && user && user.role !== 'investor') {
      router.push('/dashboard');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user && user.role === 'investor') {
      const fetchCompanies = async () => {
        setLoading(true);
        const response = await getInvestorCompanies(user.uid);
        if (response.success) {
          setCompanies(response.data);
        } else {
          setError(response.error);
        }
        setLoading(false);
      };
      fetchCompanies();
    }
  }, [user]);
  
  const handleAddCompany = async () => {
    if (!user) return;
    if (!newCompanyName || !newCompanyTagline) {
        toast({ variant: 'destructive', title: 'Missing Information', description: 'Please fill out all fields.' });
        return;
    }
    
    setIsAdding(true);
    const response = await addCompany(user.uid, newCompanyName, newCompanyTagline);
    setIsAdding(false);

    if (response.success) {
        // In a real app, we would refetch the list. Here, we'll just add it to the state.
        setCompanies(prev => [...prev, response.newCompany]);
        toast({ title: 'Company Added', description: `${response.newCompany.name} has been added to your portfolio.` });
        setIsAddDialogOpen(false);
        setNewCompanyName('');
        setNewCompanyTagline('');
    } else {
        toast({ variant: 'destructive', title: 'Error', description: response.error });
    }
  };

  if (authLoading || !user || user.role !== 'investor') {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link href="/dashboard" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-2">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Link>
          <h1 className="text-3xl font-bold font-headline">My Companies</h1>
          <p className="text-muted-foreground">Manage your portfolio of invested companies.</p>
        </div>
        <Button onClick={() => setIsAddDialogOpen(true)}>
          <PlusCircle className="mr-2" />
          Add Company
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Portfolio</CardTitle>
          <CardDescription>
            {loading ? 'Loading your portfolio...' : `You have ${companies.length} companies in your portfolio.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center h-40">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : error ? (
            <div className="text-destructive">{error}</div>
          ) : companies.length === 0 ? (
            <div className="text-center py-10">
              <Briefcase className="w-12 h-12 mx-auto text-muted-foreground" />
              <p className="mt-4 text-muted-foreground">Your portfolio is empty.</p>
              <Button onClick={() => setIsAddDialogOpen(true)} className="mt-4">Add Your First Company</Button>
            </div>
          ) : (
             <ul className="space-y-4">
              {companies.map((company) => (
                <li key={company.id}>
                    <Link href={`/dashboard/companies/${company.id}`} className="block border p-4 rounded-lg flex items-center justify-between hover:bg-muted/50 transition-colors">
                        <div className="flex items-center gap-4">
                            <Building className="w-6 h-6 text-primary" />
                            <div>
                                <p className="font-semibold font-headline text-lg">{company.name}</p>
                                <p className="text-sm text-muted-foreground">{company.tagline}</p>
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
      
      {/* Add Company Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Add New Company</DialogTitle>
                <DialogDescription>Enter the details for the new company in your portfolio.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="company-name" className="text-right">Name</Label>
                    <Input id="company-name" value={newCompanyName} onChange={e => setNewCompanyName(e.target.value)} className="col-span-3" placeholder="e.g., QuantumLeap AI" />
                </div>
                 <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="company-tagline" className="text-right">Tagline</Label>
                    <Input id="company-tagline" value={newCompanyTagline} onChange={e => setNewCompanyTagline(e.target.value)} className="col-span-3" placeholder="e.g., Next-gen AI for enterprise." />
                </div>
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
                <Button onClick={handleAddCompany} disabled={isAdding}>
                    {isAdding && <Loader2 className="mr-2 animate-spin" />}
                    Add Company
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
