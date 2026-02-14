import { useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { VistaDashboardAsamblea, ConfigAsamblea } from '@/types/database';
import { Loader2, Users, CheckCircle, BarChart3, Pencil } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import EstadoAsambleaControl from '@/components/asamblea/EstadoAsambleaControl';
import TabPreguntas from '@/components/asamblea/TabPreguntas';
import TabParticipantes from '@/components/asamblea/TabParticipantes';
import AsambleaFormModal from '@/components/asamblea/AsambleaFormModal';

const AsambleaDetalle = () => {
  const { id } = useParams<{ id: string }>();
  const { authUser } = useAuth();
  const [dashboard, setDashboard] = useState<VistaDashboardAsamblea | null>(null);
  const [asamblea, setAsamblea] = useState<ConfigAsamblea | null>(null);
  const [loading, setLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const fetchData = useCallback(async () => {
    if (!id) return;
    const asambleaId = Number(id);

    const [asamRes, participantesRes] = await Promise.all([
      supabase.from('asambleas').select('*').eq('id', asambleaId).maybeSingle(),
      supabase.from('participantes_asamblea').select('estado_acreditacion').eq('asamblea_id', asambleaId),
    ]);

    if (asamRes.data) {
      const asambleaData = asamRes.data as unknown as ConfigAsamblea;
      setAsamblea(asambleaData);

      const participantes = participantesRes.data || [];
      const total = participantes.length;
      const acreditados = participantes.filter((p: any) => p.estado_acreditacion === 'acreditado').length;

      setDashboard({
        asamblea_id: asambleaId,
        nombre_edificio: asambleaData.nombre_edificio,
        estado_asamblea: asambleaData.estado_asamblea,
        total_participantes: total,
        acreditados,
        porcentaje_quorum: total > 0 ? (acreditados / total) * 100 : 0,
      });
    }

    setLoading(false);
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const asambleaId = Number(id);
  const estadoActual = asamblea?.estado_asamblea || dashboard?.estado_asamblea || 'Registro';

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{dashboard?.nombre_edificio || asamblea?.nombre_edificio}</h1>
          <EstadoAsambleaControl
            asambleaId={asambleaId}
            estadoActual={estadoActual}
            onChanged={() => fetchData()}
          />
        </div>
        {authUser?.role !== 'auditor' && asamblea && (
          <Button variant="outline" onClick={() => setEditModalOpen(true)}>
            <Pencil className="mr-2 h-4 w-4" /> Editar
          </Button>
        )}
      </div>

      {dashboard && (
        <div className="mb-6 grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Users className="h-4 w-4" /> Total Participantes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{dashboard.total_participantes}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <CheckCircle className="h-4 w-4" /> Acreditados
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{dashboard.acreditados}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <BarChart3 className="h-4 w-4" /> Quórum
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{dashboard.porcentaje_quorum?.toFixed(1)}%</p>
              <Progress value={dashboard.porcentaje_quorum} className="mt-2" />
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="preguntas">
        <TabsList>
          <TabsTrigger value="preguntas">Preguntas</TabsTrigger>
          <TabsTrigger value="participantes">Participantes</TabsTrigger>
        </TabsList>
        <TabsContent value="preguntas">
          <TabPreguntas asambleaId={asambleaId} />
        </TabsContent>
        <TabsContent value="participantes">
          <TabParticipantes asambleaId={asambleaId} copropiedadId={asamblea?.copropiedad_id} />
        </TabsContent>
      </Tabs>

      {asamblea && (
        <AsambleaFormModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          asamblea={asamblea}
          onSaved={fetchData}
        />
      )}
    </div>
  );
};

export default AsambleaDetalle;
