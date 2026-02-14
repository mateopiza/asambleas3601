import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ShieldX } from 'lucide-react';

export default function Unauthorized() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
      <ShieldX className="h-16 w-16 text-destructive" />
      <h1 className="text-2xl font-bold">Acceso No Autorizado</h1>
      <p className="text-muted-foreground max-w-md">
        No tienes permisos para acceder a esta sección. Contacta al administrador si crees que es un error.
      </p>
      <Button onClick={() => navigate(-1)} variant="outline">
        Volver
      </Button>
    </div>
  );
}
