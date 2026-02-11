import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { AppRole } from '@/types/database';

interface AuthUser {
  user: User;
  role: AppRole;
  copropiedadId: string | null;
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

  const fetchUserRole = async (userId: string): Promise<{ role: AppRole; copropiedadId: string | null } | null> => {
    const { data, error } = await supabase
      .from('user_roles')
      .select('role, copropiedad_id')
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data) return null;
    return { role: data.role as AppRole, copropiedadId: data.copropiedad_id };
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
            fetchUserRole(session.user.id).then(roleData => {
              if (!isMounted) return;
              if (roleData) {
                setAuthUser({ user: session.user, role: roleData.role, copropiedadId: roleData.copropiedadId });
              } else {
                setAuthUser(null);
              }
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
          const roleData = await fetchUserRole(session.user.id);
          if (isMounted && roleData) {
            setAuthUser({ user: session.user, role: roleData.role, copropiedadId: roleData.copropiedadId });
          }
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
