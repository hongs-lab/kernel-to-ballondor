import {
  CIRCLES,
  CIRCLE_BY_ID,
  CLUB_BY_ID,
  SCHOOL_BY_ID,
  SCHOOL_OPPS,
  UNIVERSITIES,
  UOU_COLOR,
  hashSeed,
} from '@uou-ballon/engine';
import { luminance } from '../pixel/grid';

const OPP_PALETTE = [
  '#C8102E',
  '#1D4F91',
  '#5A2D82',
  '#E35205',
  '#0E7C86',
  '#7A1F3D',
  '#3B82C4',
  '#111827',
];

const NAME_COLOR: Record<string, string> = Object.fromEntries([
  ...UNIVERSITIES.map((u) => [u.name, u.c]),
  ...CIRCLES.map((c) => [c.name, c.c]),
  ...Object.values(SCHOOL_OPPS)
    .flatMap((byKind) => Object.values(byKind).flat())
    .map((o) => [o.name, OPP_PALETTE[hashSeed(o.name) % OPP_PALETTE.length]]),
]);

export function clubColor(
  clubId: string | null | undefined,
  name: string,
): string {
  if (clubId && CLUB_BY_ID[clubId]) return CLUB_BY_ID[clubId].c;
  if (clubId && CIRCLE_BY_ID[clubId]) return CIRCLE_BY_ID[clubId].c;
  if (clubId && SCHOOL_BY_ID[clubId]) return SCHOOL_BY_ID[clubId].c;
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
  const second = clubId
    ? (CLUB_BY_ID[clubId]?.c2 ?? SCHOOL_BY_ID[clubId]?.c2)
    : undefined;
  return [first, second ?? defaultSecond(first)];
}
