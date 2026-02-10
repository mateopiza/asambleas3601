import { Card, CardContent } from '@/components/ui/card';
import { HomeIcon } from 'lucide-react';

const Unidades = () => {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Unidades</h1>
        <p className="text-muted-foreground">Catálogo de inmuebles de la copropiedad</p>
      </div>
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <HomeIcon className="mb-4 h-12 w-12 text-muted-foreground" />
          <p className="text-muted-foreground">Módulo de unidades — próximamente en Fase 3</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default Unidades;
