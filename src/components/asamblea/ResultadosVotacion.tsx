import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { VistaResultadoVotacion } from '@/types/database';
import { Progress } from '@/components/ui/progress';

interface Props {
  preguntaId: number;
}

export default function ResultadosVotacion({ preguntaId }: Props) {
  const [resultados, setResultados] = useState<VistaResultadoVotacion[]>([]);

  useEffect(() => {
    supabase
      .from('vista_resultados_votacion' as any)
      .select('*')
      .eq('pregunta_id', preguntaId)
      .then(({ data }) => {
        if (data) setResultados(data as unknown as VistaResultadoVotacion[]);
      });
  }, [preguntaId]);

  if (resultados.length === 0) return <p className="text-sm text-muted-foreground">Sin votos registrados</p>;

  const maxPeso = Math.max(...resultados.map(r => r.total_peso), 1);

  return (
    <div className="space-y-2 mt-2">
      <p className="text-xs font-medium text-muted-foreground">Resultados de Votación</p>
      {resultados.map((r, i) => (
        <div key={i} className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="font-medium">{r.valor_voto}</span>
            <span className="text-muted-foreground">{r.total_votos} votos · peso {r.total_peso?.toFixed(2)}</span>
          </div>
          <Progress value={(r.total_peso / maxPeso) * 100} className="h-2" />
        </div>
      ))}
    </div>
  );
}
