import { useParams } from 'react-router-dom';
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import type { VistaDashboardAsamblea, VistaResultadoVotacion, EstadoAsamblea } from '@/types/database';

const ESTADO_COLORS: Record<EstadoAsamblea, string> = {
  'CONVOCADA': 'bg-blue-500',
  'EN_SESION': 'bg-yellow-500',
  'CERRADA': 'bg-muted-foreground',
  'CANCELADA': 'bg-red-500',
};

const estadoLabel: Record<EstadoAsamblea, string> = {
  'CONVOCADA': 'Convocada',
  'EN_SESION': 'En Sesión',
  'CERRADA': 'Cerrada',
  'CANCELADA': 'Cancelada',
};

const Proyeccion = () => {
  const { id } = useParams<{ id: string }>();
  const [dashboard, setDashboard] = useState<VistaDashboardAsamblea | null>(null);
  const [resultados, setResultados] = useState<VistaResultadoVotacion[]>([]);
  const [loading, setLoading] = useState(true);
  const [quorumMinimo, setQuorumMinimo] = useState<number | null>(null);

  const fetchData = useCallback(async () => {
    if (!id) return;
    const [asambleaRes, participantesRes, preguntasRes, resultadosRes] = await Promise.all([
      supabase.from('asambleas').select('*').eq('id', id).maybeSingle(),
      supabase.from('participantes_asamblea').select('estado_acreditacion, coeficiente').eq('asamblea_id', id),
      supabase.from('preguntas').select('id, texto, estado, visible_en_proyeccion').eq('asamblea_id', id),
      supabase.from('resultados_pregunta' as any).select('*').eq('asamblea_id', id),
    ]);

    if (asambleaRes.data) {
      const asamblea = asambleaRes.data as any;
      const participantes = participantesRes.data || [];
      const total = participantes.length;
      const totalCoef = participantes.reduce((s: number, p: any) => s + (Number(p.coeficiente) || 0), 0);
      const acreditadoCoef = participantes.filter((p: any) => p.estado_acreditacion === 'acreditado').reduce((s: number, p: any) => s + (Number(p.coeficiente) || 0), 0);
      const acreditados = participantes.filter((p: any) => p.estado_acreditacion === 'acreditado').length;
      setDashboard({
        asamblea_id: id,
        nombre_evento: asamblea.nombre_evento || asamblea.nombre_edificio || 'Asamblea',
        estado: asamblea.estado || asamblea.estado_asamblea || 'CONVOCADA',
        total_participantes: total,
        acreditados,
        porcentaje_quorum: totalCoef > 0 ? (acreditadoCoef / totalCoef) * 100 : 0,
      });
      setQuorumMinimo(asamblea.quorum_minimo_pct ?? null);
    }

    const preguntasMap = new Map<string, any>();
    (preguntasRes.data || []).forEach((p: any) => preguntasMap.set(String(p.id), p));

    if (resultadosRes.data) {
      const normalized = (resultadosRes.data as any[]).map((r) => {
        const pregunta = preguntasMap.get(String(r.pregunta_id));
        return {
          ...r,
          pregunta_id: String(r.pregunta_id),
          texto: r.texto || r.texto_pregunta || pregunta?.texto || 'Pregunta',
          estado_pregunta: r.estado_pregunta || pregunta?.estado || 'Borrador',
          visible_en_proyeccion: r.visible_en_proyeccion ?? pregunta?.visible_en_proyeccion ?? false,
        };
      });
      setResultados(normalized as VistaResultadoVotacion[]);
    }

    setLoading(false);
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Realtime subscriptions
  useEffect(() => {
    if (!id) return;
    const channel = supabase
      .channel(`proyeccion-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registro_votos' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'participantes_asamblea' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'preguntas' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'asambleas' }, () => fetchData())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [id, fetchData]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const estado = dashboard?.estado || 'CONVOCADA';
  const quorum = dashboard?.porcentaje_quorum || 0;

  // Group results by question
  const preguntasGrouped = new Map<string, { texto: string; estado: string; visible: boolean; votos: { valor: string; total_votos: number; total_peso: number }[] }>();
  resultados.forEach(r => {
    if (!r.visible_en_proyeccion) return;
    if (!preguntasGrouped.has(r.pregunta_id)) {
      preguntasGrouped.set(r.pregunta_id, {
        texto: r.texto,
        estado: r.estado_pregunta,
        visible: r.visible_en_proyeccion,
        votos: [],
      });
    }
    preguntasGrouped.get(r.pregunta_id)!.votos.push({
      valor: r.valor_voto,
      total_votos: r.total_votos,
      total_peso: r.total_peso,
    });
  });

  const preguntas = Array.from(preguntasGrouped.entries());

  return (
    <div className="min-h-screen bg-background text-foreground p-8">
      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold lg:text-5xl">{dashboard?.nombre_evento || 'Asamblea'}</h1>
        <div className="mt-4 flex items-center justify-center gap-3">
          <span className={`inline-block h-4 w-4 rounded-full ${ESTADO_COLORS[estado]}`} />
          <span className="text-2xl font-semibold">{estadoLabel[estado]}</span>
        </div>
      </div>

      {/* Quorum Bar */}
      <div className="mx-auto mb-10 max-w-3xl">
        <div className="mb-2 flex items-end justify-between">
          <span className="text-xl font-medium">Quórum (por coeficiente)</span>
          <span className="text-4xl font-bold">{quorum.toFixed(1)}%</span>
        </div>
        <div className="relative">
          <Progress value={quorum} className="h-6" />
          {quorumMinimo != null && (
            <div
              className="absolute top-0 h-full w-1 bg-destructive z-10"
              style={{ left: `${Math.min(quorumMinimo, 100)}%` }}
              title={`Mínimo: ${quorumMinimo}%`}
            />
          )}
        </div>
        <div className="mt-1 flex justify-between text-sm text-muted-foreground">
          <span>{dashboard?.acreditados || 0} acreditados</span>
          {quorumMinimo != null && (
            quorum >= quorumMinimo ? (
              <span className="text-primary font-bold text-base">✓ Quórum alcanzado</span>
            ) : (
              <span className="text-destructive font-bold text-base">✗ Falta quórum (mín. {quorumMinimo}%)</span>
            )
          )}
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
