import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, QrCode, Users2, CalendarDays } from 'lucide-react';
import PageInfoBanner from '@/components/PageInfoBanner';

interface AsambleaResumen {
  id: string;
  nombre_evento: string;
  estado: string;
  fecha_hora_inicio: string;
}

const ESTADO_COLORS: Record<string, string> = {
  CONVOCADA: 'bg-blue-100 text-blue-700',
  EN_SESION: 'bg-green-100 text-green-700',
  CERRADA: 'bg-muted text-muted-foreground',
  CANCELADA: 'bg-destructive/10 text-destructive',
};

const Votantes = () => {
  const { authUser } = useAuth();
  const navigate = useNavigate();
  const [asambleas, setAsambleas] = useState<AsambleaResumen[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      let query = supabase
        .from('config_asamblea')
        .select('id, nombre_evento, estado, fecha_hora_inicio')
        .order('fecha_hora_inicio', { ascending: false });

      if (authUser?.role === 'admin' && authUser.copropiedadId) {
        query = query.eq('copropiedad_id', authUser.copropiedadId);
      }

      const { data } = await query;
      if (data) setAsambleas(data as AsambleaResumen[]);
      setLoading(false);
    };
    fetch();
  }, [authUser]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <PageInfoBanner>
        <p>Centro de acreditación de votantes. Selecciona una asamblea y usa el escáner QR para habilitar a cada participante. Solo los participantes acreditados podrán votar.</p>
        <p><strong>Seguridad:</strong> El QR contiene un token único por participante que solo puede ser leído desde esta aplicación.</p>
      </PageInfoBanner>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Votantes & Acreditación QR</h1>
        <p className="text-muted-foreground">
          Selecciona una asamblea para acceder al escáner QR y habilitar votantes
        </p>
      </div>

      {asambleas.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users2 className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">No hay asambleas creadas</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {asambleas.map((a) => (
            <Card key={a.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-base leading-tight">{a.nombre_evento}</CardTitle>
                  <Badge className={ESTADO_COLORS[a.estado] || 'bg-muted text-muted-foreground'}>
                    {a.estado}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CalendarDays className="h-4 w-4" />
                  {new Date(a.fecha_hora_inicio).toLocaleDateString('es-CO', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
                <Button
                  className="w-full"
                  variant={a.estado === 'EN_SESION' ? 'default' : 'outline'}
                  onClick={() => navigate(`/admin/asamblea/${a.id}/qr`)}
                >
                  <QrCode className="mr-2 h-4 w-4" />
                  Escáner QR
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default Votantes;
