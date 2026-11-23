import assert from 'node:assert/strict';
import type { MatchLog, Position } from '@uou-ballon/engine';
import { clockAt, makeScript } from './matchScript.ts';

const POSITIONS: Position[] = ['ST', 'CAM', 'CM', 'CB', 'GK', 'LB', 'RW'];
let n = 0;
for (let gf = 0; gf <= 5; gf += 1) {
  for (let ga = 0; ga <= 4; ga += 1) {
    for (const minutes of [0, 20, 70, 90]) {
      for (const pos of POSITIONS) {
        const goals =
          minutes > 0 && pos !== 'GK' ? Math.min(gf, (gf + ga) % 3) : 0;
        const assists = minutes > 0 ? Math.min(gf - goals, ga % 2) : 0;
        const pks: (MatchLog['pk'] | undefined)[] =
          gf === ga ? ['won', 'lost'] : [undefined];
        for (const pk of pks) {
          const g: MatchLog = {
            stage: '결승',
            opp: '상대',
            gf,
            ga,
            goals,
            assists,
            minutes,
            ...(pk ? { pk } : {}),
          };
          const s = makeScript(
            g,
            pos,
            '나',
            `${gf}-${ga}-${minutes}-${pos}-${pk}`,
          );
          n += 1;
          assert.equal(s.goals.filter((x) => x.ours).length, gf);
          assert.equal(s.goals.filter((x) => !x.ours).length, ga);
          const lines = s.feed.map((f) => f.text);
          assert.equal(
            lines.filter((x) => x.startsWith('나 골')).length,
            goals,
          );
          assert.equal(
            lines.filter((x) => x.includes('(나 도움)')).length,
            assists,
          );
          assert.equal(s.on === null, minutes === 0);
          assert.equal(
            lines.filter((x) => x.startsWith('전반 종료')).length,
            1,
          );
          assert.ok(lines.includes(`경기 종료 ${gf}-${ga}`));
          for (let i = 1; i < s.feed.length; i += 1)
            assert.ok(s.feed[i].t >= s.feed[i - 1].t);
          assert.equal(clockAt(s, s.end), 90);
          assert.ok(s.end < 30, `end ${s.end}`);
          if (!pk && gf + ga <= 3) assert.ok(s.end < 13, `end ${s.end}`);
          if (pk) {
            const us = s.kicks.filter((k) => k.ours && k.scored).length;
            const them = s.kicks.filter((k) => !k.ours && k.scored).length;
            assert.equal(us > them, pk === 'won');
          } else assert.equal(s.kicks.length, 0);
        }
      }
    }
  }
}
console.log(`matchScript ok · ${n} scripts`);
