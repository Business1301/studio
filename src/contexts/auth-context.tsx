
'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { setUserRole } from '@/app/actions';
import { auth, firestore } from '@/lib/firebase/client-app';
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut as firebaseSignOut, updateProfile, User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';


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
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
  selectRole: (role: 'investor' | 'startup') => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);


export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const router = useRouter();

   useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDocRef = doc(firestore, 'users', firebaseUser.uid);
        const userDoc = await getDoc(userDocRef);
        
        let role: 'investor' | 'startup' | undefined = undefined;

        if (userDoc.exists()) {
            role = userDoc.data().role;
        }

        const appUser: AppUser = {
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName,
            email: firebaseUser.email,
            photoURL: firebaseUser.photoURL,
            role: role,
        };
        setUser(appUser);

      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async () => {
    // For simplicity, we'll use a demo user login.
    setLoading(true);
    try {
        // Create the user if they don't exist
        try {
            await createUserWithEmailAndPassword(auth, 'demo@example.com', 'password');
        } catch (e: any) {
            // Ignore if user already exists
            if (e.code !== 'auth/email-already-in-use') {
                throw e;
            }
        }
        await signInWithEmailAndPassword(auth, 'demo@example.com', 'password');
        // Let onAuthStateChanged handle the rest
        router.push('/dashboard');
    } catch (error) {
        toast({
            variant: 'destructive',
            title: 'Sign-in failed',
            description: error instanceof Error ? error.message : 'An unknown error occurred.',
        });
    } finally {
        setLoading(false);
    }
  };

  const signUp = async (email: string, password: string, displayName: string) => {
      setLoading(true);
      try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { 
            displayName,
            photoURL: `https://i.pravatar.cc/150?u=${email}`
        });

        // Create a user doc to store role later
        await setDoc(doc(firestore, 'users', userCredential.user.uid), {
            email: userCredential.user.email,
            displayName: displayName,
        });

        // onAuthStateChanged will handle setting the user and redirecting
        router.push('/welcome');
        
      } catch(error) {
         toast({
            variant: 'destructive',
            title: 'Sign-up failed',
            description: error instanceof Error ? error.message : 'An unknown error occurred.',
        });
        throw error;
      } finally {
          setLoading(false);
      }
  };
  
  const selectRole = async (role: 'investor' | 'startup') => {
    if (!user) return;
    
    await setUserRole(user.uid, role);
    const updatedUser = { ...user, role };
    setUser(updatedUser);
    router.push('/dashboard');
  };


  const signOut = async () => {
    await firebaseSignOut(auth);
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
