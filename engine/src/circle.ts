import { circleOf } from './data/circles.ts';
import { UNI_BY_ID, UOU_ID } from './data/university.ts';
import { sigmoid } from './dmath.ts';
import { START_OVR, ovr, roleFromGap, shiftRole } from './player.ts';
import type { CareerState, PathOption, Role, SeasonRecord } from './types.ts';
import { clamp } from './util.ts';

export const VARSITY_NAME = '울산대 축구부';

export function circleStrength(s: CareerState, id = s.circle): number {
  return circleOf(id).s + (s.world.form[id] ?? 0);
}

export function freshmanCircleRole(id: string): Role {
  const c = circleOf(id);
  return roleFromGap(START_OVR - c.s - (c.level === 'central' ? 3 : 0));
}

export function circleRole(s: CareerState): Role {
  const gap = ovr(s) - circleStrength(s);
  const crowd =
    s.uniYear === 1 && circleOf(s.circle).level === 'central' ? 3 : 0;
  return shiftRole(roleFromGap(gap - crowd), s.next.role);
}

function varsityStrength(s: CareerState): number {
  return UNI_BY_ID[UOU_ID].s + (s.world.form[UOU_ID] ?? 0);
}

function lastClubSeason(s: CareerState): SeasonRecord | null {
  const last = s.history[s.history.length - 1];
  return last && last.stage === 'club' && last.apps > 0 ? last : null;
}

export function tryoutChance(s: CareerState): number {
  const last = lastClubSeason(s);
  const form = last ? clamp((last.avgRating - 6.9) * 1.5, -1.5, 2) : 0;
  const p = sigmoid((ovr(s) - varsityStrength(s) + 1 + form) / 2.2);
  return Math.round(clamp(p, 0.05, 0.92) * 100) / 100;
}

export function scoutReady(s: CareerState): boolean {
  const last = lastClubSeason(s);
  const gap = ovr(s) - varsityStrength(s);
  return gap >= 3 || (!!last && last.avgRating >= 7.6 && gap >= 0);
}

export function tryoutOption(): PathOption {
  return {
    id: 'tryout',
    kind: 'tryout',
    title: `${VARSITY_NAME} 입단 테스트`,
    subtitle: '붙으면 다음 시즌부터 U리그 · 떨어지면 동아리에 남아요',
  };
}

export function scoutOption(): PathOption {
  return {
    id: 'scout',
    kind: 'scout',
    title: `${VARSITY_NAME} 입단`,
    subtitle: '감독이 직접 불렀어요 · 테스트 없이 합류',
  };
}

export function grantScout(s: CareerState): boolean {
  const d = s.decision;
  if (!d || s.stage !== 'club' || s.uniYear >= 4) return false;
  if (d.options.some((o) => o.kind === 'scout')) return false;
  const at = d.options.findIndex((o) => o.kind === 'tryout');
  if (at >= 0) d.options.splice(at, 1, scoutOption());
  else {
    const stay = d.options.findIndex((o) => o.kind === 'stay');
    d.options.splice(stay + 1, 0, scoutOption());
  }
  return true;
}
