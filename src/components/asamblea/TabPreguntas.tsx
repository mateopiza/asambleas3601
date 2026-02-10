import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Plus, ChevronUp, ChevronDown, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import type { GestionPregunta, EstadoPregunta } from '@/types/database';
import PreguntaFormModal from './PreguntaFormModal';
import ResultadosVotacion from './ResultadosVotacion';

const ESTADO_FLOW: EstadoPregunta[] = ['Borrador', 'Activa', 'Cerrada'];

const estadoBadge: Record<EstadoPregunta, 'outline' | 'default' | 'destructive'> = {
  'Borrador': 'outline',
  'Activa': 'default',
  'Cerrada': 'destructive',
};

interface Props {
  asambleaId: number;
}

export default function TabPreguntas({ asambleaId }: Props) {
  const { authUser } = useAuth();
  const [preguntas, setPreguntas] = useState<GestionPregunta[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GestionPregunta | null>(null);
  const isReadOnly = authUser?.role === 'auditor';

  const fetchPreguntas = useCallback(async () => {
    const { data } = await supabase
      .from('gestion_preguntas')
      .select('*')
      .eq('asamblea_id', asambleaId)
      .order('orden_presentacion', { ascending: true });
    if (data) setPreguntas(data as unknown as GestionPregunta[]);
  }, [asambleaId]);

  useEffect(() => { fetchPreguntas(); }, [fetchPreguntas]);

  const toggleVisibilidad = async (p: GestionPregunta) => {
    await supabase.from('gestion_preguntas').update({ visible_en_proyeccion: !p.visible_en_proyeccion } as any).eq('id', p.id);
    fetchPreguntas();
  };

  const advanceEstado = async (p: GestionPregunta) => {
    const idx = ESTADO_FLOW.indexOf(p.estado);
    if (idx >= ESTADO_FLOW.length - 1) return;
    const next = ESTADO_FLOW[idx + 1];
    const { error } = await supabase.from('gestion_preguntas').update({ estado: next } as any).eq('id', p.id);
    if (error) toast.error(error.message);
    else { toast.success(`Estado → ${next}`); fetchPreguntas(); }
  };

  const swap = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= preguntas.length) return;
    const a = preguntas[idx];
    const b = preguntas[target];
    await Promise.all([
      supabase.from('gestion_preguntas').update({ orden_presentacion: b.orden_presentacion } as any).eq('id', a.id),
      supabase.from('gestion_preguntas').update({ orden_presentacion: a.orden_presentacion } as any).eq('id', b.id),
    ]);
    fetchPreguntas();
  };

  const nextOrden = preguntas.length > 0 ? Math.max(...preguntas.map(p => p.orden_presentacion)) + 1 : 1;

  return (
    <div className="space-y-4">
      {!isReadOnly && (
        <div className="flex justify-end">
          <Button onClick={() => { setEditing(null); setModalOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" /> Nueva Pregunta
          </Button>
        </div>
      )}

      {preguntas.length === 0 ? (
        <Card><CardContent className="py-8 text-center text-muted-foreground">No hay preguntas registradas</CardContent></Card>
      ) : (
        preguntas.map((p, idx) => (
          <Card key={p.id}>
            <CardContent className="py-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-muted-foreground font-mono">#{p.orden_presentacion}</span>
                    <Badge variant={estadoBadge[p.estado]}>{p.estado}</Badge>
                    <span className="text-xs text-muted-foreground">Ronda {p.ronda_numero} · {p.tipo_calculo}</span>
                  </div>
                  <p className="font-medium">{p.texto_pregunta}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {(Array.isArray(p.opciones_json) ? p.opciones_json : []).map((op, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">{op}</Badge>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  {!isReadOnly && (
                    <>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" onClick={() => swap(idx, -1)} disabled={idx === 0}>
                          <ChevronUp className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => swap(idx, 1)} disabled={idx === preguntas.length - 1}>
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => { setEditing(p); setModalOpen(true); }}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">Proyectar</span>
                        <Switch checked={p.visible_en_proyeccion} onCheckedChange={() => toggleVisibilidad(p)} />
                      </div>
                      {p.estado !== 'Cerrada' && (
                        <Button size="sm" variant="outline" onClick={() => advanceEstado(p)}>
                          → {ESTADO_FLOW[ESTADO_FLOW.indexOf(p.estado) + 1]}
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
              {(p.estado === 'Activa' || p.estado === 'Cerrada') && (
                <ResultadosVotacion preguntaId={p.id} />
              )}
            </CardContent>
          </Card>
        ))
      )}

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
