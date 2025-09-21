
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
    try {
        await signInWithEmailAndPassword(auth, email, password);
        router.push('/dashboard');
    } catch (error: any) {
        // If it's the admin user and the error is "user-not-found", create the user.
        if (email === 'admin@example.com' && error.code === 'auth/user-not-found') {
            try {
                await signUp(email, password, 'Admin');
                // The signUp function will redirect, so no need to do anything else here.
                // It will automatically log the user in.
            } catch (signUpError) {
                 toast({
                    variant: 'destructive',
                    title: 'Admin Creation Failed',
                    description: signUpError instanceof Error ? signUpError.message : 'Could not create admin user.',
                });
                throw signUpError;
            }
        } else {
             toast({
                variant: 'destructive',
                title: 'Sign-in failed',
                description: error.message || 'Invalid email or password.',
            });
            throw error;
        }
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

        // For admin user, pre-select the role.
        if (email === 'admin@example.com') {
            await setUserRole(userCredential.user.uid, 'investor');
            // Manually set the user state to include the role, as onAuthStateChanged might not have run yet.
            const appUser: AppUser = {
                uid: userCredential.user.uid,
                displayName: displayName,
                email: email,
                photoURL: `https://i.pravatar.cc/150?u=${email}`,
                role: 'investor',
            };
            setUser(appUser);
            router.push('/dashboard');
        } else {
            router.push('/welcome');
        }
        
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
