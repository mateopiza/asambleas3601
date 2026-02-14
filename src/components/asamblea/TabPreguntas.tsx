import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, ChevronUp, ChevronDown, Pencil, Monitor, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { GestionPregunta, EstadoPregunta } from '@/types/database';
import PreguntaFormModal from './PreguntaFormModal';
import { usePreguntas, type PreguntaConResultados } from '@/hooks/usePreguntas';

interface Props {
  asambleaId: string;
}

const voteColors = {
  SI: 'bg-[hsl(142,71%,45%)]',
  NO: 'bg-destructive',
  ABSTENCION: 'bg-[hsl(215,14%,63%)]',
};

function CountdownTimer({ segundosRestantes }: { segundosRestantes: number | null }) {
  const [seconds, setSeconds] = useState(segundosRestantes ?? 0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setSeconds(Math.max(segundosRestantes ?? 0, 0));
  }, [segundosRestantes]);

  const isRunning = seconds > 0;
  useEffect(() => {
    if (!isRunning) return;
    intervalRef.current = setInterval(() => {
      setSeconds(s => {
        if (s <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning]);

  if (segundosRestantes === null || segundosRestantes === undefined) return null;

  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  const isUrgent = seconds <= 60 && seconds > 0;

  return (
    <span className={`font-mono text-sm ${isUrgent ? 'text-destructive animate-pulse font-bold' : 'text-muted-foreground'}`}>
      ⏱ {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
      {seconds === 0 && segundosRestantes !== null && segundosRestantes > 0 && (
        <span className="ml-1 text-destructive font-semibold">Cerrando...</span>
      )}
    </span>
  );
}

function VoteBar({ label, votes, pct, coefPct, color }: {
  label: string; votes: number; pct: number; coefPct?: number; color: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">
          {votes} votos ({pct.toFixed(1)}%)
          {coefPct !== undefined && <span className="ml-1">· {coefPct.toFixed(2)}% coef</span>}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full ${color} transition-all duration-700 ease-out`}
          style={{ width: `${Math.max(pct, 0.5)}%` }}
        />
      </div>
    </div>
  );
}

export default function TabPreguntas({ asambleaId }: Props) {
  const { authUser } = useAuth();
  const { preguntas: preguntasResultados } = usePreguntas(asambleaId);
  const [preguntas, setPreguntas] = useState<GestionPregunta[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GestionPregunta | null>(null);
  const [openConfirm, setOpenConfirm] = useState<{ type: 'open' | 'close'; pregunta: GestionPregunta } | null>(null);
  const [minutos, setMinutos] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const isReadOnly = authUser?.role === 'viewer';

  const fetchPreguntas = useCallback(async () => {
    const { data } = await supabase
      .from('preguntas')
      .select('*')
      .eq('asamblea_id', asambleaId)
      .order('orden', { ascending: true });
    if (data) setPreguntas(data as unknown as GestionPregunta[]);
  }, [asambleaId]);

  useEffect(() => { fetchPreguntas(); }, [fetchPreguntas]);

  const getResultados = (preguntaId: string): PreguntaConResultados | undefined => {
    return preguntasResultados.find(p => p.pregunta_id === preguntaId);
  };

  const toggleVisibilidad = async (p: GestionPregunta) => {
    await supabase.from('preguntas').update({ visible_en_proyeccion: !p.visible_en_proyeccion } as any).eq('id', p.id);
    fetchPreguntas();
  };

  const handleOpenVotacion = async (p: GestionPregunta) => {
    setActionLoading(true);
    try {
      const { error } = await supabase.from('preguntas').update({
        estado: 'Activa',
        fecha_apertura: new Date().toISOString(),
      } as any).eq('id', p.id);
      if (error) throw error;

      await supabase.from('audit_logs' as any).insert({
        accion: 'PREGUNTA_ABRIR',
        usuario_id: authUser?.user.id,
        entidad: 'preguntas',
        entidad_id: p.id,
        asamblea_id: asambleaId,
        datos_json: { texto: p.texto, minutos: minutos || null },
      });

      toast.success('Votación abierta');
      fetchPreguntas();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setActionLoading(false);
      setOpenConfirm(null);
      setMinutos('');
    }
  };

  const handleCloseVotacion = async (p: GestionPregunta) => {
    setActionLoading(true);
    try {
      const { error } = await supabase.rpc('cerrar_ronda_con_abstenciones', { p_pregunta_id: p.id });
      if (error) {
        // Fallback if RPC doesn't exist
        await supabase.from('preguntas').update({
          estado: 'Cerrada',
          fecha_cierre_ronda: new Date().toISOString(),
        } as any).eq('id', p.id);
      }

      await supabase.from('audit_logs' as any).insert({
        accion: 'PREGUNTA_CERRAR',
        usuario_id: authUser?.user.id,
        entidad: 'preguntas',
        entidad_id: p.id,
        asamblea_id: asambleaId,
        datos_json: { texto: p.texto },
      });

      toast.success('Votación cerrada');
      fetchPreguntas();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setActionLoading(false);
      setOpenConfirm(null);
    }
  };

  const swap = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= preguntas.length) return;
    const a = preguntas[idx];
    const b = preguntas[target];
    await Promise.all([
      supabase.from('preguntas').update({ orden: b.orden } as any).eq('id', a.id),
      supabase.from('preguntas').update({ orden: a.orden } as any).eq('id', b.id),
    ]);
    fetchPreguntas();
  };

  const nextOrden = preguntas.length > 0 ? Math.max(...preguntas.map(p => p.orden)) + 1 : 1;

  const getEstadoBadge = (estado: EstadoPregunta) => {
    switch (estado) {
      case 'Borrador':
        return <Badge variant="outline" className="bg-muted/50 text-muted-foreground">Pendiente</Badge>;
      case 'Activa':
        return (
          <Badge className="bg-[hsl(142,71%,45%)]/10 text-[hsl(142,71%,45%)] border border-[hsl(142,71%,45%)]/30 hover:bg-[hsl(142,71%,45%)]/10">
            <span className="relative mr-1.5 flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[hsl(142,71%,45%)] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[hsl(142,71%,45%)]" />
            </span>
            Abierta
          </Badge>
        );
      case 'Cerrada':
        return <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/30">Cerrada</Badge>;
      default:
        return <Badge variant="outline">{estado}</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      {!isReadOnly && (
        <div className="flex items-center justify-between">
          <Button variant="outline" size="sm" onClick={() => window.open(`/proyeccion/${asambleaId}`, '_blank')}>
            <Monitor className="mr-2 h-4 w-4" /> Abrir Proyección
          </Button>
          <Button onClick={() => { setEditing(null); setModalOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" /> Nueva Pregunta
          </Button>
        </div>
      )}

      {preguntas.length === 0 ? (
        <Card><CardContent className="py-8 text-center text-muted-foreground">No hay preguntas registradas</CardContent></Card>
      ) : (
        preguntas.map((p, idx) => {
          const res = getResultados(p.id);
          const totalVotos = res?.total_votos ?? 0;
          const pesoTotal = res?.peso_total ?? 0;
          const siPct = totalVotos > 0 ? ((res?.votos_si ?? 0) / totalVotos) * 100 : 0;
          const noPct = totalVotos > 0 ? ((res?.votos_no ?? 0) / totalVotos) * 100 : 0;
          const absPct = totalVotos > 0 ? ((res?.votos_abstencion ?? 0) / totalVotos) * 100 : 0;
          const siCoef = pesoTotal > 0 ? ((res?.peso_si ?? 0) / pesoTotal) * 100 : undefined;
          const noCoef = pesoTotal > 0 ? ((res?.peso_no ?? 0) / pesoTotal) * 100 : undefined;
          const absCoef = pesoTotal > 0 ? ((res?.peso_abstencion ?? 0) / pesoTotal) * 100 : undefined;

          return (
            <Card key={p.id} className="overflow-hidden">
              <CardContent className="py-4 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono text-muted-foreground">#{p.orden}</span>
                      {getEstadoBadge(p.estado)}
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        {p.tipo_calculo} · {totalVotos} votos
                      </span>
                      {(p.estado === 'Activa') && res && (
                        <CountdownTimer segundosRestantes={res.segundos_restantes} />
                      )}
                    </div>
                    <p className="font-semibold text-base">{p.texto}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    {!isReadOnly && (
                      <>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => swap(idx, -1)} disabled={idx === 0}>
                            <ChevronUp className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => swap(idx, 1)} disabled={idx === preguntas.length - 1}>
                            <ChevronDown className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditing(p); setModalOpen(true); }}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">Proyectar</span>
                          <Switch checked={p.visible_en_proyeccion} onCheckedChange={() => toggleVisibilidad(p)} />
                        </div>
                        {p.estado === 'Borrador' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-[hsl(142,71%,45%)] text-[hsl(142,71%,45%)] hover:bg-[hsl(142,71%,45%)]/10"
                            onClick={() => setOpenConfirm({ type: 'open', pregunta: p })}
                          >
                            🟢 Abrir Votación
                          </Button>
                        )}
                        {p.estado === 'Activa' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-destructive text-destructive hover:bg-destructive/10"
                            onClick={() => setOpenConfirm({ type: 'close', pregunta: p })}
                          >
                            🔴 Cerrar Votación
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {(p.estado === 'Activa' || p.estado === 'Cerrada') && totalVotos > 0 && (
                  <div className="space-y-2 pt-2 border-t">
                    <VoteBar label="SI" votes={res?.votos_si ?? 0} pct={siPct} coefPct={siCoef} color={voteColors.SI} />
                    <VoteBar label="NO" votes={res?.votos_no ?? 0} pct={noPct} coefPct={noCoef} color={voteColors.NO} />
                    <VoteBar label="ABSTENCIÓN" votes={res?.votos_abstencion ?? 0} pct={absPct} coefPct={absCoef} color={voteColors.ABSTENCION} />
                  </div>
                )}

                {(p.estado === 'Activa' || p.estado === 'Cerrada') && totalVotos === 0 && (
                  <p className="text-sm text-muted-foreground pt-2 border-t">Sin votos registrados</p>
                )}
              </CardContent>
            </Card>
          );
        })
      )}

      {/* Open votacion confirmation */}
      <Dialog open={openConfirm?.type === 'open'} onOpenChange={() => setOpenConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Abrir Votación</DialogTitle>
            <DialogDescription>
              ¿Confirmas abrir la votación para "{openConfirm?.pregunta.texto}"?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>Duración (minutos, opcional)</Label>
            <Input
              type="number"
              min="1"
              max="60"
              placeholder="Sin límite"
              value={minutos}
              onChange={e => setMinutos(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenConfirm(null)}>Cancelar</Button>
            <Button
              className="bg-[hsl(142,71%,45%)] hover:bg-[hsl(142,71%,40%)] text-white"
              onClick={() => openConfirm && handleOpenVotacion(openConfirm.pregunta)}
              disabled={actionLoading}
            >
              {actionLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Abrir Votación
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Close votacion confirmation */}
      <Dialog open={openConfirm?.type === 'close'} onOpenChange={() => setOpenConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cerrar Votación</DialogTitle>
            <DialogDescription>
              ¿Confirmas cerrar la votación para "{openConfirm?.pregunta.texto}"?
              Se registrarán abstenciones automáticas para quienes no votaron.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenConfirm(null)}>Cancelar</Button>
            <Button
              variant="destructive"
              onClick={() => openConfirm && handleCloseVotacion(openConfirm.pregunta)}
              disabled={actionLoading}
            >
              {actionLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Cerrar Votación
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PreguntaFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        asambleaId={asambleaId}
        pregunta={editing}
        nextOrden={nextOrden}
        onSaved={fetchPreguntas}
      />
    </div>
  );
}
