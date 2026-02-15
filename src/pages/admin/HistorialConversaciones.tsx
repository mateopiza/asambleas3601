import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, MessageSquare, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import PageInfoBanner from '@/components/PageInfoBanner';

interface ConversationHistory {
  id: string;
  participante_id: string | null;
  asamblea_id: string | null;
  canal: string | null;
  rol_mensaje: 'user' | 'assistant' | 'system';
  contenido: string;
  metadata_json: Record<string, unknown> | null;
  created_at: string | null;
}

const rolBadge: Record<string, { variant: string; label: string }> = {
  user: { variant: 'default', label: 'Usuario' },
  assistant: { variant: 'secondary', label: 'VERA' },
  system: { variant: 'outline', label: 'Sistema' },
};

export default function HistorialConversaciones() {
  const { authUser } = useAuth();
  const [conversaciones, setConversaciones] = useState<ConversationHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchConversaciones = async () => {
      let query = supabase
        .from('conversations_history' as any)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);

      if (authUser?.copropiedadId) {
        query = query.eq('copropiedad_id', authUser.copropiedadId);
      }

      const { data } = await query;
      if (data) setConversaciones(data as unknown as ConversationHistory[]);
      setLoading(false);
    };
    fetchConversaciones();
  }, [authUser]);

  const filtered = conversaciones.filter((c) =>
    c.contenido.toLowerCase().includes(search.toLowerCase())
  );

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
        <p>Registro de todas las conversaciones entre el bot VERA y los participantes por WhatsApp. Incluye mensajes del usuario, respuestas del asistente y eventos del sistema.</p>
      </PageInfoBanner>
      <div className="mb-6 flex items-center gap-2">
        <MessageSquare className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Historial de Conversaciones</h1>
      </div>

      <div className="mb-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar en conversaciones..."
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
                  <TableHead>Rol</TableHead>
                  <TableHead className="w-[60%]">Contenido</TableHead>
                  <TableHead>Canal</TableHead>
                  <TableHead>Fecha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((msg) => {
                  const info = rolBadge[msg.rol_mensaje] || { variant: 'outline', label: msg.rol_mensaje };
                  return (
                    <TableRow key={msg.id}>
                      <TableCell>
                        <Badge variant={info.variant as any}>{info.label}</Badge>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm line-clamp-2">{msg.contenido}</p>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {msg.canal || '—'}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                        {msg.created_at
                          ? format(new Date(msg.created_at), 'dd MMM yyyy HH:mm', { locale: es })
                          : '—'}
                      </TableCell>
                    </TableRow>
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
