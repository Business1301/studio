'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useToast } from '@/hooks/use-toast';
import { usePathname, useRouter } from 'next/navigation';
import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { firestore } from '@/lib/firebase/client-app';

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
        const userDocRef = doc(firestore, 'users', parsedUser.uid);
        const unsub = onSnapshot(userDocRef, (docSnap) => {
            if(docSnap.exists()){
                const dbUser = docSnap.data();
                const updatedUser = {...parsedUser, role: dbUser.role};
                setUser(updatedUser);
                localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
                
                if (dbUser.role) {
                    if (pathname === '/welcome' || pathname === '/') router.push('/dashboard');
                } else {
                    if (pathname !== '/welcome') router.push('/welcome');
                }
            }
            setLoading(false);
        });
        return () => unsub();
      } else {
        setLoading(false);
      }
    } catch (e) {
      console.error('Failed to parse user from localStorage', e);
      setLoading(false);
    }
  }, [pathname, router]);

  const signIn = async () => {
    setLoading(true);
    try {
        const userDocRef = doc(firestore, 'users', MOCK_USER.uid);
        let docSnap = await getDoc(userDocRef);

        if (!docSnap.exists()) {
            await setDoc(userDocRef, {
                email: MOCK_USER.email,
                displayName: MOCK_USER.displayName,
                photoURL: MOCK_USER.photoURL,
                createdAt: new Date(),
                role: null
            });
            docSnap = await getDoc(userDocRef);
        }

        const dbUser = docSnap.data();
        const finalUser: AppUser = { ...MOCK_USER, role: dbUser?.role };

        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(finalUser));
        setUser(finalUser);
        
        toast({ title: 'Signed in successfully!' });

        if (finalUser.role) {
            router.push('/dashboard');
        } else {
            router.push('/welcome');
        }
    } catch (error) {
      console.error("Error in mock sign-in: ", error);
      toast({ variant: 'destructive', title: 'Sign in failed', description: 'Could not sign in. Please try again.' });
    } finally {
        setLoading(false);
    }
  };

  const signOut = async () => {
    localStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
    toast({ title: 'Signed out successfully.' });
    router.push('/'); 
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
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
