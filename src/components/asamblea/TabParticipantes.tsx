import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Upload, Pencil, Users, Download } from 'lucide-react';
import type { CensoMaestro } from '@/types/database';
import ParticipanteFormModal from './ParticipanteFormModal';
import ImportarCSVModal from './ImportarCSVModal';

interface Props {
  asambleaId: string;
  copropiedadId?: string | null;
}

export default function TabParticipantes({ asambleaId, copropiedadId }: Props) {
  const { authUser } = useAuth();
  const [participantes, setParticipantes] = useState<CensoMaestro[]>([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [editing, setEditing] = useState<CensoMaestro | null>(null);
  const isReadOnly = authUser?.role === 'auditor';

  const fetchParticipantes = useCallback(async () => {
    const { data } = await supabase
      .from('participantes_asamblea')
      .select('*')
      .eq('asamblea_id', asambleaId)
      .order('nombre_completo', { ascending: true });
    if (data) setParticipantes(data as unknown as CensoMaestro[]);
  }, [asambleaId]);

  useEffect(() => { fetchParticipantes(); }, [fetchParticipantes]);

  const filtered = participantes.filter(p => {
    const q = search.toLowerCase();
    return !q || p.nombre_completo.toLowerCase().includes(q) || p.nombre_unidad.toLowerCase().includes(q);
  });

  const exportCSV = () => {
    const escape = (v: string) => (v || '').replace(/"/g, '""');
    const header = 'Nombre,Unidad,Coeficiente,Tipo,Estado Acreditacion,Delegado Nombre,Delegado Telefono,Bloqueado';
    const rows = filtered.map(p =>
      `"${escape(p.nombre_completo)}","${escape(p.nombre_unidad)}",${Number(p.coeficiente).toFixed(4)},"${escape(p.tipo_usuario)}","${p.estado_acreditacion === 'acreditado' ? 'Acreditado' : 'Sin acreditar'}","${escape(p.delegado_nombre || '')}","${escape(p.delegado_telefono || '')}","${p.bloqueado_por_delegacion ? 'Sí' : 'No'}"`
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `participantes_asamblea_${asambleaId}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Input
          placeholder="Buscar por nombre o unidad..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="max-w-sm"
        />
        <div className="flex gap-2 ml-auto">
          {participantes.length > 0 && (
            <Button variant="outline" onClick={exportCSV}>
              <Download className="mr-2 h-4 w-4" /> Exportar CSV
            </Button>
          )}
          {!isReadOnly && (
            <>
              <Button variant="outline" onClick={() => setCsvOpen(true)}>
                <Upload className="mr-2 h-4 w-4" /> Importar CSV
              </Button>
              <Button onClick={() => { setEditing(null); setModalOpen(true); }}>
                <Plus className="mr-2 h-4 w-4" /> Nuevo Participante
              </Button>
            </>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">No hay participantes{search ? ' que coincidan' : ' registrados'}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Unidad</TableHead>
                <TableHead className="text-right">Coeficiente</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Acreditación</TableHead>
                {!isReadOnly && <TableHead className="w-10" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(p => (
                <TableRow key={p.id} className={p.bloqueado_por_delegacion ? 'opacity-50' : ''}>
                  <TableCell className="font-medium">
                    {p.nombre_completo}
                    {p.bloqueado_por_delegacion && <Badge variant="outline" className="ml-2 text-xs">Delegado</Badge>}
                  </TableCell>
                  <TableCell>{p.nombre_unidad}</TableCell>
                  <TableCell className="text-right">{Number(p.coeficiente).toFixed(4)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">{p.tipo_usuario}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={p.estado_acreditacion === 'acreditado' ? 'default' : 'secondary'}
                      className={p.estado_acreditacion === 'acreditado' ? 'bg-green-600 text-white' : ''}
                    >
                      {p.estado_acreditacion === 'acreditado' ? 'Acreditado' : 'Sin acreditar'}
                    </Badge>
                  </TableCell>
                  {!isReadOnly && (
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => { setEditing(p); setModalOpen(true); }}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <ParticipanteFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        asambleaId={asambleaId}
        copropiedadId={copropiedadId}
        participante={editing}
        onSaved={fetchParticipantes}
      />
      <ImportarCSVModal
        open={csvOpen}
        onOpenChange={setCsvOpen}
        asambleaId={asambleaId}
        onSaved={fetchParticipantes}
      />
    </div>
  );
}
