import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { UserProfile } from '../types';

interface AuthContextType {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;
  login: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string, displayName: string, phone: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | null = null;
    let isMounted = true;

    // Timeout to prevent infinite loading
    const loadingTimeout = setTimeout(() => {
      if (isMounted && loading) {
        console.warn('Auth loading timeout reached.');
        setLoading(false);
      }
    }, 8000);

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!isMounted) return;
      
      setUser(firebaseUser);
      
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      if (firebaseUser) {
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        
        try {
          unsubscribeProfile = onSnapshot(userDocRef, (docSnap) => {
            if (!isMounted) return;

            if (docSnap.exists()) {
              const data = docSnap.data() as UserProfile;
              setProfile(prev => {
                // Deep comparison to prevent unnecessary state updates
                if (prev && JSON.stringify(prev) === JSON.stringify(data)) {
                  return prev;
                }
                return data;
              });
            } else {
              const newProfile: UserProfile = {
                uid: firebaseUser.uid,
                email: firebaseUser.email || '',
                displayName: firebaseUser.displayName || '',
                role: firebaseUser.email === 'jeffersonbit2019@gmail.com' ? 'admin' : 'user'
              };
              setDoc(userDocRef, newProfile).catch(err => console.error('Error creating profile:', err));
              setProfile(newProfile);
            }
            setLoading(false);
          }, (err) => {
            if (!isMounted) return;
            console.error('Profile snapshot error:', err);
            setLoading(false);
            if (err.message.includes('permission') || err.message.includes('insufficient')) {
              setProfile(null);
            }
          });
        } catch (err) {
          if (isMounted) {
            console.error('Error setting up profile listener:', err);
            setLoading(false);
          }
        }
      } else {
        setProfile(null);
        setLoading(false);
      }
    }, (err) => {
      if (isMounted) {
        console.error('Auth state change error:', err);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      clearTimeout(loadingTimeout);
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  const login = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const loginWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const registerWithEmail = async (email: string, password: string, displayName: string, phone: string) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;
    
    await updateProfile(firebaseUser, { displayName });
    
    const newProfile: UserProfile = {
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      displayName: displayName,
      phone: phone,
      role: firebaseUser.email === 'jeffersonbit2019@gmail.com' ? 'admin' : 'user'
    };
    
    await setDoc(doc(db, 'users', firebaseUser.uid), newProfile);
    setProfile(newProfile);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const contextValue = React.useMemo(() => ({ 
    user, 
    profile, 
    isAdmin: profile?.role === 'admin' || user?.email === 'jeffersonbit2019@gmail.com', 
    loading, 
    login, 
    loginWithEmail,
    registerWithEmail,
    logout 
  }), [user, profile, loading]);

  if (error) {
    // If it's a permission error, we should probably just redirect to login
    if (error.toLowerCase().includes('permissão') || error.toLowerCase().includes('permission')) {
      setTimeout(() => {
        window.location.href = '/';
      }, 1000);
      
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#1A56DB] p-4">
          <div className="text-white text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p className="text-lg font-medium">Redirecionando...</p>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-10 rounded-[2.5rem] shadow-2xl max-w-md w-full text-center border border-slate-100">
          <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-3">Erro de Autenticação</h2>
          <p className="text-slate-600 mb-8 leading-relaxed">{error}</p>
          <div className="flex flex-col gap-3">
            <button 
              onClick={() => {
                setError(null);
                window.location.reload();
              }}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-4 rounded-2xl font-bold transition-all active:scale-95 shadow-lg shadow-blue-200"
            >
              Tentar Novamente
            </button>
            <button 
              onClick={() => window.location.href = '/'}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 px-6 py-4 rounded-2xl font-bold transition-all active:scale-95"
            >
              Voltar ao Início
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={contextValue}>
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
