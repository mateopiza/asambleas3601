import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Loader2, Mail, Building2, CalendarDays, Users2, Send } from 'lucide-react';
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

export default function Convocatoria() {
  const { authUser } = useAuth();
  const [asambleas, setAsambleas] = useState<Asamblea[]>([]);
  const [destinatarios, setDestinatarios] = useState<Destinatario[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [loading, setLoading] = useState(true);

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

  const selected = asambleas.find(a => a.id === selectedId);
  const conEmail = destinatarios.filter(d => d.propietario_email);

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
        <p><strong>Nota:</strong> El envío real de correos estará disponible próximamente.</p>
      </PageInfoBanner>

      <div className="mb-6 max-w-sm">
        <Select value={selectedId} onValueChange={setSelectedId}>
          <SelectTrigger><SelectValue placeholder="Seleccionar asamblea..." /></SelectTrigger>
          <SelectContent>
            {asambleas.map(a => (
              <SelectItem key={a.id} value={a.id}>{a.nombre_evento}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selected && (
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
                <Badge variant="secondary">{destinatarios.length - conEmail.length} sin email</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="max-h-[360px] space-y-2 overflow-y-auto">
                {destinatarios.map(d => (
                  <div key={d.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                    <div>
                      <p className="font-medium">{d.propietario_nombre || d.codigo}</p>
                      <p className="text-xs text-muted-foreground">{d.propietario_email || 'Sin email'}</p>
                    </div>
                    {d.propietario_email ? (
                      <Mail className="h-4 w-4 text-primary" />
                    ) : (
                      <Mail className="h-4 w-4 text-muted-foreground/30" />
                    )}
                  </div>
                ))}
              </div>
              <Button
                className="mt-4 w-full"
                onClick={() => toast.info('Funcionalidad próxima — Envío de correos en desarrollo')}
              >
                <Send className="mr-2 h-4 w-4" />
                Enviar Convocatoria ({conEmail.length})
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
