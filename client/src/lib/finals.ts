import type { CompLine, MatchLog, SeasonRecord } from '@uou-ballon/engine';
import { clubColor } from './colors';
import { finalGame } from './helpers';

export interface FinalInfo {
  comp: string;
  team: string;
  kit: string;
  game: MatchLog;
  seed: string;
}

export function finalInfo(rec: SeasonRecord, line: CompLine): FinalInfo | null {
  const game = finalGame(line);
  if (!game) return null;
  return {
    comp: line.name,
    team: line.team,
    kit: line.kind === 'national' ? '#d7303c' : clubColor(rec.clubId, rec.team),
    game,
    seed: `${rec.year}:${line.id}:${game.opp}`,
  };
}

export function seasonFinals(
  rec: SeasonRecord,
): (FinalInfo & { step: number })[] {
  const out: (FinalInfo & { step: number })[] = [];
  for (const line of [...rec.comps, ...rec.national]) {
    const info = finalInfo(rec, line);
    if (!info || info.game.minutes <= 0) continue;
    const m = rec.moments.find((x) => x.text.startsWith(`${line.name} 결승 `));
    out.push({ ...info, step: m?.step ?? rec.months.length - 1 });
  }
  return out.sort((a, b) => a.step - b.step);
}
