import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, GripVertical } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface TipoUnidadCustom {
  key: string;
  label: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  copropiedadId: string;
  initialTipos: TipoUnidadCustom[];
  onSaved: (tipos: TipoUnidadCustom[]) => void;
}

const DEFAULT_TIPOS: TipoUnidadCustom[] = [
  { key: 'apartamento', label: 'Apartamento' },
  { key: 'penthouse', label: 'Penthouse' },
  { key: 'local_comercial', label: 'Local Comercial' },
  { key: 'parqueadero', label: 'Parqueadero' },
  { key: 'deposito', label: 'Depósito' },
  { key: 'oficina', label: 'Oficina' },
];

function generateKey(label: string): string {
  return label
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

export { DEFAULT_TIPOS };

export default function TiposUnidadConfig({ open, onOpenChange, copropiedadId, initialTipos, onSaved }: Props) {
  const [tipos, setTipos] = useState<TipoUnidadCustom[]>(initialTipos.length > 0 ? initialTipos : DEFAULT_TIPOS);
  const [newLabel, setNewLabel] = useState('');
  const [saving, setSaving] = useState(false);

  const addTipo = () => {
    const label = newLabel.trim();
    if (!label) return;
    const key = generateKey(label);
    if (tipos.some(t => t.key === key)) {
      toast.error('Ya existe un tipo con esa clave');
      return;
    }
    setTipos(prev => [...prev, { key, label }]);
    setNewLabel('');
  };

  const removeTipo = (key: string) => {
    setTipos(prev => prev.filter(t => t.key !== key));
  };

  const handleSave = async () => {
    if (tipos.length === 0) {
      toast.error('Debe haber al menos un tipo de unidad');
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from('copropiedades')
      .update({ tipos_unidad_json: tipos } as any)
      .eq('id', copropiedadId);

    setSaving(false);
    if (error) {
      toast.error('Error al guardar: ' + error.message);
    } else {
      toast.success('Tipos de unidad actualizados');
      onSaved(tipos);
      onOpenChange(false);
    }
  };

  const handleReset = () => {
    setTipos(DEFAULT_TIPOS);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Configurar Tipos de Unidad</DialogTitle>
        </DialogHeader>

        <p className="text-sm text-muted-foreground">
          Define los tipos de inmueble disponibles para esta copropiedad. Estos tipos aparecerán en el formulario de unidades y en las importaciones CSV.
        </p>

        <div className="space-y-3 mt-4">
          {tipos.map((tipo) => (
            <div key={tipo.key} className="flex items-center gap-2 p-2 rounded-md border bg-card">
              <GripVertical className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium">{tipo.label}</span>
                <Badge variant="outline" className="ml-2 text-xs">{tipo.key}</Badge>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                onClick={() => removeTipo(tipo.key)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>

        <div className="flex gap-2 mt-4">
          <div className="flex-1">
            <Label className="sr-only">Nuevo tipo</Label>
            <Input
              placeholder="Ej: Apartamento con cuarto útil"
              value={newLabel}
              onChange={e => setNewLabel(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTipo())}
            />
          </div>
          <Button variant="outline" onClick={addTipo} disabled={!newLabel.trim()}>
            <Plus className="h-4 w-4 mr-1" /> Agregar
          </Button>
        </div>

        <div className="flex items-center justify-between pt-4 border-t mt-4">
          <Button variant="ghost" size="sm" onClick={handleReset}>
            Restaurar predeterminados
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Guardando...' : 'Guardar'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
