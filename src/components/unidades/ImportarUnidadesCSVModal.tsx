import { useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Upload, Download } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  copropiedadId: string;
  onSaved: () => void;
}

interface ParsedRow {
  codigo: string;
  tipo: string;
  propietario_nombre: string;
  propietario_telefono: string;
  propietario_email: string;
  coeficiente: string;
}

const EXPECTED_COLS = ['codigo', 'tipo', 'propietario_nombre', 'propietario_telefono', 'propietario_email', 'coeficiente'];
const VALID_TIPOS = ['apartamento', 'penthouse', 'local_comercial', 'parqueadero', 'deposito', 'oficina'];

function parseCSV(text: string): { headers: string[]; rows: string[][] } {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (lines.length === 0) return { headers: [], rows: [] };
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/['"]/g, ''));
  const rows = lines.slice(1).map(line => {
    const parts: string[] = [];
    let current = '';
    let inQuotes = false;
    for (const ch of line) {
      if (ch === '"') { inQuotes = !inQuotes; continue; }
      if (ch === ',' && !inQuotes) { parts.push(current.trim()); current = ''; continue; }
      current += ch;
    }
    parts.push(current.trim());
    return parts;
  });
  return { headers, rows };
}

export default function ImportarUnidadesCSVModal({ open, onOpenChange, copropiedadId, onSaved }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ inserted: number; errors: number } | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const { headers, rows } = parseCSV(text);
      const colMap: Record<string, number> = {};
      EXPECTED_COLS.forEach(col => {
        const idx = headers.indexOf(col);
        if (idx !== -1) colMap[col] = idx;
      });

      const mapped: ParsedRow[] = rows.map(row => ({
        codigo: row[colMap['codigo'] ?? -1] || '',
        tipo: (row[colMap['tipo'] ?? -1] || 'apartamento').toLowerCase(),
        propietario_nombre: row[colMap['propietario_nombre'] ?? -1] || '',
        propietario_telefono: row[colMap['propietario_telefono'] ?? -1] || '',
        propietario_email: row[colMap['propietario_email'] ?? -1] || '',
        coeficiente: row[colMap['coeficiente'] ?? -1] || '0',
      })).filter(r => r.codigo && Number(r.coeficiente) > 0);

      setParsed(mapped);
      setResult(null);
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    setImporting(true);
    const payloads = parsed.map(r => ({
      codigo: r.codigo,
      tipo: VALID_TIPOS.includes(r.tipo) ? r.tipo : 'apartamento',
      propietario_nombre: r.propietario_nombre || null,
      propietario_telefono: r.propietario_telefono || null,
      propietario_email: r.propietario_email || null,
      coeficiente: Number(r.coeficiente),
      copropiedad_id: copropiedadId,
    }));

    const { data, error } = await supabase.from('unidades').insert(payloads as any).select();
    if (error) {
      setResult({ inserted: 0, errors: parsed.length });
      toast.error('Error en importación: ' + error.message);
    } else {
      const inserted = data?.length || 0;
      setResult({ inserted, errors: parsed.length - inserted });
      toast.success(`${inserted} unidades importadas`);
    }
    setImporting(false);
    if (!error) onSaved();
  };

  const reset = () => {
    setParsed([]);
    setResult(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) reset(); onOpenChange(v); }}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Importar Unidades desde CSV</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Columnas esperadas: {EXPECTED_COLS.join(', ')}
          </p>
          <div className="flex items-center gap-2">
            <input ref={fileRef} type="file" accept=".csv" onChange={handleFile} className="text-sm" />
            <Button variant="ghost" size="sm" onClick={() => {
              const csv = EXPECTED_COLS.join(',') + '\nAPT-101,apartamento,Juan Pérez,3001234567,juan@email.com,5.2500';
              const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url; a.download = 'plantilla_unidades.csv'; a.click();
              URL.revokeObjectURL(url);
            }}>
              <Download className="mr-1 h-4 w-4" /> Plantilla
            </Button>
          </div>

          {parsed.length > 0 && !result && (
            <>
              <p className="text-sm font-medium">{parsed.length} filas válidas — preview:</p>
              <div className="max-h-48 overflow-auto border rounded">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Código</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Propietario</TableHead>
                      <TableHead>Coef.</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsed.slice(0, 10).map((r, i) => (
                      <TableRow key={i}>
                        <TableCell>{r.codigo}</TableCell>
                        <TableCell>{r.tipo}</TableCell>
                        <TableCell>{r.propietario_nombre}</TableCell>
                        <TableCell>{r.coeficiente}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {parsed.length > 10 && <p className="text-xs text-muted-foreground">...y {parsed.length - 10} más</p>}
              <Button onClick={handleImport} disabled={importing}>
                <Upload className="mr-2 h-4 w-4" />
                {importing ? 'Importando...' : `Importar ${parsed.length} unidades`}
              </Button>
            </>
          )}

          {result && (
            <div className="p-4 rounded-md bg-muted">
              <p className="font-medium">Resultado:</p>
              <p className="text-sm">✅ {result.inserted} insertadas</p>
              {result.errors > 0 && <p className="text-sm text-destructive">❌ {result.errors} errores</p>}
              <Button variant="outline" size="sm" className="mt-2" onClick={reset}>Importar otro archivo</Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
