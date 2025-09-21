'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, User as FirebaseUser, signOut as firebaseSignOut } from 'firebase/auth';
import { firebaseApp, firestore } from '@/lib/firebase/client-app';
import { useToast } from '@/hooks/use-toast';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';

export interface AppUser extends FirebaseUser {
    role?: 'investor' | 'startup';
}

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const auth = getAuth(firebaseApp);
const provider = new GoogleAuthProvider();

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const userDocRef = doc(firestore, 'users', firebaseUser.uid);
        
        // Listen for changes to the user document
        const unsubFromDoc = onSnapshot(userDocRef, async (docSnap) => {
            if (docSnap.exists()) {
                const userData = docSnap.data();
                const appUser: AppUser = {
                    ...firebaseUser,
                    role: userData.role
                };
                setUser(appUser);

                // If user has a role, but they are on the welcome page, redirect them
                if(userData.role && window.location.pathname === '/welcome') {
                    router.push('/dashboard');
                }
                // If user has no role, redirect to role selection
                else if (!userData.role) {
                    router.push('/welcome');
                }

            } else {
                // This is a new user, create their document
                await setDoc(userDocRef, {
                    email: firebaseUser.email,
                    displayName: firebaseUser.displayName,
                    photoURL: firebaseUser.photoURL,
                    createdAt: new Date(),
                    role: null
                });
                const newUser: AppUser = { ...firebaseUser, role: undefined };
                setUser(newUser);
                router.push('/welcome'); // Redirect to select a role
            }
            setLoading(false);
        });

        // Detach the listener when the user logs out
        return () => unsubFromDoc();

      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, provider);
      toast({ title: 'Signed in successfully!' });
    } catch (error) {
      console.error("Error signing in with Google: ", error);
      toast({ variant: 'destructive', title: 'Sign in failed', description: 'Could not sign in with Google. Please try again.' });
    }
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      setUser(null);
      toast({ title: 'Signed out successfully.' });
      router.push('/');
    } catch (error) {
      console.error("Error signing out: ", error);
      toast({ variant: 'destructive', title: 'Sign out failed' });
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signInWithGoogle, signOut }}>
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
