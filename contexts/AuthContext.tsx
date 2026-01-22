'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';

interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  organization_id: string;
  role: string;
  is_active: boolean;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  signOut: async () => {},
});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const loadUserProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id,email,full_name,organization_id,role,is_active')
        .eq('id', userId)
        .single();

      if (error) {
        // If profile doesn't exist, user might need to complete registration
        if (error.code === 'PGRST116') {
          console.warn('User profile not found - user may need to complete registration');
          setProfile(null);
          return;
        }
        console.error('Failed to load user profile', error);
        setProfile(null);
        return;
      }

      if (!data) {
        setProfile(null);
        return;
      }

      // Validate required fields
      if (!data.organization_id) {
        console.error('User profile missing organization_id');
        setProfile(null);
        return;
      }

      setProfile(data as UserProfile);
    } catch (err) {
      console.error('Unexpected error loading user profile', err);
      setProfile(null);
    }
  };

  useEffect(() => {
    const loadSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const nextUser = session?.user ?? null;
      setUser(nextUser);

      if (nextUser) {
        await loadUserProfile(nextUser.id);
      } else {
        setProfile(null);
      }

      setLoading(false);
    };

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);

      // Handle different auth events
      if (event === 'TOKEN_REFRESHED') {
        // Token was refreshed - user is still the same, no need to reload profile
        // Just update the user state (session is already updated)
        return;
      }

      if (nextUser) {
        // Only reload profile on sign in or user change, not on token refresh
        loadUserProfile(nextUser.id);
      } else {
        // User signed out
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    router.push('/login');
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
