import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, Plus, CalendarDays, Users, BarChart3 } from 'lucide-react';
import type { ConfigAsamblea, EstadoAsamblea } from '@/types/database';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Progress } from '@/components/ui/progress';
import AsambleaFormModal from '@/components/asamblea/AsambleaFormModal';

const estadoBadgeVariant: Record<EstadoAsamblea, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  'Registro': 'outline',
  'En Sesion': 'secondary',
  'Votacion Abierta': 'default',
  'Finalizada': 'destructive',
};

interface AsambleaConQuorum extends ConfigAsamblea {
  total_participantes?: number;
  acreditados?: number;
  porcentaje_quorum?: number;
}

const Asambleas = () => {
  const [asambleas, setAsambleas] = useState<AsambleaConQuorum[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAsamblea, setEditingAsamblea] = useState<ConfigAsamblea | null>(null);
  const { authUser } = useAuth();
  const navigate = useNavigate();

  const fetchAsambleas = useCallback(async () => {
    // Try vista_asambleas first for quorum data
    let query = supabase.from('vista_asambleas' as any).select('*').order('fecha', { ascending: false });

    if (authUser?.role === 'admin_copropiedad' && authUser.copropiedadId) {
      // vista_asambleas may not have copropiedad_id, fall back to config_asambleas
      const { data: viewData } = await query;
      if (viewData && viewData.length > 0) {
        // Filter by fetching config_asambleas ids for this copropiedad
        const { data: configData } = await supabase
          .from('config_asambleas')
          .select('id')
          .eq('copropiedad_id', authUser.copropiedadId);
        const ids = new Set((configData || []).map((c: any) => c.id));
        const filtered = (viewData as any[]).filter((a: any) => ids.has(a.id));
        setAsambleas(filtered.map(mapVistaToAsamblea));
      } else {
        // Fallback to config_asambleas
        const { data } = await supabase
          .from('config_asambleas')
          .select('*')
          .eq('copropiedad_id', authUser.copropiedadId)
          .order('fecha_asamblea', { ascending: false });
        if (data) setAsambleas(data as unknown as AsambleaConQuorum[]);
      }
    } else {
      const { data } = await query;
      if (data) {
        setAsambleas((data as any[]).map(mapVistaToAsamblea));
      } else {
        // Fallback
        const { data: fallback } = await supabase.from('config_asambleas').select('*').order('fecha_asamblea', { ascending: false });
        if (fallback) setAsambleas(fallback as unknown as AsambleaConQuorum[]);
      }
    }
    setLoading(false);
  }, [authUser]);

  useEffect(() => { fetchAsambleas(); }, [fetchAsambleas]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Asambleas</h1>
          <p className="text-muted-foreground">Gestión de asambleas de copropiedad</p>
        </div>
        {authUser?.role !== 'auditor' && (
          <Button onClick={() => { setEditingAsamblea(null); setModalOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" />
            Nueva Asamblea
          </Button>
        )}
      </div>

      {asambleas.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CalendarDays className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">No hay asambleas registradas</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {asambleas.map((a) => (
            <Card
              key={a.id}
              className="cursor-pointer transition-shadow hover:shadow-md"
              onClick={() => navigate(`/admin/asamblea/${a.id}`)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg">{a.nombre_edificio}</CardTitle>
                  <Badge variant={estadoBadgeVariant[a.estado_asamblea]}>
                    {a.estado_asamblea}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4" />
                    <span>{format(new Date(a.fecha_asamblea), "d 'de' MMMM yyyy, HH:mm", { locale: es })}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    <span>{a.admin_nombre}</span>
                  </div>
                  {a.porcentaje_quorum != null && (
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <BarChart3 className="h-4 w-4" />
                        <span>Quórum: {a.porcentaje_quorum.toFixed(1)}%</span>
                        <span className="text-xs">({a.acreditados || 0}/{a.total_participantes || 0})</span>
                      </div>
                      <Progress value={a.porcentaje_quorum} className="h-1.5" />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AsambleaFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        asamblea={editingAsamblea}
        onSaved={fetchAsambleas}
      />
    </div>
  );
};

function mapVistaToAsamblea(v: any): AsambleaConQuorum {
  return {
    id: v.id,
    asamblea_uuid: v.asamblea_uuid || null,
    nombre_edificio: v.nombre || v.nombre_edificio || '',
    fecha_asamblea: v.fecha || v.fecha_asamblea || '',
    estado_asamblea: v.estado || v.estado_asamblea || 'Registro',
    nit_copropiedad: v.nit_copropiedad || null,
    admin_nombre: v.admin_nombre || '',
    admin_email: v.admin_email || '',
    admin_telefono: v.admin_telefono || null,
    url_documentacion: v.url_documentacion || null,
    template_hsm_id: v.template_hsm_id || null,
    copropiedad_id: v.copropiedad_id || null,
    salt_hash: v.salt_hash || null,
    created_at: v.created_at || null,
    updated_at: v.updated_at || null,
    total_participantes: v.total_participantes,
    acreditados: v.acreditados,
    porcentaje_quorum: v.porcentaje_quorum,
  };
}

export default Asambleas;
