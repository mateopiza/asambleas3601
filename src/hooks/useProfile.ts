import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface UserProfile {
  user_id: string;
  email: string;
  nombre_completo: string | null;
  rol: 'super_admin' | 'admin' | 'viewer';
  copropiedad_id: string | null;
  copropiedad_nombre: string | null;
  onboarding_completado: boolean;
  activo: boolean;
}

export function useProfile() {
  const { session } = useAuth();
  const userId = session?.user?.id;

  const { data: profile, isLoading: loading, error } = useQuery<UserProfile | null>({
    queryKey: ['profile', userId],
    queryFn: async () => {
      if (!userId) return null;
      const { data, error } = await supabase.rpc('get_my_profile');
      if (error) throw error;
      return data as unknown as UserProfile;
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });

  return { profile: profile ?? null, loading, error };
}
