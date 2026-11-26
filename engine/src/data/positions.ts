import type {
  ActionKey,
  AttrKey,
  Position,
  PositionGroup,
  StatKey,
} from '../types.ts';

export interface PositionDef {
  id: Position;
  name: string;
  group: PositionGroup;
}

export const POSITIONS: PositionDef[] = [
  { id: 'ST', name: '스트라이커', group: 'attack' },
  { id: 'LW', name: '왼쪽 윙어', group: 'attack' },
  { id: 'RW', name: '오른쪽 윙어', group: 'attack' },
  { id: 'CAM', name: '공격형 미드필더', group: 'midfield' },
  { id: 'CM', name: '중앙 미드필더', group: 'midfield' },
  { id: 'CDM', name: '수비형 미드필더', group: 'midfield' },
  { id: 'LB', name: '왼쪽 풀백', group: 'defense' },
  { id: 'CB', name: '센터백', group: 'defense' },
  { id: 'RB', name: '오른쪽 풀백', group: 'defense' },
  { id: 'GK', name: '골키퍼', group: 'keeper' },
];

export const POSITION_BY_ID = Object.fromEntries(
  POSITIONS.map((p) => [p.id, p]),
) as Record<Position, PositionDef>;

export const OUTFIELD_KEYS: AttrKey[] = [
  'pace',
  'shooting',
  'passing',
  'dribbling',
  'defending',
  'physical',
];

export const GK_KEYS: AttrKey[] = [
  'diving',
  'handling',
  'kicking',
  'reflexes',
  'positioning',
  'pace',
];

export const ATTR_LABEL: Record<AttrKey, string> = {
  pace: '스피드',
  shooting: '슈팅',
  passing: '패스',
  dribbling: '드리블',
  defending: '수비',
  physical: '피지컬',
  diving: '다이빙',
  handling: '핸들링',
  kicking: '킥',
  reflexes: '반응속도',
  positioning: '위치선정',
};

export const GK_EQUIV: Partial<Record<AttrKey, AttrKey>> = {
  pace: 'pace',
  shooting: 'reflexes',
  passing: 'kicking',
  dribbling: 'handling',
  defending: 'positioning',
  physical: 'diving',
};

export function keysFor(position: Position): AttrKey[] {
  return position === 'GK' ? GK_KEYS : OUTFIELD_KEYS;
}

export const WEIGHTS: Record<Position, Partial<Record<AttrKey, number>>> = {
  ST: {
    shooting: 0.32,
    dribbling: 0.18,
    pace: 0.16,
    physical: 0.16,
    passing: 0.13,
    defending: 0.05,
  },
  LW: {
    pace: 0.25,
    dribbling: 0.27,
    shooting: 0.2,
    passing: 0.18,
    physical: 0.05,
    defending: 0.05,
  },
  RW: {
    pace: 0.25,
    dribbling: 0.27,
    shooting: 0.2,
    passing: 0.18,
    physical: 0.05,
    defending: 0.05,
  },
  CAM: {
    passing: 0.3,
    dribbling: 0.26,
    shooting: 0.2,
    pace: 0.1,
    physical: 0.06,
    defending: 0.08,
  },
  CM: {
    passing: 0.3,
    defending: 0.18,
    dribbling: 0.17,
    physical: 0.15,
    shooting: 0.1,
    pace: 0.1,
  },
  CDM: {
    defending: 0.34,
    passing: 0.24,
    physical: 0.22,
    pace: 0.1,
    dribbling: 0.06,
    shooting: 0.04,
  },
  LB: {
    defending: 0.3,
    pace: 0.25,
    passing: 0.16,
    physical: 0.15,
    dribbling: 0.1,
    shooting: 0.04,
  },
  RB: {
    defending: 0.3,
    pace: 0.25,
    passing: 0.16,
    physical: 0.15,
    dribbling: 0.1,
    shooting: 0.04,
  },
  CB: {
    defending: 0.44,
    physical: 0.3,
    pace: 0.1,
    passing: 0.1,
    dribbling: 0.03,
    shooting: 0.03,
  },
  GK: {
    reflexes: 0.25,
    diving: 0.22,
    handling: 0.2,
    positioning: 0.2,
    kicking: 0.09,
    pace: 0.04,
  },
};

// 새 게임에서 고르는 집중 육성 후보(포지션 OVR 가중치 상위). 후보 수를 바꾸려면 slice 의 5 를 고친다.
export function focusCandidates(position: Position): AttrKey[] {
  const keys = keysFor(position);
  const w = WEIGHTS[position];
  return keys
    .slice()
    .sort(
      (a, b) => (w[b] ?? 0) - (w[a] ?? 0) || keys.indexOf(a) - keys.indexOf(b),
    )
    .slice(0, 5);
}

export interface StyleDef {
  id: string;
  name: string;
  tags: string;
  emphasis: Partial<Record<AttrKey, number>>;
  goal: number;
  assist: number;
}

export const STYLES: Record<Position, StyleDef[]> = {
  ST: [
    {
      id: 'poacher',
      name: '포처',
      tags: '슈팅 · 위치 선정',
      emphasis: { shooting: 1, pace: 0.4 },
      goal: 1.25,
      assist: 0.7,
    },
    {
      id: 'target',
      name: '타깃맨',
      tags: '피지컬 · 슈팅 · 공중볼',
      emphasis: { physical: 1, shooting: 0.6 },
      goal: 1.1,
      assist: 0.9,
    },
    {
      id: 'second',
      name: '세컨드 스트라이커',
      tags: '드리블 · 스피드 · 패스',
      emphasis: { dribbling: 0.8, passing: 0.6, pace: 0.5 },
      goal: 0.95,
      assist: 1.3,
    },
    {
      id: 'presser',
      name: '전방 압박형',
      tags: '스피드 · 활동량 · 수비 가담',
      emphasis: { pace: 0.8, defending: 0.6, physical: 0.4 },
      goal: 0.95,
      assist: 1,
    },
  ],
  LW: [
    {
      id: 'inside',
      name: '인사이드 포워드',
      tags: '슈팅 · 드리블 · 컷인',
      emphasis: { shooting: 0.9, dribbling: 0.7 },
      goal: 1.25,
      assist: 0.85,
    },
    {
      id: 'crosser',
      name: '크로스 윙어',
      tags: '패스 · 스피드 · 크로스',
      emphasis: { passing: 0.9, pace: 0.7 },
      goal: 0.8,
      assist: 1.35,
    },
    {
      id: 'speedster',
      name: '스피드 스타',
      tags: '스피드 · 드리블 · 침투',
      emphasis: { pace: 1, dribbling: 0.6 },
      goal: 1.05,
      assist: 1.05,
    },
  ],
  RW: [
    {
      id: 'inside',
      name: '인사이드 포워드',
      tags: '슈팅 · 드리블 · 컷인',
      emphasis: { shooting: 0.9, dribbling: 0.7 },
      goal: 1.25,
      assist: 0.85,
    },
    {
      id: 'crosser',
      name: '크로스 윙어',
      tags: '패스 · 스피드 · 크로스',
      emphasis: { passing: 0.9, pace: 0.7 },
      goal: 0.8,
      assist: 1.35,
    },
    {
      id: 'speedster',
      name: '스피드 스타',
      tags: '스피드 · 드리블 · 침투',
      emphasis: { pace: 1, dribbling: 0.6 },
      goal: 1.05,
      assist: 1.05,
    },
  ],
  CAM: [
    {
      id: 'playmaker',
      name: '플레이메이커',
      tags: '패스 · 시야 · 볼 키핑',
      emphasis: { passing: 1, dribbling: 0.5 },
      goal: 0.85,
      assist: 1.35,
    },
    {
      id: 'shadow',
      name: '섀도 스트라이커',
      tags: '슈팅 · 침투 · 마무리',
      emphasis: { shooting: 0.9, dribbling: 0.5, pace: 0.3 },
      goal: 1.35,
      assist: 0.85,
    },
    {
      id: 'free',
      name: '프리롤 테크니션',
      tags: '드리블 · 스피드 · 탈압박',
      emphasis: { dribbling: 1, pace: 0.5 },
      goal: 1.05,
      assist: 1.1,
    },
  ],
  CM: [
    {
      id: 'deep',
      name: '딥라잉 플레이메이커',
      tags: '패스 · 시야 · 템포',
      emphasis: { passing: 1, defending: 0.3 },
      goal: 0.7,
      assist: 1.3,
    },
    {
      id: 'b2b',
      name: '박스 투 박스',
      tags: '피지컬 · 활동량 · 중거리',
      emphasis: { physical: 0.8, shooting: 0.5, defending: 0.4 },
      goal: 1.25,
      assist: 0.95,
    },
    {
      id: 'mezzala',
      name: '메짤라',
      tags: '드리블 · 패스 · 하프스페이스',
      emphasis: { dribbling: 0.8, passing: 0.6 },
      goal: 1.1,
      assist: 1.15,
    },
  ],
  CDM: [
    {
      id: 'anchor',
      name: '앵커',
      tags: '수비 · 피지컬 · 위치 선정',
      emphasis: { defending: 1, physical: 0.6 },
      goal: 0.8,
      assist: 0.8,
    },
    {
      id: 'regista',
      name: '레지스타',
      tags: '패스 · 롱볼 · 빌드업',
      emphasis: { passing: 1, defending: 0.5 },
      goal: 0.85,
      assist: 1.4,
    },
    {
      id: 'winner',
      name: '볼 위닝 미드필더',
      tags: '태클 · 스피드 · 압박',
      emphasis: { defending: 0.9, pace: 0.6 },
      goal: 0.9,
      assist: 0.9,
    },
  ],
  LB: [
    {
      id: 'attacking',
      name: '공격형 풀백',
      tags: '스피드 · 크로스 · 오버래핑',
      emphasis: { pace: 0.8, passing: 0.7 },
      goal: 0.9,
      assist: 1.35,
    },
    {
      id: 'stopper',
      name: '수비형 풀백',
      tags: '수비 · 피지컬 · 대인 방어',
      emphasis: { defending: 1, physical: 0.5 },
      goal: 0.8,
      assist: 0.8,
    },
    {
      id: 'inverted',
      name: '인버티드 풀백',
      tags: '패스 · 드리블 · 빌드업',
      emphasis: { passing: 0.8, dribbling: 0.6 },
      goal: 1,
      assist: 1.15,
    },
  ],
  RB: [
    {
      id: 'attacking',
      name: '공격형 풀백',
      tags: '스피드 · 크로스 · 오버래핑',
      emphasis: { pace: 0.8, passing: 0.7 },
      goal: 0.9,
      assist: 1.35,
    },
    {
      id: 'stopper',
      name: '수비형 풀백',
      tags: '수비 · 피지컬 · 대인 방어',
      emphasis: { defending: 1, physical: 0.5 },
      goal: 0.8,
      assist: 0.8,
    },
    {
      id: 'inverted',
      name: '인버티드 풀백',
      tags: '패스 · 드리블 · 빌드업',
      emphasis: { passing: 0.8, dribbling: 0.6 },
      goal: 1,
      assist: 1.15,
    },
  ],
  CB: [
    {
      id: 'stopper',
      name: '스토퍼',
      tags: '수비 · 피지컬 · 공중볼',
      emphasis: { defending: 0.8, physical: 0.9 },
      goal: 1.2,
      assist: 0.8,
    },
    {
      id: 'ballplaying',
      name: '볼 플레잉 센터백',
      tags: '패스 · 빌드업 · 수비',
      emphasis: { passing: 0.9, defending: 0.6 },
      goal: 0.9,
      assist: 1.3,
    },
    {
      id: 'cover',
      name: '커버형 센터백',
      tags: '스피드 · 수비 · 뒷공간',
      emphasis: { pace: 0.9, defending: 0.7 },
      goal: 0.9,
      assist: 0.9,
    },
  ],
  GK: [
    {
      id: 'sweeper',
      name: '스위퍼 키퍼',
      tags: '스피드 · 킥 · 빌드업',
      emphasis: { pace: 0.8, kicking: 0.8 },
      goal: 1,
      assist: 1.5,
    },
    {
      id: 'shotstopper',
      name: '슈퍼 세이버',
      tags: '반응속도 · 다이빙',
      emphasis: { reflexes: 1, diving: 0.7 },
      goal: 1,
      assist: 0.8,
    },
    {
      id: 'steady',
      name: '안정형 골키퍼',
      tags: '핸들링 · 위치선정',
      emphasis: { handling: 1, positioning: 0.8 },
      goal: 1,
      assist: 1,
    },
  ],
};

export function styleOf(position: Position, id: string): StyleDef {
  return STYLES[position].find((s) => s.id === id) ?? STYLES[position][0];
}

export const SHARE: Record<Position, { goal: number; assist: number }> = {
  ST: { goal: 0.3, assist: 0.11 },
  LW: { goal: 0.18, assist: 0.17 },
  RW: { goal: 0.18, assist: 0.17 },
  CAM: { goal: 0.14, assist: 0.2 },
  CM: { goal: 0.075, assist: 0.12 },
  CDM: { goal: 0.04, assist: 0.075 },
  LB: { goal: 0.025, assist: 0.09 },
  RB: { goal: 0.025, assist: 0.09 },
  CB: { goal: 0.045, assist: 0.03 },
  GK: { goal: 0, assist: 0.006 },
};

export const ACTION_KEYS: readonly ActionKey[] = [
  'chances',
  'dribbles',
  'tackles',
  'interceptions',
  'blocks',
];

export const ACTION_RATE: Record<Position, Record<ActionKey, number>> = {
  ST: {
    chances: 0.9,
    dribbles: 0.9,
    tackles: 0.4,
    interceptions: 0.2,
    blocks: 0.1,
  },
  LW: {
    chances: 1.5,
    dribbles: 2,
    tackles: 0.7,
    interceptions: 0.4,
    blocks: 0.1,
  },
  RW: {
    chances: 1.5,
    dribbles: 2,
    tackles: 0.7,
    interceptions: 0.4,
    blocks: 0.1,
  },
  CAM: {
    chances: 2,
    dribbles: 1.4,
    tackles: 0.8,
    interceptions: 0.5,
    blocks: 0.1,
  },
  CM: {
    chances: 1.2,
    dribbles: 0.8,
    tackles: 1.6,
    interceptions: 1.1,
    blocks: 0.3,
  },
  CDM: {
    chances: 0.7,
    dribbles: 0.4,
    tackles: 2.4,
    interceptions: 1.7,
    blocks: 0.5,
  },
  LB: {
    chances: 1,
    dribbles: 0.7,
    tackles: 2,
    interceptions: 1.3,
    blocks: 0.5,
  },
  RB: {
    chances: 1,
    dribbles: 0.7,
    tackles: 2,
    interceptions: 1.3,
    blocks: 0.5,
  },
  CB: {
    chances: 0.2,
    dribbles: 0.2,
    tackles: 1.6,
    interceptions: 1.9,
    blocks: 1,
  },
  GK: { chances: 0, dribbles: 0, tackles: 0, interceptions: 0, blocks: 0 },
};

export const ACTION_ATTR: Record<ActionKey, [AttrKey, AttrKey]> = {
  chances: ['passing', 'dribbling'],
  dribbles: ['dribbling', 'pace'],
  tackles: ['defending', 'physical'],
  interceptions: ['defending', 'pace'],
  blocks: ['defending', 'physical'],
};

export const ACTION_WEIGHT: Record<
  Position,
  Partial<Record<ActionKey, number>>
> = {
  ST: { chances: 0.1, dribbles: 0.04 },
  LW: { chances: 0.12, dribbles: 0.1 },
  RW: { chances: 0.12, dribbles: 0.1 },
  CAM: { chances: 0.14, dribbles: 0.05 },
  CM: { chances: 0.14, tackles: 0.1, interceptions: 0.1 },
  CDM: { chances: 0.08, tackles: 0.16, interceptions: 0.22, blocks: 0.14 },
  LB: { chances: 0.1, tackles: 0.14, interceptions: 0.14, blocks: 0.12 },
  RB: { chances: 0.1, tackles: 0.14, interceptions: 0.14, blocks: 0.12 },
  CB: { tackles: 0.12, interceptions: 0.2, blocks: 0.25 },
  GK: {},
};

export const STAT_LABEL: Record<StatKey, string> = {
  goals: '골',
  assists: '도움',
  chances: '기회 창출',
  dribbles: '드리블 돌파',
  tackles: '태클',
  interceptions: '가로채기',
  blocks: '블록',
  saves: '선방',
  cleanSheets: '무실점',
};

export const KEY_STATS: Record<Position, StatKey[]> = {
  ST: ['goals', 'assists', 'chances'],
  LW: ['goals', 'assists', 'dribbles'],
  RW: ['goals', 'assists', 'dribbles'],
  CAM: ['chances', 'assists', 'goals'],
  CM: ['chances', 'assists', 'tackles'],
  CDM: ['interceptions', 'tackles', 'chances'],
  LB: ['tackles', 'interceptions', 'chances'],
  RB: ['tackles', 'interceptions', 'chances'],
  CB: ['interceptions', 'blocks', 'tackles'],
  GK: ['saves', 'cleanSheets'],
};

export const SWITCHES: Partial<Record<Position, Position[]>> = {
  ST: ['LW', 'RW', 'CAM'],
  LW: ['ST', 'RW', 'LB'],
  RW: ['ST', 'LW', 'RB'],
  CAM: ['CM', 'ST'],
  CM: ['CDM', 'CAM'],
  CDM: ['CB', 'CM'],
  LB: ['LW', 'CB'],
  RB: ['RW', 'CB'],
  CB: ['CDM'],
};
