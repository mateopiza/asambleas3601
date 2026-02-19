import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { X, Info } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import type { GestionPregunta } from '@/types/database';

const schema = z.object({
  texto: z.string().trim().min(1, 'Requerido').max(1000),
  tipo_calculo: z.enum(['COEFICIENTE', 'NOMINAL']),
  ronda_numero: z.number().int().min(1),
});

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asambleaId: string;
  pregunta?: GestionPregunta | null;
  nextOrden: number;
  onSaved: () => void;
  onDemoSave?: (payload: Partial<GestionPregunta> & { id?: string }) => void;
}

export default function PreguntaFormModal({ open, onOpenChange, asambleaId, pregunta, nextOrden, onSaved, onDemoSave }: Props) {
  const [saving, setSaving] = useState(false);
  const [texto, setTexto] = useState('');
  const [opciones, setOpciones] = useState<string[]>(['SI', 'NO', 'ABSTENCION']);
  const [opcionInput, setOpcionInput] = useState('');
  const [tipoCalculo, setTipoCalculo] = useState<'COEFICIENTE' | 'NOMINAL'>('COEFICIENTE');
  const [ronda, setRonda] = useState(1);
  const [visible, setVisible] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      if (pregunta) {
        setTexto(pregunta.texto);
        setOpciones(Array.isArray(pregunta.opciones_json) ? pregunta.opciones_json : ['SI', 'NO', 'ABSTENCION']);
        setTipoCalculo(pregunta.tipo_calculo);
        setRonda(pregunta.ronda_numero);
        setVisible(pregunta.visible_en_proyeccion);
      } else {
        setTexto('');
        setOpciones(['SI', 'NO', 'ABSTENCION']);
        setOpcionInput('');
        setTipoCalculo('COEFICIENTE');
        setRonda(1);
        setVisible(true);
      }
      setErrors({});
    }
  }, [open, pregunta]);

  const addOpcion = () => {
    const val = opcionInput.trim().toUpperCase();
    if (val && !opciones.includes(val)) {
      setOpciones(prev => [...prev, val]);
      setOpcionInput('');
    }
  };

  const removeOpcion = (idx: number) => {
    setOpciones(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    const result = schema.safeParse({ texto, tipo_calculo: tipoCalculo, ronda_numero: ronda });
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach(e => { if (e.path[0]) fieldErrors[e.path[0] as string] = e.message; });
      setErrors(fieldErrors);
      return;
    }
    if (opciones.length < 2) {
      toast.error('Debe tener al menos 2 opciones');
      return;
    }

    // Demo mode: save locally only
    if (onDemoSave) {
      const payload: Partial<GestionPregunta> & { id?: string } = {
        id: pregunta?.id,
        texto: texto.trim(),
        opciones_json: opciones,
        tipo_calculo: tipoCalculo,
        ronda_numero: ronda,
        visible_en_proyeccion: visible,
        asamblea_id: asambleaId,
      };
      onDemoSave(payload);
      onOpenChange(false);
      return;
    }

    setSaving(true);
    const payload: Record<string, unknown> = {
      texto: texto.trim(),
      opciones_json: opciones,
      tipo_calculo: tipoCalculo,
      ronda_numero: ronda,
      visible_en_proyeccion: visible,
      asamblea_id: asambleaId,
    };

    let error;
    if (pregunta) {
      ({ error } = await supabase.from('preguntas').update(payload as any).eq('id', pregunta.id));
    } else {
      payload.orden = nextOrden;
      payload.estado = 'Borrador';
      ({ error } = await supabase.from('preguntas').insert(payload as any));
    }

    setSaving(false);
    if (error) {
      toast.error('Error: ' + error.message);
    } else {
      toast.success(pregunta ? 'Pregunta actualizada' : 'Pregunta creada');
      onOpenChange(false);
      onSaved();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{pregunta ? 'Editar Pregunta' : 'Nueva Pregunta'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Texto de la Pregunta *</Label>
            <Textarea value={texto} onChange={e => { setTexto(e.target.value); setErrors(p => ({ ...p, texto: '' })); }} rows={3} />
            {errors.texto && <p className="text-sm text-destructive mt-1">{errors.texto}</p>}
          </div>
          <div>
            <Label>Opciones de Respuesta</Label>
            <div className="flex flex-wrap gap-2 mb-2">
              {opciones.map((op, i) => (
                <Badge key={i} variant="secondary" className="gap-1">
                  {op}
                  <button type="button" onClick={() => removeOpcion(i)} className="ml-1 hover:text-destructive">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Agregar opción..."
                value={opcionInput}
                onChange={e => setOpcionInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addOpcion(); } }}
              />
              <Button type="button" variant="outline" size="sm" onClick={addOpcion}>Agregar</Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Tipo de Cálculo *</Label>
              <Select value={tipoCalculo} onValueChange={v => setTipoCalculo(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="COEFICIENTE">Coeficiente</SelectItem>
                  <SelectItem value="NOMINAL">Nominal</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Ronda *</Label>
              <Input type="number" min={1} value={ronda} onChange={e => setRonda(Number(e.target.value))} />
              {errors.ronda_numero && <p className="text-sm text-destructive mt-1">{errors.ronda_numero}</p>}
            </div>
          </div>
          <Alert className="border-primary/20 bg-primary/5">
            <Info className="h-4 w-4" />
            <AlertDescription className="text-xs leading-relaxed">
              <strong>COEFICIENTE:</strong> Para decisiones económicas (presupuestos, cuotas, obras). El peso del voto se calcula según el coeficiente de propiedad de cada unidad.
              <br />
              <strong>NOMINAL:</strong> Para temas de convivencia o administrativos. Cada propietario tiene un voto igual, sin importar el tamaño de su unidad.
            </AlertDescription>
          </Alert>
          <div className="flex items-center gap-2">
            <Checkbox id="visible" checked={visible} onCheckedChange={v => setVisible(!!v)} />
            <Label htmlFor="visible">Visible en proyección</Label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving ? 'Guardando...' : pregunta ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
