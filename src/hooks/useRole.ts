import { useProfile } from './useProfile';

export function useRole() {
  const { profile, loading, error } = useProfile();

  return {
    rol: profile?.rol ?? null,
    isSuperAdmin: profile?.rol === 'super_admin',
    isAdmin: profile?.rol === 'admin',
    copropiedad_id: profile?.copropiedad_id ?? null,
    onboarding_completado: profile?.onboarding_completado ?? false,
    nombre_completo: profile?.nombre_completo ?? null,
    loading,
    error,
  };
}
