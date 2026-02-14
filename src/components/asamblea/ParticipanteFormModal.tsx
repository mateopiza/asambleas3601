import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { z } from 'zod';
import type { CensoMaestro, Unidad } from '@/types/database';

const schema = z.object({
  telefono_id: z.string().trim().min(1, 'Requerido').regex(/^\+\d{7,15}$/, 'Formato E.164: +573001234567'),
  codigo_acceso: z.string().trim().min(1, 'Requerido').max(50),
  nombre_completo: z.string().trim().min(1, 'Requerido').max(200),
  nombre_unidad: z.string().trim().min(1, 'Requerido').max(200),
  coeficiente: z.number().positive('Debe ser > 0'),
});

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asambleaId: string;
  copropiedadId?: string | null;
  participante?: CensoMaestro | null;
  onSaved: () => void;
}

export default function ParticipanteFormModal({ open, onOpenChange, asambleaId, copropiedadId, participante, onSaved }: Props) {
  const [saving, setSaving] = useState(false);
  const [unidades, setUnidades] = useState<Unidad[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    telefono_id: '',
    codigo_acceso: '',
    nombre_completo: '',
    nombre_unidad: '',
    coeficiente: '',
    tipo_usuario: 'PROPIETARIO' as 'PROPIETARIO' | 'DELEGADO',
    unidad_id: '',
    delegado_nombre: '',
    delegado_telefono: '',
  });

  useEffect(() => {
    if (open) {
      if (participante) {
        setForm({
          telefono_id: participante.telefono_id,
          codigo_acceso: participante.codigo_acceso,
          nombre_completo: participante.nombre_completo,
          nombre_unidad: participante.nombre_unidad,
          coeficiente: String(participante.coeficiente),
          tipo_usuario: participante.tipo_usuario,
          unidad_id: participante.unidad_id || '',
          delegado_nombre: participante.delegado_nombre || '',
          delegado_telefono: participante.delegado_telefono || '',
        });
      } else {
        setForm({ telefono_id: '', codigo_acceso: '', nombre_completo: '', nombre_unidad: '', coeficiente: '', tipo_usuario: 'PROPIETARIO', unidad_id: '', delegado_nombre: '', delegado_telefono: '' });
      }
      setErrors({});
    }
  }, [open, participante]);

  useEffect(() => {
    if (copropiedadId) {
      supabase.from('unidades').select('*').eq('copropiedad_id', copropiedadId).then(({ data }) => {
        if (data) setUnidades(data as unknown as Unidad[]);
      });
    }
  }, [copropiedadId]);

  const handleChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleSubmit = async () => {
    const result = schema.safeParse({
      ...form,
      coeficiente: Number(form.coeficiente),
    });
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach(e => { if (e.path[0]) fieldErrors[e.path[0] as string] = e.message; });
      setErrors(fieldErrors);
      return;
    }

    setSaving(true);
    const payload: Record<string, unknown> = {
      telefono_id: form.telefono_id.trim(),
      codigo_acceso: form.codigo_acceso.trim(),
      nombre_completo: form.nombre_completo.trim(),
      nombre_unidad: form.nombre_unidad.trim(),
      coeficiente: Number(form.coeficiente),
      tipo_usuario: form.tipo_usuario,
      asamblea_id: asambleaId,
      unidad_id: form.unidad_id || null,
      delegado_nombre: form.tipo_usuario === 'DELEGADO' ? form.delegado_nombre || null : null,
      delegado_telefono: form.tipo_usuario === 'DELEGADO' ? form.delegado_telefono || null : null,
    };

    let error;
    if (participante) {
      ({ error } = await supabase.from('participantes_asamblea').update(payload as any).eq('id', participante.id));
    } else {
      payload.estado_acreditacion = 'sin_acreditar';
      ({ error } = await supabase.from('participantes_asamblea').insert(payload as any));
    }

    setSaving(false);
    if (error) {
      toast.error('Error: ' + error.message);
    } else {
      toast.success(participante ? 'Participante actualizado' : 'Participante creado');
      onOpenChange(false);
      onSaved();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{participante ? 'Editar Participante' : 'Nuevo Participante'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Teléfono (E.164) *</Label>
              <Input placeholder="+573001234567" value={form.telefono_id} onChange={e => handleChange('telefono_id', e.target.value)} />
              {errors.telefono_id && <p className="text-sm text-destructive mt-1">{errors.telefono_id}</p>}
            </div>
            <div>
              <Label>Código de Acceso *</Label>
              <Input value={form.codigo_acceso} onChange={e => handleChange('codigo_acceso', e.target.value)} />
              {errors.codigo_acceso && <p className="text-sm text-destructive mt-1">{errors.codigo_acceso}</p>}
            </div>
          </div>
          <div>
            <Label>Nombre Completo *</Label>
            <Input value={form.nombre_completo} onChange={e => handleChange('nombre_completo', e.target.value)} />
            {errors.nombre_completo && <p className="text-sm text-destructive mt-1">{errors.nombre_completo}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Nombre Unidad *</Label>
              <Input placeholder="Torre 1 - Apto 101" value={form.nombre_unidad} onChange={e => handleChange('nombre_unidad', e.target.value)} />
              {errors.nombre_unidad && <p className="text-sm text-destructive mt-1">{errors.nombre_unidad}</p>}
            </div>
            <div>
              <Label>Coeficiente *</Label>
              <Input type="number" step="0.0001" min="0" value={form.coeficiente} onChange={e => handleChange('coeficiente', e.target.value)} />
              {errors.coeficiente && <p className="text-sm text-destructive mt-1">{errors.coeficiente}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Tipo de Usuario</Label>
              <Select value={form.tipo_usuario} onValueChange={v => handleChange('tipo_usuario', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PROPIETARIO">Propietario</SelectItem>
                  <SelectItem value="DELEGADO">Delegado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {unidades.length > 0 && (
              <div>
                <Label>Unidad (catálogo)</Label>
                <Select value={form.unidad_id} onValueChange={v => handleChange('unidad_id', v)}>
                  <SelectTrigger><SelectValue placeholder="Opcional" /></SelectTrigger>
                  <SelectContent>
                    {unidades.map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.codigo}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          {form.tipo_usuario === 'DELEGADO' && (
            <div className="grid grid-cols-2 gap-4 p-3 rounded-md border border-border bg-muted/50">
              <div>
                <Label>Nombre Delegado</Label>
                <Input value={form.delegado_nombre} onChange={e => handleChange('delegado_nombre', e.target.value)} />
              </div>
              <div>
                <Label>Teléfono Delegado</Label>
                <Input value={form.delegado_telefono} onChange={e => handleChange('delegado_telefono', e.target.value)} />
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving ? 'Guardando...' : participante ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
