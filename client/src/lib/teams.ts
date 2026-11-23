import {
  ATTR_LABEL,
  CIRCLE_BY_ID,
  trackTrain,
  type AttrKey,
  type CircleDef,
  type Position,
} from '@uou-ballon/engine';

export interface TeamLook {
  bg: string;
  bg2: string;
  accent: string;
  ink: string;
}

const LOOKS: Record<string, TeamLook> = {
  'circle-kernel': {
    bg: '#141C26',
    bg2: '#24364C',
    accent: '#F0675D',
    ink: '#F3F5EE',
  },
  'circle-optima': {
    bg: '#2A1A39',
    bg2: '#5A3A78',
    accent: '#D7B8F0',
    ink: '#FAF5FD',
  },
};

export function teamLook(id: string): TeamLook {
  const c = CIRCLE_BY_ID[id]?.c ?? '#2C3D28';
  return (
    LOOKS[id] ?? { bg: '#16241B', bg2: c, accent: '#F9E79B', ink: '#F3F5EE' }
  );
}

export function teamLines(team: CircleDef): { label: string; value: number }[] {
  const st = team.style;
  return [
    { label: '공격', value: team.s + (st?.atk ?? 0) },
    { label: '중원', value: team.s },
    { label: '수비', value: team.s + (st?.def ?? 0) },
  ];
}

export function trackGrowsText(trackId: string, position: Position): string {
  const labels = (Object.keys(trackTrain(trackId, position)) as AttrKey[]).map(
    (k) => ATTR_LABEL[k],
  );
  const last = labels[labels.length - 1] ?? '';
  return `${labels.join('·')}${subjectJosa(last)} 더 잘 자라요`;
}

function hasBatchim(word: string): boolean {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return true;
  return code % 28 !== 0;
}

export function subjectJosa(word: string): string {
  return hasBatchim(word) ? '이' : '가';
}

export function topicJosa(word: string): string {
  return hasBatchim(word) ? '은' : '는';
}

export function teamKoName(team: CircleDef): string {
  return team.id === 'circle-optima' ? '옵티마' : team.name;
}
