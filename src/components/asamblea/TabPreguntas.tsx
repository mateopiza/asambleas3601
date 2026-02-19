import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useDemoMode } from '@/contexts/DemoModeContext';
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

// Simulate local vote results when demo mode closes a votacion
function simulateDemoResults(totalParticipantes = 30) {
  const si = Math.round(totalParticipantes * 0.65);
  const no = Math.round(totalParticipantes * 0.25);
  const abs = totalParticipantes - si - no;
  return { votos_si: si, votos_no: no, votos_abstencion: abs, total_votos: totalParticipantes, peso_si: si, peso_no: no, peso_abstencion: abs, peso_total: totalParticipantes };
}

export default function TabPreguntas({ asambleaId }: Props) {
  const { authUser } = useAuth();
  const { isDemoMode, applyOverrides, updateLocalPregunta, deleteLocalPregunta, addLocalPregunta, swapLocalPreguntas } = useDemoMode();
  const { preguntas: preguntasResultados } = usePreguntas(asambleaId);
  const [preguntas, setPreguntas] = useState<GestionPregunta[]>([]);
  const [localResults, setLocalResults] = useState<Record<string, ReturnType<typeof simulateDemoResults>>>({});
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
    if (data) {
      const raw = data as unknown as GestionPregunta[];
      setPreguntas(isDemoMode ? applyOverrides(raw) : raw);
    }
  }, [asambleaId, isDemoMode, applyOverrides]);

  useEffect(() => { fetchPreguntas(); }, [fetchPreguntas]);

  const getResultados = (preguntaId: string): PreguntaConResultados | undefined => {
    return preguntasResultados.find(p => p.pregunta_id === preguntaId);
  };

  const toggleVisibilidad = async (p: GestionPregunta) => {
    if (isDemoMode) {
      updateLocalPregunta(p.id, { visible_en_proyeccion: !p.visible_en_proyeccion });
      setPreguntas(prev => prev.map(q => q.id === p.id ? { ...q, visible_en_proyeccion: !q.visible_en_proyeccion } : q));
      toast.success('Visibilidad actualizada (demo)');
      return;
    }
    await supabase.from('preguntas').update({ visible_en_proyeccion: !p.visible_en_proyeccion } as any).eq('id', p.id);
    fetchPreguntas();
  };

  const handleOpenVotacion = async (p: GestionPregunta) => {
    setActionLoading(true);
    try {
      if (isDemoMode) {
        const changes: Partial<GestionPregunta> = { estado: 'Activa', fecha_apertura: new Date().toISOString() };
        updateLocalPregunta(p.id, changes);
        setPreguntas(prev => prev.map(q => q.id === p.id ? { ...q, ...changes } : q));
        toast.success('Votación abierta (demo — no se guarda)');
        return;
      }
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
      if (isDemoMode) {
        const changes: Partial<GestionPregunta> = { estado: 'Cerrada', fecha_cierre_ronda: new Date().toISOString() };
        updateLocalPregunta(p.id, changes);
        setPreguntas(prev => prev.map(q => q.id === p.id ? { ...q, ...changes } : q));
        // Simulate results locally
        setLocalResults(prev => ({ ...prev, [p.id]: simulateDemoResults(30) }));
        toast.success('Votación cerrada (demo — resultados simulados)');
        return;
      }
      const { error } = await supabase.rpc('cerrar_ronda_con_abstenciones', { p_pregunta_id: p.id });
      if (error) {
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

  const handleDeletePregunta = (p: GestionPregunta) => {
    if (!isDemoMode) return;
    deleteLocalPregunta(p.id);
    setPreguntas(prev => prev.filter(q => q.id !== p.id));
    toast.success('Pregunta eliminada (demo — no se guarda)');
  };

  const swap = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= preguntas.length) return;
    if (isDemoMode) {
      const newList = swapLocalPreguntas(preguntas, idx, target);
      setPreguntas(newList);
      return;
    }
    const a = preguntas[idx];
    const b = preguntas[target];
    await Promise.all([
      supabase.from('preguntas').update({ orden: b.orden } as any).eq('id', a.id),
      supabase.from('preguntas').update({ orden: a.orden } as any).eq('id', b.id),
    ]);
    fetchPreguntas();
  };

  const handleDemoSave = (payload: Partial<GestionPregunta> & { id?: string }) => {
    if (payload.id) {
      // Editing
      updateLocalPregunta(payload.id, payload);
      setPreguntas(prev => prev.map(q => q.id === payload.id ? { ...q, ...payload } : q));
    } else {
      // New pregunta
      const newPregunta: GestionPregunta = {
        id: `demo-${Date.now()}`,
        asamblea_id: asambleaId,
        texto: payload.texto ?? '',
        estado: 'Borrador',
        tipo_calculo: payload.tipo_calculo ?? 'NOMINAL',
        orden: nextOrden,
        ronda_numero: payload.ronda_numero ?? 1,
        opciones_json: payload.opciones_json ?? ['SI', 'NO', 'ABSTENCION'],
        visible_en_proyeccion: payload.visible_en_proyeccion ?? true,
        descripcion: null,
        duracion_minutos: null,
        fecha_apertura: null,
        fecha_cierre_ronda: null,
        creado_por: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      addLocalPregunta(newPregunta);
      setPreguntas(prev => [...prev, newPregunta].sort((a, b) => a.orden - b.orden));
    }
    toast.success('Cambios guardados localmente (demo)');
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
          const demoRes = localResults[p.id];
          // Use local results in demo if available, otherwise use real
          const totalVotos = demoRes?.total_votos ?? res?.total_votos ?? 0;
          const pesoTotal = demoRes?.peso_total ?? res?.peso_total ?? 0;
          const vSI = demoRes?.votos_si ?? res?.votos_si ?? 0;
          const vNO = demoRes?.votos_no ?? res?.votos_no ?? 0;
          const vABS = demoRes?.votos_abstencion ?? res?.votos_abstencion ?? 0;
          const pSI = demoRes?.peso_si ?? res?.peso_si ?? 0;
          const pNO = demoRes?.peso_no ?? res?.peso_no ?? 0;
          const pABS = demoRes?.peso_abstencion ?? res?.peso_abstencion ?? 0;

          const siPct = totalVotos > 0 ? (vSI / totalVotos) * 100 : 0;
          const noPct = totalVotos > 0 ? (vNO / totalVotos) * 100 : 0;
          const absPct = totalVotos > 0 ? (vABS / totalVotos) * 100 : 0;
          const siCoef = pesoTotal > 0 ? (pSI / pesoTotal) * 100 : undefined;
          const noCoef = pesoTotal > 0 ? (pNO / pesoTotal) * 100 : undefined;
          const absCoef = pesoTotal > 0 ? (pABS / pesoTotal) * 100 : undefined;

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
                        {isDemoMode && p.estado === 'Borrador' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-muted-foreground hover:text-destructive text-xs"
                            onClick={() => handleDeletePregunta(p)}
                          >
                            Eliminar (demo)
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {(p.estado === 'Activa' || p.estado === 'Cerrada') && totalVotos > 0 && (
                  <div className="space-y-2 pt-2 border-t">
                    <VoteBar label="SI" votes={vSI} pct={siPct} coefPct={siCoef} color={voteColors.SI} />
                    <VoteBar label="NO" votes={vNO} pct={noPct} coefPct={noCoef} color={voteColors.NO} />
                    <VoteBar label="ABSTENCIÓN" votes={vABS} pct={absPct} coefPct={absCoef} color={voteColors.ABSTENCION} />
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
              {isDemoMode && <span className="block mt-1 text-amber-600 font-medium">⚠️ Modo Demo — el cambio no se guardará</span>}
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
              {isDemoMode
                ? <span className="block mt-1 text-amber-600 font-medium">⚠️ Modo Demo — se mostrarán resultados simulados (65% SI, 25% NO, 10% ABS)</span>
                : ' Se registrarán abstenciones automáticas para quienes no votaron.'}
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
        onDemoSave={isDemoMode ? handleDemoSave : undefined}
      />
    </div>
  );
}
