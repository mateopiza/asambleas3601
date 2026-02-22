import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Building2, ChevronRight, ChevronLeft, FileSpreadsheet, CalendarDays, Users, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asambleaEnSesionId?: string;
}

const STEPS = [
  { icon: Building2, title: 'Datos de la copropiedad' },
  { icon: FileSpreadsheet, title: 'Facturación y proveedor' },
  { icon: CalendarDays, title: 'Crear la asamblea' },
  { icon: Users, title: 'Importar censo' },
  { icon: CheckCircle2, title: '¡Listo para empezar!' },
];

const PROVEEDORES = [
  'Davivienda', 'Bancolombia', 'SAP Business One', 'SICO PH', 'BuilderAll PH',
  'AdminPH', 'Excel/Manual', 'Otro proveedor',
];

export default function DemoSetupWizard({ open, onOpenChange, asambleaEnSesionId }: Props) {
  const [step, setStep] = useState(0);
  const [proveedor, setProveedor] = useState('');
  const navigate = useNavigate();

  const progressPct = ((step + 1) / STEPS.length) * 100;
  const StepIcon = STEPS[step].icon;

  const goNext = () => { if (step < STEPS.length - 1) setStep(s => s + 1); };
  const goPrev = () => { if (step > 0) setStep(s => s - 1); };

  const handleFinish = () => {
    onOpenChange(false);
    setStep(0);
    if (asambleaEnSesionId) navigate(`/admin/asamblea/${asambleaEnSesionId}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <StepIcon className="h-5 w-5 text-primary" />
            {STEPS[step].title}
          </DialogTitle>
        </DialogHeader>

        <Progress value={progressPct} className="h-1 mb-4" />

        {/* Step 0 - Datos de la copropiedad */}
        {step === 0 && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              En Asamblea360, una copropiedad se compone de <strong>unidades inmobiliarias</strong>. Cada unidad tiene un tipo, un coeficiente de copropiedad y un propietario.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { tipo: 'Apartamentos', cantidad: 60, emoji: '🏠' },
                { tipo: 'Parqueaderos', cantidad: 20, emoji: '🅿️' },
                { tipo: 'Locales', cantidad: 8, emoji: '🏪' },
                { tipo: 'Depósitos', cantidad: 5, emoji: '📦' },
                { tipo: 'Penthouses', cantidad: 4, emoji: '🏢' },
                { tipo: 'Oficinas', cantidad: 3, emoji: '💼' },
              ].map(u => (
                <Card key={u.tipo}>
                  <CardContent className="p-3 flex items-center gap-2">
                    <span className="text-lg">{u.emoji}</span>
                    <div>
                      <p className="font-medium text-sm">{u.tipo}</p>
                      <p className="text-xs text-muted-foreground">{u.cantidad} unidades</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="flex items-center gap-2 rounded-md bg-muted p-3">
              <Badge variant="secondary">100 unidades</Badge>
              <span className="text-xs text-muted-foreground">ya cargadas en este demo</span>
            </div>
          </div>
        )}

        {/* Step 1 - Facturación */}
        {step === 1 && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Si tu copropiedad usa un <strong>proveedor de facturación</strong> externo, podemos homologar automáticamente las columnas de tu base de datos para que la importación de datos sea directa.
            </p>
            <Select value={proveedor} onValueChange={setProveedor}>
              <SelectTrigger><SelectValue placeholder="Seleccionar proveedor..." /></SelectTrigger>
              <SelectContent>
                {PROVEEDORES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
            {proveedor && (
              <Card>
                <CardContent className="p-3 text-sm space-y-2">
                  <p className="font-medium">Columnas a mapear:</p>
                  <div className="grid grid-cols-2 gap-1 text-xs text-muted-foreground">
                    <span>• Código unidad → <strong>codigo</strong></span>
                    <span>• Coeficiente → <strong>coeficiente</strong></span>
                    <span>• Nombre propietario → <strong>propietario_nombre</strong></span>
                    <span>• Email → <strong>propietario_email</strong></span>
                    <span>• Teléfono → <strong>celular_propietario</strong></span>
                    <span>• Tipo unidad → <strong>tipo</strong></span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {proveedor === 'Excel/Manual'
                      ? 'Puedes descargar nuestra plantilla CSV desde la sección de Unidades.'
                      : `Integración con ${proveedor} permite importación directa del censo.`}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Step 2 - Crear asamblea */}
        {step === 2 && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Para crear una asamblea necesitas estos campos:
            </p>
            <div className="space-y-3">
              {[
                { campo: 'Nombre del evento', ejemplo: 'Asamblea General Ordinaria 2026', desc: 'Identifica la asamblea para todos los participantes' },
                { campo: 'Fecha y hora de inicio', ejemplo: '15/01/2026 09:00 AM', desc: 'Cuándo empieza la sesión' },
                { campo: 'Quórum mínimo (%)', ejemplo: '50%', desc: 'Porcentaje de coeficientes necesario para sesionar' },
                { campo: 'Administrador', ejemplo: 'Juan Pablo Ríos', desc: 'Nombre y email del admin que preside' },
              ].map(f => (
                <div key={f.campo} className="rounded-md border p-3">
                  <p className="text-sm font-medium">{f.campo}</p>
                  <p className="text-xs text-muted-foreground">{f.desc}</p>
                  <p className="text-xs font-mono text-primary mt-1">Ej: {f.ejemplo}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 3 - Importar censo */}
        {step === 3 && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Los participantes se importan desde el catálogo de unidades. Puedes hacerlo de dos maneras:
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Card className="border-primary/50">
                <CardContent className="p-4 text-center space-y-2">
                  <FileSpreadsheet className="h-8 w-8 text-primary mx-auto" />
                  <p className="font-medium text-sm">Importar CSV</p>
                  <p className="text-xs text-muted-foreground">Sube un archivo con las columnas: código, nombre, coeficiente, cédula, email, teléfono</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center space-y-2">
                  <Users className="h-8 w-8 text-muted-foreground mx-auto" />
                  <p className="font-medium text-sm">Manual</p>
                  <p className="text-xs text-muted-foreground">Agrega participantes uno por uno desde la pestaña de participantes</p>
                </CardContent>
              </Card>
            </div>
            <div className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
              <strong>Columnas del CSV:</strong> nombre_unidad, nombre_completo, coeficiente, cedula_propietario, email_acreditacion, telefono_vinculado
            </div>
          </div>
        )}

        {/* Step 4 - Listo */}
        {step === 4 && (
          <div className="space-y-4 text-center py-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-lg font-bold">¡Todo listo!</h3>
            <p className="text-sm text-muted-foreground">
              Ya conoces los pasos para organizar una asamblea. En este demo puedes explorar la asamblea <strong>"En Sesión"</strong> que tiene participantes, preguntas y votaciones activas.
            </p>
            <div className="rounded-md border p-3 text-left">
              <p className="text-xs text-muted-foreground space-y-1">
                <span className="block">✅ 100 unidades inmobiliarias cargadas</span>
                <span className="block">✅ 3 asambleas en diferentes estados</span>
                <span className="block">✅ Preguntas con votaciones y resultados</span>
                <span className="block">✅ Delegaciones, soporte y auditoría</span>
              </p>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between pt-2 border-t">
          <span className="text-[10px] text-muted-foreground">Paso {step + 1} de {STEPS.length}</span>
          <div className="flex gap-2">
            {step > 0 && (
              <Button variant="ghost" size="sm" onClick={goPrev}>
                <ChevronLeft className="h-3 w-3 mr-1" /> Anterior
              </Button>
            )}
            {step < STEPS.length - 1 ? (
              <Button size="sm" onClick={goNext}>
                Siguiente <ChevronRight className="h-3 w-3 ml-1" />
              </Button>
            ) : (
              <Button size="sm" onClick={handleFinish}>
                Explorar asamblea <ChevronRight className="h-3 w-3 ml-1" />
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
