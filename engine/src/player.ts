import {
  GK_EQUIV,
  STYLES,
  WEIGHTS,
  keysFor,
  type StyleDef,
} from './data/positions.ts';
import { majorOf, type MajorDef } from './data/majors.ts';
import { AGING_CAP } from './data/shop.ts';
import { Rng, hashSeed } from './rng.ts';
import type {
  AttrKey,
  Attrs,
  CareerState,
  Candidate,
  Curve,
  Hidden,
  Position,
  Role,
} from './types.ts';
import { clamp } from './util.ts';

export const STAT_RANGE: StatRange = [24, 74];

export type StatRange = readonly [number, number];

export interface StarterOpts {
  style?: string;
  strengths?: readonly AttrKey[];
  weaknesses?: readonly AttrKey[];
  ovr?: number;
  range?: StatRange;
}

export const START_OVR = 50;
export const START_TOTAL = 282;
export const START_AGE = 13;
export const START_YEAR = 2020;
export const MAX_ATTR = 99;

// 중1(13세) 시작 OVR = 명단 OVR − YOUTH_GAP. 능력치 모양은 그대로 두고 20 쪽으로 눌러 만든다.
// 중·고 6시즌 성장(YOUTH_GROWTH)과 함께 맞춘다. 바꾸면 ENGINE_VERSION 을 올리고 pnpm balance 로 확인한다.
export const YOUTH_GAP = 15;

export function youthAttrs(attrs: Attrs, position: Position): Attrs {
  const o = ovrExact(attrs, position);
  const f = (o - YOUTH_GAP - 20) / (o - 20);
  const out = { ...attrs };
  for (const k of keysFor(position)) out[k] = 20 + (attrs[k] - 20) * f;
  return out;
}

export function emptyAttrs(): Attrs {
  return {
    pace: 0,
    shooting: 0,
    passing: 0,
    dribbling: 0,
    defending: 0,
    physical: 0,
    diving: 0,
    handling: 0,
    kicking: 0,
    reflexes: 0,
    positioning: 0,
  };
}

export function ovrExact(attrs: Attrs, position: Position): number {
  const w = WEIGHTS[position];
  let total = 0;
  for (const key of keysFor(position)) total += (w[key] ?? 0) * attrs[key];
  return total;
}

export function ovrOf(attrs: Attrs, position: Position): number {
  return Math.round(ovrExact(attrs, position));
}

export function ovr(s: CareerState): number {
  return ovrOf(s.attrs, s.position);
}

export function mapAttr(position: Position, key: AttrKey): AttrKey {
  if (position !== 'GK') return key;
  if (keysFor('GK').includes(key)) return key;
  return GK_EQUIV[key] ?? 'reflexes';
}

export function rollCandidates(
  seed: number,
  position: Position,
  reroll: number,
): Candidate[] {
  const rng = new Rng(hashSeed(`cand:${seed}:${position}:${reroll}`));
  const styles = rng.shuffle(STYLES[position]).slice(0, 3);
  return styles.map((style) => buildCandidate(rng, position, style));
}

const STRENGTH_BOOST = 0.8;

export function rollStarter(
  seed: number,
  position: Position,
  opts: StarterOpts = {},
): Candidate {
  const rng = new Rng(hashSeed(`starter:${seed}:${position}`));
  const pool = STYLES[position];
  const style = pool.find((x) => x.id === opts.style) ?? rng.pick(pool);
  return buildCandidate(
    rng,
    position,
    style,
    opts.strengths,
    opts.weaknesses,
    opts.ovr,
    opts.range,
  );
}

const TIER_GAP = 3;

function orderTiers(
  start: number[],
  w: number[],
  tier: number[],
  ovr: number,
  total: number,
  [lo, hi]: StatRange,
): number[] {
  const n = start.length;
  const x = start.slice();
  let sw = 0;
  let sww = 0;
  for (let i = 0; i < n; i += 1) {
    sw += w[i];
    sww += w[i] * w[i];
  }
  const det = n * sww - sw * sw;
  const pairs: [number, number][] = [];
  for (let i = 0; i < n; i += 1)
    for (let j = 0; j < n; j += 1) if (tier[i] > tier[j]) pairs.push([i, j]);
  const worst = () => {
    let bad = 0;
    for (let i = 0; i < n; i += 1) bad = Math.max(bad, lo - x[i], x[i] - hi);
    for (const [i, j] of pairs) bad = Math.max(bad, TIER_GAP - (x[i] - x[j]));
    return bad;
  };
  for (let it = 0; it < 3000; it += 1) {
    let r1 = -total;
    let r2 = -ovr;
    for (let i = 0; i < n; i += 1) {
      r1 += x[i];
      r2 += w[i] * x[i];
    }
    const a = (sww * r1 - sw * r2) / det;
    const b = (n * r2 - sw * r1) / det;
    for (let i = 0; i < n; i += 1) x[i] -= a + b * w[i];
    if (worst() < 1e-6) return x;
    for (let i = 0; i < n; i += 1) x[i] = clamp(x[i], lo, hi);
    for (const [i, j] of pairs) {
      const d = TIER_GAP - (x[i] - x[j]);
      if (d > 0) {
        x[i] += d / 2;
        x[j] -= d / 2;
      }
    }
  }
  return start;
}

function shiftWithinTier(
  attrs: Attrs,
  keys: AttrKey[],
  w: Partial<Record<AttrKey, number>>,
  tier: number[],
  up: boolean,
  [min, max]: StatRange,
): boolean {
  for (const t of [0, 1, -1]) {
    const group = keys
      .filter((_, i) => tier[i] === t)
      .sort(
        (a, b) =>
          (w[b] ?? 0) - (w[a] ?? 0) || keys.indexOf(a) - keys.indexOf(b),
      );
    const heavy = group.filter((k) => (up ? attrs[k] < max : attrs[k] > min));
    const light = group
      .slice()
      .reverse()
      .filter((k) => (up ? attrs[k] > min : attrs[k] < max));
    const hi = heavy[0];
    const lo = light[0];
    if (!hi || !lo || hi === lo || (w[hi] ?? 0) === (w[lo] ?? 0)) continue;
    if (up) {
      attrs[lo] -= 1;
      attrs[hi] += 1;
    } else {
      attrs[hi] -= 1;
      attrs[lo] += 1;
    }
    return true;
  }
  return false;
}

function buildCandidate(
  rng: Rng,
  position: Position,
  style: StyleDef,
  strengths: readonly AttrKey[] = [],
  weaknesses: readonly AttrKey[] = [],
  ovr = START_OVR,
  range: StatRange = STAT_RANGE,
): Candidate {
  const [lo, hi] = range;
  const keys = keysFor(position);
  const w = WEIGHTS[position];
  const n = keys.length;
  const wMean = keys.reduce((a, k) => a + (w[k] ?? 0), 0) / n;
  const zw = keys.map((k) => (w[k] ?? 0) - wMean);
  const e = keys.map(
    (k) =>
      (weaknesses.includes(k)
        ? Math.min(0, style.emphasis[k] ?? 0) - STRENGTH_BOOST
        : (style.emphasis[k] ?? 0)) +
      (strengths.includes(k) ? STRENGTH_BOOST : 0) +
      rng.float(-0.12, 0.12),
  );
  const eMean = e.reduce((a, b) => a + b, 0) / n;
  const zs = e.map((x) => x - eMean);
  const STYLE = 22;
  let wzw = 0;
  let wzs = 0;
  keys.forEach((k, i) => {
    wzw += (w[k] ?? 0) * zw[i];
    wzs += (w[k] ?? 0) * zs[i];
  });
  const tier = keys.map((k) =>
    strengths.includes(k) ? 1 : weaknesses.includes(k) ? -1 : 0,
  );
  const profiled = tier.some((x) => x !== 0);
  const byWeight = keys
    .slice()
    .sort(
      (a, b) => (w[b] ?? 0) - (w[a] ?? 0) || keys.indexOf(a) - keys.indexOf(b),
    );

  const solve = (total: number): Attrs => {
    const base = total / n;
    const scale = wzw > 0 ? (ovr - base - STYLE * wzs) / wzw : 0;
    let exact = keys.map((_, i) =>
      clamp(base + scale * zw[i] + STYLE * zs[i], lo, hi),
    );
    if (profiled) {
      exact = orderTiers(
        exact,
        keys.map((k) => w[k] ?? 0),
        tier,
        ovr,
        total,
        range,
      );
    }
    const values = exact.map((v) => Math.floor(v));
    let missing = total - values.reduce((a, b) => a + b, 0);
    const order = exact
      .map((v, i) => ({ i, frac: v - Math.floor(v) }))
      .sort((a, b) => b.frac - a.frac || a.i - b.i);
    for (let t = 0; missing > 0 && t < 400; t += 1) {
      const idx = order[t % order.length].i;
      if (values[idx] < hi) {
        values[idx] += 1;
        missing -= 1;
      }
    }
    for (let t = 0; missing < 0 && t < 400; t += 1) {
      const idx = order[order.length - 1 - (t % order.length)].i;
      if (values[idx] > lo) {
        values[idx] -= 1;
        missing += 1;
      }
    }
    const attrs = emptyAttrs();
    keys.forEach((k, i) => (attrs[k] = values[i]));
    for (let step = 0; step < 60; step += 1) {
      const cur = ovrOf(attrs, position);
      if (cur === ovr) break;
      if (profiled) {
        if (!shiftWithinTier(attrs, keys, w, tier, cur < ovr, range)) break;
        continue;
      }
      const from =
        cur < ovr
          ? byWeight
              .slice()
              .reverse()
              .find((k) => attrs[k] > lo)
          : byWeight.find((k) => attrs[k] > lo);
      const to =
        cur < ovr
          ? byWeight.find((k) => attrs[k] < hi)
          : byWeight
              .slice()
              .reverse()
              .find((k) => attrs[k] < hi);
      if (!from || !to || from === to) break;
      attrs[from] -= 1;
      attrs[to] += 1;
    }
    return attrs;
  };

  const start = START_TOTAL + (ovr - START_OVR) * n;
  let attrs = solve(start);
  for (
    let total = start + 1;
    ovrOf(attrs, position) < ovr && total <= hi * n;
    total += 1
  )
    attrs = solve(total);
  return {
    styleId: style.id,
    attrs,
    ovr: ovrOf(attrs, position),
    total: keys.reduce((a, k) => a + attrs[k], 0),
  };
}

export function rollHidden(rng: Rng): Hidden {
  const r = rng.next();
  let potential: number;
  if (r < 0.005) potential = 99;
  else if (r < 0.045) potential = rng.int(93, 98);
  else if (r < 0.16) potential = rng.int(86, 92);
  else if (r < 0.39) potential = rng.int(78, 85);
  else if (r < 0.69) potential = rng.int(70, 77);
  else potential = rng.int(61, 69);
  const c = rng.next();
  const curve: Curve = c < 0.22 ? 'early' : c < 0.85 ? 'normal' : 'late';
  const declineAge =
    curve === 'early'
      ? rng.int(28, 30)
      : curve === 'normal'
        ? rng.int(30, 32)
        : rng.int(32, 34);
  return {
    potential,
    curve,
    speed: rng.float(0.82, 1.22),
    durability: rng.float(0.55, 1),
    declineAge,
  };
}

function baseGrowth(age: number): number {
  const table: Record<number, number> = {
    19: 8,
    20: 7.8,
    21: 7.2,
    22: 6.5,
    23: 5.6,
    24: 4.4,
    25: 3.3,
    26: 2.3,
    27: 1.5,
    28: 0.8,
    29: 0.3,
  };
  return table[age] ?? 0;
}

// 중·고 나이별 기본 성장 (숨은 성장 곡선·속도는 19세부터). 바꾸면 ENGINE_VERSION 을 올리고 pnpm balance 로 확인한다.
const YOUTH_GROWTH: Record<number, number> = {
  13: 2.4,
  14: 2.6,
  15: 2.6,
  16: 2.5,
  17: 2.4,
  18: 2.3,
};

function curveFactor(curve: Curve, age: number): number {
  if (curve === 'early') return age <= 22 ? 1.25 : age <= 25 ? 0.9 : 0.55;
  if (curve === 'late') {
    if (age <= 22) return 0.72;
    if (age <= 25) return 1;
    if (age <= 30) return 1.9;
    return 1;
  }
  return 1;
}

export interface GrowthInput {
  share: number;
  avgRating: number;
  teamStrength: number;
  ceiling: number;
  adaptPenalty: number;
  boost?: number;
  train?: Partial<Record<AttrKey, number>>;
  youth?: boolean;
}

export function develop(s: CareerState, rng: Rng, g: GrowthInput): number {
  const before = ovrExact(s.attrs, s.position);
  const keys = keysFor(s.position);
  const w = WEIGHTS[s.position];
  const major: Partial<MajorDef> = g.youth ? {} : majorOf(s.major);
  const h = s.hidden;

  let growth = g.youth
    ? (YOUTH_GROWTH[s.age] ?? 0)
    : baseGrowth(s.age) * curveFactor(h.curve, s.age) * h.speed;
  const gap = h.potential - before;
  growth *= clamp(gap / 4.5, 0, 1.25);
  growth *= g.youth
    ? 0.6 + 0.4 * clamp(g.share, 0, 1)
    : 0.32 + 0.68 * clamp(g.share, 0, 1);
  growth *= 1 + clamp((g.avgRating - 6.6) * 0.35, -0.2, 0.3);
  growth *= 1 + clamp((g.teamStrength - before) * 0.01, -0.08, 0.1);
  growth *=
    1 + s.mods.growth + s.next.growth + (major.growth ?? 0) + (g.boost ?? 0);
  growth *= 1 - g.adaptPenalty;
  if (s.weakFootPlan > 0) growth *= 0.92;
  if (before > g.ceiling) growth *= 0.55;
  growth = Math.max(0, growth + rng.normal(0, 0.45));

  if (
    h.curve === 'late' &&
    s.age >= 26 &&
    s.age <= 29 &&
    g.share > 0.55 &&
    gap > 6 &&
    rng.chance(0.35)
  ) {
    growth += rng.float(2, 4.5);
  }

  let decline = 0;
  if (s.age >= h.declineAge) {
    const over = s.age - h.declineAge;
    decline = 0.6 + over * 0.75 + rng.float(0, 0.8);
    if (h.curve === 'late') decline *= 1.25;
    if (rng.chance(0.12)) decline += rng.float(1, 2.5);
    decline *= 1 + s.majorInjuries * 0.12;
    const shield = clamp(
      s.mods.aging + s.next.aging + (major.aging ?? 0),
      0,
      AGING_CAP,
    );
    decline *= 1 - shield;
  }

  const m: Record<string, number> = {};
  for (const k of keys) {
    const focus = s.focus.includes(k) ? 0.45 : 0;
    const extra = (major.attrGrowth?.[k] ?? 0) + (g.train?.[k] ?? 0);
    m[k] = ((w[k] ?? 0) + focus + 0.06) * (1 + extra);
  }
  const noise: Record<string, number> = {};
  for (const k of keys) noise[k] = rng.float(0.75, 1.25);
  let remaining = growth;
  let open = keys.filter((k) => s.attrs[k] < MAX_ATTR);
  for (
    let pass = 0;
    pass < 3 && remaining > 0.01 && open.length > 0;
    pass += 1
  ) {
    let wOpen = 0;
    for (const k of open) wOpen += (w[k] ?? 0) * m[k];
    if (wOpen <= 0) break;
    const c = remaining / wOpen;
    let spent = 0;
    for (const k of open) {
      const inc = Math.min(12, c * m[k] * noise[k], MAX_ATTR - s.attrs[k]);
      s.attrs[k] += inc;
      spent += (w[k] ?? 0) * inc;
    }
    remaining -= spent;
    open = open.filter((k) => s.attrs[k] < MAX_ATTR);
  }
  if (decline > 0) {
    for (const k of keys) {
      const physical =
        k === 'pace' || k === 'physical' || k === 'diving' || k === 'reflexes';
      const mental = k === 'passing' || k === 'positioning';
      const f = physical ? 1.45 : mental ? 0.55 : 0.85;
      s.attrs[k] = Math.max(20, s.attrs[k] - decline * f * rng.float(0.8, 1.2));
    }
  }
  return ovrExact(s.attrs, s.position) - before;
}

export function bump(s: CareerState, key: AttrKey, amount: number): AttrKey {
  const k = mapAttr(s.position, key);
  s.attrs[k] = clamp(s.attrs[k] + amount, 20, MAX_ATTR);
  return k;
}

export function topAttr(s: CareerState): AttrKey {
  const keys = keysFor(s.position);
  const w = WEIGHTS[s.position];
  return keys
    .slice()
    .sort(
      (a, b) => (w[b] ?? 0) - (w[a] ?? 0) || keys.indexOf(a) - keys.indexOf(b),
    )[0];
}

export function weakestAttr(s: CareerState): AttrKey {
  const keys = keysFor(s.position);
  return keys
    .slice()
    .sort(
      (a, b) => s.attrs[a] - s.attrs[b] || keys.indexOf(a) - keys.indexOf(b),
    )[0];
}

export function bestAttr(s: CareerState): AttrKey {
  const keys = keysFor(s.position);
  return keys
    .slice()
    .sort(
      (a, b) => s.attrs[b] - s.attrs[a] || keys.indexOf(a) - keys.indexOf(b),
    )[0];
}

export const ROLE_LABEL: Record<Role, string> = {
  key: '핵심 선수',
  starter: '1군 주전',
  rotation: '1군 준주전',
  backup: '1군 후보',
};

export const UNI_ROLE_LABEL: Record<Role, string> = {
  key: '에이스',
  starter: '주전',
  rotation: '로테이션',
  backup: '벤치 멤버',
};

const ROLE_ORDER: Role[] = ['backup', 'rotation', 'starter', 'key'];

export function shiftRole(role: Role, steps: number): Role {
  const i = clamp(ROLE_ORDER.indexOf(role) + steps, 0, 3);
  return ROLE_ORDER[i];
}

export function roleRank(role: Role): number {
  return ROLE_ORDER.indexOf(role);
}

export function roleFromGap(gap: number): Role {
  if (gap >= 5) return 'key';
  if (gap >= -1) return 'starter';
  if (gap >= -6) return 'rotation';
  return 'backup';
}
