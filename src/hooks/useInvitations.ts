import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface Invitation {
  id: string;
  token: string;
  email: string;
  rol: 'admin' | 'viewer';
  copropiedad_id: string;
  used: boolean;
  used_at: string | null;
  used_by: string | null;
  expires_at: string;
  created_at: string;
}

export interface InvitationWithCopropiedad extends Invitation {
  copropiedades?: { nombre: string } | null;
}

export function useInvitations() {
  return useQuery<InvitationWithCopropiedad[]>({
    queryKey: ['invitations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('invitations' as any)
        .select('*, copropiedades(nombre)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as unknown as InvitationWithCopropiedad[]) ?? [];
    },
  });
}

interface CreateInvitationParams {
  email: string;
  rol: string;
  copropiedad_id: string;
}

interface CreateInvitationResult {
  ok?: boolean;
  token?: string;
  invitation_id?: string;
  error?: string;
}

export function useCreateInvitation() {
  const queryClient = useQueryClient();

  return useMutation<CreateInvitationResult, Error, CreateInvitationParams>({
    mutationFn: async ({ email, rol, copropiedad_id }) => {
      const { data, error } = await supabase.rpc('create_invitation' as any, {
        p_email: email,
        p_rol: rol,
        p_copropiedad_id: copropiedad_id,
      });
      if (error) throw error;
      const result = data as unknown as CreateInvitationResult;
      if (result.error) throw new Error(result.error);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invitations'] });
      queryClient.invalidateQueries({ queryKey: ['super-admin-users'] });
    },
  });
}
