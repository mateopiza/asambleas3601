import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';
import { X, ChevronRight, ChevronLeft, Sparkles, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface TourStep {
  selector: string;
  title: string;
  description: string;
  position?: 'right' | 'bottom';
}

const TOUR_STEPS: TourStep[] = [
  {
    selector: '[data-tour="asambleas"]',
    title: '1. Asambleas',
    description: 'Aquí creas, programas y gestionas las asambleas. Puedes tener asambleas Convocadas, En Sesión o Cerradas. Es el punto de partida de todo el flujo.',
    position: 'right',
  },
  {
    selector: '[data-tour="propietarios"]',
    title: '2. Propietarios',
    description: 'Catálogo de unidades inmobiliarias con sus propietarios, coeficientes y tipos. Desde aquí se importa el censo que alimenta la votación.',
    position: 'right',
  },
  {
    selector: '[data-tour="votantes"]',
    title: '3. Votantes / QR',
    description: 'Centro de acreditación: escanea el QR de cada participante para habilitarlo. Sin acreditación no pueden votar.',
    position: 'right',
  },
  {
    selector: '[data-tour="convocatoria"]',
    title: '4. Convocatoria',
    description: 'Prepara y simula el envío de convocatorias por correo a los propietarios de la copropiedad.',
    position: 'right',
  },
  {
    selector: '[data-tour="delegaciones"]',
    title: '5. Delegaciones',
    description: 'Gestiona las solicitudes de delegación de voto entre propietarios. Un delegado puede representar hasta 3 unidades.',
    position: 'right',
  },
  {
    selector: '[data-tour="soporte"]',
    title: '6. Soporte',
    description: 'Visualiza los tickets de soporte generados por los participantes durante la asamblea vía WhatsApp.',
    position: 'right',
  },
  {
    selector: '[data-tour="historial"]',
    title: '7. Historial',
    description: 'Registro completo de las conversaciones del bot VERA con los participantes por WhatsApp.',
    position: 'right',
  },
  {
    selector: '[data-tour="auditoria"]',
    title: '8. Auditoría',
    description: 'Trazabilidad completa de todas las acciones realizadas en el sistema. Cada operación queda registrada.',
    position: 'right',
  },
  {
    selector: '[data-tour="workflow"]',
    title: '🔄 Flujo de trabajo',
    description: 'El flujo típico es:\n\n1️⃣ Crear asamblea (Convocada)\n2️⃣ Importar propietarios/unidades\n3️⃣ Enviar convocatoria\n4️⃣ Abrir sesión (En Sesión)\n5️⃣ Acreditar participantes con QR\n6️⃣ Crear preguntas y abrir votación\n7️⃣ Los propietarios votan por WhatsApp\n8️⃣ Cerrar votación y ver resultados\n9️⃣ Cerrar asamblea',
    position: 'bottom',
  },
];

const TOUR_SESSION_KEY = 'demo-tour-dismissed';

interface DemoTourProps {
  isDemoMode: boolean;
}

export default function DemoTour({ isDemoMode }: DemoTourProps) {
  const [active, setActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval>>();

  // Show tour automatically for demo users if not dismissed this session
  useEffect(() => {
    if (isDemoMode && !sessionStorage.getItem(TOUR_SESSION_KEY)) {
      const timer = setTimeout(() => setActive(true), 1200);
      return () => clearTimeout(timer);
    }
  }, [isDemoMode]);

  const updateRect = useCallback(() => {
    const step = TOUR_STEPS[currentStep];
    if (!step) return;
    const el = document.querySelector(step.selector);
    if (el) {
      setRect(el.getBoundingClientRect());
    } else {
      setRect(null);
    }
  }, [currentStep]);

  useEffect(() => {
    if (!active) return;
    updateRect();
    intervalRef.current = setInterval(updateRect, 300);
    window.addEventListener('resize', updateRect);
    return () => {
      clearInterval(intervalRef.current);
      window.removeEventListener('resize', updateRect);
    };
  }, [active, updateRect]);

  const dismiss = () => {
    setActive(false);
    sessionStorage.setItem(TOUR_SESSION_KEY, 'true');
  };

  const next = () => {
    if (currentStep < TOUR_STEPS.length - 1) setCurrentStep(c => c + 1);
    else dismiss();
  };

  const prev = () => {
    if (currentStep > 0) setCurrentStep(c => c - 1);
  };

  const startTour = () => {
    setCurrentStep(0);
    setActive(true);
  };

  if (!isDemoMode) return null;

  // Floating button to re-open tour
  if (!active) {
    return (
      <button
        onClick={startTour}
        className="fixed bottom-24 left-4 z-50 flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-primary-foreground shadow-lg hover:opacity-90 transition-opacity text-sm font-medium"
        title="Ver guía paso a paso"
      >
        <MapPin className="h-4 w-4" />
        Guía
      </button>
    );
  }

  const step = TOUR_STEPS[currentStep];
  const isLast = currentStep === TOUR_STEPS.length - 1;
  const pos = step.position ?? 'right';

  // Calculate tooltip position
  let tooltipStyle: React.CSSProperties = {};
  if (rect) {
    if (pos === 'right') {
      tooltipStyle = {
        position: 'fixed',
        top: Math.max(8, rect.top - 8),
        left: rect.right + 16,
        maxWidth: 360,
      };
    } else {
      tooltipStyle = {
        position: 'fixed',
        top: rect.bottom + 16,
        left: Math.max(16, rect.left),
        maxWidth: 400,
      };
    }
  } else {
    // Fallback center
    tooltipStyle = {
      position: 'fixed',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      maxWidth: 420,
    };
  }

  return createPortal(
    <div className="fixed inset-0 z-[9999]" onClick={dismiss}>
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/40 transition-opacity" />

      {/* Highlight cutout */}
      {rect && (
        <div
          className="absolute rounded-lg ring-4 ring-primary/80 bg-transparent pointer-events-none transition-all duration-300"
          style={{
            top: rect.top - 4,
            left: rect.left - 4,
            width: rect.width + 8,
            height: rect.height + 8,
          }}
        />
      )}

      {/* Tooltip card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          style={tooltipStyle}
          className="bg-card border border-border rounded-xl shadow-2xl p-5 z-[10000]"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3 mb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary shrink-0" />
              <h3 className="text-sm font-bold text-card-foreground">{step.title}</h3>
            </div>
            <button onClick={dismiss} className="text-muted-foreground hover:text-foreground transition-colors">
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="text-xs text-muted-foreground whitespace-pre-line leading-relaxed mb-4">
            {step.description}
          </p>

          <div className="flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground font-medium">
              {currentStep + 1} / {TOUR_STEPS.length}
            </span>
            <div className="flex gap-2">
              {currentStep > 0 && (
                <Button size="sm" variant="ghost" onClick={prev} className="h-7 px-2 text-xs">
                  <ChevronLeft className="h-3 w-3 mr-1" /> Anterior
                </Button>
              )}
              <Button size="sm" onClick={next} className="h-7 px-3 text-xs">
                {isLast ? 'Finalizar' : 'Siguiente'} {!isLast && <ChevronRight className="h-3 w-3 ml-1" />}
              </Button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>,
    document.body
  );
}
