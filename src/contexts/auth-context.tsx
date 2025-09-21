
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
  signIn: (email: string, password: string) => Promise<void>; 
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

  const signIn = async (email: string, password: string) => {
    setLoading(true);

    // Special client-side only logic for demo logins
    if (email === 'admin@example.com') {
        const adminUser: AppUser = {
            uid: 'admin-user',
            displayName: 'Admin Investor',
            email: 'admin@example.com',
            photoURL: `https://i.pravatar.cc/150?u=admin@example.com`,
            role: 'investor',
        };
        setUser(adminUser);
        router.push('/dashboard');
        setLoading(false);
        return;
    }

    if (email === 'founder@example.com') {
        const founderUser: AppUser = {
            uid: 'founder-user',
            displayName: 'Demo Founder',
            email: 'founder@example.com',
            photoURL: `https://i.pravatar.cc/150?u=founder@example.com`,
            role: 'startup',
        };
        setUser(founderUser);
        router.push('/dashboard');
        setLoading(false);
        return;
    }
    
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        
        // On successful sign-in, the onAuthStateChanged listener will handle setting user state.
        // We still need to fetch the role and redirect.
        const userDocRef = doc(firestore, 'users', userCredential.user.uid);
        const userDoc = await getDoc(userDocRef);
        const role = userDoc.exists() ? userDoc.data().role : undefined;

        if (role) {
            router.push('/dashboard');
        } else {
            router.push('/welcome');
        }

    } catch (error: any) {
        // Check if the user does not exist for admin login
        if (email === 'admin@example.com' && error.code === 'auth/user-not-found') {
            try {
                const userCredential = await createUserWithEmailAndPassword(auth, email, password);
                await updateProfile(userCredential.user, { 
                    displayName: 'Admin Investor',
                    photoURL: `https://i.pravatar.cc/150?u=${email}`
                });
                await setUserRole(userCredential.user.uid, 'investor');
                // The onAuthStateChanged listener will now pick up the new user and their role
                router.push('/dashboard');
            } catch(signUpError) {
                 toast({
                    variant: 'destructive',
                    title: 'Admin setup failed',
                    description: signUpError instanceof Error ? signUpError.message : 'An unknown error occurred.',
                });
            }
        } else {
            toast({
                variant: 'destructive',
                title: 'Sign-in failed',
                description: error.message || 'Invalid email or password.',
            });
        }
        setLoading(false);
        throw error;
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

        // onAuthStateChanged will handle setting the user, then we redirect.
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
    
    // For the mock admin user, just update state locally
    if(user.uid === 'admin-user' || user.uid === 'founder-user') {
        setUser({ ...user, role });
        router.push('/dashboard');
        return;
    }

    await setUserRole(user.uid, role);
    const updatedUser = { ...user, role };
    setUser(updatedUser);
    router.push('/dashboard');
  };


  const signOut = async () => {
    // If it's a mock user, just clear the state locally
    if (user?.uid === 'admin-user' || user?.uid === 'founder-user') {
        setUser(null);
    } else {
        await firebaseSignOut(auth);
    }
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
