import type { AttrKey, Position } from '../types.ts';
import { GK_EQUIV, WEIGHTS } from './positions.ts';

// 1학년이 끝나면 고르는 트랙 (TRACK_MAJOR 전공 학생만). train 은 능력치별 성장 몫(0.2 = +20%).
// 바꾸면 ENGINE_VERSION 을 올린다. 트랙 아이콘은 client/src/pixel/icons.ts 의 TRACK_ICON.
export const TRACK_MAJOR = 'it';

export interface TrackDef {
  id: string;
  name: string;
  desc: string;
  train: Partial<Record<AttrKey, number>>;
}

export const TRACKS: TrackDef[] = [
  {
    id: 'computer',
    name: '컴퓨터공학',
    desc: '코드를 짜듯 빈틈없이 공을 이어 줘요',
    train: { passing: 0.2, dribbling: 0.1 },
  },
  {
    id: 'ict',
    name: '산업ICT공학',
    desc: '센서로 잰 기록을 보며 스프린트를 다듬어요',
    train: { pace: 0.2, dribbling: 0.1 },
  },
  {
    id: 'ai',
    name: '인공지능',
    desc: '상대 움직임을 예측해 패스 길을 먼저 끊어요',
    train: { defending: 0.2, passing: 0.1 },
  },
  {
    id: 'safety',
    name: '산업안전공학',
    desc: '몸을 다치지 않게 쓰는 법을 익혀 몸싸움에 강해져요',
    train: { physical: 0.2, defending: 0.1 },
  },
  {
    id: 'math',
    name: '데이터응용수학',
    desc: '각도와 확률을 계산해 골문 구석을 노려요',
    train: { shooting: 0.2, pace: 0.1 },
  },
];

export const TRACK_BY_ID: Record<string, TrackDef> = Object.fromEntries(
  TRACKS.map((t) => [t.id, t]),
);

export function posTrain(
  train: Partial<Record<AttrKey, number>>,
  position: Position,
): Partial<Record<AttrKey, number>> {
  const out: Partial<Record<AttrKey, number>> = {};
  for (const [k, v] of Object.entries(train)) {
    const key = position === 'GK' ? (GK_EQUIV[k as AttrKey] ?? k) : k;
    out[key as AttrKey] = (out[key as AttrKey] ?? 0) + v;
  }
  return out;
}

export function trackTrain(
  id: string,
  position: Position,
): Partial<Record<AttrKey, number>> {
  return posTrain(TRACK_BY_ID[id]?.train ?? {}, position);
}

export function bestTrack(position: Position): TrackDef {
  const w = WEIGHTS[position];
  const fit = (t: TrackDef) =>
    Object.entries(trackTrain(t.id, position)).reduce(
      (sum, [k, v]) => sum + (w[k as AttrKey] ?? 0) * v,
      0,
    );
  return TRACKS.reduce((best, t) => (fit(t) > fit(best) ? t : best));
}
