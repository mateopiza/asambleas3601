import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { z } from 'zod';
import type { Unidad, TipoUnidad, Copropiedad } from '@/types/database';

const TIPOS_UNIDAD: TipoUnidad[] = ['apartamento', 'penthouse', 'local_comercial', 'parqueadero', 'deposito', 'oficina'];

const TIPO_LABELS: Record<TipoUnidad, string> = {
  apartamento: 'Apartamento',
  penthouse: 'Penthouse',
  local_comercial: 'Local Comercial',
  parqueadero: 'Parqueadero',
  deposito: 'Depósito',
  oficina: 'Oficina',
};

const unidadSchema = z.object({
  codigo: z.string().trim().min(1, 'Requerido').max(50),
  tipo: z.enum(['apartamento', 'penthouse', 'local_comercial', 'parqueadero', 'deposito', 'oficina']),
  propietario_nombre: z.string().max(200).optional().or(z.literal('')),
  propietario_telefono: z.string().max(20).optional().or(z.literal('')),
  propietario_email: z.string().email('Email inválido').max(255).optional().or(z.literal('')),
  coeficiente: z.number().positive('Debe ser mayor a 0'),
});

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unidad?: Unidad | null;
  copropiedadId?: string | null;
  onSaved: () => void;
}

export default function UnidadFormModal({ open, onOpenChange, unidad, copropiedadId, onSaved }: Props) {
  const { authUser } = useAuth();
  const [saving, setSaving] = useState(false);
  const [copropiedades, setCopropiedades] = useState<Copropiedad[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    codigo: '',
    tipo: 'apartamento' as TipoUnidad,
    propietario_nombre: '',
    propietario_telefono: '',
    propietario_email: '',
    coeficiente: '',
    copropiedad_id: '',
  });

  useEffect(() => {
    if (open) {
      if (unidad) {
        setForm({
          codigo: unidad.codigo,
          tipo: unidad.tipo,
          propietario_nombre: unidad.propietario_nombre || '',
          propietario_telefono: unidad.propietario_telefono || '',
          propietario_email: unidad.propietario_email || '',
          coeficiente: String(unidad.coeficiente),
          copropiedad_id: unidad.copropiedad_id || '',
        });
      } else {
        setForm({
          codigo: '',
          tipo: 'apartamento',
          propietario_nombre: '',
          propietario_telefono: '',
          propietario_email: '',
          coeficiente: '',
          copropiedad_id: copropiedadId || authUser?.copropiedadId || '',
        });
      }
      setErrors({});
    }
  }, [open, unidad, copropiedadId, authUser]);

  useEffect(() => {
    if (authUser?.role === 'super_admin') {
      supabase.from('copropiedades').select('*').then(({ data }) => {
        if (data) setCopropiedades(data as unknown as Copropiedad[]);
      });
    }
  }, [authUser]);

  const handleChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleSubmit = async () => {
    const parsed = unidadSchema.safeParse({
      ...form,
      coeficiente: Number(form.coeficiente) || 0,
    });
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      parsed.error.errors.forEach(e => {
        if (e.path[0]) fieldErrors[e.path[0] as string] = e.message;
      });
      setErrors(fieldErrors);
      return;
    }

    // Check coefficient sum warning
    setSaving(true);
    try {
      const coefVal = Number(form.coeficiente);
      const { data: allUnidades } = await supabase
        .from('unidades')
        .select('id, coeficiente')
        .eq('copropiedad_id', form.copropiedad_id || copropiedadId || '');
      if (allUnidades) {
        const sumaOtras = allUnidades
          .filter(u => !unidad || u.id !== unidad.id)
          .reduce((sum, u) => sum + Number(u.coeficiente), 0);
        const nuevaSuma = sumaOtras + coefVal;
        if (nuevaSuma > 100.00005) {
          toast.warning(`Advertencia: la suma de coeficientes será ${nuevaSuma.toFixed(4)}%, superior a 100%`);
        }
      }
    } catch { /* continue saving */ }

    const payload: Record<string, unknown> = {
      codigo: form.codigo.trim(),
      tipo: form.tipo,
      propietario_nombre: form.propietario_nombre || null,
      propietario_telefono: form.propietario_telefono || null,
      propietario_email: form.propietario_email || null,
      coeficiente: Number(form.coeficiente),
      copropiedad_id: form.copropiedad_id || null,
    };

    let error;
    if (unidad) {
      ({ error } = await supabase.from('unidades').update(payload as any).eq('id', unidad.id));
    } else {
      ({ error } = await supabase.from('unidades').insert(payload as any));
    }

    setSaving(false);
    if (error) {
      toast.error('Error al guardar: ' + error.message);
    } else {
      toast.success(unidad ? 'Unidad actualizada' : 'Unidad creada');
      onOpenChange(false);
      onSaved();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{unidad ? 'Editar Unidad' : 'Nueva Unidad'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Código *</Label>
              <Input value={form.codigo} onChange={e => handleChange('codigo', e.target.value)} />
              {errors.codigo && <p className="text-sm text-destructive mt-1">{errors.codigo}</p>}
            </div>
            <div>
              <Label>Tipo *</Label>
              <Select value={form.tipo} onValueChange={v => handleChange('tipo', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TIPOS_UNIDAD.map(t => (
                    <SelectItem key={t} value={t}>{TIPO_LABELS[t]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Propietario</Label>
            <Input value={form.propietario_nombre} onChange={e => handleChange('propietario_nombre', e.target.value)} placeholder="Nombre completo" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Teléfono</Label>
              <Input value={form.propietario_telefono} onChange={e => handleChange('propietario_telefono', e.target.value)} />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" value={form.propietario_email} onChange={e => handleChange('propietario_email', e.target.value)} />
              {errors.propietario_email && <p className="text-sm text-destructive mt-1">{errors.propietario_email}</p>}
            </div>
          </div>
          <div>
            <Label>Coeficiente *</Label>
            <Input type="number" step="0.0001" min="0" value={form.coeficiente} onChange={e => handleChange('coeficiente', e.target.value)} />
            {errors.coeficiente && <p className="text-sm text-destructive mt-1">{errors.coeficiente}</p>}
          </div>
          {authUser?.role === 'super_admin' && (
            <div>
              <Label>Copropiedad</Label>
              <Select value={form.copropiedad_id} onValueChange={v => handleChange('copropiedad_id', v)}>
                <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                <SelectContent>
                  {copropiedades.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving ? 'Guardando...' : unidad ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
