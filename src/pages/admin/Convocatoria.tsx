import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Loader2, Mail, Building2, CalendarDays, Users2, Send, CheckCircle2, Eye, AlertTriangle, Clock, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { toast } from 'sonner';
import PageInfoBanner from '@/components/PageInfoBanner';

interface Asamblea {
  id: string;
  nombre_evento: string;
  fecha_hora_inicio: string;
  estado: string;
  admin_nombre?: string;
}

interface Destinatario {
  id: string;
  codigo: string;
  propietario_nombre: string | null;
  propietario_email: string | null;
}

type EmailStatus = 'entregado' | 'abierto' | 'recibido' | 'sin_abrir' | 'error';

interface DestinatarioConEstado extends Destinatario {
  emailStatus?: EmailStatus;
}

const statusConfig: Record<EmailStatus, { label: string; color: string; icon: React.ElementType }> = {
  entregado: { label: 'Entregado', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200', icon: CheckCircle2 },
  abierto: { label: 'Abierto', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200', icon: Eye },
  recibido: { label: 'Recibido', color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', icon: Mail },
  sin_abrir: { label: 'Sin abrir', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200', icon: Clock },
  error: { label: 'Error', color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200', icon: XCircle },
};

function assignSimulatedStatus(): EmailStatus {
  const r = Math.random();
  if (r < 0.45) return 'entregado';
  if (r < 0.65) return 'abierto';
  if (r < 0.80) return 'recibido';
  if (r < 0.90) return 'sin_abrir';
  return 'error';
}

export default function Convocatoria() {
  const { authUser } = useAuth();
  const [asambleas, setAsambleas] = useState<Asamblea[]>([]);
  const [destinatarios, setDestinatarios] = useState<Destinatario[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const copId = authUser?.copropiedadId || '';

  useEffect(() => {
    const fetch = async () => {
      let q = supabase.from('asambleas').select('id, nombre_evento, fecha_hora_inicio, estado, admin_nombre').order('fecha_hora_inicio', { ascending: false });
      if (authUser?.role === 'admin' && copId) q = q.eq('copropiedad_id', copId);
      const { data } = await q;
      if (data) setAsambleas(data as Asamblea[]);

      let uq = supabase.from('unidades').select('id, codigo, propietario_nombre, propietario_email').order('codigo');
      if (authUser?.role === 'admin' && copId) uq = uq.eq('copropiedad_id', copId);
      const { data: uData } = await uq;
      if (uData) setDestinatarios(uData as Destinatario[]);

      setLoading(false);
    };
    fetch();
  }, [authUser, copId]);

  // Generate simulated statuses per assembly selection
  const destinatariosConEstado: DestinatarioConEstado[] = useMemo(() => {
    if (!selectedId || !enviado) return destinatarios.map(d => ({ ...d }));
    return destinatarios.map(d => ({
      ...d,
      emailStatus: d.propietario_email ? assignSimulatedStatus() : undefined,
    }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, destinatarios, enviado]);

  const selected = asambleas.find(a => a.id === selectedId);
  const conEmail = destinatariosConEstado.filter(d => d.propietario_email);

  const statusCounts = useMemo(() => {
    if (!enviado) return null;
    const counts: Record<EmailStatus, number> = { entregado: 0, abierto: 0, recibido: 0, sin_abrir: 0, error: 0 };
    conEmail.forEach(d => { if (d.emailStatus) counts[d.emailStatus]++; });
    return counts;
  }, [conEmail, enviado]);

  const handleEnviar = () => {
    setEnviando(true);
    setTimeout(() => {
      setEnviando(false);
      setEnviado(true);
      toast.success(`Convocatoria enviada a ${conEmail.length} destinatarios`);
    }, 2500);
  };

  const handleSelectAsamblea = (v: string) => {
    setSelectedId(v);
    setEnviado(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Convocatoria</h1>
        <p className="text-muted-foreground">Prepara y envía convocatorias a los propietarios</p>
      </div>

      <PageInfoBanner>
        <p>Selecciona una asamblea para generar una vista previa de la convocatoria por correo. Los destinatarios se cargan automáticamente del catálogo de propietarios.</p>
        <p><strong>Nota:</strong> En este demo, los estados de entrega son simulados para mostrar la funcionalidad.</p>
      </PageInfoBanner>

      <div className="mb-6 max-w-sm">
        <Select value={selectedId} onValueChange={handleSelectAsamblea}>
          <SelectTrigger><SelectValue placeholder="Seleccionar asamblea..." /></SelectTrigger>
          <SelectContent>
            {asambleas.map(a => (
              <SelectItem key={a.id} value={a.id}>{a.nombre_evento}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selected && (
        <div className="space-y-6">
          {/* Status summary cards */}
          {statusCounts && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {(Object.entries(statusConfig) as [EmailStatus, typeof statusConfig[EmailStatus]][]).map(([key, cfg]) => {
                const Icon = cfg.icon;
                const count = statusCounts[key];
                const pct = conEmail.length > 0 ? ((count / conEmail.length) * 100).toFixed(0) : '0';
                return (
                  <Card key={key}>
                    <CardContent className="p-3 flex items-center gap-3">
                      <div className={`rounded-full p-2 ${cfg.color}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-lg font-bold">{count}</p>
                        <p className="text-[10px] text-muted-foreground">{cfg.label} ({pct}%)</p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Delivery progress bar */}
          {enviado && statusCounts && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Tasa de entrega</span>
                <span>{((statusCounts.entregado + statusCounts.abierto + statusCounts.recibido) / conEmail.length * 100).toFixed(0)}%</span>
              </div>
              <Progress value={(statusCounts.entregado + statusCounts.abierto + statusCounts.recibido) / conEmail.length * 100} className="h-2" />
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Email preview */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Vista previa de convocatoria</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg border bg-background p-6 space-y-4">
                  <div className="flex items-center gap-2 border-b pb-4">
                    <Building2 className="h-6 w-6 text-primary" />
                    <span className="text-lg font-bold">Asamblea360</span>
                    <Badge variant="outline" className="ml-auto text-[10px]">S360T</Badge>
                  </div>
                  <h2 className="text-lg font-semibold">Convocatoria a Asamblea</h2>
                  <p className="text-sm text-muted-foreground">
                    Estimado propietario, se le convoca a la asamblea <strong>{selected.nombre_evento}</strong>.
                  </p>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-muted-foreground" />
                      <span>{format(new Date(selected.fecha_hora_inicio), "EEEE d 'de' MMMM yyyy, HH:mm", { locale: es })}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users2 className="h-4 w-4 text-muted-foreground" />
                      <span>Administrador: {selected.admin_nombre || '—'}</span>
                    </div>
                  </div>
                  <div className="border-t pt-4 text-[11px] text-muted-foreground">
                    <p>Este correo es generado por Asamblea360 — Soluciones 360 Technology.</p>
                    <p>Si tiene preguntas, contacte a la administración de su copropiedad.</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Recipient list */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Destinatarios ({conEmail.length})</CardTitle>
                  <Badge variant="secondary">{destinatariosConEstado.length - conEmail.length} sin email</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="max-h-[360px] space-y-2 overflow-y-auto">
                  {destinatariosConEstado.map(d => {
                    const st = d.emailStatus ? statusConfig[d.emailStatus] : null;
                    const StIcon = st?.icon || Mail;
                    return (
                      <div key={d.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{d.propietario_nombre || d.codigo}</p>
                          <p className="text-xs text-muted-foreground truncate">{d.propietario_email || 'Sin email'}</p>
                        </div>
                        {d.propietario_email ? (
                          st ? (
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${st.color}`}>
                              <StIcon className="h-3 w-3" />
                              {st.label}
                            </span>
                          ) : (
                            <Mail className="h-4 w-4 text-primary" />
                          )
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-muted-foreground/30" />
                        )}
                      </div>
                    );
                  })}
                </div>
                <Button
                  className="mt-4 w-full"
                  onClick={handleEnviar}
                  disabled={enviando || conEmail.length === 0}
                >
                  {enviando ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Enviando...
                    </>
                  ) : enviado ? (
                    <>
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Reenviar Convocatoria ({conEmail.length})
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      Enviar Convocatoria ({conEmail.length})
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
