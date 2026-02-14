import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useProfile } from '@/hooks/useProfile';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Building2, Check, Eye, EyeOff, Loader2, Lock, Upload, User, X } from 'lucide-react';
import confetti from 'canvas-confetti';

// ── Password strength helpers ──
const PASSWORD_CRITERIA = [
  { label: 'Mínimo 8 caracteres', test: (p: string) => p.length >= 8 },
  { label: 'Una letra mayúscula', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Un número', test: (p: string) => /\d/.test(p) },
  { label: 'Un carácter especial', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

function strengthLevel(pw: string) {
  return PASSWORD_CRITERIA.filter(c => c.test(pw)).length;
}
const STRENGTH_COLORS = ['bg-destructive', 'bg-orange-500', 'bg-yellow-500', 'hsl(var(--a360-green))'];
const STRENGTH_BG = ['bg-destructive', 'bg-orange-500', 'bg-yellow-500', 'bg-green-500'];

// ── Step indicator ──
function StepBar({ current }: { current: number }) {
  const steps = ['Seguridad', 'Tu perfil', 'Tu copropiedad'];
  return (
    <div className="flex items-center justify-between mb-8 px-2">
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={i} className="flex flex-col items-center flex-1">
            <div className="flex items-center w-full">
              {i > 0 && (
                <div className={`h-0.5 flex-1 transition-colors duration-300 ${done ? 'bg-green-500' : 'bg-muted'}`} />
              )}
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors duration-300 shrink-0 ${
                  done
                    ? 'bg-green-500 text-white'
                    : active
                    ? 'bg-blue-600 text-white'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {done ? <Check className="h-4 w-4" /> : i + 1}
              </div>
              {i < steps.length - 1 && (
                <div className={`h-0.5 flex-1 transition-colors duration-300 ${done ? 'bg-green-500' : 'bg-muted'}`} />
              )}
            </div>
            <span className={`text-xs mt-1.5 ${active ? 'text-blue-600 font-medium' : 'text-muted-foreground'}`}>
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════
// STEP 1 — Security
// ═══════════════════════════════════════
function StepSeguridad({
  onNext,
}: {
  onNext: () => void;
}) {
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const strength = strengthLevel(pw);
  const match = pw.length > 0 && pw === confirm;
  const valid = strength === 4 && match;

  const handleSubmit = async () => {
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setSaving(false);
    if (error) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
      return;
    }
    onNext();
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-2">
        <Lock className="h-10 w-10 mx-auto text-blue-600 mb-2" />
        <h2 className="text-xl font-bold">Actualiza tu contraseña</h2>
        <p className="text-sm text-muted-foreground">Establece una contraseña segura para tu cuenta</p>
      </div>

      <div className="space-y-2">
        <Label>Nueva contraseña</Label>
        <div className="relative">
          <Input
            type={show ? 'text' : 'password'}
            value={pw}
            onChange={e => setPw(e.target.value)}
            placeholder="••••••••"
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            onClick={() => setShow(s => !s)}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Strength bars */}
      <div className="flex gap-1">
        {[0, 1, 2, 3].map(i => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
              i < strength ? STRENGTH_BG[strength - 1] : 'bg-muted'
            }`}
          />
        ))}
      </div>

      {/* Criteria checklist */}
      <ul className="space-y-1">
        {PASSWORD_CRITERIA.map((c, i) => {
          const pass = c.test(pw);
          return (
            <li key={i} className="flex items-center gap-2 text-sm">
              {pass ? (
                <Check className="h-3.5 w-3.5 text-green-500" />
              ) : (
                <X className="h-3.5 w-3.5 text-muted-foreground" />
              )}
              <span className={pass ? 'text-green-600' : 'text-muted-foreground'}>{c.label}</span>
            </li>
          );
        })}
      </ul>

      <div className="space-y-2">
        <Label>Confirmar contraseña</Label>
        <Input
          type="password"
          value={confirm}
          onChange={e => setConfirm(e.target.value)}
          placeholder="••••••••"
        />
        {confirm.length > 0 && !match && (
          <p className="text-sm text-destructive">Las contraseñas no coinciden</p>
        )}
      </div>

      <Button onClick={handleSubmit} disabled={!valid || saving} className="w-full">
        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Continuar
      </Button>
    </div>
  );
}

// ═══════════════════════════════════════
// STEP 2 — Profile
// ═══════════════════════════════════════
function StepPerfil({
  data,
  onChange,
  onNext,
  onBack,
}: {
  data: { nombre: string; telefono: string; cargo: string };
  onChange: (d: { nombre: string; telefono: string; cargo: string }) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const valid = data.nombre.trim().length > 0 && data.cargo.length > 0;
  return (
    <div className="space-y-6">
      <div className="text-center mb-2">
        <User className="h-10 w-10 mx-auto text-blue-600 mb-2" />
        <h2 className="text-xl font-bold">Tu perfil</h2>
        <p className="text-sm text-muted-foreground">Completa tu información personal</p>
      </div>

      <div className="space-y-2">
        <Label>Nombre completo</Label>
        <Input
          value={data.nombre}
          onChange={e => onChange({ ...data, nombre: e.target.value })}
          placeholder="Ej. María García"
        />
      </div>

      <div className="space-y-2">
        <Label>Teléfono</Label>
        <Input
          value={data.telefono}
          onChange={e => onChange({ ...data, telefono: e.target.value })}
          placeholder="300 000 0000"
        />
      </div>

      <div className="space-y-2">
        <Label>Cargo</Label>
        <Select value={data.cargo} onValueChange={v => onChange({ ...data, cargo: v })}>
          <SelectTrigger>
            <SelectValue placeholder="Selecciona tu cargo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Administrador PH">Administrador PH</SelectItem>
            <SelectItem value="Contador/Revisor Fiscal">Contador / Revisor Fiscal</SelectItem>
            <SelectItem value="Asistente Adm.">Asistente Administrativo</SelectItem>
            <SelectItem value="Otro">Otro</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack} className="flex-1">
          Atrás
        </Button>
        <Button onClick={onNext} disabled={!valid} className="flex-1">
          Continuar
        </Button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════
// STEP 3 — Property
// ═══════════════════════════════════════
function StepCopropiedad({
  copropiedadNombre,
  profileData,
  onBack,
}: {
  copropiedadNombre: string | null;
  profileData: { nombre: string; telefono: string; cargo: string };
  onBack: () => void;
}) {
  const [nit, setNit] = useState('');
  const [direccion, setDireccion] = useState('');
  const [emailContacto, setEmailContacto] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { profile } = useProfile();

  const handleFileChange = (file: File | null) => {
    setLogoFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onload = e => setLogoPreview(e.target?.result as string);
      reader.readAsDataURL(file);
    } else {
      setLogoPreview(null);
    }
  };

  const handleComplete = async () => {
    setSaving(true);
    try {
      // Upload logo if provided
      if (logoFile && profile?.copropiedad_id) {
        const ext = logoFile.name.split('.').pop();
        const path = `${profile.copropiedad_id}/logo.${ext}`;
        await supabase.storage.from('copropiedades').upload(path, logoFile, { upsert: true });
      }

      // Call RPC
      const { error } = await supabase.rpc('complete_onboarding' as any, {
        p_nombre_completo: profileData.nombre,
        p_telefono: profileData.telefono,
        p_cargo: profileData.cargo,
        p_copropiedad_nit: nit || null,
        p_copropiedad_direccion: direccion || null,
        p_copropiedad_email_contacto: emailContacto || null,
      });

      if (error) throw error;

      // Celebration!
      setDone(true);
      confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });

      setTimeout(() => navigate('/admin/asambleas', { replace: true }), 2500);
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Error', description: err.message });
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <div className="text-center py-10 space-y-4">
        <div className="text-5xl">🎉</div>
        <h2 className="text-2xl font-bold">¡Bienvenido/a!</h2>
        <p className="text-muted-foreground">Tu cuenta está lista. Redirigiendo al panel…</p>
        <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center mb-2">
        <Building2 className="h-10 w-10 mx-auto text-blue-600 mb-2" />
        <h2 className="text-xl font-bold">Tu copropiedad</h2>
        <p className="text-sm text-muted-foreground">Configura los datos de tu propiedad</p>
      </div>

      <div className="space-y-2">
        <Label>Nombre de la copropiedad</Label>
        <Input value={copropiedadNombre ?? 'Sin asignar'} disabled className="bg-muted" />
      </div>

      <div className="space-y-2">
        <Label>NIT (opcional)</Label>
        <Input value={nit} onChange={e => setNit(e.target.value)} placeholder="Ej. 900.123.456-7" />
      </div>

      <div className="space-y-2">
        <Label>Dirección (opcional)</Label>
        <Input value={direccion} onChange={e => setDireccion(e.target.value)} placeholder="Ej. Cra 7 #45-12" />
      </div>

      <div className="space-y-2">
        <Label>Email de contacto público (opcional)</Label>
        <Input
          type="email"
          value={emailContacto}
          onChange={e => setEmailContacto(e.target.value)}
          placeholder="admin@copropiedad.com"
        />
      </div>

      {/* Logo upload */}
      <div className="space-y-2">
        <Label>Logo (opcional)</Label>
        <label
          className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer hover:bg-muted/50 transition-colors"
          onDragOver={e => e.preventDefault()}
          onDrop={e => {
            e.preventDefault();
            handleFileChange(e.dataTransfer.files?.[0] ?? null);
          }}
        >
          {logoPreview ? (
            <img src={logoPreview} alt="Logo preview" className="h-20 w-20 rounded-full object-cover" />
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

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack} className="flex-1">
          Atrás
        </Button>
        <Button
          onClick={handleComplete}
          disabled={saving}
          className="flex-1 bg-green-600 hover:bg-green-700 text-white"
        >
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : '🚀'}
          ¡Comenzar!
        </Button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════
export default function Onboarding() {
  const navigate = useNavigate();
  const { profile, loading } = useProfile();
  const { session } = useAuth();

  const savedStep = parseInt(sessionStorage.getItem('onboarding_step') ?? '0', 10);
  const [step, setStep] = useState(savedStep);

  const [profileData, setProfileData] = useState({
    nombre: '',
    telefono: '',
    cargo: '',
  });

  // Pre-fill name from profile if available
  useEffect(() => {
    if (profile?.nombre_completo) {
      setProfileData(d => ({ ...d, nombre: d.nombre || profile.nombre_completo || '' }));
    }
  }, [profile]);

  // Persist step
  useEffect(() => {
    sessionStorage.setItem('onboarding_step', String(step));
  }, [step]);

  // Already onboarded → redirect
  useEffect(() => {
    if (!loading && profile?.onboarding_completado) {
      navigate('/admin/asambleas', { replace: true });
    }
  }, [loading, profile, navigate]);

  if (loading || !session) {
    return (
      <div className="flex h-screen items-center justify-center" style={{ background: 'linear-gradient(135deg, #0F172A 0%, #1B3A6B 100%)' }}>
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  const goNext = () => setStep(s => Math.min(s + 1, 2));
  const goBack = () => setStep(s => Math.max(s - 1, 0));

  return (
    <div
      className="flex min-h-screen items-center justify-center px-4 py-10"
      style={{ background: 'linear-gradient(135deg, #0F172A 0%, #1B3A6B 100%)' }}
    >
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2">
            <Building2 className="h-8 w-8 text-white" />
            <span className="text-2xl font-bold text-white tracking-tight">Asamblea360</span>
          </div>
        </div>

        {/* Card */}
        <div className="bg-card rounded-2xl shadow-xl p-8">
          <StepBar current={step} />

          {/* Animated step content */}
          <div className="transition-all duration-300">
            {step === 0 && <StepSeguridad onNext={goNext} />}
            {step === 1 && (
              <StepPerfil data={profileData} onChange={setProfileData} onNext={goNext} onBack={goBack} />
            )}
            {step === 2 && (
              <StepCopropiedad
                copropiedadNombre={profile?.copropiedad_nombre ?? null}
                profileData={profileData}
                onBack={goBack}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
