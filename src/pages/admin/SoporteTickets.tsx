import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, TicketCheck, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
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
      (t.descripcion?.toLowerCase().includes(search.toLowerCase()) ?? false);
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

  return (
    <div>
      <PageInfoBanner>
        <p>Los tickets de soporte son generados por los participantes durante la asamblea a través del bot VERA. Aquí puedes consultar su estado y prioridad.</p>
      </PageInfoBanner>
      <div className="mb-6 flex items-center gap-2">
        <TicketCheck className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Tickets de Soporte</h1>
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por asunto o descripción..."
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
                  <TableHead>Estado</TableHead>
                  <TableHead>Prioridad</TableHead>
                  <TableHead>Fecha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((ticket) => (
                  <TableRow key={ticket.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{ticket.asunto}</p>
                        {ticket.descripcion && (
                          <p className="text-sm text-muted-foreground line-clamp-1">{ticket.descripcion}</p>
                        )}
                      </div>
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
                    <TableCell className="text-sm text-muted-foreground">
                      {ticket.created_at
                        ? format(new Date(ticket.created_at), 'dd MMM yyyy HH:mm', { locale: es })
                        : '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
