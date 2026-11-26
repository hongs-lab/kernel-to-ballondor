import { circleOf } from './data/circles.ts';
import { majorOf } from './data/majors.ts';
import {
  HIGH_SCHOOLS,
  SCHOOL_BY_ID,
  SCHOOL_KIND_LABEL,
  schoolOf,
  type SchoolDef,
} from './data/schools.ts';
import { sigmoid } from './dmath.ts';
import { ovr, roleFromGap, shiftRole } from './player.ts';
import type { Rng } from './rng.ts';
import type { CareerState, PathOption, Role } from './types.ts';
import { clamp } from './util.ts';

export const NORMAL_SCHOOL = 'hs-normal';

// 진학 문턱: 진학 점수가 (고교 전력 − SCHOOL_BAR) 이상이면 스카우트 제안이 와요. 산하 유스는 2 낮다.
export const SCHOOL_BAR = 9;

export function isYouth(s: CareerState): boolean {
  return s.stage === 'middle' || s.stage === 'high';
}

export function schoolStrength(s: CareerState, id = s.school): number {
  return schoolOf(id).s + (s.world.form[id] ?? 0);
}

export function youthRole(s: CareerState): Role {
  return shiftRole(roleFromGap(ovr(s) - schoolStrength(s)), s.next.role);
}

export function schoolScore(s: CareerState): number {
  const last = s.history[s.history.length - 1];
  let m = ovr(s);
  if (last && last.apps > 0) m += clamp((last.avgRating - 6.6) * 4, -3, 4);
  m += clamp((s.reputation - 5) / 4, -1, 3);
  const titles = s.history
    .filter((h) => h.stage === 'middle')
    .reduce((n, h) => n + h.trophies.length, 0);
  return m + Math.min(3, titles);
}

function bar(x: SchoolDef, linked: boolean): number {
  return x.s - SCHOOL_BAR - (linked ? 2 : 0);
}

function linkedHigh(s: CareerState): SchoolDef | null {
  const next = schoolOf(s.school).next;
  return next ? (SCHOOL_BY_ID[next] ?? null) : null;
}

export function schoolTestChance(s: CareerState, id: string): number {
  const x = SCHOOL_BY_ID[id];
  if (!x) return 0;
  const p = sigmoid((schoolScore(s) - bar(x, linkedHigh(s)?.id === id)) / 1.5);
  return Math.round(clamp(p, 0.05, 0.9) * 100) / 100;
}

function option(x: SchoolDef, test: boolean, note: string): PathOption {
  return {
    id: `${test ? 'test' : 'school'}:${x.id}`,
    kind: 'school',
    title: test ? `${x.name} 입단 테스트` : `${x.name} 진학`,
    subtitle: `${SCHOOL_KIND_LABEL[x.kind]} · ${x.style.name} · ${note}`,
    school: x.id,
    ...(test ? { test: true } : {}),
  };
}

export function highSchoolOptions(s: CareerState, rng: Rng): PathOption[] {
  const score = schoolScore(s);
  const linked = linkedHigh(s);
  const out: PathOption[] = [];
  let test: SchoolDef | null = null;
  if (linked) {
    if (score >= bar(linked, true))
      out.push(option(linked, false, '산하 유스 우선 선발'));
    else if (score >= bar(linked, true) - 4) test = linked;
  }
  const pool = HIGH_SCHOOLS.filter(
    (x) => x.kind !== 'normal' && x.id !== linked?.id,
  );
  const open = pool.filter((x) => score >= bar(x, false));
  const picks: SchoolDef[] = [];
  while (picks.length < 3 && picks.length < open.length) {
    const rest = open.filter((x) => !picks.includes(x));
    picks.push(
      rng.weighted(
        rest,
        (x) => 1 / (1 + Math.abs(x.s - (score + SCHOOL_BAR - 1))),
      ),
    );
  }
  for (const x of picks.sort((a, b) => b.s - a.s))
    out.push(option(x, false, '스카우트 제안'));
  if (!test) {
    const reach = pool.filter(
      (x) => score < bar(x, false) && score >= bar(x, false) - 4,
    );
    if (reach.length > 0) test = rng.pick(reach);
  }
  if (test) out.push(option(test, true, '붙으면 진학, 떨어지면 다른 길'));
  out.push(option(SCHOOL_BY_ID[NORMAL_SCHOOL], false, '언제든 갈 수 있어요'));
  return out;
}

export function enrollOption(s: CareerState): PathOption {
  const circle = circleOf(s.circle).name;
  return {
    id: 'enroll',
    kind: 'enroll',
    title: `울산대 입학 · ${circle} 가입`,
    subtitle: `${majorOf(s.major).name} 1학년 · 축구 동아리 ${circle}`,
  };
}
