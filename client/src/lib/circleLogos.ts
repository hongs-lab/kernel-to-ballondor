import { CIRCLES } from '@uou-ballon/engine';

// 동아리 id → client/public/circles/ 의 로고 파일. 없는 동아리는 팀 색 도트 방패.
const FILES: Record<string, string> = {
  'circle-pau': 'circle-pau.webp',
  'circle-machine': 'circle-machine.webp',
  'circle-roadstar': 'circle-roadstar.webp',
  'circle-optima': 'circle-optima-dot.svg',
  'circle-manometer': 'circle-manometer.webp',
  'circle-kernel': 'circle-kernel-dot.svg',
  'circle-poleman': 'circle-poleman.webp',
};

const ID_BY_NAME: Record<string, string> = Object.fromEntries(
  CIRCLES.map((c) => [c.name, c.id]),
);

export function circleLogo(
  clubId: string | null | undefined,
  name: string,
): string | null {
  const id = clubId && FILES[clubId] ? clubId : ID_BY_NAME[name];
  const file = id ? FILES[id] : undefined;
  return file ? `${import.meta.env.BASE_URL}circles/${file}` : null;
}
