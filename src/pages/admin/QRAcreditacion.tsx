import { useParams } from 'react-router-dom';
import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { Camera, CameraOff, KeyboardIcon, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import jsQR from 'jsqr';
import type { AcreditarResult } from '@/types/database';

const QRAcreditacion = () => {
  const { id } = useParams<{ id: string }>();
  const asambleaId = Number(id);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scanning, setScanning] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [manualToken, setManualToken] = useState('');
  const [lastResult, setLastResult] = useState<AcreditarResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const scanningRef = useRef(false);

  const acreditar = useCallback(async (token: string) => {
    if (processing || !token.trim()) return;
    setProcessing(true);
    try {
      const { data, error } = await supabase.rpc('acreditar_participante', {
        p_asamblea_id: asambleaId,
        p_qr_token: token.trim(),
      });
      if (error) {
        toast.error('Error: ' + error.message);
        setLastResult({ ok: false, error: 'QR_INVALIDO' });
      } else {
        const result = data as unknown as AcreditarResult;
        setLastResult(result);
        if (result.ok) {
          toast.success(`✅ ${result.nombre} acreditado`);
          try { navigator.vibrate?.(200); } catch {}
        } else if (result.error === 'YA_ACREDITADO') {
          toast.warning('Ya fue acreditado previamente');
        } else {
          toast.error('QR inválido');
        }
      }
    } catch {
      toast.error('Error de conexión');
    }
    setProcessing(false);
  }, [asambleaId, processing]);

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
            acreditar(code.data);
            // Pause scanning briefly after detection
            scanningRef.current = false;
            setTimeout(() => { scanningRef.current = true; }, 3000);
          }
        }
      }
      animId = requestAnimationFrame(scan);
    };
    animId = requestAnimationFrame(scan);
    return () => cancelAnimationFrame(animId);
  }, [scanning, acreditar]);

  useEffect(() => {
    return () => {
      scanningRef.current = false;
      stream?.getTracks().forEach(t => t.stop());
    };
  }, []);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Acreditación QR</h1>
        <p className="text-muted-foreground">Asamblea #{asambleaId}</p>
      </div>

      {/* Camera Section */}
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

      {/* Manual Input */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <KeyboardIcon className="h-5 w-5" /> Ingreso Manual
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              placeholder="Token QR..."
              value={manualToken}
              onChange={e => setManualToken(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { acreditar(manualToken); setManualToken(''); } }}
            />
            <Button
              onClick={() => { acreditar(manualToken); setManualToken(''); }}
              disabled={processing || !manualToken.trim()}
            >
              Acreditar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Result */}
      {lastResult && (
        <Card className={lastResult.ok ? 'border-green-500' : lastResult.error === 'YA_ACREDITADO' ? 'border-yellow-500' : 'border-destructive'}>
          <CardContent className="pt-6">
            {lastResult.ok ? (
              <div className="flex items-start gap-4">
                <CheckCircle className="h-8 w-8 text-green-500 shrink-0" />
                <div className="space-y-2">
                  <p className="text-lg font-bold">{lastResult.nombre}</p>
                  <p className="text-muted-foreground">Unidad: {lastResult.unidad}</p>
                  {lastResult.quorum && (
                    <div className="space-y-1">
                      <p className="text-sm font-medium">
                        Quórum: {lastResult.quorum.porcentaje_quorum?.toFixed(1)}%
                        ({lastResult.quorum.acreditados}/{lastResult.quorum.total_participantes})
                      </p>
                      <Progress value={lastResult.quorum.porcentaje_quorum} className="h-2" />
                    </div>
                  )}
                </div>
              </div>
            ) : lastResult.error === 'YA_ACREDITADO' ? (
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-8 w-8 text-yellow-500" />
                <p className="font-medium">Este participante ya fue acreditado</p>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <XCircle className="h-8 w-8 text-destructive" />
                <p className="font-medium">Token QR inválido</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default QRAcreditacion;
