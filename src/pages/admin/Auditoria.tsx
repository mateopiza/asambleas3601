import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, FileText, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { AuditLog } from '@/types/database';
import PageInfoBanner from '@/components/PageInfoBanner';

const PAGE_SIZE = 50;

const Auditoria = () => {
  const { authUser } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const [filterAccion, setFilterAccion] = useState('');
  const [filterAsambleaId, setFilterAsambleaId] = useState('');
  const [filterFechaDesde, setFilterFechaDesde] = useState('');
  const [filterFechaHasta, setFilterFechaHasta] = useState('');

  const [acciones, setAcciones] = useState<string[]>([]);
  const [asambleas, setAsambleas] = useState<{ id: string; nombre: string }[]>([]);

  useEffect(() => {
    supabase.from('audit_logs' as any).select('accion').then(({ data }) => {
      if (data) {
        const unique = [...new Set((data as any[]).map(d => d.accion))].sort();
        setAcciones(unique);
      }
    });
    let q = supabase.from('asambleas').select('id, nombre_evento');
    if (authUser?.role === 'admin' && authUser.copropiedadId) {
      q = q.eq('copropiedad_id', authUser.copropiedadId);
    }
    q.order('fecha_hora_inicio', { ascending: false }).then(({ data }) => {
      if (data) setAsambleas((data as any[]).map(a => ({ id: a.id, nombre: a.nombre_evento })));
    });
  }, [authUser]);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('audit_logs' as any)
      .select('*')
      .order('created_at', { ascending: false })
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

    if (authUser?.role === 'admin' && authUser.copropiedadId) {
      query = query.eq('copropiedad_id', authUser.copropiedadId);
    }
    if (filterAccion) query = query.eq('accion', filterAccion);
    if (filterAsambleaId) query = query.eq('asamblea_id', filterAsambleaId);
    if (filterFechaDesde) query = query.gte('created_at', new Date(filterFechaDesde).toISOString());
    if (filterFechaHasta) {
      const hasta = new Date(filterFechaHasta);
      hasta.setDate(hasta.getDate() + 1);
      query = query.lt('created_at', hasta.toISOString());
    }

    const { data } = await query;
    if (data) {
      setLogs(data as unknown as AuditLog[]);
      setHasMore(data.length > PAGE_SIZE);
      if (data.length > PAGE_SIZE) setLogs(data.slice(0, PAGE_SIZE) as unknown as AuditLog[]);
    }
    setLoading(false);
  }, [authUser, page, filterAccion, filterAsambleaId, filterFechaDesde, filterFechaHasta]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const exportCSV = () => {
    const header = 'accion,usuario_id,asamblea_id,fecha,detalle';
    const rows = logs.map(l =>
      `"${l.accion}","${l.usuario_id || ''}","${l.asamblea_id || ''}","${l.created_at || ''}","${JSON.stringify(l.datos_json || {}).replace(/"/g, '""')}"`
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auditoria_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageInfoBanner>
        <p>Registro completo de todas las acciones realizadas en el sistema. Puedes filtrar por tipo de acción, asamblea y rango de fechas. Exporta el resultado a CSV para informes.</p>
      </PageInfoBanner>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Auditoría</h1>
          <p className="text-muted-foreground">Registro de actividades del sistema</p>
        </div>
        <Button variant="outline" onClick={exportCSV} disabled={logs.length === 0}>
          <Download className="mr-2 h-4 w-4" /> Exportar CSV
        </Button>
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <Select value={filterAccion} onValueChange={v => { setFilterAccion(v === '_all' ? '' : v); setPage(0); }}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Filtrar acción..." /></SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">Todas las acciones</SelectItem>
            {acciones.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterAsambleaId} onValueChange={v => { setFilterAsambleaId(v === '_all' ? '' : v); setPage(0); }}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Filtrar asamblea..." /></SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">Todas las asambleas</SelectItem>
            {asambleas.map(a => <SelectItem key={a.id} value={a.id}>{a.nombre}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Input type="date" value={filterFechaDesde} onChange={e => { setFilterFechaDesde(e.target.value); setPage(0); }} className="w-40" />
          <span className="text-muted-foreground">a</span>
          <Input type="date" value={filterFechaHasta} onChange={e => { setFilterFechaHasta(e.target.value); setPage(0); }} className="w-40" />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : logs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">No hay registros de auditoría</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Acción</TableHead>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Asamblea</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Detalle</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map(l => (
                  <TableRow key={l.id}>
                    <TableCell className="font-medium">{l.accion}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{l.usuario_id?.slice(0, 8) || '—'}</TableCell>
                    <TableCell>{l.asamblea_id || '—'}</TableCell>
                    <TableCell className="text-sm">
                      {l.created_at ? format(new Date(l.created_at), "dd/MM/yy HH:mm", { locale: es }) : '—'}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                      {l.datos_json ? JSON.stringify(l.datos_json) : '—'}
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
    </div>
  );
};

export default Auditoria;
