import { useCallback, useEffect, useRef, useState } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.(QUERY).matches;
}

export function useBeats(times: readonly number[]): [number, () => void] {
  const [beat, setBeat] = useState(() =>
    prefersReducedMotion() ? times.length : 0,
  );
  const timers = useRef<number[]>([]);
  const key = times.join(',');
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const list = key ? key.split(',').map(Number) : [];
    timers.current = list.map((t, i) =>
      window.setTimeout(() => setBeat((b) => Math.max(b, i + 1)), t),
    );
    return () => timers.current.forEach((t) => window.clearTimeout(t));
  }, [key]);
  const skip = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    setBeat(key ? key.split(',').length : 0);
  }, [key]);
  return [beat, skip];
}

export function useTween(ms: number): number {
  const [t, setT] = useState(() => (prefersReducedMotion() ? 1 : 0));
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      setT(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ms]);
  return t;
}

export function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
