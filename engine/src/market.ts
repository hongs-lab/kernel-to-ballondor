import {
  CLUB_BY_ID,
  HOMETOWN_CLUB,
  LEAGUES,
  SANGMU_ID,
  rivalsOf,
  type LeagueDef,
} from './data/leagues.ts';
import { majorOf } from './data/majors.ts';
import { NATION_BY_ID } from './data/nations.ts';
import { dpow2 } from './dmath.ts';
import { ROLE_LABEL, ovr, roleFromGap, shiftRole } from './player.ts';
import { hashSeed, type Rng } from './rng.ts';
import type {
  CareerState,
  Offer,
  OfferKind,
  Role,
  SeasonRecord,
} from './types.ts';
import { clamp, roundMoney } from './util.ts';
import { clubName, clubStrength, leagueOfClub } from './world.ts';

export function marketValue(
  ovrValue: number,
  age: number,
  prestige: number,
): number {
  const base = 1e8 * dpow2((ovrValue - 55) / 3.6);
  const ageF =
    age <= 21
      ? 1.6
      : age <= 24
        ? 1.35
        : age <= 27
          ? 1
          : age <= 29
            ? 0.75
            : age <= 31
              ? 0.5
              : age <= 33
                ? 0.3
                : 0.15;
  return roundMoney(base * ageF * (0.75 + prestige * 0.5));
}

export function valueOf(s: CareerState): number {
  const prestige =
    s.stage === 'pro' && s.contract
      ? leagueOfClub(s.world, s.contract.clubId).prestige
      : 0.1;
  return marketValue(ovr(s), s.age, prestige);
}

const ROLE_WAGE: Record<Role, number> = {
  key: 1.3,
  starter: 1,
  rotation: 0.75,
  backup: 0.55,
};

export function wageFor(
  s: CareerState,
  league: LeagueDef,
  role: Role,
  ovrValue = ovr(s),
): number {
  const base = league.wage * dpow2((ovrValue - 65) / 5.5);
  const ageF = s.age >= 33 ? 0.75 : s.age >= 30 ? 0.9 : 1;
  const bonus = 1 + s.mods.wage + (majorOf(s.major).wage ?? 0);
  return roundMoney(
    clamp(
      base * ROLE_WAGE[role] * ageF * bonus,
      league.wage * 0.15,
      league.wageCap,
    ),
  );
}

export function marketScore(s: CareerState, last: SeasonRecord | null): number {
  let m = ovr(s);
  if (last && last.apps > 0) m += clamp((last.avgRating - 6.6) * 4, -3, 4);
  m += clamp((s.reputation - 50) / 12, -2, 3);
  if (last) m += clamp((last.ovrEnd - last.ovrStart) * 0.35, -1, 2);
  return m;
}

function yearsFor(s: CareerState, rng: Rng): number {
  if (s.age <= 23) return rng.int(3, 5);
  if (s.age <= 28) return rng.int(2, 4);
  if (s.age <= 31) return rng.int(1, 3);
  if (s.age <= 34) return rng.int(1, 2);
  return 1;
}

// 제안 구단 고르기. 수준이 맞는 구단(floor~cap)이 주로 오고, 벗어날수록 빠르게 줄어요.
// 어느 리그의 어느 구단이든 제안 한 장마다 최소 OFFER_MIN(백만분의 1) 확률이 있어요.
// 구단 관심도는 커리어·시즌마다 0.4~2.4배로 새로 정해져요. 바꾸면 ENGINE_VERSION 을 올린다.
const OFFER_MIN = 1e-6;

function reach(str: number, floor: number, cap: number): number {
  const d = str > cap ? str - cap : str < floor ? floor - str : 0;
  return 1 / (1 + d * d * d);
}

function interest(s: CareerState, clubId: string): number {
  const u = hashSeed(`interest:${s.seed}:${clubId}:${s.year}`) / 4294967296;
  return dpow2((u - 0.5) * 2.5);
}

interface OfferOpts {
  count: number;
  kind: OfferKind;
  current: number;
  exclude: string[];
  loan?: boolean;
}

export function makeOffers(
  s: CareerState,
  rng: Rng,
  last: SeasonRecord | null,
  o: OfferOpts,
): Offer[] {
  const m = marketScore(s, last);
  const dominance = Math.max(0, m - o.current - 4);
  const cap = Math.min(o.current + 7 + dominance * 0.75, o.current + 13, m + 3);
  const floor = Math.min(m - 11, cap - 6);
  const korean = s.nationality === 'KOR';
  const nation = NATION_BY_ID[s.nationality];
  const rivals = s.contract ? rivalsOf(s.contract.clubId) : [];
  const candidates: {
    id: string;
    league: LeagueDef;
    str: number;
    w: number;
  }[] = [];
  for (const league of LEAGUES) {
    for (const club of league.clubs) {
      if (o.exclude.includes(club.id) || club.id === SANGMU_ID) continue;
      const lg = leagueOfClub(s.world, club.id);
      const str = clubStrength(s.world, club.id);
      if (o.loan && str > m + 1) continue;
      let w =
        (reach(str, floor, cap) * interest(s, club.id)) /
        (1 + Math.abs(str - (m - 2)) * 0.35);
      const home = lg.country === s.nationality;
      if (home) w *= korean ? 2.4 : 1.8;
      if (
        nation?.conf === 'AFC' &&
        (lg.country === 'JPN' || lg.country === 'CHN')
      )
        w *= 1.2;
      if (lg.tier === 1 && lg.conf === 'UEFA' && m < 66) w *= 0.4;
      if (s.age >= 29 && ['KSA', 'CHN', 'USA'].includes(lg.country)) w *= 2.6;
      if (s.age <= 25 && ['KSA', 'CHN', 'USA'].includes(lg.country)) w *= 0.35;
      if (club.id === HOMETOWN_CLUB && s.stage === 'uni') w *= 2.2;
      if (rivals.includes(club.id)) w *= s.next.rival ? 6 : 0.25;
      candidates.push({ id: club.id, league: lg, str, w });
    }
  }
  const total = candidates.reduce((n, x) => n + x.w, 0);
  const offers: Offer[] = [];
  const used = new Set<string>();
  for (let i = 0; i < o.count && candidates.length > used.size; i += 1) {
    const pick = rng.weighted(
      candidates.filter((x) => !used.has(x.id)),
      (x) => x.w / total + OFFER_MIN,
    );
    used.add(pick.id);
    let role = roleFromGap(m - pick.str + rng.normal(0, 1.2));
    if (o.loan) role = shiftRole(role, 1);
    const wage =
      Math.round(
        (wageFor(s, pick.league, role) * rng.float(0.92, 1.12)) / 1e4,
      ) * 1e4;
    const underContract =
      !!s.contract && s.contract.years > 0 && !s.contract.loan;
    let fee = 0;
    if (o.kind === 'transfer' && underContract) {
      fee = roundMoney(
        valueOf(s) *
          (0.7 + 0.15 * (s.contract?.years ?? 0)) *
          rng.float(0.9, 1.25),
      );
    }
    offers.push({
      id: `${o.kind}-${pick.id}`,
      kind: o.kind,
      clubId: pick.id,
      role,
      wage: Math.max(wage, 1e6),
      years: o.loan ? 1 : yearsFor(s, rng),
      fee,
    });
  }
  return offers.sort(
    (a, b) => clubStrength(s.world, b.clubId) - clubStrength(s.world, a.clubId),
  );
}

export function renewalOffer(
  s: CareerState,
  rng: Rng,
  last: SeasonRecord | null,
): Offer | null {
  if (!s.contract || s.contract.sangmu || s.contract.loan) return null;
  const clubId = s.contract.clubId;
  const league = leagueOfClub(s.world, clubId);
  const captain = s.captainOf === clubId;
  const played = last ? last.minutes / Math.max(1, last.apps * 90 || 1) : 0;
  const good = last ? last.avgRating >= 6.55 && last.apps >= 12 : false;
  let p = good ? 0.85 : 0.35;
  if (played < 0.3) p *= 0.6;
  if (s.age >= 33) p *= good ? 0.8 : 0.4;
  if (captain) p = 0.97;
  if (!rng.chance(p)) return null;
  const role = roleFromGap(ovr(s) - clubStrength(s.world, clubId));
  return {
    id: `renewal-${clubId}`,
    kind: 'renewal',
    clubId,
    role,
    wage: wageFor(s, league, role),
    years: s.age >= 34 ? 1 : yearsFor(s, rng),
    fee: 0,
  };
}

export function offerTitle(o: Offer): string {
  const name = clubName(o.clubId);
  switch (o.kind) {
    case 'renewal':
      return `${name} 재계약`;
    case 'loan':
      return `${name} 임대`;
    case 'pro':
      return `${name} 입단`;
    case 'counter':
      return `${name} (역제안 성사)`;
    case 'sangmu':
      return '김천 상무 입대';
    case 'return':
      return `${name} 복귀`;
    default:
      return `${name} 이적`;
  }
}

export function offerSubtitle(s: CareerState, o: Offer): string {
  const league = leagueOfClub(s.world, o.clubId);
  return `${league.name} · ${ROLE_LABEL[o.role]}`;
}

export function isRival(a: string, b: string): boolean {
  return rivalsOf(a).includes(b);
}

export function clubCountry(s: CareerState, clubId: string): string {
  return leagueOfClub(s.world, clubId)?.country ?? CLUB_BY_ID[clubId]?.id ?? '';
}
