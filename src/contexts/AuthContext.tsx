import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { AppRole } from '@/types/database';

interface AuthUser {
  user: User;
  role: AppRole;
  copropiedadId: string | null;
  nombre_completo: string | null;
  onboarding_completado: boolean;
}

interface AuthContextType {
  session: Session | null;
  authUser: AuthUser | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  authUser: null,
  loading: true,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserProfile = async (user: User): Promise<AuthUser | null> => {
    try {
      const { data, error } = await supabase.rpc('get_my_profile');
      if (error) {
        console.error('[AuthContext] get_my_profile RPC error:', error.message);
        return null;
      }
      if (!data) {
        console.warn('[AuthContext] get_my_profile returned null — no user_profiles row for user:', user.id);
        return null;
      }
      const profile = data as any;
      return {
        user,
        role: profile.rol as AppRole,
        copropiedadId: profile.copropiedad_id,
        nombre_completo: profile.nombre_completo,
        onboarding_completado: profile.onboarding_completado ?? false,
      };
    } catch (e: any) {
      console.error('[AuthContext] fetchUserProfile exception:', e.message);
      return null;
    }
  };

  useEffect(() => {
    let isMounted = true;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!isMounted) return;
        setSession(session);
        if (session?.user) {
          setTimeout(() => {
            if (!isMounted) return;
            fetchUserProfile(session.user).then(authData => {
              if (!isMounted) return;
              setAuthUser(authData);
            });
          }, 0);
        } else {
          setAuthUser(null);
        }
      }
    );

    const initializeAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!isMounted) return;
        setSession(session);
        if (session?.user) {
          const authData = await fetchUserProfile(session.user);
          if (isMounted) setAuthUser(authData);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    initializeAuth();

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setAuthUser(null);
    setSession(null);
  };

  return (
    <AuthContext.Provider value={{ session, authUser, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
