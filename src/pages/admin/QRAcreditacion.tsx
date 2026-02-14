import { useParams } from 'react-router-dom';
import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Camera, CameraOff, KeyboardIcon, CheckCircle, XCircle, AlertTriangle, Loader2 } from 'lucide-react';
import jsQR from 'jsqr';

type EstadoUI = 'esperando' | 'validando' | 'aprobado' | 'ya_usado' | 'invalido' | 'anulado';

type QRPayload = {
  token: string;
  participante_id: number;
  ts: string | number;
};

type ParticipanteQR = {
  id: number;
  asamblea_id: number;
  nombre_completo: string;
  nombre_unidad: string | null;
  qr_token: string | null;
  qr_invalidado: boolean | null;
  qr_escaneado_presencial: boolean | null;
};

const QRAcreditacion = () => {
  const { id } = useParams<{ id: string }>();
  const asambleaId = Number(id);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scanning, setScanning] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [manualToken, setManualToken] = useState('');
  const [processing, setProcessing] = useState(false);
  const [estado, setEstado] = useState<EstadoUI>('esperando');
  const [detalleEstado, setDetalleEstado] = useState('Escanea un QR o pega el JSON del código para validar.');
  const [pendingPayload, setPendingPayload] = useState<QRPayload | null>(null);
  const [pendingParticipante, setPendingParticipante] = useState<ParticipanteQR | null>(null);
  const scanningRef = useRef(false);

  const resetPendiente = () => {
    setPendingPayload(null);
    setPendingParticipante(null);
  };

  const parseQRPayload = (raw: string): QRPayload | null => {
    try {
      const parsed = JSON.parse(raw) as Partial<QRPayload>;
      if (
        typeof parsed?.token !== 'string' ||
        (typeof parsed?.participante_id !== 'number' && typeof parsed?.participante_id !== 'string') ||
        (typeof parsed?.ts !== 'string' && typeof parsed?.ts !== 'number')
      ) {
        return null;
      }

      const participante_id = Number(parsed.participante_id);
      if (!Number.isFinite(participante_id) || participante_id <= 0) {
        return null;
      }

      return {
        token: parsed.token,
        participante_id,
        ts: parsed.ts,
      };
    } catch {
      return null;
    }
  };

  const validarQR = useCallback(async (rawQR: string) => {
    if (processing || !rawQR.trim()) return;

    resetPendiente();
    setProcessing(true);
    setEstado('validando');
    setDetalleEstado('Validando estructura del QR y participante...');

    const payload = parseQRPayload(rawQR.trim());
    if (!payload) {
      setEstado('invalido');
      setDetalleEstado('El QR no tiene un JSON válido con token, participante_id y ts.');
      toast.error('QR inválido: formato JSON incorrecto');
      setProcessing(false);
      return;
    }

    const { data, error } = await supabase
      .from('participantes_asamblea' as any)
      .select('id, asamblea_id, nombre_completo, nombre_unidad, qr_token, qr_invalidado, qr_escaneado_presencial')
      .eq('id', payload.participante_id)
      .maybeSingle();

    if (error || !data) {
      setEstado('invalido');
      setDetalleEstado('No se encontró participante para el ID del QR.');
      toast.error(error ? `Error al consultar participante: ${error.message}` : 'Participante no encontrado');
      setProcessing(false);
      return;
    }

    const participante = data as ParticipanteQR;

    if (participante.asamblea_id !== asambleaId || participante.qr_token !== payload.token) {
      setEstado('invalido');
      setDetalleEstado('El token del QR no coincide con el participante o con esta asamblea.');
      toast.error('QR inválido');
      setProcessing(false);
      return;
    }

    if (participante.qr_invalidado === true) {
      setEstado('anulado');
      setDetalleEstado('Este QR fue invalidado previamente y no se puede acreditar.');
      toast.warning('QR anulado');
      setProcessing(false);
      return;
    }

    if (participante.qr_escaneado_presencial === true) {
      setEstado('ya_usado');
      setDetalleEstado('Este participante ya fue escaneado presencialmente.');
      toast.warning('Este QR ya fue usado');
      setProcessing(false);
      return;
    }

    setPendingPayload(payload);
    setPendingParticipante(participante);
    setEstado('esperando');
    setDetalleEstado('Validación completada. Confirma para marcar el QR como escaneado presencial.');
    toast.success('QR válido. Pendiente confirmación de admin.');
    setProcessing(false);
  }, [asambleaId, processing]);

  const confirmarAcreditacion = async () => {
    if (!pendingParticipante || !pendingPayload || processing) return;

    setProcessing(true);
    setEstado('validando');
    setDetalleEstado('Aplicando acreditación presencial y registrando auditoría...');

    const { data: updateData, error: updateError } = await supabase
      .from('participantes_asamblea' as any)
      .update({ qr_escaneado_presencial: true })
      .eq('id', pendingParticipante.id)
      .eq('qr_invalidado', false)
      .eq('qr_escaneado_presencial', false)
      .select('id')
      .maybeSingle();

    if (updateError || !updateData) {
      setEstado('invalido');
      setDetalleEstado('No se pudo actualizar el estado del QR. Intenta validar nuevamente.');
      toast.error(updateError ? `Error actualizando acreditación: ${updateError.message}` : 'No fue posible acreditar');
      resetPendiente();
      setProcessing(false);
      return;
    }

    const auditPayload = {
      token: pendingPayload.token,
      participante_id: pendingPayload.participante_id,
      ts: pendingPayload.ts,
      origen: 'acreditacion_qr_admin',
    };

    const { error: auditError } = await supabase
      .from('audit_logs' as any)
      .insert({
        accion: 'QR_ESCANEADO',
        entidad: 'participantes_asamblea',
        entidad_id: pendingParticipante.id,
        asamblea_id: pendingParticipante.asamblea_id,
        datos_json: auditPayload,
      });

    if (auditError) {
      toast.warning(`Acreditado, pero no se pudo registrar auditoría: ${auditError.message}`);
    }

    setEstado('aprobado');
    setDetalleEstado('Participante acreditado presencialmente y QR marcado como escaneado.');
    toast.success(`✅ ${pendingParticipante.nombre_completo} acreditado presencialmente`);
    try { navigator.vibrate?.(200); } catch {}

    resetPendiente();
    setProcessing(false);
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      setStream(mediaStream);
      setScanning(true);
      scanningRef.current = true;
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play();
      }
    } catch {
      toast.error('No se pudo acceder a la cámara');
    }
  };

  const stopCamera = () => {
    scanningRef.current = false;
    setScanning(false);
    stream?.getTracks().forEach(t => t.stop());
    setStream(null);
  };

  useEffect(() => {
    if (!scanning) return;
    let animId: number;
    const scan = () => {
      if (!scanningRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);
          if (code?.data) {
            validarQR(code.data);
            scanningRef.current = false;
            setTimeout(() => { scanningRef.current = true; }, 3000);
          }
        }
      }
      animId = requestAnimationFrame(scan);
    };
    animId = requestAnimationFrame(scan);
    return () => cancelAnimationFrame(animId);
  }, [scanning, validarQR]);

  useEffect(() => {
    return () => {
      scanningRef.current = false;
      stream?.getTracks().forEach(t => t.stop());
    };
  }, [stream]);

  const estadoConfig: Record<EstadoUI, { label: string; className: string; icon: JSX.Element }> = {
    esperando: {
      label: 'Esperando',
      className: 'bg-slate-100 text-slate-700',
      icon: <AlertTriangle className="h-4 w-4" />,
    },
    validando: {
      label: 'Validando',
      className: 'bg-blue-100 text-blue-700',
      icon: <Loader2 className="h-4 w-4 animate-spin" />,
    },
    aprobado: {
      label: 'Aprobado',
      className: 'bg-green-100 text-green-700',
      icon: <CheckCircle className="h-4 w-4" />,
    },
    ya_usado: {
      label: 'Ya usado',
      className: 'bg-amber-100 text-amber-700',
      icon: <AlertTriangle className="h-4 w-4" />,
    },
    invalido: {
      label: 'Inválido',
      className: 'bg-red-100 text-red-700',
      icon: <XCircle className="h-4 w-4" />,
    },
    anulado: {
      label: 'Anulado',
      className: 'bg-purple-100 text-purple-700',
      icon: <XCircle className="h-4 w-4" />,
    },
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Acreditación QR</h1>
        <p className="text-muted-foreground">Asamblea #{asambleaId}</p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Camera className="h-5 w-5" /> Escáner de Cámara
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
            <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
            <canvas ref={canvasRef} className="hidden" />
            {!scanning && (
              <div className="absolute inset-0 flex items-center justify-center">
                <CameraOff className="h-12 w-12 text-muted-foreground" />
              </div>
            )}
          </div>
          <Button onClick={scanning ? stopCamera : startCamera} variant={scanning ? 'destructive' : 'default'} className="w-full">
            {scanning ? 'Detener Cámara' : 'Iniciar Cámara'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <KeyboardIcon className="h-5 w-5" /> Ingreso Manual
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              placeholder='JSON QR: {"token":"...","participante_id":123,"ts":"..."}'
              value={manualToken}
              onChange={e => setManualToken(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { validarQR(manualToken); setManualToken(''); } }}
            />
            <Button
              onClick={() => { validarQR(manualToken); setManualToken(''); }}
              disabled={processing || !manualToken.trim()}
            >
              Validar
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Estado de validación</CardTitle>
          <Badge className={`inline-flex items-center gap-1 ${estadoConfig[estado].className}`}>
            {estadoConfig[estado].icon}
            {estadoConfig[estado].label}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">{detalleEstado}</p>

          {pendingParticipante && (
            <div className="rounded-md border p-3 space-y-1">
              <p className="font-medium">{pendingParticipante.nombre_completo}</p>
              <p className="text-sm text-muted-foreground">Unidad: {pendingParticipante.nombre_unidad || '—'}</p>
              <p className="text-xs text-muted-foreground">Participante #{pendingParticipante.id}</p>
            </div>
          )}

          <div className="flex gap-2">
            <Button
              onClick={confirmarAcreditacion}
              disabled={!pendingParticipante || processing}
              className="flex-1"
            >
              Confirmar acreditación
            </Button>
            <Button
              variant="outline"
              disabled={!pendingParticipante || processing}
              onClick={() => {
                resetPendiente();
                setEstado('esperando');
                setDetalleEstado('Validación cancelada por administrador. Puedes escanear otro QR.');
              }}
            >
              Cancelar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default QRAcreditacion;
