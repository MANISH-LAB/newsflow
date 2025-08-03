
'use client';

import { 
  useState, 
  useEffect, 
  createContext, 
  useContext,
  ReactNode
} from 'react';
import { useRouter } from 'next/navigation';
import { 
  onAuthStateChanged, 
  signInWithPopup,
  signOut as firebaseSignOut,
  User,
  GoogleAuthProvider
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { auth, googleProvider, db } from '@/lib/firebase';
import { doc, getDoc, setDoc, onSnapshot, FirestoreError } from 'firebase/firestore';
import type { Subscription } from '@/app/(main)/dashboard/page';
import { toast } from './use-toast';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  plan: 'free' | 'pro';
  subscriptions: Subscription[];
  currency: string;
}

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  signInForGmailScan: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const showFirestoreErrorToast = () => {
    toast({
        variant: 'destructive',
        title: 'Database Permission Error',
        description: (
            <div>
                <p>The app could not read or write user data. This is likely due to restrictive Firestore security rules.</p>
                <p className="mt-2">Please go to your Firebase project's Firestore rules and ensure they allow access for authenticated users.</p>
                <p className="mt-1 text-xs">URL: console.firebase.google.com/project/YOUR_PROJECT_ID/firestore/rules</p>
            </div>
        ),
        duration: 20000, 
    });
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (userAuth) => {
      setLoading(true);
      if (userAuth) {
        const userDocRef = doc(db, 'users', userAuth.uid);
        const unsubscribeSnapshot = onSnapshot(userDocRef, async (docSnap) => {
          if (docSnap.exists()) {
            setUserProfile(docSnap.data() as UserProfile);
          } else {
            const newUserProfile: UserProfile = {
              uid: userAuth.uid,
              email: userAuth.email || '',
              displayName: userAuth.displayName || 'New User',
              photoURL: userAuth.photoURL || '',
              plan: 'free',
              subscriptions: [],
              currency: 'USD',
            };
            try {
              await setDoc(userDocRef, newUserProfile);
              setUserProfile(newUserProfile);
            } catch (error) {
               console.error("Failed to create user profile:", error);
               if (error instanceof FirestoreError && error.code === 'permission-denied') {
                    showFirestoreErrorToast();
               }
            }
          }
          setUser(userAuth);
          setLoading(false);
        }, (error) => {
            console.error("Firestore snapshot error:", error);
            if (error.code === 'permission-denied') {
                showFirestoreErrorToast();
            }
            firebaseSignOut(auth);
            setLoading(false);
        });
        
        return () => unsubscribeSnapshot();
      } else {
         setUser(null);
         setUserProfile(null);
         setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      // The onAuthStateChanged listener will handle the user state update
    } catch (error) {
      // Re-throw the error to be handled by the calling component
      throw error;
    }
  };

  const signInForGmailScan = async (): Promise<string | null> => {
    const gmailProvider = new GoogleAuthProvider();
    gmailProvider.addScope('https://www.googleapis.com/auth/gmail.readonly');
    try {
        const result = await signInWithPopup(auth, gmailProvider);
        const credential = GoogleAuthProvider.credentialFromResult(result);
        return credential?.accessToken || null;
    } catch (error) {
        console.error("Error during sign-in for Gmail scan:", error);
        if (error instanceof FirebaseError && error.code !== 'auth/popup-closed-by-user') {
            toast({
                variant: "destructive",
                title: "Permission Denied",
                description: "Could not get permission to scan your emails. Please try again."
            });
        }
        return null;
    }
  }

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      router.push('/login');
    } catch (error) {
      console.error('Error signing out:', error);
      toast({ variant: 'destructive', title: 'Logout Failed', description: 'Could not sign out properly. Please try again.' });
    }
  };

  return (
    <AuthContext.Provider value={{ user, userProfile, loading, signInWithGoogle, signOut, signInForGmailScan }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
