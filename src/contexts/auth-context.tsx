'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, User as FirebaseUser, signOut as firebaseSignOut } from 'firebase/auth';
import { firebaseApp, firestore } from '@/lib/firebase/client-app';
import { useToast } from '@/hooks/use-toast';
import { doc, onSnapshot, setDoc, getDoc } from 'firebase/firestore';
import { usePathname, useRouter } from 'next/navigation';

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
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const userDocRef = doc(firestore, 'users', firebaseUser.uid);
        
        const unsubFromDoc = onSnapshot(userDocRef, (docSnap) => {
            if (docSnap.exists()) {
                const userData = docSnap.data();
                const appUser: AppUser = { ...firebaseUser, role: userData.role };
                setUser(appUser);

                if (userData.role) {
                    if (pathname === '/welcome' || pathname === '/') {
                        router.push('/dashboard');
                    }
                } else {
                    if (pathname !== '/welcome') {
                        router.push('/welcome');
                    }
                }
            } else {
                // This case handles brand-new users that don't have a doc yet.
                // We set a temporary user object without a role and redirect.
                const newUser: AppUser = { ...firebaseUser, role: undefined };
                setUser(newUser);
                router.push('/welcome');
            }
            setLoading(false);
        }, (error) => {
            console.error("Error in user doc snapshot:", error);
            setUser(null);
            setLoading(false);
        });

        return () => unsubFromDoc();

      } else {
        setUser(null);
        setLoading(false);
        if (pathname.startsWith('/dashboard') || pathname.startsWith('/welcome')) {
            router.push('/');
        }
      }
    });

    return () => unsubscribe();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signInWithGoogle = async () => {
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, provider);
      const firebaseUser = result.user;
      const userDocRef = doc(firestore, 'users', firebaseUser.uid);
      const docSnap = await getDoc(userDocRef);

      if (!docSnap.exists()) {
        await setDoc(userDocRef, {
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
            createdAt: new Date(),
            role: null
        });
      }
      toast({ title: 'Signed in successfully!' });
      // The onAuthStateChanged listener will handle routing from here.
    } catch (error) {
      console.error("Error signing in with Google: ", error);
      toast({ variant: 'destructive', title: 'Sign in failed', description: 'Could not sign in with Google. Please try again.' });
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      // The onAuthStateChanged listener will handle setting user to null and routing.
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
