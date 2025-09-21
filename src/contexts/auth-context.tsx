'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useToast } from '@/hooks/use-toast';
import { usePathname, useRouter } from 'next/navigation';
import { doc } from 'firebase/firestore';
import { firestore } from '@/lib/firebase/client-app';
import { setUserRole } from '@/app/actions';

// This is a mock user interface. In a real app, this would be more detailed.
export interface AppUser {
    uid: string;
    displayName: string | null;
    email: string | null;
    photoURL: string | null;
    role?: 'investor' | 'startup';
}

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  selectRole: (role: 'investor' | 'startup') => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// A simple mock user for demonstration purposes
const MOCK_USER_ID = "mock-user-123";
const MOCK_USER: AppUser = {
    uid: MOCK_USER_ID,
    displayName: 'Demo User',
    email: 'demo.user@example.com',
    photoURL: 'https://i.pravatar.cc/150?u=demo-user',
};

const USER_STORAGE_KEY = 'analystai_user';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem(USER_STORAGE_KEY);
      if (storedUser) {
        const parsedUser: AppUser = JSON.parse(storedUser);
        setUser(parsedUser);

        // Handle redirection based on role
        if (parsedUser.role) {
          if (pathname === '/welcome' || pathname === '/') {
            router.push('/dashboard');
          }
        } else {
          if (pathname !== '/welcome') {
            router.push('/welcome');
          }
        }
      }
    } catch (e) {
      console.error('Failed to parse user from localStorage', e);
      localStorage.removeItem(USER_STORAGE_KEY);
    } finally {
      setLoading(false);
    }
  }, [pathname, router]);

  const signIn = async () => {
    setLoading(true);
    // This is now a simplified, instant mock sign-in.
    // It simulates a login without any slow database calls.
    const finalUser: AppUser = { ...MOCK_USER, role: undefined }; // Start without a role
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(finalUser));
    setUser(finalUser);
    router.push('/welcome');
    setLoading(false);
  };
  
  const selectRole = async (role: 'investor' | 'startup') => {
    if (!user) return;

    // We still call this to persist the role in the real database for later
    await setUserRole(user.uid, role);

    const updatedUser = { ...user, role };
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
    setUser(updatedUser);
    router.push('/dashboard');
  };


  const signOut = async () => {
    localStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
    toast({ title: 'Signed out successfully.' });
    router.push('/'); 
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, selectRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
