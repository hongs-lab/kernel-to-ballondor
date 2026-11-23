import { ROSTER } from '@uou-ballon/engine';

function byId(files: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(files).map(([path, url]) => [
      path.slice(path.lastIndexOf('/') + 1, -'.webp'.length),
      url,
    ]),
  );
}

// 명단 선수 그림: assets/players/<명단 id>.webp (앞모습), back/ (등번호 뒷모습), ballon/ (발롱도르).
// 배경 없는 그림을 지금 그림들과 같은 크기로 맞춰 넣으면 저절로 쓰인다.
const PHOTO = byId(
  import.meta.glob<string>('../assets/players/*.webp', {
    eager: true,
    import: 'default',
  }),
);

const BACK = byId(
  import.meta.glob<string>('../assets/players/back/*.webp', {
    eager: true,
    import: 'default',
  }),
);

const BALLON = byId(
  import.meta.glob<string>('../assets/players/ballon/*.webp', {
    eager: true,
    import: 'default',
  }),
);

export function playerBack(id: string): string | undefined {
  return BACK[id];
}

export function playerBallon(id: string): string | undefined {
  return BALLON[id];
}
export function playerPhoto(circle: string, name: string): string | undefined {
  const p = ROSTER.find((r) => r.team === circle && r.name === name);
  return p && PHOTO[p.id];
}
