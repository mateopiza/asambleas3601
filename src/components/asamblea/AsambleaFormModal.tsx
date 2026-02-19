import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useDemoMode } from '@/contexts/DemoModeContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { z } from 'zod';
import type { ConfigAsamblea, Copropiedad } from '@/types/database';

const asambleaSchema = z.object({
  nombre_evento: z.string().trim().min(1, 'Requerido').max(200),
  fecha_hora_inicio: z.string().min(1, 'Requerido'),
  admin_nombre: z.string().trim().min(1, 'Requerido').max(100),
  admin_email: z.string().trim().email('Email inválido').max(255),
  admin_telefono: z.string().max(20).optional().or(z.literal('')),
  nit_copropiedad: z.string().max(50).optional().or(z.literal('')),
  url_documentacion: z.string().max(500).optional().or(z.literal('')),
  copropiedad_id: z.string().optional().or(z.literal('')),
  quorum_minimo_pct: z.number().min(0).max(100).optional(),
});

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asamblea?: ConfigAsamblea | null;
  onSaved: () => void;
}

export default function AsambleaFormModal({ open, onOpenChange, asamblea, onSaved }: Props) {
  const { authUser } = useAuth();
  const { isDemoMode } = useDemoMode();
  const [saving, setSaving] = useState(false);
  const [copropiedades, setCopropiedades] = useState<Copropiedad[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    nombre_evento: '',
    fecha_hora_inicio: '',
    admin_nombre: '',
    admin_email: '',
    admin_telefono: '',
    nit_copropiedad: '',
    url_documentacion: '',
    copropiedad_id: '',
    quorum_minimo_pct: '',
  });

  useEffect(() => {
    if (open) {
      if (asamblea) {
        setForm({
          nombre_evento: asamblea.nombre_evento,
          fecha_hora_inicio: asamblea.fecha_hora_inicio ? asamblea.fecha_hora_inicio.slice(0, 16) : '',
          admin_nombre: asamblea.admin_nombre,
          admin_email: asamblea.admin_email,
          admin_telefono: asamblea.admin_telefono || '',
          nit_copropiedad: asamblea.nit_copropiedad || '',
          url_documentacion: asamblea.url_documentacion || '',
          copropiedad_id: asamblea.copropiedad_id || '',
          quorum_minimo_pct: asamblea.quorum_minimo_pct != null ? String(asamblea.quorum_minimo_pct) : '',
        });
      } else {
        setForm({
          nombre_evento: '',
          fecha_hora_inicio: '',
          admin_nombre: '',
          admin_email: '',
          admin_telefono: '',
          nit_copropiedad: '',
          url_documentacion: '',
          copropiedad_id: authUser?.copropiedadId || '',
          quorum_minimo_pct: '',
        });
      }
      setErrors({});
    }
  }, [open, asamblea, authUser]);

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
    const result = asambleaSchema.safeParse({
      ...form,
      quorum_minimo_pct: form.quorum_minimo_pct ? Number(form.quorum_minimo_pct) : undefined,
    });
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach(e => {
        if (e.path[0]) fieldErrors[e.path[0] as string] = e.message;
      });
      setErrors(fieldErrors);
      return;
    }

    // Demo mode: skip server write
    if (isDemoMode) {
      toast.success((asamblea ? 'Asamblea actualizada' : 'Asamblea creada') + ' (demo — no se guarda)');
      onOpenChange(false);
      onSaved();
      return;
    }

    setSaving(true);
    const payload: Record<string, unknown> = {
      nombre_evento: form.nombre_evento.trim(),
      fecha_hora_inicio: new Date(form.fecha_hora_inicio).toISOString(),
      admin_nombre: form.admin_nombre.trim(),
      admin_email: form.admin_email.trim(),
      admin_telefono: form.admin_telefono || null,
      nit_copropiedad: form.nit_copropiedad || null,
      url_documentacion: form.url_documentacion || null,
      copropiedad_id: form.copropiedad_id || null,
      quorum_minimo_pct: form.quorum_minimo_pct ? Number(form.quorum_minimo_pct) : null,
    };

    let error;
    if (asamblea) {
      ({ error } = await supabase.from('asambleas').update(payload as any).eq('id', asamblea.id));
    } else {
      payload.estado = 'CONVOCADA';
      ({ error } = await supabase.from('asambleas').insert(payload as any));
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
            <Label>Nombre del Evento *</Label>
            <Input value={form.nombre_evento} onChange={e => handleChange('nombre_evento', e.target.value)} />
            {errors.nombre_evento && <p className="text-sm text-destructive mt-1">{errors.nombre_evento}</p>}
          </div>
          <div>
            <Label>Fecha y Hora Inicio *</Label>
            <Input type="datetime-local" value={form.fecha_hora_inicio} onChange={e => handleChange('fecha_hora_inicio', e.target.value)} />
            {errors.fecha_hora_inicio && <p className="text-sm text-destructive mt-1">{errors.fecha_hora_inicio}</p>}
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
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>URL Documentación</Label>
              <Input value={form.url_documentacion} onChange={e => handleChange('url_documentacion', e.target.value)} />
            </div>
            <div>
              <Label>Quórum mínimo (%)</Label>
              <Input type="number" min="0" max="100" step="0.01" value={form.quorum_minimo_pct} onChange={e => handleChange('quorum_minimo_pct', e.target.value)} placeholder="Ej: 51" />
            </div>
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
              {saving ? 'Guardando...' : asamblea ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
