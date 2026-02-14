import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface PreguntaConResultados {
  pregunta_id: string;
  asamblea_id: string;
  texto: string;
  estado: 'Pendiente' | 'Activa' | 'Cerrada';
  tipo_calculo: string;
  opciones_json: string[];
  fecha_apertura: string | null;
  fecha_cierre_ronda: string | null;
  orden: number;
  votos_si: number;
  votos_no: number;
  votos_abstencion: number;
  total_votos: number;
  peso_si: number;
  peso_no: number;
  peso_abstencion: number;
  peso_total: number;
  segundos_restantes: number | null;
  nombre_asamblea: string | null;
  nombre_edificio: string | null;
  copropiedad_id: string | null;
}

export function usePreguntas(asambleaId: string | undefined) {
  const queryClient = useQueryClient();
  const queryKey = ['preguntas-con-resultados', asambleaId];

  const { data: preguntas = [], isLoading, error } = useQuery<PreguntaConResultados[]>({
    queryKey,
    queryFn: async () => {
      if (!asambleaId) return [];
      const { data, error } = await supabase
        .from('preguntas_con_resultados' as any)
        .select('*')
        .eq('asamblea_id', asambleaId)
        .order('orden');
      if (error) throw error;
      return (data as unknown as PreguntaConResultados[]) ?? [];
    },
    enabled: !!asambleaId,
    refetchInterval: 30000,
  });

  useEffect(() => {
    if (!asambleaId) return;

    const channel = supabase
      .channel(`preguntas-rt-${asambleaId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'preguntas',
        filter: `asamblea_id=eq.${asambleaId}`,
      }, () => {
        queryClient.invalidateQueries({ queryKey });
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'registro_votos',
      }, () => {
        queryClient.invalidateQueries({ queryKey });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [asambleaId, queryClient]);

  return { preguntas, isLoading, error };
}
