import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import type { EstadoAsamblea } from '@/types/database';
import { ArrowRight } from 'lucide-react';

const ESTADO_FLOW: EstadoAsamblea[] = ['Registro', 'En Sesion', 'Votacion Abierta', 'Finalizada'];

const estadoColor: Record<EstadoAsamblea, string> = {
  'Registro': 'bg-muted text-muted-foreground',
  'En Sesion': 'bg-secondary text-secondary-foreground',
  'Votacion Abierta': 'bg-primary text-primary-foreground',
  'Finalizada': 'bg-destructive text-destructive-foreground',
};

interface Props {
  asambleaId: number;
  estadoActual: EstadoAsamblea;
  onChanged: (nuevo: EstadoAsamblea) => void;
}

export default function EstadoAsambleaControl({ asambleaId, estadoActual, onChanged }: Props) {
  const { authUser } = useAuth();
  const [loading, setLoading] = useState(false);

  if (authUser?.role === 'auditor') return null;

  const currentIdx = ESTADO_FLOW.indexOf(estadoActual);
  const nextEstado = currentIdx < ESTADO_FLOW.length - 1 ? ESTADO_FLOW[currentIdx + 1] : null;

  const handleAdvance = async () => {
    if (!nextEstado) return;
    setLoading(true);
    const { error } = await supabase
      .from('config_asambleas')
      .update({ estado_asamblea: nextEstado } as any)
      .eq('id', asambleaId);
    setLoading(false);
    if (error) {
      toast.error('Error al cambiar estado: ' + error.message);
    } else {
      toast.success(`Estado cambiado a "${nextEstado}"`);
      onChanged(nextEstado);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <Badge className={estadoColor[estadoActual]}>{estadoActual}</Badge>
      {nextEstado && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="sm" variant="outline" disabled={loading}>
              <ArrowRight className="mr-1 h-4 w-4" />
              Avanzar a "{nextEstado}"
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cambiar estado</AlertDialogTitle>
              <AlertDialogDescription>
                ¿Seguro que deseas cambiar el estado de "{estadoActual}" a "{nextEstado}"? Esta acción no se puede deshacer.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleAdvance}>Confirmar</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
