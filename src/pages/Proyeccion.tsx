import { useParams } from 'react-router-dom';
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import type { VistaDashboardAsamblea, VistaResultadoVotacion, EstadoAsamblea } from '@/types/database';

const ESTADO_COLORS: Record<EstadoAsamblea, string> = {
  'Registro': 'bg-blue-500',
  'En Sesion': 'bg-yellow-500',
  'Votacion Abierta': 'bg-green-500',
  'Finalizada': 'bg-muted-foreground',
};

const Proyeccion = () => {
  const { id } = useParams<{ id: string }>();
  const asambleaId = Number(id);
  const [dashboard, setDashboard] = useState<VistaDashboardAsamblea | null>(null);
  const [resultados, setResultados] = useState<VistaResultadoVotacion[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    const [dashRes, resRes] = await Promise.all([
      supabase.from('vista_dashboard_asamblea' as any).select('*').eq('asamblea_id', asambleaId).maybeSingle(),
      supabase.from('vista_resultados_votacion' as any).select('*').eq('asamblea_id', asambleaId),
    ]);
    if (dashRes.data) setDashboard(dashRes.data as unknown as VistaDashboardAsamblea);
    if (resRes.data) setResultados(resRes.data as unknown as VistaResultadoVotacion[]);
    setLoading(false);
  }, [asambleaId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Realtime subscriptions
  useEffect(() => {
    const channel = supabase
      .channel(`proyeccion-${asambleaId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registro_votos' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'censo_maestro' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'gestion_preguntas' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'config_asambleas' }, () => fetchData())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [asambleaId, fetchData]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const estado = dashboard?.estado_asamblea || 'Registro';
  const quorum = dashboard?.porcentaje_quorum || 0;

  // Group results by question
  const preguntasMap = new Map<number, { texto: string; estado: string; visible: boolean; votos: { valor: string; total_votos: number; total_peso: number }[] }>();
  resultados.forEach(r => {
    if (!r.visible_en_proyeccion) return;
    if (!preguntasMap.has(r.pregunta_id)) {
      preguntasMap.set(r.pregunta_id, {
        texto: r.texto_pregunta,
        estado: r.estado_pregunta,
        visible: r.visible_en_proyeccion,
        votos: [],
      });
    }
    preguntasMap.get(r.pregunta_id)!.votos.push({
      valor: r.valor_voto,
      total_votos: r.total_votos,
      total_peso: r.total_peso,
    });
  });

  const preguntas = Array.from(preguntasMap.entries());

  return (
    <div className="min-h-screen bg-background text-foreground p-8">
      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold lg:text-5xl">{dashboard?.nombre_edificio || 'Asamblea'}</h1>
        <div className="mt-4 flex items-center justify-center gap-3">
          <span className={`inline-block h-4 w-4 rounded-full ${ESTADO_COLORS[estado]}`} />
          <span className="text-2xl font-semibold">{estado}</span>
        </div>
      </div>

      {/* Quorum Bar */}
      <div className="mx-auto mb-10 max-w-3xl">
        <div className="mb-2 flex items-end justify-between">
          <span className="text-xl font-medium">Quórum</span>
          <span className="text-4xl font-bold">{quorum.toFixed(1)}%</span>
        </div>
        <Progress value={quorum} className="h-6" />
        <div className="mt-1 flex justify-between text-sm text-muted-foreground">
          <span>{dashboard?.acreditados || 0} acreditados</span>
          <span>{dashboard?.total_participantes || 0} total</span>
        </div>
      </div>

      {/* Voting Results */}
      {preguntas.length > 0 && (
        <div className="mx-auto max-w-4xl space-y-8">
          {preguntas.map(([preguntaId, p]) => {
            const maxPeso = Math.max(...p.votos.map(v => v.total_peso), 1);
            return (
              <div key={preguntaId} className="rounded-xl border bg-card p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-xl font-bold lg:text-2xl">{p.texto}</h2>
                  <Badge variant={p.estado === 'Activa' ? 'default' : 'secondary'}>{p.estado}</Badge>
                </div>
                <div className="space-y-3">
                  {p.votos.map((v, i) => (
                    <div key={i}>
                      <div className="mb-1 flex justify-between text-lg">
                        <span className="font-medium">{v.valor}</span>
                        <span>{v.total_votos} votos ({v.total_peso.toFixed(2)})</span>
                      </div>
                      <div className="h-8 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-700"
                          style={{ width: `${(v.total_peso / maxPeso) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {preguntas.length === 0 && (
        <div className="mx-auto max-w-3xl text-center py-20">
          <p className="text-2xl text-muted-foreground">Esperando preguntas de votación...</p>
        </div>
      )}
    </div>
  );
};

export default Proyeccion;
