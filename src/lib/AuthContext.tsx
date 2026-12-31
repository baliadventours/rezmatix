import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged, signOut as firebaseSignOut, User } from 'firebase/auth';
import { doc, onSnapshot, getDocs, query, collection, where, setDoc, deleteDoc, serverTimestamp } from '@/src/lib/firebase';
import { auth, db } from './firebase';
import { tenantLogger } from './tenantLogger';
import { UserProfile } from '../types';
import { identifyPostHogUser, resetPostHogUser } from './posthog';
import { detectBackendMode, setAccessToken, v1Api } from '../api';

export interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  wishlist: string[];
  authMode: 'mysql' | 'firebase';
  loginWithEmail: (email: string, password: string) => Promise<UserProfile | null>;
  registerWithEmail: (email: string, password: string, displayName: string) => Promise<UserProfile | null>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  wishlist: [],
  authMode: 'firebase',
  loginWithEmail: async () => null,
  registerWithEmail: async () => null,
  logout: async () => {},
  refreshSession: async () => {},
});

export const useAuth = () => useContext(AuthContext);

function mapV1UserToState(rawUser: any): { user: User; profile: UserProfile; wishlist: string[] } {
  const uid = rawUser.id || rawUser.sub || rawUser.uid;
  const email = rawUser.email || '';
  const displayName = rawUser.displayName || email.split('@')[0] || 'User';
  const photoURL = rawUser.photoUrl || rawUser.photoURL || null;
  const wishlist: string[] = Array.isArray(rawUser.wishlistJson)
    ? rawUser.wishlistJson
    : Array.isArray(rawUser.wishlist)
      ? rawUser.wishlist
      : [];

  const compatUser = {
    uid,
    email,
    displayName,
    photoURL,
    emailVerified: Boolean(rawUser.emailVerified),
  } as unknown as User;

  const profile: UserProfile = {
    uid,
    email,
    displayName,
    photoURL: photoURL || undefined,
    role: rawUser.role || 'customer',
    tenantId: rawUser.tenantId || undefined,
    status: rawUser.status || 'active',
    permissions: rawUser.permissionsJson || rawUser.permissions || undefined,
    discountRate: rawUser.discountRate !== undefined && rawUser.discountRate !== null ? Number(rawUser.discountRate) : undefined,
    commissionRate: rawUser.commissionRate !== undefined && rawUser.commissionRate !== null ? Number(rawUser.commissionRate) : undefined,
    wishlist,
    createdAt: rawUser.createdAt || new Date().toISOString(),
  } as unknown as UserProfile;

  return { user: compatUser, profile, wishlist };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [authMode, setAuthMode] = useState<'mysql' | 'firebase'>('firebase');

  const applyV1User = useCallback((rawUser: any | null) => {
    if (!rawUser) {
      setUser(null);
      setProfile(null);
      setWishlist([]);
      tenantLogger.setContext({ userId: null });
      resetPostHogUser();
      return null;
    }
    const mapped = mapV1UserToState(rawUser);
    setUser(mapped.user);
    setProfile(mapped.profile);
    setWishlist(mapped.wishlist);
    tenantLogger.setContext({ userId: mapped.user.uid });
    identifyPostHogUser(mapped.user.uid, {
      email: mapped.user.email,
      name: mapped.profile.displayName || mapped.user.displayName,
      role: mapped.profile.role || 'customer',
    });
    return mapped.profile;
  }, []);

  const refreshSession = useCallback(async () => {
    const mode = await detectBackendMode();
    if (mode !== 'mysql') return;
    try {
      await v1Api.auth.refresh();
      const me = await v1Api.auth.me();
      applyV1User(me.user);
    } catch {
      setAccessToken(null);
      applyV1User(null);
    }
  }, [applyV1User]);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const data = await v1Api.auth.login({ email, password });
    return applyV1User(data.user);
  }, [applyV1User]);

  const registerWithEmail = useCallback(async (email: string, password: string, displayName: string) => {
    const data = await v1Api.auth.register({ email, password, displayName });
    return applyV1User(data.user);
  }, [applyV1User]);

  const logout = useCallback(async () => {
    const mode = await detectBackendMode();
    if (mode === 'mysql') {
      try {
        await v1Api.auth.logout();
      } catch {
        setAccessToken(null);
      }
      applyV1User(null);
      tenantLogger.logEvent('AUTH_SIGN_OUT', undefined, { category: 'auth_event' });
      return;
    }
    await firebaseSignOut(auth);
  }, [applyV1User]);

  useEffect(() => {
    let active = true;
    let unsubscribeFirebaseAuth: (() => void) | null = null;

    async function bootstrapAuth() {
      const mode = await detectBackendMode();
      if (!active) return;
      setAuthMode(mode);

      if (mode === 'mysql') {
        try {
          await v1Api.auth.refresh();
          const me = await v1Api.auth.me();
          if (active) {
            applyV1User(me.user);
            tenantLogger.logEvent(
              'AUTH_STATE_ACTIVE',
              { userId: me.user?.id, email: me.user?.email },
              { category: 'auth_event' }
            );
          }
        } catch {
          if (active) {
            setAccessToken(null);
            applyV1User(null);
          }
        } finally {
          if (active) setLoading(false);
        }
        return;
      }

      // Legacy Firebase preview fallback when DATABASE_URL is not configured
      unsubscribeFirebaseAuth = onAuthStateChanged(auth, (authUser) => {
        if (!active) return;
        setUser(authUser);
        tenantLogger.setContext({ userId: authUser?.uid || null });
        if (!authUser) {
          setProfile(null);
          setWishlist([]);
          setLoading(false);
          resetPostHogUser();
          tenantLogger.logEvent('AUTH_SIGN_OUT', undefined, { category: 'auth_event' });
        } else {
          tenantLogger.logEvent(
            'AUTH_STATE_ACTIVE',
            { userId: authUser.uid, email: authUser.email },
            { category: 'auth_event' }
          );
        }
      });
    }

    bootstrapAuth();

    return () => {
      active = false;
      if (unsubscribeFirebaseAuth) unsubscribeFirebaseAuth();
    };
  }, [applyV1User]);

  useEffect(() => {
    if (authMode !== 'firebase' || !user) return;

    const userRef = doc(db, 'users', user.uid);
    const userEmail = user.email ? user.email.trim().toLowerCase() : '';

    // Listen to user profile changes including wishlist (Firebase fallback mode only)
    const unsubscribeProfile = onSnapshot(userRef, async (docSnap) => {
      if (docSnap.exists()) {
        let data = docSnap.data() as UserProfile;

        if ((!data.role || data.role === 'customer') && userEmail) {
          try {
            const q = query(collection(db, 'users'), where('email', '==', user.email));
            const existingSnaps = await getDocs(q);
            const staffDoc = existingSnaps.docs.find(d => d.id !== user.uid && ['admin', 'staff', 'supplier', 'agent', 'superadmin'].includes(d.data()?.role));
            if (staffDoc) {
              const staffData = staffDoc.data();
              const merged = {
                ...staffData,
                uid: user.uid,
                email: user.email,
                displayName: data.displayName || staffData.displayName || user.displayName || 'Staff Member',
                updatedAt: serverTimestamp()
              };
              await setDoc(userRef, merged, { merge: true });
              data = { ...data, ...merged } as UserProfile;
              if (staffDoc.id.startsWith('usr_')) {
                try {
                  await deleteDoc(doc(db, 'users', staffDoc.id));
                } catch (_) {}
              }
            }
          } catch (mergeErr) {
            console.warn("[AuthContext] Staff profile merge check:", mergeErr);
          }
        }

        setProfile(data);
        setWishlist(data.wishlist || []);
        identifyPostHogUser(user.uid, {
          email: user.email,
          name: data.displayName || user.displayName,
          role: data.role || 'customer'
        });
      } else {
        if (userEmail) {
          try {
            const q = query(collection(db, 'users'), where('email', '==', user.email));
            const existingSnaps = await getDocs(q);
            const staffDoc = existingSnaps.docs.find(d => ['admin', 'staff', 'supplier', 'agent', 'superadmin'].includes(d.data()?.role));
            if (staffDoc) {
              const staffData = staffDoc.data();
              const initial = {
                ...staffData,
                uid: user.uid,
                email: user.email,
                displayName: staffData.displayName || user.displayName || user.email?.split('@')[0] || 'Staff Member',
                photoURL: user.photoURL || staffData.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.email || 'U')}&background=0D9488&color=fff`,
                role: staffData.role,
                status: staffData.status || 'active',
                createdAt: staffData.createdAt || serverTimestamp(),
                updatedAt: serverTimestamp()
              };
              await setDoc(userRef, initial);
              setProfile(initial as UserProfile);
              if (staffDoc.id.startsWith('usr_')) {
                try {
                  await deleteDoc(doc(db, 'users', staffDoc.id));
                } catch (_) {}
              }
            }
          } catch (initErr) {
            console.warn("[AuthContext] Staff profile init check:", initErr);
          }
        }
      }
      setLoading(false);
    }, (error) => {
      console.error("AuthContext profile error:", error);
      setLoading(false);
    });

    return unsubscribeProfile;
  }, [authMode, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        wishlist,
        authMode,
        loginWithEmail,
        registerWithEmail,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
