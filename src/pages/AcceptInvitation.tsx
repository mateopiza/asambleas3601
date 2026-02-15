import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Building2, Check, Eye, EyeOff, X, AlertTriangle, UserPlus } from 'lucide-react';

const PASSWORD_CRITERIA = [
  { label: 'Mínimo 8 caracteres', test: (p: string) => p.length >= 8 },
  { label: 'Una letra mayúscula', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Un número', test: (p: string) => /\d/.test(p) },
  { label: 'Un carácter especial', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

const STRENGTH_BG = ['bg-destructive', 'bg-orange-500', 'bg-yellow-500', 'bg-green-500'];

interface TokenData {
  email: string;
  rol: string;
  copropiedad_id: string;
  copropiedad_nombre: string;
}

export default function AcceptInvitation() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { toast } = useToast();

  // Token validation state
  const [validating, setValidating] = useState(true);
  const [tokenData, setTokenData] = useState<TokenData | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(null);

  // Form state
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [cargo, setCargo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const strength = PASSWORD_CRITERIA.filter(c => c.test(password)).length;
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const isValid = strength === 4 && passwordsMatch && nombre.trim().length > 0 && cargo.length > 0;

  // Validate token on mount
  useEffect(() => {
    if (!token) {
      setTokenError('No se proporcionó un token de invitación.');
      setValidating(false);
      return;
    }

    const validate = async () => {
      try {
        const { data, error } = await supabase.rpc('validate_invitation_token' as any, {
          p_token: token,
        });
        if (error) throw error;
        const result = data as any;
        if (!result.valid) {
          setTokenError(result.error || 'Token inválido');
        } else {
          setTokenData({
            email: result.email,
            rol: result.rol,
            copropiedad_id: result.copropiedad_id,
            copropiedad_nombre: result.copropiedad_nombre,
          });
        }
      } catch (err: any) {
        setTokenError(err.message || 'Error al validar la invitación');
      } finally {
        setValidating(false);
      }
    };

    validate();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || !tokenData || !token) return;

    setSubmitting(true);
    try {
      // 1. Create the account
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: tokenData.email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });

      if (signUpError) throw signUpError;

      // 2. If user was created and session exists, accept the invitation
      if (signUpData.session) {
        const { data: acceptData, error: acceptError } = await supabase.rpc('accept_invitation' as any, {
          p_token: token,
          p_nombre_completo: nombre.trim(),
          p_telefono: telefono.trim() || null,
          p_cargo: cargo,
        });

        if (acceptError) throw acceptError;
        const result = acceptData as any;
        if (result && !result.ok) throw new Error(result.error || 'Error al aceptar invitación');

        setSuccess(true);
        toast({ title: '🎉 ¡Cuenta creada exitosamente!' });
        setTimeout(() => navigate('/admin/asambleas', { replace: true }), 2000);
      } else {
        // Email confirmation required
        setSuccess(true);
        toast({
          title: '✅ Cuenta creada',
          description: 'Revisa tu correo para confirmar tu cuenta. Luego inicia sesión.',
        });
      }
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: err.message || 'Error al crear la cuenta',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Loading state
  if (validating) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4" style={{ background: 'linear-gradient(135deg, hsl(213, 52%, 18%) 0%, hsl(201, 79%, 36%) 100%)' }}>
        <Card className="w-full max-w-md text-center">
          <CardContent className="py-12">
            <Loader2 className="h-10 w-10 animate-spin mx-auto text-primary mb-4" />
            <p className="text-muted-foreground">Validando invitación…</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
  if (tokenError) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4" style={{ background: 'linear-gradient(135deg, hsl(213, 52%, 18%) 0%, hsl(201, 79%, 36%) 100%)' }}>
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-destructive/10">
              <AlertTriangle className="h-7 w-7 text-destructive" />
            </div>
            <CardTitle className="text-xl">Invitación no válida</CardTitle>
            <CardDescription className="text-base">{tokenError}</CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/login">
              <Button className="w-full">Ir a Iniciar Sesión</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Success state
  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4" style={{ background: 'linear-gradient(135deg, hsl(213, 52%, 18%) 0%, hsl(201, 79%, 36%) 100%)' }}>
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-green-600">
              <Check className="h-7 w-7 text-white" />
            </div>
            <CardTitle className="text-2xl font-bold">¡Bienvenido/a!</CardTitle>
            <CardDescription className="text-base">
              Tu cuenta ha sido creada. Redirigiendo al panel…
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
          </CardContent>
        </Card>
      </div>
    );
  }

  // Main form
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10" style={{ background: 'linear-gradient(135deg, hsl(213, 52%, 18%) 0%, hsl(201, 79%, 36%) 100%)' }}>
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2">
            <Building2 className="h-8 w-8 text-white" />
            <span className="text-2xl font-bold text-white tracking-tight">Asamblea360</span>
          </div>
        </div>

        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary">
              <UserPlus className="h-7 w-7 text-primary-foreground" />
            </div>
            <CardTitle className="text-2xl font-bold">Acepta tu invitación</CardTitle>
            <CardDescription>Crea tu cuenta para acceder al panel de administración</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Invitation info */}
            <div className="mb-6 rounded-lg border bg-muted/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Email</span>
                <span className="text-sm font-medium">{tokenData?.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Copropiedad</span>
                <span className="text-sm font-medium">{tokenData?.copropiedad_nombre}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Rol</span>
                <Badge className={tokenData?.rol === 'admin' ? 'bg-[hsl(201,79%,36%)] text-white' : 'bg-muted text-muted-foreground'}>
                  {tokenData?.rol === 'admin' ? 'Administrador' : 'Viewer'}
                </Badge>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Password */}
              <div className="space-y-2">
                <Label htmlFor="password">Contraseña</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    onClick={() => setShowPassword(s => !s)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Strength bars */}
              {password.length > 0 && (
                <>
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
                  <ul className="space-y-1">
                    {PASSWORD_CRITERIA.map((c, i) => {
                      const pass = c.test(password);
                      return (
                        <li key={i} className="flex items-center gap-2 text-sm">
                          {pass ? <Check className="h-3.5 w-3.5 text-green-500" /> : <X className="h-3.5 w-3.5 text-muted-foreground" />}
                          <span className={pass ? 'text-green-600' : 'text-muted-foreground'}>{c.label}</span>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}

              {/* Confirm password */}
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmar contraseña</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                />
                {confirmPassword.length > 0 && !passwordsMatch && (
                  <p className="text-sm text-destructive">Las contraseñas no coinciden</p>
                )}
              </div>

              {/* Nombre */}
              <div className="space-y-2">
                <Label htmlFor="nombre">Nombre completo</Label>
                <Input
                  id="nombre"
                  value={nombre}
                  onChange={e => setNombre(e.target.value)}
                  required
                  placeholder="Ej. María García"
                />
              </div>

              {/* Telefono */}
              <div className="space-y-2">
                <Label htmlFor="telefono">Teléfono (opcional)</Label>
                <Input
                  id="telefono"
                  value={telefono}
                  onChange={e => setTelefono(e.target.value)}
                  placeholder="300 000 0000"
                />
              </div>

              {/* Cargo */}
              <div className="space-y-2">
                <Label>Cargo</Label>
                <Select value={cargo} onValueChange={setCargo}>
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

              <Button type="submit" className="w-full" disabled={!isValid || submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Crear cuenta y comenzar
              </Button>
            </form>

            <div className="mt-4 text-center text-sm text-muted-foreground">
              ¿Ya tienes cuenta?{' '}
              <Link to="/login" className="text-primary hover:underline font-medium">
                Iniciar sesión
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
