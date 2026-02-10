import { Card, CardContent } from '@/components/ui/card';
import { FileText } from 'lucide-react';

const Auditoria = () => {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Auditoría</h1>
        <p className="text-muted-foreground">Registro de actividades del sistema</p>
      </div>
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <FileText className="mb-4 h-12 w-12 text-muted-foreground" />
          <p className="text-muted-foreground">Módulo de auditoría — próximamente en Fase 3</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auditoria;
