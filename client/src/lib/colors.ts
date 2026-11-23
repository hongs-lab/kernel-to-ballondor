import {
  CIRCLES,
  CIRCLE_BY_ID,
  CLUB_BY_ID,
  UNIVERSITIES,
  UOU_COLOR,
} from '@uou-ballon/engine';
import { luminance } from '../pixel/grid';

const NAME_COLOR: Record<string, string> = Object.fromEntries([
  ...UNIVERSITIES.map((u) => [u.name, u.c]),
  ...CIRCLES.map((c) => [c.name, c.c]),
]);

export function clubColor(
  clubId: string | null | undefined,
  name: string,
): string {
  if (clubId && CLUB_BY_ID[clubId]) return CLUB_BY_ID[clubId].c;
  if (clubId && CIRCLE_BY_ID[clubId]) return CIRCLE_BY_ID[clubId].c;
  return NAME_COLOR[name] ?? UOU_COLOR;
}

export function defaultSecond(color: string): string {
  return luminance(color) > 0.65 ? '#111827' : '#FFFFFF';
}

export function clubColors(
  clubId: string | null | undefined,
  name: string,
): [string, string] {
  const first = clubColor(clubId, name);
  const second = clubId ? CLUB_BY_ID[clubId]?.c2 : undefined;
  return [first, second ?? defaultSecond(first)];
}
