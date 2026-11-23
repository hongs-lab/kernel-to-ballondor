import { RECORD_LEAGUES, type RecordDef } from './data/records.ts';
import type { SeasonRecord } from './types.ts';

const LABEL: Record<
  RecordDef['scope'],
  Record<RecordDef['field'], [string, string]>
> = {
  season: {
    goals: ['한 시즌 최다 골', '골'],
    assists: ['한 시즌 최다 도움', '도움'],
    apps: ['한 시즌 최다 출전', '경기'],
    cleanSheets: ['한 시즌 최다 무실점', '경기'],
  },
  career: {
    goals: ['통산 최다 골', '골'],
    assists: ['통산 최다 도움', '도움'],
    apps: ['통산 최다 출전', '경기'],
    cleanSheets: ['통산 최다 무실점', '경기'],
  },
};

export interface RecordBreak {
  name: string;
  detail: string;
}

export function leagueRecords(
  history: readonly SeasonRecord[],
): RecordBreak[][] {
  const best = new Map<string, { value: number; holder: string }>();
  const total = new Map<string, number>();
  const broken = new Set<string>();
  return history.map((h) => {
    const out: RecordBreak[] = [];
    const league = RECORD_LEAGUES.find(
      (l) => h.leagueId !== null && l.leagues.includes(h.leagueId),
    );
    const line = h.comps.find((l) => l.kind === 'league');
    if (!league || !line) return out;
    for (const r of league.records) {
      const key = `${league.id}:${r.scope}:${r.field}`;
      const now = best.get(key) ?? { value: r.value, holder: r.holder };
      let mine = line[r.field];
      if (r.scope === 'career') {
        mine += total.get(key) ?? 0;
        total.set(key, mine);
      }
      if (mine <= now.value) continue;
      best.set(key, { value: mine, holder: '' });
      if (r.scope === 'career' && broken.has(key)) continue;
      broken.add(key);
      const [label, unit] = LABEL[r.scope][r.field];
      out.push({
        name: `${league.name} ${label} 신기록`,
        detail: `${mine}${unit} · 종전 ${now.holder || '내 기록'} ${now.value}${unit}`,
      });
    }
    return out;
  });
}
