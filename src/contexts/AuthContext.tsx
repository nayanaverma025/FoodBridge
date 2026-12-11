import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
} from 'firebase/auth';
import { auth, googleProvider } from '../services/firebase';
import {
  createOrUpdateUserProfile,
  getUserProfile,
} from '../services/firestoreService';
import { DEMO_USERS } from '../data/sampleData';
import type { FoodCategory, UserProfile, UserRole } from '../types';

const ADMIN_EMAIL = 'naynaverma025@gmail.com';

export interface RoleOnboardingPayload {
  fullName: string;
  email: string;
  phone?: string;
  role: 'donor' | 'ngo' | 'volunteer';
  organisationName: string;
  address: string;
  city: string;
  lat?: number;
  lng?: number;
  preferredCategories: FoodCategory[];
  capacityKg: number;
  vehicleType?: string;
  bio?: string;
}

interface AuthContextType {
  authReady: boolean;
  isDemoMode: boolean;
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  needsRoleSetup: boolean;
  signInWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string, fullName: string) => Promise<void>;
  enterDemoMode: (role: 'donor' | 'ngo' | 'volunteer' | 'admin') => void;
  switchDemoRole: (role: 'donor' | 'ngo' | 'volunteer' | 'admin') => void;
  completeRoleOnboarding: (payload: RoleOnboardingPayload) => Promise<void>;
  saveProfileChanges: (updates: Partial<UserProfile>) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [needsRoleSetup, setNeedsRoleSetup] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const loadProfile = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setNeedsRoleSetup(false);
      return;
    }
    try {
      const existing = await getUserProfile(firebaseUser.uid);
      if (existing) {
        setProfile(existing);
        setNeedsRoleSetup(false);
      } else {
        setProfile(null);
        setNeedsRoleSetup(true);
      }
    } catch {
      setProfile(null);
      setNeedsRoleSetup(true);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        setIsDemoMode(false);
        await loadProfile(firebaseUser);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadProfile]);

  const signInWithGoogle = async () => {
    setIsDemoMode(false);
    const cred = await signInWithPopup(auth, googleProvider);
    await loadProfile(cred.user);
  };

  const loginWithEmail = async (email: string, password: string) => {
    setIsDemoMode(false);
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    await loadProfile(cred.user);
  };

  const registerWithEmail = async (email: string, password: string, fullName: string) => {
    setIsDemoMode(false);
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: fullName.trim() });
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Best effort verification email
    }
    setNeedsRoleSetup(true);
  };

  const enterDemoMode = (role: 'donor' | 'ngo' | 'volunteer' | 'admin') => {
    setIsDemoMode(true);
    setProfile({ ...DEMO_USERS[role] });
    setNeedsRoleSetup(false);
  };

  const switchDemoRole = (role: 'donor' | 'ngo' | 'volunteer' | 'admin') => {
    if (!isDemoMode) {
      setIsDemoMode(true);
    }
    setProfile({ ...DEMO_USERS[role] });
    setNeedsRoleSetup(false);
  };

  const completeRoleOnboarding = async (payload: RoleOnboardingPayload) => {
    if (isDemoMode || !auth.currentUser) {
      setProfile({
        userId: profile?.userId || `demo_${payload.role}`,
        fullName: payload.fullName,
        email: payload.email,
        phone: payload.phone,
        role: payload.role,
        organisationName: payload.organisationName,
        address: payload.address,
        city: payload.city,
        lat: payload.lat,
        lng: payload.lng,
        preferredCategories: payload.preferredCategories,
        capacityKg: payload.capacityKg,
        availabilityStatus: 'available',
        vehicleType: payload.vehicleType,
        bio: payload.bio,
      });
      setNeedsRoleSetup(false);
      return;
    }

    const saved = await createOrUpdateUserProfile(
      auth.currentUser.uid,
      {
        fullName: payload.fullName || auth.currentUser.displayName || 'FoodBridge User',
        email: payload.email || auth.currentUser.email || '',
        phone: payload.phone,
        role: payload.role,
        organisationName: payload.organisationName,
        address: payload.address,
        city: payload.city,
        lat: payload.lat,
        lng: payload.lng,
        preferredCategories: payload.preferredCategories,
        capacityKg: payload.capacityKg,
        availabilityStatus: 'available',
        vehicleType: payload.vehicleType,
        bio: payload.bio,
      },
      true
    );
    setProfile(saved);
    setNeedsRoleSetup(false);
  };

  const saveProfileChanges = async (updates: Partial<UserProfile>) => {
    if (isDemoMode || !auth.currentUser) {
      setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
      return;
    }
    if (!profile) return;
    const merged: Omit<UserProfile, 'userId' | 'createdAt' | 'updatedAt'> = {
      fullName: updates.fullName ?? profile.fullName,
      email: updates.email ?? profile.email,
      phone: updates.phone ?? profile.phone,
      role: (updates.role ?? profile.role) as UserRole,
      organisationName: updates.organisationName ?? profile.organisationName,
      address: updates.address ?? profile.address,
      city: updates.city ?? profile.city,
      lat: updates.lat ?? profile.lat,
      lng: updates.lng ?? profile.lng,
      preferredCategories: updates.preferredCategories ?? profile.preferredCategories,
      capacityKg: updates.capacityKg ?? profile.capacityKg,
      availabilityStatus: updates.availabilityStatus ?? profile.availabilityStatus,
      vehicleType: updates.vehicleType ?? profile.vehicleType,
      bio: updates.bio ?? profile.bio,
    };
    const saved = await createOrUpdateUserProfile(auth.currentUser.uid, merged, false);
    setProfile(saved);
  };

  const logout = async () => {
    if (auth.currentUser) {
      await signOut(auth);
    }
    setIsDemoMode(false);
    setProfile(null);
    setNeedsRoleSetup(false);
  };

  const isAdmin =
    Boolean(user?.emailVerified && user?.email === ADMIN_EMAIL) ||
    profile?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        authReady,
        isDemoMode,
        user,
        profile,
        isAdmin,
        needsRoleSetup,
        signInWithGoogle,
        loginWithEmail,
        registerWithEmail,
        enterDemoMode,
        switchDemoRole,
        completeRoleOnboarding,
        saveProfileChanges,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
