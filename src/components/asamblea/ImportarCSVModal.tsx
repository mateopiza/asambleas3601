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
  asambleaId: number;
  onSaved: () => void;
}

interface ParsedRow {
  nombre_completo: string;
  nombre_unidad: string;
  telefono_id: string;
  coeficiente: string;
  tipo_usuario: string;
  codigo_acceso: string;
}

const EXPECTED_COLS = ['nombre_completo', 'nombre_unidad', 'telefono_id', 'coeficiente', 'tipo_usuario', 'codigo_acceso'];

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

export default function ImportarCSVModal({ open, onOpenChange, asambleaId, onSaved }: Props) {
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
        nombre_completo: row[colMap['nombre_completo'] ?? -1] || '',
        nombre_unidad: row[colMap['nombre_unidad'] ?? -1] || '',
        telefono_id: row[colMap['telefono_id'] ?? -1] || '',
        coeficiente: row[colMap['coeficiente'] ?? -1] || '0',
        tipo_usuario: (row[colMap['tipo_usuario'] ?? -1] || 'PROPIETARIO').toUpperCase(),
        codigo_acceso: row[colMap['codigo_acceso'] ?? -1] || '',
      })).filter(r => r.nombre_completo && r.telefono_id);

      setParsed(mapped);
      setResult(null);
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    setImporting(true);
    let inserted = 0;
    let errors = 0;

    const payloads = parsed.map(r => ({
      nombre_completo: r.nombre_completo,
      nombre_unidad: r.nombre_unidad,
      telefono_id: r.telefono_id,
      coeficiente: Number(r.coeficiente) || 0,
      tipo_usuario: r.tipo_usuario === 'DELEGADO' ? 'DELEGADO' : 'PROPIETARIO',
      codigo_acceso: r.codigo_acceso,
      asamblea_id: asambleaId,
      estado_acreditacion: 'sin_acreditar',
    }));

    const { data, error } = await supabase.from('participantes_asamblea').insert(payloads as any).select();
    if (error) {
      errors = parsed.length;
      toast.error('Error en importación: ' + error.message);
    } else {
      inserted = data?.length || 0;
      errors = parsed.length - inserted;
      toast.success(`${inserted} participantes importados`);
    }

    setResult({ inserted, errors });
    setImporting(false);
    if (inserted > 0) onSaved();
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
          <DialogTitle>Importar Participantes desde CSV</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Columnas esperadas: {EXPECTED_COLS.join(', ')}
          </p>
          <div className="flex items-center gap-2">
            <input ref={fileRef} type="file" accept=".csv" onChange={handleFile} className="text-sm" />
            <Button variant="ghost" size="sm" onClick={() => {
              const csv = EXPECTED_COLS.join(',') + '\nJuan Pérez,APT-101,3001234567,5.2500,PROPIETARIO,ABC123';
              const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url; a.download = 'plantilla_participantes.csv'; a.click();
              URL.revokeObjectURL(url);
            }}>
              <Download className="mr-1 h-4 w-4" /> Plantilla
            </Button>
          </div>

          {parsed.length > 0 && !result && (
            <>
              <p className="text-sm font-medium">{parsed.length} filas detectadas — preview:</p>
              <div className="max-h-48 overflow-auto border rounded">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nombre</TableHead>
                      <TableHead>Unidad</TableHead>
                      <TableHead>Teléfono</TableHead>
                      <TableHead>Coef.</TableHead>
                      <TableHead>Tipo</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsed.slice(0, 10).map((r, i) => (
                      <TableRow key={i}>
                        <TableCell>{r.nombre_completo}</TableCell>
                        <TableCell>{r.nombre_unidad}</TableCell>
                        <TableCell>{r.telefono_id}</TableCell>
                        <TableCell>{r.coeficiente}</TableCell>
                        <TableCell>{r.tipo_usuario}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {parsed.length > 10 && <p className="text-xs text-muted-foreground">...y {parsed.length - 10} más</p>}
              <Button onClick={handleImport} disabled={importing}>
                <Upload className="mr-2 h-4 w-4" />
                {importing ? 'Importando...' : `Importar ${parsed.length} participantes`}
              </Button>
            </>
          )}

          {result && (
            <div className="p-4 rounded-md bg-muted">
              <p className="font-medium">Resultado:</p>
              <p className="text-sm">✅ {result.inserted} insertados</p>
              {result.errors > 0 && <p className="text-sm text-destructive">❌ {result.errors} errores</p>}
              <Button variant="outline" size="sm" className="mt-2" onClick={reset}>Importar otro archivo</Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
