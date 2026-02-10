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
import type { ConfigAsamblea, Copropiedad } from '@/types/database';

const asambleaSchema = z.object({
  nombre_edificio: z.string().trim().min(1, 'Requerido').max(200),
  fecha_asamblea: z.string().min(1, 'Requerido'),
  admin_nombre: z.string().trim().min(1, 'Requerido').max(100),
  admin_email: z.string().trim().email('Email inválido').max(255),
  admin_telefono: z.string().max(20).optional().or(z.literal('')),
  nit_copropiedad: z.string().max(50).optional().or(z.literal('')),
  url_documentacion: z.string().max(500).optional().or(z.literal('')),
  copropiedad_id: z.string().optional().or(z.literal('')),
});

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asamblea?: ConfigAsamblea | null;
  onSaved: () => void;
}

export default function AsambleaFormModal({ open, onOpenChange, asamblea, onSaved }: Props) {
  const { authUser } = useAuth();
  const [saving, setSaving] = useState(false);
  const [copropiedades, setCopropiedades] = useState<Copropiedad[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    nombre_edificio: '',
    fecha_asamblea: '',
    admin_nombre: '',
    admin_email: '',
    admin_telefono: '',
    nit_copropiedad: '',
    url_documentacion: '',
    copropiedad_id: '',
  });

  useEffect(() => {
    if (open) {
      if (asamblea) {
        setForm({
          nombre_edificio: asamblea.nombre_edificio,
          fecha_asamblea: asamblea.fecha_asamblea ? asamblea.fecha_asamblea.slice(0, 16) : '',
          admin_nombre: asamblea.admin_nombre,
          admin_email: asamblea.admin_email,
          admin_telefono: asamblea.admin_telefono || '',
          nit_copropiedad: asamblea.nit_copropiedad || '',
          url_documentacion: asamblea.url_documentacion || '',
          copropiedad_id: asamblea.copropiedad_id || '',
        });
      } else {
        setForm({
          nombre_edificio: '',
          fecha_asamblea: '',
          admin_nombre: '',
          admin_email: '',
          admin_telefono: '',
          nit_copropiedad: '',
          url_documentacion: '',
          copropiedad_id: authUser?.copropiedadId || '',
        });
      }
      setErrors({});
    }
  }, [open, asamblea, authUser]);

  useEffect(() => {
    if (authUser?.role === 'superadmin') {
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
    const result = asambleaSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach(e => {
        if (e.path[0]) fieldErrors[e.path[0] as string] = e.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setSaving(true);
    const payload: Record<string, unknown> = {
      nombre_edificio: form.nombre_edificio.trim(),
      fecha_asamblea: new Date(form.fecha_asamblea).toISOString(),
      admin_nombre: form.admin_nombre.trim(),
      admin_email: form.admin_email.trim(),
      admin_telefono: form.admin_telefono || null,
      nit_copropiedad: form.nit_copropiedad || null,
      url_documentacion: form.url_documentacion || null,
      copropiedad_id: form.copropiedad_id || null,
    };

    let error;
    if (asamblea) {
      ({ error } = await supabase.from('config_asambleas').update(payload as any).eq('id', asamblea.id));
    } else {
      payload.estado_asamblea = 'Registro';
      ({ error } = await supabase.from('config_asambleas').insert(payload as any));
    }

    setSaving(false);
    if (error) {
      toast.error('Error al guardar: ' + error.message);
    } else {
      toast.success(asamblea ? 'Asamblea actualizada' : 'Asamblea creada');
      onOpenChange(false);
      onSaved();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{asamblea ? 'Editar Asamblea' : 'Nueva Asamblea'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Nombre del Edificio *</Label>
            <Input value={form.nombre_edificio} onChange={e => handleChange('nombre_edificio', e.target.value)} />
            {errors.nombre_edificio && <p className="text-sm text-destructive mt-1">{errors.nombre_edificio}</p>}
          </div>
          <div>
            <Label>Fecha y Hora *</Label>
            <Input type="datetime-local" value={form.fecha_asamblea} onChange={e => handleChange('fecha_asamblea', e.target.value)} />
            {errors.fecha_asamblea && <p className="text-sm text-destructive mt-1">{errors.fecha_asamblea}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Nombre Admin *</Label>
              <Input value={form.admin_nombre} onChange={e => handleChange('admin_nombre', e.target.value)} />
              {errors.admin_nombre && <p className="text-sm text-destructive mt-1">{errors.admin_nombre}</p>}
            </div>
            <div>
              <Label>Email Admin *</Label>
              <Input type="email" value={form.admin_email} onChange={e => handleChange('admin_email', e.target.value)} />
              {errors.admin_email && <p className="text-sm text-destructive mt-1">{errors.admin_email}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Teléfono Admin</Label>
              <Input value={form.admin_telefono} onChange={e => handleChange('admin_telefono', e.target.value)} />
            </div>
            <div>
              <Label>NIT Copropiedad</Label>
              <Input value={form.nit_copropiedad} onChange={e => handleChange('nit_copropiedad', e.target.value)} />
            </div>
          </div>
          <div>
            <Label>URL Documentación</Label>
            <Input value={form.url_documentacion} onChange={e => handleChange('url_documentacion', e.target.value)} />
          </div>
          {authUser?.role === 'superadmin' && (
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
              {saving ? 'Guardando...' : asamblea ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
