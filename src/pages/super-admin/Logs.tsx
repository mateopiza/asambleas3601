import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Loader2, Download, ChevronLeft, ChevronRight, FileText, X } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { AuditLog } from '@/types/database';

const PAGE_SIZE = 50;

const actionColors: Record<string, string> = {
  LOGIN: 'bg-[hsl(201,79%,36%)] text-white',
  INVITE_ADMIN: 'bg-[hsl(215,14%,34%)] text-white',
  ONBOARDING_DONE: 'bg-[hsl(215,14%,34%)] text-white',
  ASAMBLEA_CREATE: 'bg-[hsl(142,71%,45%)] text-white',
  ASAMBLEA_ESTADO: 'bg-[hsl(142,71%,45%)] text-white',
  PREGUNTA_ABRIR: 'bg-[hsl(38,92%,50%)] text-white',
  PREGUNTA_CERRAR: 'bg-[hsl(38,92%,50%)] text-white',
  QR_ESCANEADO: 'bg-[hsl(271,81%,56%)] text-white',
  VOTO: 'bg-[hsl(137,72%,13%)] text-white',
  TICKET_RESOLVE: 'bg-muted text-muted-foreground',
};

const errorColor = 'bg-destructive text-destructive-foreground';

interface CopropiedadOption {
  id: string;
  nombre: string;
}

export default function Logs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const [filterAccion, setFilterAccion] = useState('');
  const [filterCopropiedadId, setFilterCopropiedadId] = useState('');
  const [filterFechaDesde, setFilterFechaDesde] = useState('');
  const [filterFechaHasta, setFilterFechaHasta] = useState('');

  const [copropiedades, setCopropiedades] = useState<CopropiedadOption[]>([]);
  const [drawerLog, setDrawerLog] = useState<AuditLog | null>(null);

  const predefinedActions = [
    'LOGIN', 'INVITE_ADMIN', 'ONBOARDING_DONE',
    'ASAMBLEA_CREATE', 'ASAMBLEA_ESTADO',
    'PREGUNTA_ABRIR', 'PREGUNTA_CERRAR',
    'QR_ESCANEADO', 'VOTO', 'TICKET_RESOLVE',
  ];

  useEffect(() => {
    supabase.from('copropiedades').select('id, nombre').order('nombre').then(({ data }) => {
      if (data) setCopropiedades(data as unknown as CopropiedadOption[]);
    });
  }, []);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('audit_logs' as any)
      .select('*')
      .order('created_at', { ascending: false })
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

    if (filterAccion) query = query.eq('accion', filterAccion);
    if (filterCopropiedadId) query = query.eq('copropiedad_id', filterCopropiedadId);
    if (filterFechaDesde) query = query.gte('created_at', new Date(filterFechaDesde).toISOString());
    if (filterFechaHasta) {
      const hasta = new Date(filterFechaHasta);
      hasta.setDate(hasta.getDate() + 1);
      query = query.lt('created_at', hasta.toISOString());
    }

    const { data } = await query;
    if (data) {
      const trimmed = data.length > PAGE_SIZE ? data.slice(0, PAGE_SIZE) : data;
      setLogs(trimmed as unknown as AuditLog[]);
      setHasMore(data.length > PAGE_SIZE);
    }
    setLoading(false);
  }, [page, filterAccion, filterCopropiedadId, filterFechaDesde, filterFechaHasta]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const clearFilters = () => {
    setFilterAccion('');
    setFilterCopropiedadId('');
    setFilterFechaDesde('');
    setFilterFechaHasta('');
    setPage(0);
  };

  const hasFilters = filterAccion || filterCopropiedadId || filterFechaDesde || filterFechaHasta;

  const exportCSV = () => {
    const BOM = '\uFEFF';
    const header = 'Timestamp,Actor,Copropiedad,Acción,Entidad,Detalle';
    const rows = logs.map(l =>
      `"${l.created_at || ''}","${l.usuario_id || ''}","${l.copropiedad_id || ''}","${l.accion}","${l.entidad || ''}","${JSON.stringify(l.datos_json || {}).replace(/"/g, '""')}"`
    );
    const csv = BOM + [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logs_asamblea360_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getActionBadge = (log: AuditLog) => {
    const isError = (log.datos_json as any)?.nivel === 'ERROR';
    const colorClass = isError ? errorColor : (actionColors[log.accion] ?? 'bg-muted text-muted-foreground');
    return <Badge className={`${colorClass} cursor-default hover:opacity-90`}>{log.accion}</Badge>;
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Registro de Actividad</h1>
          <p className="text-muted-foreground">Logs del sistema con detalle completo</p>
        </div>
        <Button variant="outline" onClick={exportCSV} disabled={logs.length === 0}>
          <Download className="mr-2 h-4 w-4" /> Exportar CSV
        </Button>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Select value={filterCopropiedadId || '_all'} onValueChange={v => { setFilterCopropiedadId(v === '_all' ? '' : v); setPage(0); }}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Copropiedad..." /></SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">Todas</SelectItem>
            {copropiedades.map(c => <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterAccion || '_all'} onValueChange={v => { setFilterAccion(v === '_all' ? '' : v); setPage(0); }}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Acción..." /></SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">Todas las acciones</SelectItem>
            {predefinedActions.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Input type="date" value={filterFechaDesde} onChange={e => { setFilterFechaDesde(e.target.value); setPage(0); }} className="w-40" />
          <span className="text-sm text-muted-foreground">a</span>
          <Input type="date" value={filterFechaHasta} onChange={e => { setFilterFechaHasta(e.target.value); setPage(0); }} className="w-40" />
        </div>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <X className="mr-1 h-4 w-4" /> Limpiar
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : logs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">No hay registros de actividad</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Copropiedad</TableHead>
                  <TableHead>Acción</TableHead>
                  <TableHead>Entidad</TableHead>
                  <TableHead>Detalle</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map(l => (
                  <TableRow
                    key={l.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => setDrawerLog(l)}
                  >
                    <TableCell className="whitespace-nowrap text-sm">
                      {l.created_at ? format(new Date(l.created_at), 'dd/MM/yy HH:mm:ss', { locale: es }) : '—'}
                    </TableCell>
                    <TableCell className="max-w-[140px] truncate text-sm text-muted-foreground">
                      {l.usuario_id?.slice(0, 8) || '—'}
                    </TableCell>
                    <TableCell className="text-sm">
                      {copropiedades.find(c => c.id === l.copropiedad_id)?.nombre || '—'}
                    </TableCell>
                    <TableCell>{getActionBadge(l)}</TableCell>
                    <TableCell className="text-sm">{l.entidad || '—'}</TableCell>
                    <TableCell className="max-w-[200px] truncate text-xs text-muted-foreground">
                      {l.datos_json ? JSON.stringify(l.datos_json).slice(0, 60) : '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Página {page + 1}</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" disabled={!hasMore} onClick={() => setPage(p => p + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      <Sheet open={!!drawerLog} onOpenChange={() => setDrawerLog(null)}>
        <SheetContent className="w-[400px] sm:w-[400px] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Detalle del Log</SheetTitle>
          </SheetHeader>
          {drawerLog && (
            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-4 rounded-lg border p-4">
                <div>
                  <p className="text-xs text-muted-foreground">Acción</p>
                  <div className="mt-1">{getActionBadge(drawerLog)}</div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Timestamp</p>
                  <p className="mt-1 text-sm">
                    {drawerLog.created_at ? format(new Date(drawerLog.created_at), "dd/MM/yyyy HH:mm:ss", { locale: es }) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Actor (ID)</p>
                  <p className="mt-1 font-mono text-xs">{drawerLog.usuario_id || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Entidad</p>
                  <p className="mt-1 text-sm">{drawerLog.entidad || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Entidad ID</p>
                  <p className="mt-1 font-mono text-xs">{drawerLog.entidad_id || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Copropiedad</p>
                  <p className="mt-1 text-sm">
                    {copropiedades.find(c => c.id === drawerLog.copropiedad_id)?.nombre || drawerLog.copropiedad_id || '—'}
                  </p>
                </div>
                {drawerLog.ip_origen && (
                  <div className="col-span-2">
                    <p className="text-xs text-muted-foreground">IP Origen</p>
                    <p className="mt-1 font-mono text-xs">{drawerLog.ip_origen}</p>
                  </div>
                )}
              </div>
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">datos_json</p>
                <pre className="max-h-[400px] overflow-auto rounded-lg border bg-muted/50 p-4 text-xs leading-relaxed">
                  {drawerLog.datos_json ? JSON.stringify(drawerLog.datos_json, null, 2) : 'Sin datos'}
                </pre>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
