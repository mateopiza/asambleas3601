import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Plus, Upload, Pencil, Search, HomeIcon, Download, CheckCircle2, AlertTriangle, Settings2 } from 'lucide-react';
import type { Unidad } from '@/types/database';
import UnidadFormModal from '@/components/unidades/UnidadFormModal';
import ImportarUnidadesCSVModal from '@/components/unidades/ImportarUnidadesCSVModal';
import TiposUnidadConfig, { DEFAULT_TIPOS, type TipoUnidadCustom } from '@/components/unidades/TiposUnidadConfig';
import PageInfoBanner from '@/components/PageInfoBanner';

const Unidades = () => {
  const { authUser } = useAuth();
  const [unidades, setUnidades] = useState<Unidad[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [tiposModalOpen, setTiposModalOpen] = useState(false);
  const [editingUnidad, setEditingUnidad] = useState<Unidad | null>(null);
  const [customTipos, setCustomTipos] = useState<TipoUnidadCustom[]>([]);

  const copropiedadId = authUser?.copropiedadId || '';

  // Build label map from custom tipos or defaults
  const tiposMap = (customTipos.length > 0 ? customTipos : DEFAULT_TIPOS).reduce<Record<string, string>>(
    (acc, t) => { acc[t.key] = t.label; return acc; }, {}
  );

  const fetchUnidades = useCallback(async () => {
    let query = supabase.from('unidades').select('*').order('codigo');
    if (authUser?.role === 'admin' && copropiedadId) {
      query = query.eq('copropiedad_id', copropiedadId);
    }
    const { data } = await query;
    if (data) setUnidades(data as unknown as Unidad[]);
    setLoading(false);
  }, [authUser, copropiedadId]);

  // Fetch custom tipos from copropiedad
  useEffect(() => {
    if (!copropiedadId) return;
    supabase
      .from('copropiedades')
      .select('tipos_unidad_json')
      .eq('id', copropiedadId)
      .single()
      .then(({ data }) => {
        if (data && (data as any).tipos_unidad_json) {
          setCustomTipos((data as any).tipos_unidad_json as TipoUnidadCustom[]);
        }
      });
  }, [copropiedadId]);

  useEffect(() => { fetchUnidades(); }, [fetchUnidades]);

  const filtered = unidades.filter(u => {
    if (!search) return true;
    const s = search.toLowerCase();
    return u.codigo.toLowerCase().includes(s) || (u.propietario_nombre || '').toLowerCase().includes(s);
  });

  const sumaCoeficientes = filtered.reduce((sum, u) => sum + u.coeficiente, 0);
  const sumaTotalCoeficientes = unidades.reduce((sum, u) => sum + u.coeficiente, 0);
  const coeficientesOk = Math.abs(sumaTotalCoeficientes - 100) < 0.00005;

  const exportCSV = () => {
    const escape = (v: string) => v.replace(/"/g, '""');
    const header = 'Codigo,Tipo,Propietario,Telefono,Email,Coeficiente';
    const rows = filtered.map(u =>
      `"${escape(u.codigo)}","${escape(tiposMap[u.tipo] || u.tipo)}","${escape(u.propietario_nombre || '')}","${escape(u.propietario_telefono || '')}","${escape(u.propietario_email || '')}",${u.coeficiente.toFixed(4)}`
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `unidades_${new Date().toISOString().slice(0, 10)}.csv`;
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

  const isReadOnly = authUser?.role === 'viewer';
  const isSuperAdmin = authUser?.role === 'super_admin';

  return (
    <div>
      <PageInfoBanner>
        <p>Catálogo de unidades inmobiliarias de tu copropiedad. Cada unidad tiene un propietario, tipo y coeficiente de copropiedad.</p>
        <p><strong>Importante:</strong> La suma de coeficientes debe ser exactamente 100.0000%. Puedes importar unidades masivamente con CSV o exportar el catálogo actual.</p>
      </PageInfoBanner>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Unidades</h1>
          <p className="text-muted-foreground">Catálogo de inmuebles de la copropiedad</p>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          <Button variant="outline" onClick={() => {
            const csv = 'codigo,tipo,propietario_nombre,propietario_telefono,propietario_email,coeficiente\nAPT-101,apartamento,Juan Pérez,3001234567,juan@email.com,5.2500\nAPT-102,penthouse,María López,3009876543,maria@email.com,8.1200';
            const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = 'plantilla_unidades.csv'; a.click();
            URL.revokeObjectURL(url);
          }}>
            <Download className="mr-2 h-4 w-4" /> Descargar Plantilla
          </Button>
          {unidades.length > 0 && (
            <Button variant="outline" onClick={exportCSV}>
              <Download className="mr-2 h-4 w-4" /> Exportar CSV
            </Button>
          )}
          {!isReadOnly && (
            <>
              {isSuperAdmin && copropiedadId && (
                <Button variant="outline" onClick={() => setTiposModalOpen(true)}>
                  <Settings2 className="mr-2 h-4 w-4" /> Configurar tipos
                </Button>
              )}
              <Button variant="outline" onClick={() => setCsvModalOpen(true)}>
                <Upload className="mr-2 h-4 w-4" /> Importar CSV
              </Button>
              <Button onClick={() => { setEditingUnidad(null); setModalOpen(true); }}>
                <Plus className="mr-2 h-4 w-4" /> Nueva Unidad
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="mb-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por código o propietario..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <HomeIcon className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">No hay unidades registradas</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Propietario</TableHead>
                <TableHead className="text-right">Coeficiente</TableHead>
                {!isReadOnly && <TableHead className="w-16" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(u => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.codigo}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{tiposMap[u.tipo] || u.tipo}</Badge>
                  </TableCell>
                  <TableCell>{u.propietario_nombre || '—'}</TableCell>
                  <TableCell className="text-right">{u.coeficiente.toFixed(4)}</TableCell>
                  {!isReadOnly && (
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => { setEditingUnidad(u); setModalOpen(true); }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={3} className="font-medium">Total coeficientes</TableCell>
                <TableCell className="text-right font-bold">{sumaCoeficientes.toFixed(4)}</TableCell>
                {!isReadOnly && <TableCell />}
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      )}

      {unidades.length > 0 && (
        <div className="mt-4">
          {coeficientesOk ? (
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircle2 className="h-5 w-5" />
              <span className="text-sm font-medium">Suma de coeficientes: {sumaTotalCoeficientes.toFixed(4)}% ✓</span>
            </div>
          ) : (
            <Alert variant="destructive" className="border-yellow-500 bg-yellow-50 text-yellow-800">
              <AlertTriangle className="h-4 w-4 !text-yellow-600" />
              <AlertDescription>
                La suma de coeficientes es <strong>{sumaTotalCoeficientes.toFixed(4)}%</strong>. Debe ser <strong>100.0000%</strong>
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}

      <UnidadFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        unidad={editingUnidad}
        copropiedadId={copropiedadId}
        onSaved={fetchUnidades}
        customTipos={customTipos}
      />

      {copropiedadId && (
        <ImportarUnidadesCSVModal
          open={csvModalOpen}
          onOpenChange={setCsvModalOpen}
          copropiedadId={copropiedadId}
          onSaved={fetchUnidades}
        />
      )}

      {copropiedadId && (
        <TiposUnidadConfig
          open={tiposModalOpen}
          onOpenChange={setTiposModalOpen}
          copropiedadId={copropiedadId}
          initialTipos={customTipos}
          onSaved={setCustomTipos}
        />
      )}
    </div>
  );
};

export default Unidades;
