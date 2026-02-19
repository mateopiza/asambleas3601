import React, { createContext, useContext, useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import type { GestionPregunta } from '@/types/database';

const DEMO_EMAILS = ['admin@demo.asamblea360.com', 'auditor@demo.asamblea360.com'];

interface DemoOverrides {
  preguntas: Record<string, Partial<GestionPregunta>>;
  deletedPreguntas: Set<string>;
  addedPreguntas: GestionPregunta[];
}

interface DemoModeContextType {
  isDemoMode: boolean;
  overrides: DemoOverrides;
  updateLocalPregunta: (id: string, changes: Partial<GestionPregunta>) => void;
  deleteLocalPregunta: (id: string) => void;
  addLocalPregunta: (pregunta: GestionPregunta) => void;
  swapLocalPreguntas: (list: GestionPregunta[], idxA: number, idxB: number) => GestionPregunta[];
  applyOverrides: (preguntas: GestionPregunta[]) => GestionPregunta[];
  resetPreguntasOverrides: () => void;
}

const DemoModeContext = createContext<DemoModeContextType>({
  isDemoMode: false,
  overrides: { preguntas: {}, deletedPreguntas: new Set(), addedPreguntas: [] },
  updateLocalPregunta: () => {},
  deleteLocalPregunta: () => {},
  addLocalPregunta: () => {},
  swapLocalPreguntas: (list) => list,
  applyOverrides: (p) => p,
  resetPreguntasOverrides: () => {},
});

export const useDemoMode = () => useContext(DemoModeContext);

export const DemoModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authUser } = useAuth();
  const isDemoMode = DEMO_EMAILS.includes(authUser?.user.email ?? '');

  const [overrides, setOverrides] = useState<DemoOverrides>({
    preguntas: {},
    deletedPreguntas: new Set(),
    addedPreguntas: [],
  });

  const updateLocalPregunta = useCallback((id: string, changes: Partial<GestionPregunta>) => {
    setOverrides(prev => ({
      ...prev,
      preguntas: { ...prev.preguntas, [id]: { ...(prev.preguntas[id] ?? {}), ...changes } },
    }));
  }, []);

  const deleteLocalPregunta = useCallback((id: string) => {
    setOverrides(prev => {
      const newSet = new Set(prev.deletedPreguntas);
      newSet.add(id);
      return { ...prev, deletedPreguntas: newSet };
    });
  }, []);

  const addLocalPregunta = useCallback((pregunta: GestionPregunta) => {
    setOverrides(prev => ({
      ...prev,
      addedPreguntas: [...prev.addedPreguntas, pregunta],
    }));
  }, []);

  const swapLocalPreguntas = useCallback((list: GestionPregunta[], idxA: number, idxB: number): GestionPregunta[] => {
    const newList = [...list];
    const ordenA = newList[idxA].orden;
    const ordenB = newList[idxB].orden;
    newList[idxA] = { ...newList[idxA], orden: ordenB };
    newList[idxB] = { ...newList[idxB], orden: ordenA };
    // Also persist to overrides
    setOverrides(prev => ({
      ...prev,
      preguntas: {
        ...prev.preguntas,
        [newList[idxA].id]: { ...(prev.preguntas[newList[idxA].id] ?? {}), orden: ordenB },
        [newList[idxB].id]: { ...(prev.preguntas[newList[idxB].id] ?? {}), orden: ordenA },
      },
    }));
    const [swapped] = newList.splice(idxB, 1);
    newList.splice(idxA, 0, swapped);
    newList.sort((a, b) => a.orden - b.orden);
    return newList;
  }, []);

  const applyOverrides = useCallback((preguntas: GestionPregunta[]): GestionPregunta[] => {
    const merged = preguntas
      .filter(p => !overrides.deletedPreguntas.has(p.id))
      .map(p => overrides.preguntas[p.id] ? { ...p, ...overrides.preguntas[p.id] } : p);
    const allAdded = overrides.addedPreguntas.filter(p => !overrides.deletedPreguntas.has(p.id));
    return [...merged, ...allAdded].sort((a, b) => a.orden - b.orden);
  }, [overrides]);

  const resetPreguntasOverrides = useCallback(() => {
    setOverrides({ preguntas: {}, deletedPreguntas: new Set(), addedPreguntas: [] });
  }, []);

  return (
    <DemoModeContext.Provider value={{
      isDemoMode,
      overrides,
      updateLocalPregunta,
      deleteLocalPregunta,
      addLocalPregunta,
      swapLocalPreguntas,
      applyOverrides,
      resetPreguntasOverrides,
    }}>
      {children}
    </DemoModeContext.Provider>
  );
};
