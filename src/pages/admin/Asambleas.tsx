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
    let query = supabase.from('asambleas').select('*').order('fecha_asamblea', { ascending: false });
    if (authUser?.role === 'admin_copropiedad' && authUser.copropiedadId) {
      query = query.eq('copropiedad_id', authUser.copropiedadId);
    }

    const { data } = await query;
    const baseAsambleas = (data || []).map(mapAsambleaToCardData);

    if (baseAsambleas.length === 0) {
      setAsambleas([]);
      setLoading(false);
      return;
    }

    const ids = baseAsambleas.map(a => a.id);
    const { data: participantes } = await supabase
      .from('participantes_asamblea')
      .select('asamblea_id, estado_acreditacion')
      .in('asamblea_id', ids);

    const resumen = new Map<number, { total: number; acreditados: number }>();
    (participantes || []).forEach((p: any) => {
      const row = resumen.get(p.asamblea_id) || { total: 0, acreditados: 0 };
      row.total += 1;
      if (p.estado_acreditacion === 'acreditado') row.acreditados += 1;
      resumen.set(p.asamblea_id, row);
    });

    setAsambleas(baseAsambleas.map((a) => {
      const r = resumen.get(a.id);
      if (!r) return a;
      return {
        ...a,
        total_participantes: r.total,
        acreditados: r.acreditados,
        porcentaje_quorum: r.total > 0 ? (r.acreditados / r.total) * 100 : 0,
      };
    }));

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

function mapAsambleaToCardData(v: any): AsambleaConQuorum {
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
