import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeOffers } from './src/market.ts';
import {
  ACTION_KEYS,
  C0,
  CIRCLES,
  DERBY_NAME,
  ENGINE_VERSION,
  HIGH_SCHOOLS,
  MIDDLE_SCHOOLS,
  NATIONS,
  PLAYABLE_CIRCLES,
  Rng,
  ROSTER,
  ROSTER_BY_ID,
  SCHOOL_BY_ID,
  STYLES,
  START_AGE,
  START_OVR,
  START_TOTAL,
  START_YEAR,
  TOURNAMENTS,
  applyAction,
  botAction,
  canAct,
  createCareer,
  focusCandidates,
  keysFor,
  leagueOfClub,
  ovrOf,
  leagueRecords,
  reduce,
  retireNews,
  rollCandidates,
  rollStarter,
  rosterOf,
  rosterProblem,
  rosterStarter,
  schoolTestChance,
  strengthAttr,
  strengthLabel,
  trackPending,
  YOUTH_GAP,
} from './src/index.ts';

const SRC = fileURLToPath(new URL('./src', import.meta.url));
const files = [];
const walk = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (p.endsWith('.ts')) files.push(p);
  }
};
walk(SRC);
const FORBIDDEN =
  /Math\.(exp|log|log2|log10|pow|sin|cos|tan|atan|atan2|random|cbrt|hypot)\b|Date\.now|new Date|toLocale|Intl\./;
for (const f of files) {
  const text = readFileSync(f, 'utf8')
    .split('\n')
    .filter(
      (line) => !line.trim().startsWith('*') && !line.trim().startsWith('//'),
    )
    .join('\n');
  assert.equal(
    FORBIDDEN.test(text),
    false,
    `${f} 에 결정론을 깨는 API 가 있어요`,
  );
}

for (const pos of [
  'ST',
  'LW',
  'RW',
  'CAM',
  'CM',
  'CDM',
  'LB',
  'CB',
  'RB',
  'GK',
]) {
  for (let seed = 1; seed <= 40; seed += 1) {
    for (const c of rollCandidates(seed * 977, pos, seed % 3)) {
      assert.equal(c.ovr, START_OVR, `${pos} 후보 OVR (seed ${seed})`);
      assert.equal(
        c.total,
        START_TOTAL,
        `${pos} 후보 능력치 합 (seed ${seed})`,
      );
    }
  }
}

for (const [pos, styles] of Object.entries(STYLES)) {
  for (const style of [undefined, ...styles.map((x) => x.id)]) {
    for (let seed = 1; seed <= 12; seed += 1) {
      const c = rollStarter(seed * 131, pos, { style });
      assert.equal(c.ovr, START_OVR, `${pos}/${style} 시작 OVR`);
      assert.equal(c.total, START_TOTAL, `${pos}/${style} 시작 능력치 합`);
      if (style) assert.equal(c.styleId, style);
    }
  }
}

const FIXTURES = [
  {
    id: 'test-st',
    team: 'circle-kernel',
    name: '시험 공격수',
    number: 9,
    position: 'ST',
  },
  {
    id: 'test-full',
    team: 'circle-kernel',
    name: '시험 미드',
    number: 10,
    position: 'CAM',
    major: 'ai',
    foot: 'left',
    style: 'playmaker',
    focus: ['passing', 'dribbling'],
    avatar: { skin: 0, hair: 2, hairColor: 1 },
  },
  {
    id: 'test-cb',
    team: 'circle-kernel',
    name: '시험 수비수',
    number: 4,
    position: 'CB',
  },
  {
    id: 'test-both',
    team: 'circle-kernel',
    name: '시험 양발',
    number: 99,
    position: 'ST',
    foot: 'both',
    style: 'target',
    strengths: ['physical', 'dribbling', 'shooting'],
  },
  {
    id: 'test-words',
    team: 'circle-kernel',
    name: '시험 말',
    number: 98,
    position: 'ST',
    foot: 'both',
    style: 'target',
    strengths: ['duel', 'touch', 'shooting'],
  },
  {
    id: 'test-dual',
    team: 'circle-kernel',
    name: '시험 두 자리',
    number: 77,
    position: 'CB',
    style: 'stopper',
    strengths: ['physical', 'defending'],
    weaknesses: ['pace'],
    alt: {
      position: 'ST',
      style: 'target',
      strengths: ['physical', 'keep', 'shooting'],
    },
  },
  {
    id: 'test-level',
    team: 'circle-kernel',
    name: '시험 실력',
    number: 58,
    position: 'LB',
    style: 'attacking',
    strengths: ['pace'],
    ovr: 58,
  },
];
for (const p of FIXTURES) {
  assert.equal(
    ROSTER_BY_ID[p.id],
    undefined,
    `시험용 id ${p.id} 가 명단과 겹친다`,
  );
  assert.equal(rosterProblem(p), null, p.id);
  ROSTER_BY_ID[p.id] = p;
}

const SCHOOL = 'ms-ulsan';

function input(seed, player = 'test-st') {
  return {
    seed,
    player,
    school: MIDDLE_SCHOOLS[seed % MIDDLE_SCHOOLS.length].id,
  };
}

function toClub(inp) {
  const s = createCareer(inp);
  for (let n = 0; s.stage !== 'club' && n < 500; n += 1)
    applyAction(s, botAction(s));
  assert.equal(s.stage, 'club');
  assert.equal(s.phase, 'preseason');
  return s;
}

function replay(inp, log) {
  const s = createCareer(inp);
  for (const a of log) applyAction(s, a);
  return s;
}

function play(inp) {
  const s = createCareer(inp);
  let guard = 0;
  while (s.phase !== 'retired' && guard < 3000) {
    applyAction(s, botAction(s));
    guard += 1;
  }
  return s;
}

let career;
for (let seed = 1; seed < 400; seed += 1) {
  const s = play(input(seed * 7919));
  const x = s.retired?.summary;
  if (x && x.seasons > 0 && x.apps > 0) {
    career = { inp: input(seed * 7919), s };
    break;
  }
}
assert.ok(career, '프로까지 간 커리어를 만들지 못했어요');
const again = replay(career.inp, career.s.log);
assert.deepEqual(again.retired.summary, career.s.retired.summary);

{
  let s;
  let inp;
  for (let seed = 1; seed <= 300 && !s; seed += 1) {
    inp = input(seed * 6007);
    const t = createCareer(inp);
    for (let n = 0; t.phase !== 'retired' && n < 3000; n += 1) {
      if (t.tp?.def === 'focus-change') {
        s = t;
        break;
      }
      applyAction(t, botAction(t));
    }
  }
  assert.ok(s, '육성 방향 전환점이 나오지 않았어요');
  const ids = s.tp.options.map((o) => o.id);
  assert.equal(ids[0], 'accept');
  assert.ok(ids.includes('keep'));
  const pick = ids.find((id) => id.startsWith('pick:'));
  assert.ok(pick);
  applyAction(s, { t: 'tp', id: pick });
  assert.deepEqual(s.focus, pick.slice(5).split(','));
  assert.deepEqual(replay(inp, s.log).focus, s.focus);
}

{
  const x = career.s.retired.summary;
  assert.equal(typeof x.runnerUps, 'number');
  assert.equal(typeof x.topFee, 'number');
  const a = retireNews(x, career.s.retired.legends.length);
  assert.deepEqual(retireNews(x, career.s.retired.legends.length), a);
  assert.ok(a.headline.length > 0 && a.lead.length > 0);
  assert.equal(a.comments.length, 4);
  assert.ok(!/\{[a-z]+\}/.test(a.headline + a.lead), '빈 칸이 남았어요');
  assert.equal(retireNews({ ...x, ballon: 2 }).kind, 'ballon');
}

{
  const season = (leagueId, goals) => ({
    leagueId,
    comps: [{ kind: 'league', goals, assists: 0, apps: 38, cleanSheets: 0 }],
  });
  const hist = [
    season('en1', 37),
    season('en1', 30),
    season('en1', 38),
    season('en1', 160),
    season('en1', 10),
    season('kr3', 99),
  ];
  const r = leagueRecords(hist);
  assert.deepEqual(
    r.map((list) => list.length),
    [1, 0, 1, 2, 0, 0],
  );
  assert.match(r[0][0].detail, /종전 엘링 홀란 36골/);
  assert.match(r[2][0].detail, /종전 내 기록 37골/);
  assert.ok(r[3].some((b) => b.name === '프리미어리그 통산 최다 골 신기록'));
}

{
  const per90 = (player, k) => {
    let n = 0;
    let min = 0;
    for (let seed = 1; seed <= 12; seed += 1) {
      for (const h of play(input(seed * 104729, player)).history) {
        if (h.stage !== 'pro') continue;
        n += h[k];
        min += h.minutes;
        assert.equal(
          h[k],
          h.comps.reduce((a, l) => a + l[k], 0),
          `${k} 시즌 합`,
        );
      }
    }
    return n / Math.max(1, min / 90);
  };
  assert.ok(
    per90('test-cb', 'interceptions') > per90('test-st', 'interceptions') * 3,
  );
  assert.ok(per90('test-cb', 'blocks') > per90('test-st', 'blocks') * 3);
  assert.ok(per90('test-st', 'goals') > per90('test-cb', 'goals') * 3);
  assert.ok(per90('test-full', 'chances') > per90('test-cb', 'chances') * 3);
  for (const k of ACTION_KEYS)
    assert.equal(typeof career.s.retired.summary[k], 'number', k);
}
assert.deepEqual(
  again.history.map((h) => h.ovrEnd),
  career.s.history.map((h) => h.ovrEnd),
);

assert.equal(new Set(CIRCLES.map((c) => c.id)).size, CIRCLES.length);
assert.deepEqual(
  PLAYABLE_CIRCLES.map((c) => c.id),
  ['circle-kernel'],
);
assert.ok(CIRCLES.some((c) => c.id === 'circle-optima'));
assert.equal(new Set(ROSTER.map((p) => p.id)).size, ROSTER.length);
for (const p of ROSTER) assert.equal(rosterProblem(p), null, p.id);
for (const t of PLAYABLE_CIRCLES) assert.ok(rosterOf(t.id).length > 0, t.id);
assert.notEqual(
  rosterProblem({
    id: 'x-optima',
    team: 'circle-optima',
    name: '옵티마',
    number: 8,
    position: 'CM',
  }),
  null,
);
for (const p of ROSTER) {
  for (let seed = 1; seed <= 20; seed += 1) {
    const c = rosterStarter(input(seed, p.id));
    assert.equal(ovrOf(c.attrs, p.position), p.ovr ?? START_OVR, p.id);
    if (p.range)
      for (const k of keysFor(p.position))
        assert.ok(c.attrs[k] >= p.range[0] && c.attrs[k] <= p.range[1], p.id);
    const kid = createCareer(input(seed, p.id));
    assert.equal(
      ovrOf(kid.attrs, kid.position),
      (p.ovr ?? START_OVR) - YOUTH_GAP,
      `${p.id} 13세 OVR`,
    );
    for (const k of keysFor(kid.position)) {
      assert.ok(kid.attrs[k] >= 20, `${p.id} ${k} ${kid.attrs[k]}`);
      for (const j of keysFor(kid.position))
        if (c.attrs[k] > c.attrs[j])
          assert.ok(kid.attrs[k] > kid.attrs[j], `${p.id} ${k}>${j} 순서`);
    }
  }
}
if (ROSTER_BY_ID['kernel-son-hyeon']) {
  for (let seed = 1; seed <= 40; seed += 1) {
    const top = rosterStarter(input(seed, 'kernel-son-hyeon')).attrs;
    for (const p of ROSTER) {
      if (p.id === 'kernel-son-hyeon' || p.id === 'kernel-im-wonjun') continue;
      const a = rosterStarter(input(seed, p.id)).attrs;
      for (const k of keysFor(p.position))
        assert.ok(a[k] <= top[k], `${p.name} ${k} ${a[k]} > 손 현 ${top[k]}`);
    }
  }
}
assert.notEqual(
  rosterProblem({ ...FIXTURES[0], id: 'x-range', range: [60, 50] }),
  null,
);
assert.notEqual(
  rosterProblem({ ...FIXTURES[0], id: 'x-range2', range: [70, 74] }),
  null,
);
for (const p of ROSTER) {
  const c = createCareer(input(7, p.id));
  assert.equal(c.name, p.name);
  assert.equal(c.circle, p.team);
}

const first = createCareer(input(7));
assert.equal(first.stage, 'middle');
assert.equal(first.age, START_AGE);
assert.equal(first.year, START_YEAR);
assert.equal(first.uniYear, 1);
assert.equal(first.school, MIDDLE_SCHOOLS[7 % MIDDLE_SCHOOLS.length].id);
assert.equal(first.circle, 'circle-kernel');
assert.equal(first.name, '시험 공격수');
assert.equal(first.position, 'ST');
assert.equal(first.major, 'it');
assert.equal(first.focus.length, 2);
{
  const full = createCareer(input(7, 'test-full'));
  assert.equal(full.major, 'ai');
  assert.equal(full.foot, 'left');
  assert.equal(full.styleId, 'playmaker');
  assert.deepEqual(full.focus, ['passing', 'dribbling']);
  assert.deepEqual(full.avatar, { skin: 0, hair: 2, hairColor: 1 });
}
{
  for (let seed = 1; seed <= 30; seed += 1) {
    const kid = createCareer(input(seed, 'test-both'));
    assert.equal(kid.foot, 'right');
    assert.ok(kid.weakFoot >= 75 && kid.weakFoot <= 90, String(kid.weakFoot));
    const w = rosterStarter(input(seed, 'test-both'));
    const keys = keysFor('ST');
    const top = keys
      .slice()
      .sort((a, b) => w.attrs[b] - w.attrs[a])
      .slice(0, 3)
      .sort();
    assert.deepEqual(top, ['dribbling', 'physical', 'shooting']);
    assert.equal(ovrOf(w.attrs, 'ST'), START_OVR);
    assert.equal(
      keys.reduce((a, k) => a + w.attrs[k], 0),
      START_TOTAL,
    );
  }
  for (let seed = 1; seed <= 30; seed += 1) {
    const l = rosterStarter(input(seed, 'test-level'));
    const keys = keysFor('LB');
    assert.equal(ovrOf(l.attrs, 'LB'), 58);
    assert.equal(
      keys.reduce((a, k) => a + l.attrs[k], 0),
      START_TOTAL + (58 - START_OVR) * 6,
    );
    assert.ok(keys.every((k) => l.attrs.pace >= l.attrs[k]));
  }
  assert.notEqual(
    rosterProblem({ ...FIXTURES[0], id: 'x-ovr', ovr: 80 }),
    null,
  );
  for (let seed = 1; seed <= 10; seed += 1) {
    assert.deepEqual(
      createCareer(input(seed, 'test-words')).attrs,
      createCareer(input(seed, 'test-both')).attrs,
    );
    assert.deepEqual(
      rosterStarter(input(seed, 'test-words')).attrs,
      rosterStarter(input(seed, 'test-both')).attrs,
    );
  }
  assert.equal(strengthAttr('heading'), 'physical');
  assert.equal(strengthAttr('touch'), 'dribbling');
  assert.equal(strengthLabel('stamina'), '체력');
  assert.equal(strengthLabel('shooting'), '슈팅');
  const base = ROSTER_BY_ID['test-st'];
  assert.equal(
    rosterProblem({ ...base, strengths: ['heading', 'stamina'] }),
    null,
  );
  assert.notEqual(
    rosterProblem({ ...base, position: 'GK', strengths: ['heading'] }),
    null,
  );
  assert.notEqual(rosterProblem({ ...base, strengths: ['speed'] }), null);

  const ordered = (s, strong, weak) => {
    const keys = keysFor(s.position);
    const rest = keys.filter((k) => !strong.includes(k) && !weak.includes(k));
    const lo = Math.min(...strong.map((k) => s.attrs[k]));
    const hi = Math.max(...rest.map((k) => s.attrs[k]));
    const wk = Math.max(...weak.map((k) => s.attrs[k]), -Infinity);
    const rl = Math.min(...rest.map((k) => s.attrs[k]));
    return lo >= hi && wk <= rl;
  };
  for (let seed = 1; seed <= 40; seed += 1) {
    const cb = createCareer({ seed, player: 'test-dual', school: SCHOOL });
    assert.equal(cb.position, 'CB');
    assert.equal(cb.altPosition, 'ST');
    assert.deepEqual(cb.input, { seed, player: 'test-dual', school: SCHOOL });
    assert.ok(ordered(cb, ['physical', 'defending'], ['pace']), `CB ${seed}`);
    const st = createCareer({
      seed,
      player: 'test-dual',
      school: SCHOOL,
      position: 'ST',
    });
    assert.equal(st.position, 'ST');
    assert.equal(st.altPosition, 'CB');
    assert.equal(st.input.position, 'ST');
    assert.ok(
      ordered(st, ['physical', 'dribbling', 'shooting'], ['pace']),
      `ST ${seed}`,
    );
    for (const pos of ['CB', 'ST']) {
      const s = rosterStarter({ seed, player: 'test-dual', position: pos });
      assert.equal(ovrOf(s.attrs, pos), START_OVR);
      assert.equal(
        keysFor(pos).reduce((a, k) => a + s.attrs[k], 0),
        START_TOTAL,
      );
    }
    for (const fx of ['test-both', 'test-words']) {
      const s = createCareer(input(seed, fx));
      assert.ok(ordered(s, ['physical', 'dribbling', 'shooting'], []), fx);
    }
  }
  assert.deepEqual(
    createCareer({
      seed: 3,
      player: 'test-dual',
      school: SCHOOL,
      position: 'CB',
    }).input,
    { seed: 3, player: 'test-dual', school: SCHOOL },
  );
  assert.throws(() =>
    createCareer({
      seed: 3,
      player: 'test-dual',
      school: SCHOOL,
      position: 'GK',
    }),
  );
  assert.throws(() =>
    createCareer({
      seed: 3,
      player: 'test-st',
      school: SCHOOL,
      position: 'CB',
    }),
  );
  {
    let switched = 0;
    for (let seed = 1; seed <= 60; seed += 1) {
      const s = play(input(seed, 'test-dual'));
      if (s.position !== 'CB') {
        assert.equal(s.position, 'ST');
        assert.equal(s.altPosition, 'CB');
        switched += 1;
      }
    }
    assert.ok(switched > 0, '두 자리 선수의 포지션 변경이 한 번도 없다');
  }
  const dual = ROSTER_BY_ID['test-dual'];
  assert.notEqual(
    rosterProblem({ ...dual, alt: { ...dual.alt, position: 'CB' } }),
    null,
  );
  assert.notEqual(rosterProblem({ ...dual, alt: { position: 'GK' } }), null);
  assert.notEqual(rosterProblem({ ...dual, weaknesses: ['defending'] }), null);
  assert.notEqual(rosterProblem({ ...dual, weaknesses: ['diving'] }), null);
  assert.notEqual(rosterProblem({ ...base, strengths: ['diving'] }), null);
  assert.notEqual(rosterProblem({ ...base, strengths: [] }), null);
  assert.notEqual(rosterProblem({ ...base, foot: 'none' }), null);
  assert.equal(rosterProblem({ ...base, foot: 'both' }), null);
}
assert.throws(() => createCareer(input(7, 'nobody')));
assert.throws(() => createCareer({ seed: 7 }));
assert.throws(() => createCareer({ seed: 7, player: 'test-st' }));
assert.throws(() =>
  createCareer({ seed: 7, player: 'test-st', school: 'ms-nowhere' }),
);
assert.throws(() =>
  createCareer({ seed: 7, player: 'test-st', school: HIGH_SCHOOLS[0].id }),
);
assert.throws(() =>
  createCareer({ seed: 7, name: '아무개', circle: 'circle-kernel' }),
);
{
  const youth = reduce(first, { t: 'play' }).history[0];
  assert.equal(youth.stage, 'middle');
  assert.equal(youth.clubId, first.school);
  assert.ok(youth.table.some((r) => r.id === first.school));
  assert.equal(
    youth.table.reduce((a, r) => a + r.p, 0),
    youth.table.length * (youth.table.length - 1) * 2,
  );
  assert.ok(youth.comps.some((l) => l.kind === 'youth-league'));
  assert.equal(youth.national.length, 0);

  const club = toClub(input(7));
  const rec = reduce(club, { t: 'play' }).history[6];
  assert.equal(rec.stage, 'club');
  assert.equal(rec.table.length, CIRCLES.length);
  assert.ok(rec.table.some((r) => r.id === 'circle-kernel'));
  assert.equal(
    rec.table.reduce((a, r) => a + r.p, 0),
    CIRCLES.length * (CIRCLES.length - 1) * 2,
  );
  assert.equal(
    rec.moments.filter((m) => m.text.startsWith(DERBY_NAME)).length,
    2,
  );
}

{
  let shootMath = 0;
  let shootCs = 0;
  let passMath = 0;
  let passCs = 0;
  for (let seed = 1; seed <= 20; seed += 1) {
    const base = reduce(reduce(toClub(input(seed * 17)), { t: 'play' }), {
      t: 'ack',
    });
    const gain = (track, key) => {
      let s = reduce(base, { t: 'track', id: track });
      const stay = s.decision.options.find((o) => o.kind === 'stay');
      s = reduce(reduce(s, { t: 'decide', id: stay.id }), { t: 'play' });
      const rec = s.history[s.history.length - 1];
      return rec.attrsEnd[key] - base.attrs[key];
    };
    shootMath += gain('math', 'shooting');
    shootCs += gain('computer', 'shooting');
    passMath += gain('math', 'passing');
    passCs += gain('computer', 'passing');
  }
  assert.ok(shootMath > shootCs, `트랙 슈팅 ${shootMath} > ${shootCs}`);
  assert.ok(passCs > passMath, `트랙 패스 ${passCs} > ${passMath}`);
  const other = reduce(reduce(toClub(input(5, 'test-full')), { t: 'play' }), {
    t: 'ack',
  });
  assert.ok(!trackPending(other));
  assert.ok(!canAct(other, { t: 'track', id: 'computer' }));
}

{
  let bans = 0;
  for (let seed = 1; seed <= 200 && bans < 3; seed += 1) {
    const s = createCareer(input(seed * 13));
    assert.ok(!canAct(s, { t: 'study', plan: 'train' }));
    for (let guard = 0; guard < 400 && s.phase !== 'retired'; guard += 1) {
      if (s.phase === 'preseason' && s.stage === 'uni' && s.study !== 'train') {
        assert.ok(!canAct(s, { t: 'study', plan: 'nope' }));
        applyAction(s, { t: 'study', plan: 'train' });
      }
      const a = botAction(s);
      applyAction(s, a);
      if (a.t !== 'play') continue;
      const rec = s.history[s.history.length - 1];
      const prev = s.history[s.history.length - 2];
      if (rec.stage !== 'uni') {
        assert.equal(rec.gpa, undefined);
        continue;
      }
      assert.ok(rec.gpa >= 0 && rec.gpa <= 4.5);
      const shouldBan = prev?.stage === 'uni' && prev.gpa < C0;
      assert.equal(Boolean(rec.c0Ban), shouldBan);
      if (shouldBan) {
        bans += 1;
        for (const id of ['uni-league', 'uni-kings'])
          assert.equal(rec.comps.find((l) => l.id === id).apps, 0);
        assert.ok(rec.comps.some((l) => l.id === 'uni-spring'));
      }
    }
  }
  assert.ok(bans > 0, 'C0 출전 정지 시즌이 한 번은 나와야 한다');
}

{
  const confOf = Object.fromEntries(NATIONS.map((n) => [n.name, n.conf]));
  const tconf = Object.fromEntries(TOURNAMENTS.map((t) => [t.id, t.conf]));
  let finals = 0;
  for (let seed = 1; seed <= 40; seed += 1) {
    const s = play(input(seed * 7));
    for (const h of s.history) {
      for (const line of [...h.comps, ...h.national]) {
        const fin = line.games?.findLast((x) => x.stage === '결승');
        if (line.final && fin) {
          finals += 1;
          assert.ok(line.final.startsWith(`${fin.opp} ${fin.gf}-${fin.ga}`));
          assert.equal(fin.gf > fin.ga || fin.pk === 'won', line.won);
        }
      }
      for (const line of h.national) {
        const names = (line.games ?? []).map((x) => x.opp);
        assert.equal(new Set(names).size, names.length);
        if (tconf[line.id] !== 'ALL')
          for (const n of names) assert.equal(confOf[n], tconf[line.id]);
      }
    }
  }
  assert.ok(finals > 0);
}

{
  let tried = 0;
  let passed = 0;
  for (let seed = 1; seed <= 60; seed += 1) {
    let s = toClub(input(seed * 31));
    s = reduce(reduce(s, { t: 'play' }), { t: 'ack' });
    if (!s.decision.options.some((o) => o.id === 'tryout')) continue;
    tried += 1;
    assert.ok(trackPending(s));
    assert.ok(!canAct(s, { t: 'decide', id: 'tryout' }));
    assert.ok(!canAct(s, { t: 'track', id: 'no-such-track' }));
    s = reduce(s, { t: 'track', id: 'computer' });
    assert.equal(s.track, 'computer');
    assert.ok(!canAct(s, { t: 'track', id: 'math' }));
    const next = reduce(s, { t: 'decide', id: 'tryout' });
    if (next.stage === 'uni') {
      passed += 1;
      assert.equal(next.uniYear, 2);
      assert.equal(next.phase, 'preseason');
    } else {
      assert.equal(next.stage, 'club');
      assert.equal(next.phase, 'offseason');
      assert.ok(!next.decision.options.some((o) => o.id === 'tryout'));
      assert.ok(next.decision.messages.length > 0);
    }
  }
  assert.ok(
    tried > 10 && passed > 0 && passed < tried,
    `tryout ${passed}/${tried}`,
  );
}

{
  const kinds = new Set();
  let tests = 0;
  let passed = 0;
  for (let seed = 1; seed <= 40; seed += 1) {
    const s = createCareer(input(seed * 101, ROSTER[seed % ROSTER.length].id));
    const middle = s.school;
    for (let n = 0; s.stage !== 'club' && n < 500; n += 1) {
      if (s.phase === 'offseason') assert.equal(s.shop.length, 0);
      if (s.phase === 'offseason' && s.decision && !s.tp && s.uniYear === 3) {
        const ids = s.decision.options.map((o) => o.kind);
        if (s.stage === 'middle') {
          assert.ok(s.decision.options.some((o) => o.school === 'hs-normal'));
          for (const o of s.decision.options.filter((x) => x.kind === 'school'))
            assert.equal(SCHOOL_BY_ID[o.school].level, 'high');
          const test = s.decision.options.find((o) => o.test);
          if (test && seed % 2 === 0) {
            const p = schoolTestChance(s, test.school);
            assert.ok(p >= 0.05 && p <= 0.9);
            tests += 1;
            applyAction(s, { t: 'decide', id: test.id });
            if (s.stage === 'high') {
              passed += 1;
              assert.equal(s.school, test.school);
            } else {
              assert.ok(!s.decision.options.some((o) => o.id === test.id));
              assert.ok(s.decision.messages.length > 0);
            }
            continue;
          }
        } else assert.deepEqual(ids, ['enroll', 'retire']);
      }
      applyAction(s, botAction(s));
    }
    assert.equal(s.stage, 'club');
    assert.equal(s.age, START_AGE + 6);
    assert.equal(s.year, START_YEAR + 6);
    assert.equal(s.uniYear, 1);
    assert.deepEqual(
      s.history.map((h) => h.stage),
      ['middle', 'middle', 'middle', 'high', 'high', 'high'],
    );
    assert.ok(s.history.slice(0, 3).every((h) => h.clubId === middle));
    assert.equal(SCHOOL_BY_ID[s.school].level, 'high');
    assert.ok(s.history.slice(3).every((h) => h.clubId === s.school));
    assert.ok(s.story.some((e) => e.kind === 'kernel'));
    assert.ok(s.reputation >= 15 && s.reputation <= 35);
    kinds.add(SCHOOL_BY_ID[s.school].kind);
  }
  assert.ok(kinds.size >= 2, [...kinds].join());
  assert.ok(tests > 0 && passed < tests, `school test ${passed}/${tests}`);
}

{
  const s = toClub(input(7));
  applyAction(s, { t: 'play' });
  const last = s.history[s.history.length - 1];
  const seen = new Set();
  let abroad = 0;
  for (let i = 1; i <= 3000; i += 1)
    for (const o of makeOffers(s, new Rng(i), last, {
      count: 3,
      kind: 'pro',
      current: 44,
      exclude: [],
    })) {
      seen.add(o.clubId);
      if (leagueOfClub(s.world, o.clubId).country !== 'KOR') abroad += 1;
    }
  assert.ok(seen.size >= 30, `제안 구단 ${seen.size}곳`);
  assert.ok(abroad > 0, '수준 밖 해외 구단 제안이 한 번도 없다');
}

{
  const st = focusCandidates('ST');
  assert.equal(st.length, 5);
  assert.ok(!st.includes('defending'));
  assert.ok(!focusCandidates('GK').includes('pace'));
  const f = createCareer({ ...input(9), focus: ['passing', 'physical'] });
  assert.deepEqual(f.focus, ['passing', 'physical']);
  assert.deepEqual(f.input.focus, ['passing', 'physical']);
  assert.deepEqual(createCareer(f.input).focus, f.focus);
  assert.equal(createCareer(input(9)).input.focus, undefined);
  for (const bad of [
    [],
    ['defending'],
    ['pace', 'pace'],
    ['pace', 'shooting', 'passing'],
    ['reflexes'],
  ])
    assert.throws(() => createCareer({ ...input(9), focus: bad }), String(bad));
  let mine = 0;
  let base = 0;
  for (let seed = 1; seed <= 20; seed += 1) {
    const gain = (focus) => {
      const inp = focus ? { ...input(seed), focus } : input(seed);
      const h = reduce(createCareer(inp), { t: 'play' }).history[0];
      return h.attrsEnd.passing - h.attrsStart.passing;
    };
    mine += gain(['passing', 'physical']);
    base += gain();
  }
  assert.ok(mine > base, `집중 육성 패스 성장 ${mine} > ${base}`);
}

const fresh = createCareer(input(42));
const after = reduce(fresh, { t: 'play' });
assert.equal(fresh.phase, 'preseason');
assert.equal(after.phase, 'summary');

console.log(
  `selfcheck ok · engine v${ENGINE_VERSION} · ${files.length} files · career ${career.s.log.length} actions`,
);
