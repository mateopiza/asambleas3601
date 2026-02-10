import { useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { VistaDashboardAsamblea } from '@/types/database';
import { Loader2, Users, CheckCircle, BarChart3 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

const AsambleaDetalle = () => {
  const { id } = useParams<{ id: string }>();
  const [dashboard, setDashboard] = useState<VistaDashboardAsamblea | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const fetch = async () => {
      const { data } = await supabase
        .from('vista_dashboard_asamblea' as any)
        .select('*')
        .eq('asamblea_id', Number(id))
        .maybeSingle();
      if (data) setDashboard(data as unknown as VistaDashboardAsamblea);
      setLoading(false);
    };
    fetch();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      {dashboard && (
        <>
          <div className="mb-6">
            <h1 className="text-2xl font-bold">{dashboard.nombre_edificio}</h1>
            <p className="text-muted-foreground">Estado: {dashboard.estado_asamblea}</p>
          </div>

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
        </>
      )}

      <Tabs defaultValue="preguntas">
        <TabsList>
          <TabsTrigger value="preguntas">Preguntas</TabsTrigger>
          <TabsTrigger value="participantes">Participantes</TabsTrigger>
        </TabsList>
        <TabsContent value="preguntas">
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              Módulo de preguntas — próximamente en Fase 2
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="participantes">
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              Módulo de participantes — próximamente en Fase 2
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AsambleaDetalle;
