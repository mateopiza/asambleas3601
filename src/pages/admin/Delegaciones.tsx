import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, CheckCircle2, XCircle, History, Download, FileDown } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { toast } from 'sonner';
import type { AuditLog, Delegacion } from '@/types/database';
import PageInfoBanner from '@/components/PageInfoBanner';

type EstadoDelegacion = 'PENDIENTE' | 'CONFIRMADO' | 'RECHAZADO';
type AccionDelegacion = 'CONFIRMAR' | 'RECHAZAR';

type Participante = {
  id: string;
  nombre_completo?: string | null;
  nombre_unidad?: string | null;
  cupo?: number | null;
  coeficiente?: number | null;
};

const ESTADOS: EstadoDelegacion[] = ['PENDIENTE', 'CONFIRMADO', 'RECHAZADO'];

export default function Delegaciones() {
  const { authUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [delegaciones, setDelegaciones] = useState<Delegacion[]>([]);
  const [participantesById, setParticipantesById] = useState<Record<string, Participante>>({});
  const [auditTrail, setAuditTrail] = useState<Record<string, AuditLog[]>>({});

  const [openDialog, setOpenDialog] = useState(false);
  const [selected, setSelected] = useState<Delegacion | null>(null);
  const [accion, setAccion] = useState<AccionDelegacion>('CONFIRMAR');
  const [notaAdmin, setNotaAdmin] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);

    let delegacionesQuery = supabase.from('delegaciones' as never).select('*').order('created_at', { ascending: false });
    if (authUser?.role === 'admin' && authUser.copropiedadId) {
      delegacionesQuery = delegacionesQuery.eq('copropiedad_id', authUser.copropiedadId);
    }

    const { data: delegacionesData, error: delegacionesError } = await delegacionesQuery;

    if (delegacionesError) {
      toast.error('No se pudieron cargar las delegaciones');
      setLoading(false);
      return;
    }

    const rows = (delegacionesData ?? []) as unknown as Delegacion[];
    setDelegaciones(rows);

    const participanteIds = Array.from(
      new Set(
        rows
          .flatMap((d) => [d.propietario_participante_id, d.delegado_participante_id])
          .filter((id): id is string => typeof id === 'string')
      )
    );

    if (participanteIds.length > 0) {
      const { data: participantesData } = await supabase
        .from('participantes_asamblea' as never)
        .select('id, nombre_completo, nombre_unidad, coeficiente')
        .in('id', participanteIds);

      const map: Record<string, Participante> = {};
      ((participantesData ?? []) as unknown as Participante[]).forEach((p) => {
        map[p.id] = p;
      });
      setParticipantesById(map);
    } else {
      setParticipantesById({});
    }

    const { data: logsData } = await supabase
      .from('audit_logs' as never)
      .select('*')
      .in('accion', ['DELEGACION_CONFIRMADA', 'DELEGACION_RECHAZADA'])
      .order('created_at', { ascending: false })
      .limit(200);

    const grouped: Record<string, AuditLog[]> = {};
    ((logsData ?? []) as unknown as AuditLog[]).forEach((log) => {
      const delegacionId = (log.datos_json as any)?.delegacion_id;
      if (!delegacionId) return;
      grouped[String(delegacionId)] = grouped[String(delegacionId)] || [];
      grouped[String(delegacionId)].push(log);
    });
    setAuditTrail(grouped);

    setLoading(false);
  }, [authUser]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const groupedByEstado = useMemo(() => {
    return ESTADOS.reduce((acc, estado) => {
      acc[estado] = delegaciones.filter((d) => d.estado === estado);
      return acc;
    }, {} as Record<EstadoDelegacion, Delegacion[]>);
  }, [delegaciones]);

  const openActionDialog = (delegacion: Delegacion, nextAction: AccionDelegacion) => {
    setSelected(delegacion);
    setAccion(nextAction);
    setNotaAdmin('');
    setOpenDialog(true);
  };

  const registrarAuditLog = async (accionAudit: string, delegacion: Delegacion, extraDetalle: Record<string, unknown>) => {
    await supabase.from('audit_logs' as never).insert({
      accion: accionAudit,
      usuario_id: authUser?.user.id ?? null,
      entidad: 'delegaciones',
      entidad_id: delegacion.id,
      asamblea_id: delegacion.asamblea_id,
      copropiedad_id: authUser?.copropiedadId ?? null,
      datos_json: {
        delegacion_id: delegacion.id,
        estado_anterior: delegacion.estado,
        estado_nuevo: accion === 'CONFIRMAR' ? 'CONFIRMADO' : 'RECHAZADO',
        nota_admin: notaAdmin,
        ...extraDetalle,
      },
    } as never);
  };

  const procesarAccion = async () => {
    if (!selected) return;

    setUpdatingId(selected.id);
    const estadoDestino: EstadoDelegacion = accion === 'CONFIRMAR' ? 'CONFIRMADO' : 'RECHAZADO';

    try {
      const { error: updateDelegacionError } = await supabase
        .from('delegaciones' as never)
        .update({ estado: estadoDestino, notas_admin: notaAdmin || null } as never)
        .eq('id', selected.id);

      if (updateDelegacionError) throw updateDelegacionError;

      if (accion === 'CONFIRMAR') {
        const propietarioId = selected.propietario_participante_id;
        const delegadoId = selected.delegado_participante_id;

        if (!propietarioId || !delegadoId) {
          throw new Error('La delegación no tiene participante propietario/delegado asociado.');
        }

        const { error: updatePropError } = await supabase
          .from('participantes_asamblea' as never)
          .update({ bloqueado_por_delegacion: true } as never)
          .eq('id', propietarioId);
        if (updatePropError) throw updatePropError;

        const coeficiente = selected.coeficiente ?? participantesById[propietarioId]?.coeficiente ?? null;

        await registrarAuditLog('DELEGACION_CONFIRMADA', selected, {
          propietario_participante_id: propietarioId,
          delegado_participante_id: delegadoId,
          transaccion_logica: {
            propietario_actualizado: { bloqueado_por_delegacion: true },
            delegado_coeficiente: coeficiente,
          },
        });

        toast.success('Delegación confirmada y aplicada al participante delegado');
      } else {
        await registrarAuditLog('DELEGACION_RECHAZADA', selected, {});
        toast.success('Delegación rechazada');
      }

      setOpenDialog(false);
      await loadData();
    } catch (error: any) {
      toast.error(error?.message || 'No fue posible procesar la delegación');
    } finally {
      setUpdatingId(null);
    }
  };

  const renderCard = (delegacion: Delegacion) => {
    const propietario = participantesById[delegacion.propietario_participante_id ?? ''];
    const delegado = participantesById[delegacion.delegado_participante_id ?? ''];
    const logs = auditTrail[delegacion.id] || [];

    return (
      <Card key={delegacion.id} className="mb-4">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Delegación #{delegacion.id.slice(0, 8)}</CardTitle>
              <CardDescription>
                Asamblea {delegacion.asamblea_id?.slice(0, 8) ?? '—'} • Solicitada {delegacion.created_at ? format(new Date(delegacion.created_at), 'dd/MM/yyyy HH:mm', { locale: es }) : '—'}
              </CardDescription>
            </div>
            <Badge variant={delegacion.estado === 'PENDIENTE' ? 'secondary' : delegacion.estado === 'CONFIRMADO' ? 'default' : 'destructive'}>
              {delegacion.estado}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2 md:grid-cols-2">
            <div>
              <p className="text-xs uppercase text-muted-foreground">Propietario</p>
              <p className="font-medium">{propietario?.nombre_completo || 'Sin datos'}</p>
              <p className="text-sm text-muted-foreground">Unidad: {propietario?.nombre_unidad || '—'}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-muted-foreground">Delegado</p>
              <p className="font-medium">{delegado?.nombre_completo || 'Sin datos'}</p>
              <p className="text-sm text-muted-foreground">Unidad: {delegado?.nombre_unidad || '—'}</p>
            </div>
          </div>

          <div className="text-sm text-muted-foreground">
            Coeficiente: {delegacion.coeficiente ?? propietario?.coeficiente ?? '—'}
          </div>

          {delegacion.estado === 'PENDIENTE' && (
            <div className="flex gap-2">
              <Button size="sm" onClick={() => openActionDialog(delegacion, 'CONFIRMAR')}>
                <CheckCircle2 className="mr-2 h-4 w-4" /> Confirmar
              </Button>
              <Button size="sm" variant="destructive" onClick={() => openActionDialog(delegacion, 'RECHAZAR')}>
                <XCircle className="mr-2 h-4 w-4" /> Rechazar
              </Button>
            </div>
          )}

          <div>
            <div className="mb-2 flex items-center gap-2">
              <History className="h-4 w-4 text-muted-foreground" />
              <p className="text-sm font-medium">Trazabilidad</p>
            </div>
            {logs.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin eventos de auditoría para esta delegación.</p>
            ) : (
              <div className="space-y-2">
                {logs.map((log) => (
                  <div key={log.id} className="rounded-md border p-2 text-sm">
                    <p className="font-medium">{log.accion}</p>
                    <p className="text-xs text-muted-foreground">
                      {log.created_at ? format(new Date(log.created_at), 'dd/MM/yyyy HH:mm:ss', { locale: es }) : '—'}
                    </p>
                    <p className="mt-1 break-all text-xs text-muted-foreground">{JSON.stringify(log.datos_json)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  const exportCSV = () => {
    const escape = (v: string) => v.replace(/"/g, '""');
    const header = 'ID,Estado,Propietario,Delegado,Coeficiente,Fecha,Notas Admin';
    const rows = delegaciones.map(d => {
      const prop = participantesById[d.propietario_participante_id ?? ''];
      const del = participantesById[d.delegado_participante_id ?? ''];
      return `"${escape(d.id)}","${escape(d.estado)}","${escape(prop?.nombre_completo || '')}","${escape(del?.nombre_completo || '')}",${d.coeficiente ?? prop?.coeficiente ?? ''},"${d.created_at ? new Date(d.created_at).toISOString().slice(0, 10) : ''}","${escape(d.notas_admin || '')}"`;
    });
    const csv = [header, ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `delegaciones_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPlantilla = () => {
    const header = 'propietario_participante_id,delegado_participante_id,coeficiente,notas_admin';
    const ejemplo = '"uuid-propietario","uuid-delegado",1.5000,"Delegación autorizada por escrito"';
    const csv = [header, ejemplo].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plantilla_delegaciones.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageInfoBanner>
        <p>Las delegaciones permiten que un propietario autorice a otro para votar en su nombre. Al confirmar una delegación, el propietario original queda bloqueado y su coeficiente se transfiere al delegado.</p>
        <p><strong>Flujo:</strong> Pendiente → Confirmar/Rechazar → Se registra en auditoría automáticamente.</p>
      </PageInfoBanner>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Gestión de delegaciones</h1>
          <p className="text-muted-foreground">Administra solicitudes de delegación y su trazabilidad de auditoría.</p>
        </div>
        <div className="flex gap-2">
          {delegaciones.length > 0 && (
            <Button variant="outline" onClick={exportCSV}>
              <Download className="mr-2 h-4 w-4" /> Exportar CSV
            </Button>
          )}
          <Button variant="outline" onClick={downloadPlantilla}>
            <FileDown className="mr-2 h-4 w-4" /> Plantilla
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <Tabs defaultValue="PENDIENTE">
          <TabsList>
            {ESTADOS.map((estado) => (
              <TabsTrigger key={estado} value={estado}>
                {estado} ({groupedByEstado[estado]?.length || 0})
              </TabsTrigger>
            ))}
          </TabsList>

          {ESTADOS.map((estado) => (
            <TabsContent key={estado} value={estado} className="mt-4">
              {groupedByEstado[estado]?.length ? (
                groupedByEstado[estado].map(renderCard)
              ) : (
                <Card>
                  <CardContent className="py-8 text-center text-muted-foreground">No hay delegaciones en este estado.</CardContent>
                </Card>
              )}
            </TabsContent>
          ))}
        </Tabs>
      )}

      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{accion === 'CONFIRMAR' ? 'Confirmar delegación' : 'Rechazar delegación'}</DialogTitle>
            <DialogDescription>
              Registra notas administrativas para dejar evidencia del proceso de revisión.
            </DialogDescription>
          </DialogHeader>
          <div>
            <label className="mb-2 block text-sm font-medium">Notas administrativas</label>
            <Textarea
              placeholder="Motivo, observaciones o trazabilidad de la revisión..."
              value={notaAdmin}
              onChange={(e) => setNotaAdmin(e.target.value)}
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDialog(false)}>Cancelar</Button>
            <Button
              variant={accion === 'CONFIRMAR' ? 'default' : 'destructive'}
              onClick={procesarAccion}
              disabled={!selected || updatingId === selected.id}
            >
              {updatingId === selected?.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {accion === 'CONFIRMAR' ? 'Confirmar' : 'Rechazar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
