import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Building2, Loader2, Plus, Save, Trash2, Upload } from 'lucide-react';
import PageInfoBanner from '@/components/PageInfoBanner';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

interface CopropiedadData {
  id: string;
  nombre: string;
  nit: string;
  direccion: string;
  ciudad: string;
  telefono_administrador: string;
  email_administrador: string;
  logo_url: string | null;
}

const EMPTY_FORM = {
  nombre: '',
  nit: '',
  direccion: '',
  ciudad: '',
  telefono_administrador: '',
  email_administrador: '',
};

export default function CopropiedadConfig() {
  const { authUser } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [data, setData] = useState<CopropiedadData | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [newForm, setNewForm] = useState(EMPTY_FORM);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const copropiedadId = authUser?.copropiedadId || '';

  const fetchCopropiedad = async () => {
    setLoading(true);
    try {
      let query = supabase.from('copropiedades').select('*');
      if (copropiedadId) {
        query = query.eq('id', copropiedadId);
      } else {
        query = query.limit(1);
      }
      const { data: row } = await query.maybeSingle();
      if (row) {
        const r = row as any;
        setData({
          id: r.id,
          nombre: r.nombre || '',
          nit: r.nit || '',
          direccion: r.direccion || '',
          ciudad: r.ciudad || '',
          telefono_administrador: r.telefono_administrador || '',
          email_administrador: r.email_administrador || '',
          logo_url: r.logo_url || null,
        });
        if (r.logo_url) setLogoPreview(r.logo_url);
        setIsNew(false);
      } else {
        setData(null);
        setIsNew(false);
      }
    } catch (err) {
      console.error('Error fetching copropiedad:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCopropiedad();
  }, [copropiedadId]);

  const handleFileChange = (file: File | null) => {
    setLogoFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onload = e => setLogoPreview(e.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleCreate = async () => {
    if (!newForm.nombre.trim()) {
      toast({ variant: 'destructive', title: 'Error', description: 'El nombre es obligatorio.' });
      return;
    }
    setSaving(true);
    try {
      const { data: created, error } = await supabase
        .from('copropiedades')
        .insert({
          nombre: newForm.nombre,
          nit: newForm.nit || null,
          direccion: newForm.direccion || null,
          ciudad: newForm.ciudad || null,
          telefono_administrador: newForm.telefono_administrador || null,
          email_administrador: newForm.email_administrador || null,
        } as any)
        .select()
        .single();
      if (error) throw error;

      if (logoFile && created) {
        const ext = logoFile.name.split('.').pop();
        const path = `${(created as any).id}/logo.${ext}`;
        await supabase.storage.from('copropiedades').upload(path, logoFile, { upsert: true });
        const { data: urlData } = supabase.storage.from('copropiedades').getPublicUrl(path);
        await supabase.from('copropiedades').update({ logo_url: urlData.publicUrl } as any).eq('id', (created as any).id);
      }

      toast({ title: 'Creada', description: 'La copropiedad fue configurada exitosamente.' });
      setNewForm(EMPTY_FORM);
      setLogoFile(null);
      setLogoPreview(null);
      setIsNew(false);
      await fetchCopropiedad();
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Error', description: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!data) return;
    setSaving(true);
    try {
      let logoUrl = data.logo_url;

      if (logoFile) {
        const ext = logoFile.name.split('.').pop();
        const path = `${data.id}/logo.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from('copropiedades')
          .upload(path, logoFile, { upsert: true });
        if (uploadErr) throw uploadErr;
        const { data: urlData } = supabase.storage
          .from('copropiedades')
          .getPublicUrl(path);
        logoUrl = urlData.publicUrl;
      }

      const { error } = await supabase
        .from('copropiedades')
        .update({
          nombre: data.nombre,
          nit: data.nit || null,
          direccion: data.direccion || null,
          ciudad: data.ciudad || null,
          telefono_administrador: data.telefono_administrador || null,
          email_administrador: data.email_administrador || null,
          logo_url: logoUrl,
        } as any)
        .eq('id', data.id);

      if (error) throw error;
      toast({ title: 'Guardado', description: 'Los datos de la copropiedad se actualizaron correctamente.' });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Error', description: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!data) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('copropiedades').delete().eq('id', data.id);
      if (error) throw error;
      toast({ title: 'Eliminada', description: 'La copropiedad fue eliminada. Puedes configurar una nueva.' });
      setData(null);
      setLogoPreview(null);
      setLogoFile(null);
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Error', description: err.message });
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const update = (field: keyof CopropiedadData, value: string) =>
    setData(prev => prev ? { ...prev, [field]: value } : prev);

  const updateNew = (field: keyof typeof EMPTY_FORM, value: string) =>
    setNewForm(prev => ({ ...prev, [field]: value }));

  // --- No copropiedad exists: show setup ---
  if (!data && !isNew) {
    return (
      <div>
        <PageInfoBanner>
          <p>No hay una copropiedad configurada. Crea una nueva para comenzar a gestionar asambleas, unidades y participantes.</p>
        </PageInfoBanner>

        <div className="mb-6 flex items-center gap-2">
          <Building2 className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Configuración de Copropiedad</h1>
        </div>

        <Card className="max-w-lg">
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <Building2 className="h-16 w-16 text-muted-foreground/40" />
            <p className="text-center text-muted-foreground">
              No hay ninguna copropiedad configurada.<br />
              Crea una nueva para empezar.
            </p>
            <Button onClick={() => setIsNew(true)} size="lg">
              <Plus className="mr-2 h-5 w-5" />
              Configurar nueva copropiedad
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- Creation form ---
  if (isNew) {
    return (
      <div>
        <PageInfoBanner>
          <p>Completa los datos de la copropiedad. Estos se usarán en convocatorias y documentos oficiales.</p>
        </PageInfoBanner>

        <div className="mb-6 flex items-center gap-2">
          <Building2 className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Nueva Copropiedad</h1>
        </div>

        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Datos de la Copropiedad</CardTitle>
            <CardDescription>Ingresa los datos maestros de la nueva copropiedad.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Nombre de la copropiedad *</Label>
              <Input value={newForm.nombre} onChange={e => updateNew('nombre', e.target.value)} placeholder="Ej. Conjunto Residencial Los Pinos" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>NIT</Label>
                <Input value={newForm.nit} onChange={e => updateNew('nit', e.target.value)} placeholder="900.123.456-7" />
              </div>
              <div className="space-y-2">
                <Label>Ciudad</Label>
                <Input value={newForm.ciudad} onChange={e => updateNew('ciudad', e.target.value)} placeholder="Bogotá" />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Dirección</Label>
              <Input value={newForm.direccion} onChange={e => updateNew('direccion', e.target.value)} placeholder="Cra 7 #45-12" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Teléfono del administrador</Label>
                <Input value={newForm.telefono_administrador} onChange={e => updateNew('telefono_administrador', e.target.value)} placeholder="300 000 0000" />
              </div>
              <div className="space-y-2">
                <Label>Email del administrador</Label>
                <Input type="email" value={newForm.email_administrador} onChange={e => updateNew('email_administrador', e.target.value)} placeholder="admin@copropiedad.com" />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Logo</Label>
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer hover:bg-muted/50 transition-colors">
                {logoPreview ? (
                  <img src={logoPreview} alt="Logo" className="h-20 w-20 rounded-full object-cover" />
                ) : (
                  <>
                    <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                    <span className="text-sm text-muted-foreground">Arrastra o haz clic para subir</span>
                  </>
                )}
                <input type="file" className="hidden" accept="image/*" onChange={e => handleFileChange(e.target.files?.[0] ?? null)} />
              </label>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => { setIsNew(false); setNewForm(EMPTY_FORM); setLogoFile(null); setLogoPreview(null); }}>
                Cancelar
              </Button>
              <Button onClick={handleCreate} disabled={saving} className="flex-1">
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Crear copropiedad
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- Edit existing ---
  return (
    <div>
      <PageInfoBanner>
        <p>Configura los datos maestros de tu copropiedad: nombre, NIT, dirección, logo y datos de contacto del administrador. Estos datos se usan en convocatorias y documentos oficiales.</p>
      </PageInfoBanner>

      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Building2 className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Configuración de Copropiedad</h1>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm">
              <Trash2 className="mr-2 h-4 w-4" />
              Eliminar copropiedad
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Eliminar esta copropiedad?</AlertDialogTitle>
              <AlertDialogDescription>
                Se eliminarán todos los datos asociados. Esta acción no se puede deshacer. Podrás configurar una nueva copropiedad después.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} disabled={deleting}>
                {deleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Sí, eliminar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Datos de la Copropiedad</CardTitle>
          <CardDescription>Estos datos aparecen en convocatorias, reportes y documentos generados por el sistema.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Nombre de la copropiedad</Label>
            <Input value={data!.nombre} onChange={e => update('nombre', e.target.value)} placeholder="Ej. Conjunto Residencial Los Pinos" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>NIT</Label>
              <Input value={data!.nit} onChange={e => update('nit', e.target.value)} placeholder="900.123.456-7" />
            </div>
            <div className="space-y-2">
              <Label>Ciudad</Label>
              <Input value={data!.ciudad} onChange={e => update('ciudad', e.target.value)} placeholder="Bogotá" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Dirección</Label>
            <Input value={data!.direccion} onChange={e => update('direccion', e.target.value)} placeholder="Cra 7 #45-12" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Teléfono del administrador</Label>
              <Input value={data!.telefono_administrador} onChange={e => update('telefono_administrador', e.target.value)} placeholder="300 000 0000" />
            </div>
            <div className="space-y-2">
              <Label>Email del administrador</Label>
              <Input type="email" value={data!.email_administrador} onChange={e => update('email_administrador', e.target.value)} placeholder="admin@copropiedad.com" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Logo</Label>
            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer hover:bg-muted/50 transition-colors">
              {logoPreview ? (
                <img src={logoPreview} alt="Logo" className="h-20 w-20 rounded-full object-cover" />
              ) : (
                <>
                  <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                  <span className="text-sm text-muted-foreground">Arrastra o haz clic para subir</span>
                </>
              )}
              <input type="file" className="hidden" accept="image/*" onChange={e => handleFileChange(e.target.files?.[0] ?? null)} />
            </label>
          </div>

          <Button onClick={handleSave} disabled={saving} className="w-full">
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Guardar cambios
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
