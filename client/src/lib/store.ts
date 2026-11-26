import { useSyncExternalStore } from 'react';
import {
  ENGINE_VERSION,
  ROSTER_BY_ID,
  createCareer,
  rosterPositions,
  reduce,
  type Action,
  type CareerState,
  type CreationInput,
  type Position,
} from '@uou-ballon/engine';

const SAVE_KEY = 'uou-ballon:career';
const SETUP_KEY = 'uou-ballon:setup-last';

interface SaveFile {
  format: 'uou-ballon';
  version: 1;
  savedAt: string;
  career: CareerState;
}

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export interface StaleSave {
  name: string;
  v: number;
  removed?: boolean;
}
let stale: StaleSave | null = null;

function onRoster(c: CareerState): boolean {
  const p = c.input ? ROSTER_BY_ID[c.input.player] : undefined;
  if (!p) return false;
  return !c.input.position || rosterPositions(p).includes(c.input.position);
}

function loadCareer(): CareerState | null {
  const file = read<SaveFile>(SAVE_KEY);
  if (!file || file.format !== 'uou-ballon' || !file.career) return null;
  if (file.career.v !== ENGINE_VERSION) {
    stale = { name: String(file.career.name ?? ''), v: file.career.v };
    return null;
  }
  if (!onRoster(file.career)) {
    stale = {
      name: String(file.career.name ?? ''),
      v: file.career.v,
      removed: true,
    };
    return null;
  }
  return file.career;
}

let career: CareerState | null = loadCareer();
let saveError = false;
const listeners = new Set<() => void>();

function emit() {
  for (const fn of listeners) fn();
}

function persist() {
  const ok = write(
    SAVE_KEY,
    career
      ? {
          format: 'uou-ballon',
          version: 1,
          savedAt: new Date().toISOString(),
          career,
        }
      : null,
  );
  saveError = !ok;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useCareer(): CareerState | null {
  return useSyncExternalStore(subscribe, () => career);
}

export function currentCareer(): CareerState | null {
  return career;
}

export function hasSaveError(): boolean {
  return saveError;
}

export function useStaleSave(): StaleSave | null {
  return useSyncExternalStore(subscribe, () => stale);
}

export function dismissStaleSave(): void {
  stale = null;
  if (!career) write(SAVE_KEY, null);
  emit();
}

export function startCareer(input: CreationInput): void {
  career = createCareer(input);
  stale = null;
  write(SETUP_KEY, {
    team: career.circle,
    player: input.player,
    position: career.position,
    school: input.school,
  });
  persist();
  emit();
}

export interface LastSetup {
  team?: string;
  player?: string;
  position?: Position;
  school?: string;
}

export function lastSetup(): LastSetup | null {
  return read<LastSetup>(SETUP_KEY);
}

export function act(action: Action): string | null {
  if (!career) return '진행 중인 커리어가 없어요.';
  try {
    career = reduce(career, action);
  } catch (e) {
    return e instanceof Error ? e.message : '할 수 없는 행동이에요.';
  }
  persist();
  emit();
  return null;
}

export function resetCareer(): void {
  career = null;
  persist();
  emit();
}
