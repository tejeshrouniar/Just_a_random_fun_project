/* ------------------------------------------------------------------ */
/*  Reduced motion hook                                               */
/*  Respects OS prefers-reduced-motion and a user-controlled override */
/* ------------------------------------------------------------------ */
import { useState, useEffect, useCallback } from 'react';

export type MotionSetting = 'auto' | 'reduce' | 'allow';

export function useReducedMotion() {
  const [stored, setStored] = useState<MotionSetting>('auto');
  const [mounted, setMounted] = useState(false);

  // Load persisted preference on mount.
  useEffect(() => {
    try {
      const raw = localStorage.getItem('spacecore:motion');
      if (raw === 'reduce' || raw === 'allow' || raw === 'auto') {
        setStored(raw);
      }
    } catch {
      // localStorage unavailable — keep 'auto'.
    }
    setMounted(true);
  }, []);

  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const [osReduced, setOsReduced] = useState(media.matches);

  useEffect(() => {
    const handler = (e: MediaQueryListEvent) => setOsReduced(e.matches);
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, [media]);

  // Effective reduced motion: manual override wins, otherwise OS setting.
  const reduced =
    stored === 'reduce'
      ? true
      : stored === 'allow'
        ? false
        : osReduced;

  const setMotion = useCallback((next: MotionSetting) => {
    setStored(next);
    try {
      localStorage.setItem('spacecore:motion', next);
    } catch {
      // ignore
    }
  }, []);

  return { reduced, motion: stored, setMotion, mounted };
}
