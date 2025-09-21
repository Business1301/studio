
'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { setUserRole } from '@/app/actions';
import { auth } from '@/lib/firebase/client-app';
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut as firebaseSignOut, updateProfile, User } from 'firebase/auth';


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
  signIn: () => Promise<void>; // This will now be for demo user
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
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

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem(USER_STORAGE_KEY);
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (e) {
      console.error('Failed to parse user from localStorage', e);
      localStorage.removeItem(USER_STORAGE_KEY);
    } finally {
      setLoading(false);
    }
  }, []);

  const signIn = async () => {
    // This is a simplified, instant mock sign-in for the demo user.
    const finalUser: AppUser = { ...MOCK_USER, role: 'investor' }; // Default demo user to investor
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(finalUser));
    setUser(finalUser);
    router.push('/dashboard');
  };

  const signUp = async (email: string, password: string, displayName: string) => {
      // In a real app, you'd use Firebase Auth. For now, we'll simulate.
      console.log("Simulating sign up for:", {email, displayName});
      const newUser: AppUser = {
          uid: `user_${Date.now()}`,
          email,
          displayName,
          photoURL: `https://i.pravatar.cc/150?u=${email}`,
          role: undefined,
      };
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(newUser));
      setUser(newUser);
      router.push('/welcome');
  };
  
  const selectRole = async (role: 'investor' | 'startup') => {
    if (!user) return;
    
    // This is now instant. We are not waiting for a slow database call.
    const updatedUser = { ...user, role };
    await setUserRole(user.uid, role); // Still update the backend, but don't wait for it on the client.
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
    <AuthContext.Provider value={{ user, loading, signIn, signOut, selectRole, signUp }}>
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
