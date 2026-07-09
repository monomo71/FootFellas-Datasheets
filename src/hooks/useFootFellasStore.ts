import { useEffect, useState } from 'react';
import { loadFootFellasState, readFootFellasState } from '../services/footfellasStore';
import type { FootFellasState } from '../types/footfellas';

export function useFootFellasStore() {
  const [state, setState] = useState<FootFellasState>(() => readFootFellasState());

  useEffect(() => {
    let cancelled = false;
    const refresh = () => {
      void loadFootFellasState().then((nextState) => {
        if (!cancelled) {
          setState(nextState);
        }
      });
    };

    refresh();

    window.addEventListener('footfellas-store', refresh);
    window.addEventListener('storage', refresh);

    return () => {
      cancelled = true;
      window.removeEventListener('footfellas-store', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return state;
}
