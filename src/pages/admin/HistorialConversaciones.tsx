import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, MessageSquare, Search, Download, Phone } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import PageInfoBanner from '@/components/PageInfoBanner';

interface ConversationRow {
  id: string;
  telefono: string;
  mensaje_usuario: string;
  respuesta_vera: string;
  intencion: string | null;
  tokens_usados: number | null;
  modelo_llm: string | null;
  created_at: string | null;
}

const intencionColor: Record<string, string> = {
  acreditacion: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200',
  delegacion: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  votacion: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  soporte: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  consulta_general: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
  habeas_data: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
};

export default function HistorialConversaciones() {
  const { authUser } = useAuth();
  const [conversaciones, setConversaciones] = useState<ConversationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filtroIntencion, setFiltroIntencion] = useState('todas');

  useEffect(() => {
    const fetchConversaciones = async () => {
      const { data } = await supabase
        .from('conversations_history')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(300);

      if (data) setConversaciones(data as unknown as ConversationRow[]);
      setLoading(false);
    };
    fetchConversaciones();
  }, [authUser]);

  const intenciones = [...new Set(conversaciones.map(c => c.intencion).filter(Boolean))] as string[];

  const filtered = conversaciones.filter((c) => {
    const matchSearch =
      c.mensaje_usuario.toLowerCase().includes(search.toLowerCase()) ||
      c.respuesta_vera.toLowerCase().includes(search.toLowerCase()) ||
      c.telefono.includes(search);
    const matchIntencion = filtroIntencion === 'todas' || c.intencion === filtroIntencion;
    return matchSearch && matchIntencion;
  });

  const exportCSV = () => {
    const escape = (v: string) => v.replace(/"/g, '""');
    const header = 'Teléfono,Mensaje Usuario,Respuesta VERA,Intención,Fecha';
    const rows = filtered.map(c =>
      `"${escape(c.telefono)}","${escape(c.mensaje_usuario)}","${escape(c.respuesta_vera)}","${escape(c.intencion || '')}","${c.created_at ? new Date(c.created_at).toISOString().slice(0, 10) : ''}"`
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `historial_conversaciones_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
        <p>Registro de todas las conversaciones entre el bot VERA y los participantes por WhatsApp. Cada fila muestra el mensaje del usuario y la respuesta generada por VERA.</p>
      </PageInfoBanner>
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Historial de Conversaciones</h1>
        </div>
        {filtered.length > 0 && (
          <Button variant="outline" onClick={exportCSV}>
            <Download className="mr-2 h-4 w-4" /> Exportar CSV
          </Button>
        )}
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por teléfono, mensaje o respuesta..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filtroIntencion} onValueChange={setFiltroIntencion}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Intención" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas</SelectItem>
            {intenciones.map(i => (
              <SelectItem key={i} value={i}>{i.replace('_', ' ')}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Summary cards */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-primary">{conversaciones.length}</p>
            <p className="text-xs text-muted-foreground">Total mensajes</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-primary">{new Set(conversaciones.map(c => c.telefono)).size}</p>
            <p className="text-xs text-muted-foreground">Usuarios únicos</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-primary">{conversaciones.filter(c => c.intencion === 'votacion').length}</p>
            <p className="text-xs text-muted-foreground">Votaciones</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-primary">{conversaciones.filter(c => c.intencion === 'soporte').length}</p>
            <p className="text-xs text-muted-foreground">Soporte</p>
          </CardContent>
        </Card>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            No se encontraron conversaciones.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px]">Teléfono</TableHead>
                  <TableHead>Mensaje Usuario</TableHead>
                  <TableHead>Respuesta VERA</TableHead>
                  <TableHead className="w-[120px]">Intención</TableHead>
                  <TableHead className="w-[130px]">Fecha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((msg) => (
                  <TableRow key={msg.id}>
                    <TableCell>
                      <div className="flex items-center gap-1 text-xs font-mono text-muted-foreground">
                        <Phone className="h-3 w-3" />
                        {msg.telefono.slice(-10)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm line-clamp-2">{msg.mensaje_usuario}</p>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm text-muted-foreground line-clamp-2">{msg.respuesta_vera}</p>
                    </TableCell>
                    <TableCell>
                      {msg.intencion ? (
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${intencionColor[msg.intencion] || 'bg-muted text-muted-foreground'}`}>
                          {msg.intencion.replace('_', ' ')}
                        </span>
                      ) : '—'}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {msg.created_at
                        ? format(new Date(msg.created_at), 'dd MMM yyyy HH:mm', { locale: es })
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
