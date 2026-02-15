import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Building2, Loader2, Save, Upload } from 'lucide-react';
import PageInfoBanner from '@/components/PageInfoBanner';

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

export default function CopropiedadConfig() {
  const { authUser } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState<CopropiedadData | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const copropiedadId = authUser?.copropiedadId || '';

  useEffect(() => {
    const fetchData = async () => {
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
        }
      } catch (err) {
        console.error('Error fetching copropiedad:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [copropiedadId]);

  const handleFileChange = (file: File | null) => {
    setLogoFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onload = e => setLogoPreview(e.target?.result as string);
      reader.readAsDataURL(file);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!data) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          No se encontró la copropiedad asociada a tu cuenta.
        </CardContent>
      </Card>
    );
  }

  const update = (field: keyof CopropiedadData, value: string) =>
    setData(prev => prev ? { ...prev, [field]: value } : prev);

  return (
    <div>
      <PageInfoBanner>
        <p>Configura los datos maestros de tu copropiedad: nombre, NIT, dirección, logo y datos de contacto del administrador. Estos datos se usan en convocatorias y documentos oficiales.</p>
      </PageInfoBanner>

      <div className="mb-6 flex items-center gap-2">
        <Building2 className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Configuración de Copropiedad</h1>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Datos de la Copropiedad</CardTitle>
          <CardDescription>Estos datos aparecen en convocatorias, reportes y documentos generados por el sistema.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Nombre de la copropiedad</Label>
            <Input value={data.nombre} onChange={e => update('nombre', e.target.value)} placeholder="Ej. Conjunto Residencial Los Pinos" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>NIT</Label>
              <Input value={data.nit} onChange={e => update('nit', e.target.value)} placeholder="900.123.456-7" />
            </div>
            <div className="space-y-2">
              <Label>Ciudad</Label>
              <Input value={data.ciudad} onChange={e => update('ciudad', e.target.value)} placeholder="Bogotá" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Dirección</Label>
            <Input value={data.direccion} onChange={e => update('direccion', e.target.value)} placeholder="Cra 7 #45-12" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Teléfono del administrador</Label>
              <Input value={data.telefono_administrador} onChange={e => update('telefono_administrador', e.target.value)} placeholder="300 000 0000" />
            </div>
            <div className="space-y-2">
              <Label>Email del administrador</Label>
              <Input type="email" value={data.email_administrador} onChange={e => update('email_administrador', e.target.value)} placeholder="admin@copropiedad.com" />
            </div>
          </div>

          {/* Logo */}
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
              <input
                type="file"
                className="hidden"
                accept="image/*"
                onChange={e => handleFileChange(e.target.files?.[0] ?? null)}
              />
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
