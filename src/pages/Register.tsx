import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Building2, ShieldCheck, Eye, EyeOff, Check, X } from 'lucide-react';

const PASSWORD_CRITERIA = [
  { label: 'Mínimo 8 caracteres', test: (p: string) => p.length >= 8 },
  { label: 'Una letra mayúscula', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Un número', test: (p: string) => /\d/.test(p) },
  { label: 'Un carácter especial', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

const ALLOWED_DOMAIN = '@s360.tech';

const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { authUser } = useAuth();

  useEffect(() => {
    if (authUser) {
      if (!authUser.onboarding_completado) {
        navigate('/onboarding', { replace: true });
      } else {
        navigate('/admin/asambleas', { replace: true });
      }
    }
  }, [authUser, navigate]);

  const isValidDomain = email.toLowerCase().endsWith(ALLOWED_DOMAIN);
  const strength = PASSWORD_CRITERIA.filter(c => c.test(password)).length;
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const isValid = isValidDomain && strength === 4 && passwordsMatch;

  const STRENGTH_BG = ['bg-destructive', 'bg-orange-500', 'bg-yellow-500', 'bg-green-500'];

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    });
    setLoading(false);

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error al registrar',
        description: error.message,
      });
      return;
    }

    setRegistered(true);
  };

  if (registered) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4" style={{ background: 'linear-gradient(135deg, #0F172A 0%, #1B3A6B 100%)' }}>
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-green-600">
              <Check className="h-7 w-7 text-white" />
            </div>
            <CardTitle className="text-2xl font-bold">¡Cuenta creada!</CardTitle>
            <CardDescription className="text-base">
              Revisa tu correo <strong>{email}</strong> para confirmar tu cuenta. Luego inicia sesión para completar tu configuración.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/login')} className="w-full">
              Ir a Iniciar Sesión
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4" style={{ background: 'linear-gradient(135deg, #0F172A 0%, #1B3A6B 100%)' }}>
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary">
            <ShieldCheck className="h-7 w-7 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl font-bold">Registro Super Admin</CardTitle>
          <CardDescription>Solo para cuentas @s360.tech</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleRegister} className="space-y-4">
            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">Correo electrónico</Label>
              <Input
                id="email"
                type="email"
                placeholder="tu@s360.tech"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
              {email.length > 0 && !isValidDomain && (
                <p className="text-sm text-destructive">Solo se permiten correos @s360.tech</p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="••••••••"
              />
              {confirmPassword.length > 0 && !passwordsMatch && (
                <p className="text-sm text-destructive">Las contraseñas no coinciden</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={!isValid || loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Crear cuenta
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
  );
};

export default Register;
