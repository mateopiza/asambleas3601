import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, TicketCheck, Search, Download, FileDown, Phone, ChevronDown, ChevronUp } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import PageInfoBanner from '@/components/PageInfoBanner';

interface SoporteTicket {
  id: string;
  participante_id: string | null;
  asamblea_id: string | null;
  asunto: string;
  descripcion: string | null;
  estado: 'abierto' | 'en_proceso' | 'cerrado';
  prioridad: 'baja' | 'media' | 'alta';
  telefono: string | null;
  notas_internas: string | null;
  resuelto_por: string | null;
  cerrado_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

const estadoBadge: Record<string, string> = {
  abierto: 'destructive',
  en_proceso: 'default',
  cerrado: 'secondary',
};

const prioridadBadge: Record<string, string> = {
  alta: 'destructive',
  media: 'default',
  baja: 'secondary',
};

export default function SoporteTickets() {
  const { authUser } = useAuth();
  const [tickets, setTickets] = useState<SoporteTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<string>('todos');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const fetchTickets = async () => {
      let query = supabase
        .from('soporte_tickets' as any)
        .select('*')
        .order('created_at', { ascending: false });

      if (authUser?.copropiedadId) {
        query = query.eq('copropiedad_id', authUser.copropiedadId);
      }

      const { data } = await query;
      if (data) setTickets(data as unknown as SoporteTicket[]);
      setLoading(false);
    };
    fetchTickets();
  }, [authUser]);

  const filtered = tickets.filter((t) => {
    const matchSearch = t.asunto.toLowerCase().includes(search.toLowerCase()) ||
      (t.descripcion?.toLowerCase().includes(search.toLowerCase()) ?? false) ||
      (t.telefono?.includes(search) ?? false);
    const matchEstado = filtroEstado === 'todos' || t.estado === filtroEstado;
    return matchSearch && matchEstado;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const exportCSV = () => {
    const escape = (v: string) => v.replace(/"/g, '""');
    const header = 'Asunto,Descripcion,Estado,Prioridad,Telefono,Fecha';
    const rows = filtered.map(t =>
      `"${escape(t.asunto)}","${escape(t.descripcion || '')}","${escape(t.estado)}","${escape(t.prioridad)}","${escape(t.telefono || '')}","${t.created_at ? new Date(t.created_at).toISOString().slice(0, 10) : ''}"`
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `soporte_tickets_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPlantilla = () => {
    const header = 'asunto,descripcion,estado,prioridad';
    const ejemplo = '"Problema con votación","No puedo emitir mi voto en la pregunta 3","abierto","alta"';
    const csv = [header, ejemplo].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plantilla_soporte_tickets.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Summary
  const countByEstado = { abierto: 0, en_proceso: 0, cerrado: 0 };
  tickets.forEach(t => { if (t.estado in countByEstado) countByEstado[t.estado as keyof typeof countByEstado]++; });

  return (
    <div>
      <PageInfoBanner>
        <p>Los tickets de soporte son generados por los participantes durante la asamblea a través del bot VERA. Aquí puedes consultar su estado y prioridad.</p>
      </PageInfoBanner>
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TicketCheck className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Tickets de Soporte</h1>
        </div>
        <div className="flex gap-2">
          {filtered.length > 0 && (
            <Button variant="outline" onClick={exportCSV}>
              <Download className="mr-2 h-4 w-4" /> Exportar CSV
            </Button>
          )}
          <Button variant="outline" onClick={downloadPlantilla}>
            <FileDown className="mr-2 h-4 w-4" /> Plantilla
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="mb-4 grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-destructive">{countByEstado.abierto}</p>
            <p className="text-xs text-muted-foreground">Abiertos</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-primary">{countByEstado.en_proceso}</p>
            <p className="text-xs text-muted-foreground">En proceso</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-muted-foreground">{countByEstado.cerrado}</p>
            <p className="text-xs text-muted-foreground">Cerrados</p>
          </CardContent>
        </Card>
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por asunto, descripción o teléfono..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filtroEstado} onValueChange={setFiltroEstado}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos</SelectItem>
            <SelectItem value="abierto">Abierto</SelectItem>
            <SelectItem value="en_proceso">En Proceso</SelectItem>
            <SelectItem value="cerrado">Cerrado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            No se encontraron tickets de soporte.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Asunto</TableHead>
                  <TableHead>Teléfono</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Prioridad</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead className="w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((ticket) => {
                  const isExpanded = expandedId === ticket.id;
                  return (
                    <>
                      <TableRow key={ticket.id} className="cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : ticket.id)}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{ticket.asunto}</p>
                            {ticket.descripcion && (
                              <p className="text-sm text-muted-foreground line-clamp-1">{ticket.descripcion}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {ticket.telefono ? (
                            <div className="flex items-center gap-1 text-xs font-mono text-muted-foreground">
                              <Phone className="h-3 w-3" />
                              {ticket.telefono.slice(-10)}
                            </div>
                          ) : '—'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={estadoBadge[ticket.estado] as any}>
                            {ticket.estado.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={prioridadBadge[ticket.prioridad] as any}>
                            {ticket.prioridad}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                          {ticket.created_at
                            ? format(new Date(ticket.created_at), 'dd MMM yyyy HH:mm', { locale: es })
                            : '—'}
                        </TableCell>
                        <TableCell>
                          {(ticket.notas_internas || ticket.resuelto_por) && (
                            isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          )}
                        </TableCell>
                      </TableRow>
                      {isExpanded && (ticket.notas_internas || ticket.resuelto_por || ticket.cerrado_at) && (
                        <TableRow key={`${ticket.id}-detail`}>
                          <TableCell colSpan={6} className="bg-muted/50">
                            <div className="space-y-2 py-2 text-sm">
                              {ticket.notas_internas && (
                                <div>
                                  <p className="text-xs font-semibold text-muted-foreground mb-1">Notas internas:</p>
                                  <p className="text-foreground">{ticket.notas_internas}</p>
                                </div>
                              )}
                              {ticket.resuelto_por && (
                                <p className="text-xs text-muted-foreground">
                                  <strong>Resuelto por:</strong> {ticket.resuelto_por}
                                </p>
                              )}
                              {ticket.cerrado_at && (
                                <p className="text-xs text-muted-foreground">
                                  <strong>Cerrado:</strong> {format(new Date(ticket.cerrado_at), 'dd MMM yyyy HH:mm', { locale: es })}
                                </p>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
