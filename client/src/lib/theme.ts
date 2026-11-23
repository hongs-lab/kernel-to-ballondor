import { useSyncExternalStore } from 'react';

export type ThemeMode = 'system' | 'light' | 'dark';
const KEY = 'uou-ballon:theme';

function readMode(): ThemeMode {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

let mode: ThemeMode = readMode();
const listeners = new Set<() => void>();

export function applyTheme(next: ThemeMode = mode): void {
  const root = document.documentElement;
  if (next === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', next);
}

export function setTheme(next: ThemeMode): void {
  mode = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {}
  applyTheme(next);
  for (const fn of listeners) fn();
}

export function useTheme(): ThemeMode {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => mode,
  );
}
