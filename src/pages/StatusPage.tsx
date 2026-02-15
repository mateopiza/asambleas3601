import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, Loader2, Database, Server, Shield, Clock } from 'lucide-react';

interface CheckResult {
  label: string;
  icon: React.ReactNode;
  status: 'loading' | 'ok' | 'error';
  detail: string;
  latencyMs?: number;
}

export default function StatusPage() {
  const [checks, setChecks] = useState<CheckResult[]>([
    { label: 'Conexión Supabase', icon: <Server className="h-5 w-5" />, status: 'loading', detail: 'Verificando...' },
    { label: 'Base de Datos', icon: <Database className="h-5 w-5" />, status: 'loading', detail: 'Verificando...' },
    { label: 'Autenticación', icon: <Shield className="h-5 w-5" />, status: 'loading', detail: 'Verificando...' },
    { label: 'RPC get_my_profile', icon: <Clock className="h-5 w-5" />, status: 'loading', detail: 'Verificando...' },
  ]);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const updateCheck = (index: number, update: Partial<CheckResult>) => {
    setChecks(prev => prev.map((c, i) => i === index ? { ...c, ...update } : c));
  };

  const runChecks = async () => {
    setChecks(prev => prev.map(c => ({ ...c, status: 'loading' as const, detail: 'Verificando...' })));

    // 1. Supabase connectivity (select from copropiedades as a ping)
    const t1 = performance.now();
    try {
      const { error } = await supabase.from('copropiedades').select('id').limit(1);
      const latency = Math.round(performance.now() - t1);
      if (error) {
        updateCheck(0, { status: 'error', detail: error.message, latencyMs: latency });
      } else {
        updateCheck(0, { status: 'ok', detail: `Conectado (${latency}ms)`, latencyMs: latency });
      }
    } catch (e: any) {
      updateCheck(0, { status: 'error', detail: e.message });
    }

    // 2. Database — check a core table exists
    const t2 = performance.now();
    try {
      const { data, error } = await supabase.from('asambleas').select('id').limit(1);
      const latency = Math.round(performance.now() - t2);
      if (error) {
        updateCheck(1, { status: 'error', detail: error.message, latencyMs: latency });
      } else {
        updateCheck(1, { status: 'ok', detail: `Tabla asambleas accesible (${latency}ms)`, latencyMs: latency });
      }
    } catch (e: any) {
      updateCheck(1, { status: 'error', detail: e.message });
    }

    // 3. Auth service
    const t3 = performance.now();
    try {
      const { data, error } = await supabase.auth.getSession();
      const latency = Math.round(performance.now() - t3);
      if (error) {
        updateCheck(2, { status: 'error', detail: error.message, latencyMs: latency });
      } else {
        updateCheck(2, { status: 'ok', detail: `Servicio activo (${latency}ms)`, latencyMs: latency });
      }
    } catch (e: any) {
      updateCheck(2, { status: 'error', detail: e.message });
    }

    // 4. RPC get_my_profile (expected to fail without auth, but should return a proper error, not a network error)
    const t4 = performance.now();
    try {
      const { error } = await supabase.rpc('get_my_profile');
      const latency = Math.round(performance.now() - t4);
      if (error) {
        // A permission error means the RPC exists and the DB is reachable
        if (error.message.includes('JWT') || error.message.includes('auth') || error.code === 'PGRST301' || error.code === '42501') {
          updateCheck(3, { status: 'ok', detail: `RPC existe, requiere auth (${latency}ms)`, latencyMs: latency });
        } else {
          updateCheck(3, { status: 'error', detail: error.message, latencyMs: latency });
        }
      } else {
        updateCheck(3, { status: 'ok', detail: `RPC funcional (${latency}ms)`, latencyMs: latency });
      }
    } catch (e: any) {
      updateCheck(3, { status: 'error', detail: e.message });
    }

    setLastChecked(new Date());
  };

  useEffect(() => { runChecks(); }, []);

  const allOk = checks.every(c => c.status === 'ok');
  const anyError = checks.some(c => c.status === 'error');
  const anyLoading = checks.some(c => c.status === 'loading');

  const statusIcon = (status: CheckResult['status']) => {
    if (status === 'loading') return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />;
    if (status === 'ok') return <CheckCircle2 className="h-5 w-5 text-green-500" />;
    return <XCircle className="h-5 w-5 text-destructive" />;
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Estado del Sistema</CardTitle>
          <div className="mt-2">
            {anyLoading ? (
              <Badge variant="secondary">Verificando...</Badge>
            ) : allOk ? (
              <Badge className="bg-green-600 text-white">Todos los servicios operativos</Badge>
            ) : (
              <Badge variant="destructive">Hay problemas de conexión</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {checks.map((check, i) => (
            <div key={i} className="flex items-start gap-3 rounded-lg border p-3">
              <div className="mt-0.5 text-muted-foreground">{check.icon}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm">{check.label}</span>
                  {statusIcon(check.status)}
                </div>
                <p className="text-xs text-muted-foreground mt-1 break-all">{check.detail}</p>
              </div>
            </div>
          ))}

          <div className="flex items-center justify-between pt-2 border-t">
            <span className="text-xs text-muted-foreground">
              {lastChecked ? `Última verificación: ${lastChecked.toLocaleTimeString()}` : ''}
            </span>
            <button
              onClick={runChecks}
              className="text-xs text-primary hover:underline"
            >
              Verificar de nuevo
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
