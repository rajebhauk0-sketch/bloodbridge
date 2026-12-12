import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { X, ShieldCheck, ArrowRight, Loader2 } from 'lucide-react';
import { auth, googleAuthProvider, isFirebaseConfigured } from '../lib/firebase';
import { syncUserProfile } from '../lib/firestoreService';
import { UserProfile } from '../types/bloodbridge';

interface AuthContextValue {
  user: User | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  isAuthModalOpen: boolean;
  authModalMode: 'signin' | 'signup';
  openAuthModal: (mode?: 'signin' | 'signup') => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthReady(true);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const synced = await syncUserProfile(firebaseUser);
          setUserProfile(synced.profile);
          setIsAdmin(synced.isAdmin);
        } catch (err) {
          console.error('Failed to sync user profile:', err);
          setUserProfile(null);
          setIsAdmin(false);
        }
      } else {
        setUserProfile(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const openAuthModal = (mode: 'signin' | 'signup' = 'signin') => {
    setAuthError(null);
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setAuthError(null);
  };

  const signInWithGoogle = async (): Promise<User | null> => {
    if (!isFirebaseConfigured) {
      setAuthError(
        'Firebase client configuration is missing in this deployment. Add VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_STORAGE_BUCKET, VITE_FIREBASE_APP_ID, and VITE_FIREBASE_DATABASE_ID in your hosting environment variables and redeploy.'
      );
      return null;
    }

    setAuthLoading(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const synced = await syncUserProfile(cred.user);
      setUser(cred.user);
      setUserProfile(synced.profile);
      setIsAdmin(synced.isAdmin);
      setIsAuthModalOpen(false);
      return cred.user;
    } catch (error: unknown) {
      const msg =
        error instanceof Error ? error.message : 'Unable to complete authentication.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in window was closed before completion.');
      } else if (msg.includes('auth/api-key-not-valid')) {
        setAuthError(
          'The Firebase API key configured for this build is missing or invalid. Verify VITE_FIREBASE_API_KEY (without extra quotes) in your deployment environment variables and check Google Cloud Console API key restrictions.'
        );
      } else {
        setAuthError(msg);
      }
      return null;
    } finally {
      setAuthLoading(false);
    }
  };

  const signOutUser = async () => {
    setAuthLoading(true);
    try {
      await signOut(auth);
      setUser(null);
      setUserProfile(null);
      setIsAdmin(false);
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        isAdmin,
        authReady,
        authLoading,
        authError,
        isAuthModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}

      {isAuthModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <div className="relative w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xl">
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close sign-in dialog"
              className="absolute top-4 right-4 p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl mb-6 w-fit">
              <button
                type="button"
                onClick={() => setAuthModalMode('signin')}
                className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  authModalMode === 'signin'
                    ? 'bg-white text-[#111827] shadow-sm'
                    : 'text-slate-600 hover:text-[#111827]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setAuthModalMode('signup')}
                className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  authModalMode === 'signup'
                    ? 'bg-white text-[#111827] shadow-sm'
                    : 'text-slate-600 hover:text-[#111827]'
                }`}
              >
                Create Account
              </button>
            </div>

            <h2 id="auth-modal-title" className="font-display text-2xl font-bold text-[#111827] tracking-tight">
              {authModalMode === 'signin'
                ? 'Welcome back to Sahyadri BloodLink'
                : 'Join the Sahyadri BloodLink network'}
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {authModalMode === 'signin'
                ? 'Sign in with your verified Google account to manage donor availability, approve contact requests, or coordinate urgent hospital needs.'
                : 'Create your Sahyadri BloodLink account in one step using Google verification. Your personal phone number is never shared publicly without your consent.'}
            </p>

            {authError && (
              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={authLoading}
              className="mt-6 w-full inline-flex items-center justify-center gap-3 px-5 py-3 rounded-xl bg-[#111827] text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors"
            >
              {authLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Connecting account...
                </>
              ) : (
                <>
                  <span className="w-5 h-5 rounded-full bg-white text-[#111827] font-bold text-xs flex items-center justify-center">
                    G
                  </span>
                  {authModalMode === 'signin' ? 'Continue with Google' : 'Sign Up with Google'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="mt-6 pt-5 border-t border-slate-100 flex items-start gap-3 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-[#E63946] shrink-0 mt-0.5" />
              <span>
                Email verification is enforced automatically to protect donor privacy and prevent spam requests.
              </span>
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
