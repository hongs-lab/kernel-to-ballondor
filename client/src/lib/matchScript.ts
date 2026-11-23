import {
  Rng,
  hashSeed,
  type MatchLog,
  type Position,
} from '@uou-ballon/engine';

export interface FeedLine {
  t: number;
  minute: number;
  text: string;
  tone: 'me' | 'goal' | 'bad' | 'info';
}

export interface Kick {
  t: number;
  ours: boolean;
  scored: boolean;
}

export interface MatchScript {
  on: [number, number] | null;
  clock: [number, number][];
  goals: { t: number; ours: boolean }[];
  feed: FeedLine[];
  pkFrom: number | null;
  kicks: Kick[];
  end: number;
}

const SPM = 0.08;
const GOAL_PAUSE = 1.1;
const HALF_PAUSE = 0.5;
const KICK_GAP = 0.6;

function shootout(
  rng: Rng,
  won: boolean,
): { ours: boolean; scored: boolean }[] {
  for (let tries = 0; tries < 300; tries += 1) {
    const kicks: { ours: boolean; scored: boolean }[] = [];
    let us = 0;
    let them = 0;
    let usTaken = 0;
    let themTaken = 0;
    let winner: boolean | null = null;
    for (let round = 0; round < 12 && winner === null; round += 1) {
      for (const ours of [true, false]) {
        const scored = rng.chance(0.75);
        kicks.push({ ours, scored });
        if (ours) {
          usTaken += 1;
          if (scored) us += 1;
        } else {
          themTaken += 1;
          if (scored) them += 1;
        }
        if (round < 5) {
          if (us > them + (5 - themTaken)) winner = true;
          else if (them > us + (5 - usTaken)) winner = false;
        } else if (!ours && us !== them) winner = us > them;
        if (winner !== null) break;
      }
      if (round === 4 && winner === null && us !== them) winner = us > them;
    }
    if (winner === won) return kicks;
  }
  const out: { ours: boolean; scored: boolean }[] = [];
  for (let i = 0; i < 5; i += 1) {
    out.push({ ours: true, scored: won ? i !== 4 : i < 3 });
    out.push({ ours: false, scored: won ? i < 3 : i !== 4 });
  }
  return out;
}

type Beat =
  | { minute: number; kind: 'half' }
  | { minute: number; kind: 'in' }
  | { minute: number; kind: 'out' }
  | { minute: number; kind: 'shot' }
  | { minute: number; kind: 'save' }
  | {
      minute: number;
      kind: 'goal';
      ours: boolean;
      byMe: boolean;
      assistMe: boolean;
    };

export function makeScript(
  g: MatchLog,
  position: Position,
  myName: string,
  seedText: string,
): MatchScript {
  const rng = new Rng(hashSeed(`final:${seedText}`));
  const on: [number, number] | null =
    g.minutes <= 0
      ? null
      : g.minutes >= 58
        ? [0, Math.min(90, g.minutes)]
        : [90 - g.minutes, 90];
  const keeper = position === 'GK';

  const used = new Set<number>();
  const minuteIn = (lo: number, hi: number) => {
    for (let i = 0; i < 40; i += 1) {
      const m = rng.int(lo, hi);
      if (!used.has(m)) {
        used.add(m);
        return m;
      }
    }
    return rng.int(lo, hi);
  };
  const window = (): [number, number] =>
    on
      ? [Math.max(2, on[0] + 2), Math.min(89, Math.max(3, on[1] - 1))]
      : [3, 89];
  const beats: Beat[] = [{ minute: 45, kind: 'half' }];
  if (on && on[0] > 0) beats.push({ minute: on[0], kind: 'in' });
  if (on && on[1] < 90) beats.push({ minute: on[1], kind: 'out' });
  const myGoals = Math.min(g.goals, g.gf);
  const myAssists = Math.min(g.assists, g.gf - myGoals);
  for (let i = 0; i < g.gf; i += 1) {
    const byMe = i < myGoals;
    const assistMe = !byMe && i < myGoals + myAssists;
    const [lo, hi] = byMe || assistMe ? window() : [3, 89];
    beats.push({
      minute: minuteIn(lo, hi),
      kind: 'goal',
      ours: true,
      byMe,
      assistMe,
    });
  }
  for (let i = 0; i < g.ga; i += 1)
    beats.push({
      minute: minuteIn(3, 89),
      kind: 'goal',
      ours: false,
      byMe: false,
      assistMe: false,
    });
  if (on && rng.chance(keeper ? 0.85 : 0.6)) {
    const [lo, hi] = window();
    beats.push({ minute: minuteIn(lo, hi), kind: keeper ? 'save' : 'shot' });
  }
  beats.sort((a, b) => a.minute - b.minute);

  const clock: [number, number][] = [[0, 0]];
  const goals: { t: number; ours: boolean }[] = [];
  const feed: FeedLine[] = [];
  let t = 0.4;
  let minute = 0;
  clock.push([t, 0]);
  const say = (text: string, tone: FeedLine['tone']) =>
    feed.push({ t, minute: Math.ceil(minute), text, tone });
  const runTo = (m: number) => {
    if (m <= minute) return;
    t += (m - minute) * SPM;
    minute = m;
    clock.push([t, minute]);
  };
  const pause = (ds: number) => {
    t += ds;
    clock.push([t, minute]);
  };
  say('킥오프', 'info');
  if (on && on[0] === 0) say(`${myName} 선발 출전`, 'me');
  let us = 0;
  let them = 0;
  const goalPause = g.gf + g.ga > 4 ? 0.7 : GOAL_PAUSE;
  for (const b of beats) {
    runTo(b.minute);
    if (b.kind === 'half') {
      say(`전반 종료 ${us}-${them}`, 'info');
      pause(HALF_PAUSE);
    } else if (b.kind === 'in') say(`${myName} 교체 투입`, 'me');
    else if (b.kind === 'out') say(`${myName} 교체 아웃`, 'info');
    else if (b.kind === 'shot')
      say(
        `${myName} 슈팅, ${rng.chance(0.5) ? '골키퍼 선방' : '아깝게 빗나감'}`,
        'info',
      );
    else if (b.kind === 'save') say(`${myName} 선방!`, 'me');
    else {
      if (b.ours) us += 1;
      else them += 1;
      goals.push({ t, ours: b.ours });
      if (!b.ours) say(`실점 ${us}-${them}`, 'bad');
      else {
        const assist = b.assistMe ? ` (${myName} 도움)` : '';
        say(
          `${b.byMe ? `${myName} 골!` : '골!'} ${us}-${them}${assist}`,
          b.byMe || b.assistMe ? 'me' : 'goal',
        );
      }
      pause(goalPause);
    }
  }
  runTo(90);
  say(`경기 종료 ${g.gf}-${g.ga}`, 'info');

  let pkFrom: number | null = null;
  const kicks: Kick[] = [];
  if (g.pk) {
    pause(0.5);
    pkFrom = t;
    say('승부차기', 'info');
    const meKicks = on !== null && on[1] === 90 && !keeper;
    let pu = 0;
    let pt = 0;
    shootout(rng, g.pk === 'won').forEach((k, i) => {
      t += KICK_GAP;
      kicks.push({ t, ours: k.ours, scored: k.scored });
      if (k.ours) pu += k.scored ? 1 : 0;
      else pt += k.scored ? 1 : 0;
      if (i === 0 && meKicks)
        say(`${myName} 승부차기 ${k.scored ? '성공' : '실축'}`, 'me');
    });
    clock.push([t, minute]);
    t += 0.3;
    say(
      `승부차기 ${pu}-${pt} ${g.pk === 'won' ? '승리!' : '패배'}`,
      g.pk === 'won' ? 'goal' : 'bad',
    );
  }
  t += 0.4;
  clock.push([t, minute]);
  return { on, clock, goals, feed, pkFrom, kicks, end: t };
}

export function clockAt(s: MatchScript, t: number): number {
  const c = s.clock;
  if (t <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i += 1) {
    if (t <= c[i][0]) {
      const [t0, m0] = c[i - 1];
      const [t1, m1] = c[i];
      return t1 === t0 ? m1 : m0 + ((m1 - m0) * (t - t0)) / (t1 - t0);
    }
  }
  return c[c.length - 1][1];
}
