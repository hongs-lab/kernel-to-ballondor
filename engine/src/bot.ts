import { trackPending } from './career.ts';
import { SHOP_BY_ID } from './data/shop.ts';
import { majorOf } from './data/majors.ts';
import { SCHOOL_BY_ID } from './data/schools.ts';
import { bestTrack } from './data/tracks.ts';
import { ovr, roleRank } from './player.ts';
import type { Action, CareerState, PathOption } from './types.ts';
import { clubStrength } from './world.ts';

function score(s: CareerState, opt: PathOption): number {
  if (opt.kind === 'retire') return -1000;
  if (opt.kind === 'sangmu') return 500;
  if (opt.kind === 'active') return s.age >= 28 ? 400 : -500;
  if (opt.kind === 'scout') return 58;
  if (opt.kind === 'tryout') return 57;
  if (opt.kind === 'enroll') return 50;
  if (opt.kind === 'school')
    return (SCHOOL_BY_ID[opt.school ?? '']?.s ?? 0) - (opt.test ? 2 : 0);
  if (opt.kind === 'stay') {
    if (s.stage === 'club' || s.stage === 'middle' || s.stage === 'high')
      return 50;
    if (s.stage === 'uni') return 60 + (s.uniYear >= 3 ? -2 : 0);
    if (!s.contract) return -100;
    return (
      clubStrength(s.world, s.contract.clubId) +
      roleRank(s.contract.role) * 2.5 +
      0.5
    );
  }
  const o = opt.offer;
  if (!o) return -100;
  let v = clubStrength(s.world, o.clubId) + roleRank(o.role) * 2.5;
  if (o.kind === 'loan') v -= 1;
  if (s.age >= 30) v += Math.min(6, o.wage / 1e10);
  return v;
}

export function botAction(s: CareerState): Action | null {
  if (s.phase === 'retired') return null;
  if (s.phase === 'preseason') {
    if (s.age >= 37 || (s.age >= 34 && ovr(s) < 66)) return { t: 'retire' };
    return { t: 'play' };
  }
  if (s.phase === 'summary') return { t: 'ack' };
  if (s.tp) return { t: 'tp', id: s.tp.options[0].id };
  if (trackPending(s)) return { t: 'track', id: bestTrack(s.position).id };
  if (!s.shopBought) {
    const discount = 1 - (majorOf(s.major).shop ?? 0);
    const can = s.shop.filter(
      (id) => SHOP_BY_ID[id].price * discount <= s.cash,
    );
    if (can.length > 0) return { t: 'buy', id: can[can.length - 1] };
  }
  const d = s.decision;
  if (!d) return { t: 'retire' };
  if (d.canLoan && s.contract && s.contract.role === 'backup' && s.age <= 22) {
    return { t: 'request', kind: 'loan' };
  }
  const best = d.options.slice().sort((a, b) => score(s, b) - score(s, a))[0];
  return { t: 'decide', id: best.id };
}
