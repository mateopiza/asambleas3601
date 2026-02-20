import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, MessageSquare, Search, Download } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import PageInfoBanner from '@/components/PageInfoBanner';

interface ConversationHistory {
  id: string;
  participante_id: string | null;
  telefono: string;
  mensaje_usuario: string;
  respuesta_vera: string;
  intencion: string | null;
  modelo_llm: string | null;
  tokens_usados: number | null;
  created_at: string | null;
}

export default function HistorialConversaciones() {
  const { authUser } = useAuth();
  const [conversaciones, setConversaciones] = useState<ConversationHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchConversaciones = async () => {
      const { data } = await supabase
        .from('conversations_history')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (data) setConversaciones(data as unknown as ConversationHistory[]);
      setLoading(false);
    };
    fetchConversaciones();
  }, [authUser]);

  const filtered = conversaciones.filter((c) => {
    const s = search.toLowerCase();
    return c.mensaje_usuario.toLowerCase().includes(s) || c.respuesta_vera.toLowerCase().includes(s) || (c.telefono || '').includes(s);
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

  return (
    <div>
      <PageInfoBanner>
        <p>Registro de todas las conversaciones entre el bot VERA y los participantes por WhatsApp.</p>
      </PageInfoBanner>
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Historial VERA</h1>
        </div>
        {filtered.length > 0 && (
          <Button variant="outline" onClick={exportCSV}>
            <Download className="mr-2 h-4 w-4" /> Exportar CSV
          </Button>
        )}
      </div>

      <div className="mb-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por teléfono o contenido..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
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
                  <TableHead className="w-32">Teléfono</TableHead>
                  <TableHead>Mensaje</TableHead>
                  <TableHead>Respuesta VERA</TableHead>
                  <TableHead className="w-28">Intención</TableHead>
                  <TableHead className="w-36">Fecha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((msg) => (
                  <TableRow key={msg.id}>
                    <TableCell className="text-sm font-mono text-muted-foreground">
                      {msg.telefono}
                    </TableCell>
                    <TableCell>
                      <p className="text-sm line-clamp-2">{msg.mensaje_usuario}</p>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm line-clamp-2 text-muted-foreground">{msg.respuesta_vera}</p>
                    </TableCell>
                    <TableCell>
                      {msg.intencion && (
                        <Badge variant="outline" className="text-xs">{msg.intencion}</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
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
