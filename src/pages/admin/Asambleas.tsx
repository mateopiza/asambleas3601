import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, Plus, CalendarDays, Users } from 'lucide-react';
import type { ConfigAsamblea, EstadoAsamblea } from '@/types/database';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const estadoBadgeVariant: Record<EstadoAsamblea, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  'Registro': 'outline',
  'En Sesion': 'secondary',
  'Votacion Abierta': 'default',
  'Finalizada': 'destructive',
};

const Asambleas = () => {
  const [asambleas, setAsambleas] = useState<ConfigAsamblea[]>([]);
  const [loading, setLoading] = useState(true);
  const { authUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAsambleas = async () => {
      let query = supabase.from('config_asambleas').select('*').order('fecha_asamblea', { ascending: false });

      if (authUser?.role === 'admin_copropiedad' && authUser.copropiedadId) {
        query = query.eq('copropiedad_id', authUser.copropiedadId);
      }

      const { data, error } = await query;
      if (!error && data) setAsambleas(data as unknown as ConfigAsamblea[]);
      setLoading(false);
    };

    fetchAsambleas();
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
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Asambleas</h1>
          <p className="text-muted-foreground">Gestión de asambleas de copropiedad</p>
        </div>
        {authUser?.role !== 'auditor' && (
          <Button>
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
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default Asambleas;
