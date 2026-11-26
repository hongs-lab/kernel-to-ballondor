import {
  MIDDLE_SCHOOLS,
  ROSTER,
  SCHOOL_BY_ID,
  applyAction,
  botAction,
  createCareer,
} from './src/index.ts';

const N = Number(process.argv[2] ?? 300);
const peaks = [];
const ballons = [];
const pos = {};
let ballonCareers = 0;
let europe = 0;
let firstPro = [];
let ms = 0;
let varsity = 0;
let clubToPro = 0;
let neverPro = 0;
let tryouts = 0;
let tryoutFails = 0;
const kernelGap = [];
const highKind = {};

for (let i = 0; i < N; i += 1) {
  const seed = (i * 2654435761) >>> 0;
  const input = {
    seed,
    player: ROSTER[i % ROSTER.length].id,
    school: MIDDLE_SCHOOLS[i % MIDDLE_SCHOOLS.length].id,
  };
  const position = ROSTER[i % ROSTER.length].position;
  const t0 = performance.now();
  const s = createCareer(input);
  let guard = 0;
  while (s.phase !== 'retired' && guard < 3000) {
    applyAction(s, botAction(s));
    guard += 1;
  }
  ms += performance.now() - t0;
  const club = s.history.find((h) => h.stage === 'club');
  if (club)
    kernelGap.push(club.ovrStart - (ROSTER[i % ROSTER.length].ovr ?? 50));
  const high = s.history.find((h) => h.stage === 'high');
  const kind = high ? SCHOOL_BY_ID[high.clubId].kind : 'none';
  highKind[kind] = (highKind[kind] ?? 0) + 1;
  peaks.push(s.peak);
  ballons.push(s.ballon.length);
  if (s.ballon.length > 0) ballonCareers += 1;
  pos[position] = (pos[position] ?? 0) + s.ballon.length;
  if (
    s.history.some(
      (h) =>
        h.leagueId && ['en1', 'es1', 'de1', 'it1', 'fr1'].includes(h.leagueId),
    )
  )
    europe += 1;
  const fp = s.history.find((h) => h.stage === 'pro');
  if (fp) firstPro.push(fp.age);
  const uni = s.history.some((h) => h.stage === 'uni');
  if (uni) varsity += 1;
  if (!fp) neverPro += 1;
  else if (!uni) clubToPro += 1;
  tryoutFails += s.story.filter((e) => e.kind === 'tryout-fail').length;
  tryouts += s.story.filter(
    (e) => e.kind === 'tryout-fail' || e.kind === 'varsity',
  ).length;
}

const q = (arr, p) =>
  arr.slice().sort((a, b) => a - b)[Math.floor((arr.length - 1) * p)];
console.log(`careers ${N} · avg ${(ms / N).toFixed(1)}ms`);
console.log(
  `peak OVR p10 ${q(peaks, 0.1)} · p50 ${q(peaks, 0.5)} · p90 ${q(peaks, 0.9)} · max ${Math.max(...peaks)}`,
);
console.log(
  `peak ≥85 ${((peaks.filter((p) => p >= 85).length / N) * 100).toFixed(1)}% · ≥90 ${((peaks.filter((p) => p >= 90).length / N) * 100).toFixed(1)}%`,
);
console.log(
  `ballon ≥1 ${((ballonCareers / N) * 100).toFixed(1)}% · total ${ballons.reduce((a, b) => a + b, 0)} · max ${Math.max(...ballons)}`,
);
console.log(
  `big5 경험 ${((europe / N) * 100).toFixed(1)}% · 첫 프로 나이 p50 ${q(firstPro, 0.5)}`,
);
console.log(
  `축구부 입단 ${((varsity / N) * 100).toFixed(1)}% · 동아리→프로 직행 ${((clubToPro / N) * 100).toFixed(1)}% · 프로 못 감 ${((neverPro / N) * 100).toFixed(1)}% · 테스트 탈락 ${tryoutFails}/${tryouts}`,
);
console.log(
  `커널 입학 OVR − 명단 OVR p10 ${q(kernelGap, 0.1)} · p50 ${q(kernelGap, 0.5)} · p90 ${q(kernelGap, 0.9)} · 고교 ${Object.entries(
    highKind,
  )
    .map(([k, n]) => `${k} ${((n / N) * 100).toFixed(0)}%`)
    .join(' · ')}`,
);
console.log('ballon by position', pos);
