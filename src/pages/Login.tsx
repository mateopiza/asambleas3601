import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Eye, EyeOff, ShieldCheck, BarChart3, Users, UserCog, ClipboardList } from 'lucide-react';
import { motion } from 'framer-motion';

const FEATURES = [
  { icon: ShieldCheck, label: 'Seguridad legal garantizada' },
  { icon: BarChart3, label: 'Votaciones en tiempo real' },
  { icon: Users, label: 'Gestión integral de asambleas' },
];

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loginAttempted, setLoginAttempted] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { session, authUser, loading: authLoading } = useAuth();

  useEffect(() => {
    if (authUser) {
      if (!authUser.onboarding_completado) {
        navigate('/onboarding', { replace: true });
      } else {
        navigate('/admin/asambleas', { replace: true });
      }
    }
  }, [authUser, navigate]);

  useEffect(() => {
    if (loginAttempted && session && !authLoading && !authUser) {
      toast({
        variant: 'destructive',
        title: 'Perfil no encontrado',
        description: 'Tu cuenta existe pero no tiene un perfil en la base de datos. Contacta al administrador.',
      });
      setLoginAttempted(false);
      setLoading(false);
    }
  }, [session, authUser, authLoading, loginAttempted, toast]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setLoginAttempted(true);

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error de autenticación',
        description: 'Credenciales inválidas. Intente de nuevo.',
      });
      setLoginAttempted(false);
    }

    setLoading(false);
  };

  return (
    <div
      className="flex min-h-screen"
      style={{ background: 'linear-gradient(135deg, hsl(213 52% 18%) 0%, hsl(215 60% 30%) 50%, hsl(201 79% 36%) 100%)' }}
    >
      {/* Left branding panel - hidden on mobile */}
      <motion.div
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
        className="hidden lg:flex lg:w-1/2 flex-col justify-center px-16 xl:px-24 text-white"
      >
        <div className="flex items-center gap-3 mb-10">
          <img src="https://plataforma360.online/cdn/logo/LogoS360t-21.svg" alt="S360T" className="h-12" />
          <span className="text-2xl font-bold tracking-tight">Asamblea360</span>
        </div>

        <h1 className="text-4xl xl:text-5xl font-bold leading-tight mb-6">
          Gestión digital de<br />
          <span className="text-[hsl(121,39%,70%)]">asambleas de PH</span>
        </h1>

        <p className="text-lg text-white/70 mb-10 max-w-md">
          La plataforma más completa para administrar copropiedades con transparencia, eficiencia y respaldo legal.
        </p>

        <div className="space-y-4">
          {FEATURES.map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + i * 0.15, duration: 0.4 }}
              className="flex items-center gap-3"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
                <f.icon className="h-4.5 w-4.5 text-[hsl(121,39%,70%)]" />
              </div>
              <span className="text-white/85 font-medium">{f.label}</span>
            </motion.div>
          ))}
        </div>

        <div className="mt-16 pt-6 border-t border-white/10">
          <p className="text-sm text-white/40">
            Powered by{' '}
            <a href="https://s360.tech" target="_blank" rel="noopener noreferrer" className="text-white/60 hover:text-white/80 transition-colors">
              Soluciones 360 Technology
            </a>
          </p>
        </div>
      </motion.div>

      {/* Right form panel */}
      <div className="flex w-full lg:w-1/2 items-center justify-center px-6 py-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="flex items-center justify-center gap-2 mb-8 lg:hidden">
            <img src="https://plataforma360.online/cdn/logo/LogoS360t-21.svg" alt="S360T" className="h-10" />
            <span className="text-xl font-bold text-white">Asamblea360</span>
          </div>

          <Card className="shadow-2xl border-0">
            <CardContent className="p-8">
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-foreground">Iniciar Sesión</h2>
                <p className="text-sm text-muted-foreground mt-1">Panel de Administración</p>
              </div>

              <form onSubmit={handleLogin} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email">Correo electrónico</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@ejemplo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    className="h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Contraseña</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className="h-11 pr-10"
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      onClick={() => setShowPassword(s => !s)}
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <Button type="submit" className="w-full h-11 text-base" disabled={loading}>
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Iniciar Sesión
                </Button>
              </form>

              <div className="mt-6 space-y-3">
                <p className="text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">Acceso Rápido Demo</p>
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1 gap-1.5"
                    onClick={() => { setEmail('admin@demo.asamblea360.com'); setPassword('demo1234'); }}
                  >
                    <UserCog className="h-3.5 w-3.5" />
                    Admin Demo
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1 gap-1.5"
                    onClick={() => { setEmail('auditor@demo.asamblea360.com'); setPassword('demo1234'); }}
                  >
                    <ClipboardList className="h-3.5 w-3.5" />
                    Auditor Demo
                  </Button>
                </div>
              </div>

              <div className="mt-6 text-center text-sm text-muted-foreground">
                ¿Eres Super Admin?{' '}
                <Link to="/register" className="text-primary hover:underline font-medium">
                  Crear cuenta
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Mobile footer */}
          <p className="mt-6 text-center text-xs text-white/40 lg:hidden">
            Powered by Soluciones 360 Technology
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
