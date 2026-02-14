import { useParams, useSearchParams } from 'react-router-dom';
import { useEffect, useState, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { usePreguntas, type PreguntaConResultados } from '@/hooks/usePreguntas';
import { Building2, Maximize } from 'lucide-react';

const Proyeccion = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const containerRef = useRef<HTMLDivElement>(null);
  const [asambleaInfo, setAsambleaInfo] = useState<{ nombre_evento: string; nombre_edificio: string } | null>(null);
  const { preguntas } = usePreguntas(id);

  // Fetch asamblea metadata
  useEffect(() => {
    if (!id) return;
    supabase.from('asambleas').select('nombre_evento').eq('id', id).maybeSingle()
      .then(({ data }) => {
        if (data) {
          const d = data as any;
          setAsambleaInfo({
            nombre_evento: d.nombre_evento || 'Asamblea',
            nombre_edificio: d.nombre_edificio || d.nombre_evento || '',
          });
        }
      });
  }, [id]);

  // Auto fullscreen
  useEffect(() => {
    if (searchParams.get('fullscreen') === 'true' && containerRef.current) {
      containerRef.current.requestFullscreen?.().catch(() => {});
    }
  }, [searchParams]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      containerRef.current?.requestFullscreen?.();
    }
  };

  const activePregunta = preguntas.find(p => p.estado === 'Activa');
  const nombre = asambleaInfo?.nombre_evento || preguntas[0]?.nombre_asamblea || 'Asamblea';
  const edificio = asambleaInfo?.nombre_edificio || preguntas[0]?.nombre_edificio || '';

  return (
    <div ref={containerRef} className="min-h-screen bg-[hsl(222,84%,5%)] text-white flex flex-col select-none">
      {!activePregunta ? (
        <WaitingScreen nombre={nombre} edificio={edificio} />
      ) : (
        <ActiveVotacion pregunta={activePregunta} nombre={nombre} edificio={edificio} />
      )}

      {/* Fullscreen button */}
      <button
        onClick={toggleFullscreen}
        className="fixed bottom-4 left-4 rounded-lg bg-white/10 p-2.5 opacity-30 transition-opacity hover:opacity-100 backdrop-blur-sm"
        title="Pantalla completa"
      >
        <Maximize className="h-5 w-5" />
      </button>
    </div>
  );
};

function WaitingScreen({ nombre, edificio }: { nombre: string; edificio: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-8">
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/10">
        <Building2 className="h-10 w-10 text-white" />
      </div>
      <h1 className="text-center text-4xl font-bold lg:text-5xl">{edificio || nombre}</h1>
      <p className="animate-pulse text-xl text-white/50">Esperando inicio de votación...</p>
      {edificio && nombre !== edificio && (
        <p className="text-lg text-white/30">{nombre}</p>
      )}
    </div>
  );
}

function ActiveVotacion({ pregunta, nombre, edificio }: {
  pregunta: PreguntaConResultados;
  nombre: string;
  edificio: string;
}) {
  const [seconds, setSeconds] = useState(Math.max(pregunta.segundos_restantes ?? 0, 0));
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setSeconds(Math.max(pregunta.segundos_restantes ?? 0, 0));
  }, [pregunta.segundos_restantes]);

  const isRunning = seconds > 0;
  useEffect(() => {
    if (!isRunning) return;
    intervalRef.current = setInterval(() => {
      setSeconds(s => {
        if (s <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning]);

  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  const isUrgent = seconds <= 60 && seconds > 0;
  const hasTimer = pregunta.segundos_restantes !== null && pregunta.segundos_restantes !== undefined;

  const totalVotos = pregunta.total_votos || 0;
  const maxVotos = Math.max(pregunta.votos_si, pregunta.votos_no, pregunta.votos_abstencion, 1);

  const columns = [
    { label: 'SI', votes: pregunta.votos_si, color: 'bg-[hsl(142,71%,54%)]', pct: totalVotos > 0 ? (pregunta.votos_si / totalVotos) * 100 : 0 },
    { label: 'NO', votes: pregunta.votos_no, color: 'bg-[hsl(0,84%,60%)]', pct: totalVotos > 0 ? (pregunta.votos_no / totalVotos) * 100 : 0 },
    { label: 'ABSTENCIÓN', votes: pregunta.votos_abstencion, color: 'bg-[hsl(215,14%,63%)]', pct: totalVotos > 0 ? (pregunta.votos_abstencion / totalVotos) * 100 : 0 },
  ];

  return (
    <div className="flex flex-1 flex-col">
      {/* Top bar — 20% */}
      <div className="flex items-center justify-between px-8 py-4" style={{ minHeight: '12vh' }}>
        <div>
          <p className="text-sm text-white/40">{edificio}</p>
          <p className="text-sm text-white/30">{nombre}</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2 rounded-full bg-[hsl(142,71%,45%)]/20 px-4 py-1.5 text-sm font-medium text-[hsl(142,71%,54%)]">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[hsl(142,71%,54%)] opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[hsl(142,71%,54%)]" />
            </span>
            VOTACIÓN ABIERTA
          </span>
          {hasTimer && (
            <span className={`font-mono text-5xl font-bold ${isUrgent ? 'text-[hsl(0,84%,60%)] animate-pulse' : 'text-white'}`}>
              {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
            </span>
          )}
        </div>
      </div>

      {/* Center — question text — 40% */}
      <div className="flex flex-1 flex-col items-center justify-center px-12" style={{ minHeight: '30vh' }}>
        <p className="mb-2 text-sm uppercase tracking-widest text-white/30">
          Pregunta #{pregunta.orden}
        </p>
        <h2 className="max-w-4xl text-center text-3xl font-bold leading-tight lg:text-5xl">
          {pregunta.texto}
        </h2>
        <p className="mt-3 text-sm uppercase tracking-wide text-white/30">
          {pregunta.tipo_calculo}
        </p>
      </div>

      {/* Bottom — vertical bars — 40% */}
      <div className="flex items-end justify-center gap-8 px-12 pb-8 lg:gap-16" style={{ minHeight: '40vh' }}>
        {columns.map(col => {
          const barHeight = maxVotos > 0 ? Math.max((col.votes / maxVotos) * 100, 2) : 2;
          return (
            <div key={col.label} className="flex flex-col items-center gap-3" style={{ width: '20%', maxWidth: '200px' }}>
              {/* Vote count */}
              <span className="text-3xl font-bold lg:text-5xl">{col.votes}</span>
              {/* Percentage */}
              <span className="text-lg text-white/70 lg:text-xl">{col.pct.toFixed(1)}%</span>
              {/* Vertical bar */}
              <div className="relative w-full" style={{ height: '25vh' }}>
                <div
                  className={`absolute bottom-0 w-full rounded-t-lg ${col.color} transition-all duration-700 ease-out`}
                  style={{ height: `${barHeight}%`, minHeight: '4px' }}
                />
              </div>
              {/* Label */}
              <span className="text-sm uppercase tracking-widest text-white/50">{col.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Proyeccion;
