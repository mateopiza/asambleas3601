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
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      if (session?.user) {
        const roleData = await fetchUserRole(session.user.id);
        if (roleData) {
          setAuthUser({ user: session.user, role: roleData.role, copropiedadId: roleData.copropiedadId });
        } else {
          setAuthUser(null);
        }
      } else {
        setAuthUser(null);
      }
      setLoading(false);
    });

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        const roleData = await fetchUserRole(session.user.id);
        if (roleData) {
          setAuthUser({ user: session.user, role: roleData.role, copropiedadId: roleData.copropiedadId });
        }
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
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
