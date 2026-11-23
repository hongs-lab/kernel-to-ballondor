import {
  MAJOR_BY_ID,
  NATION_BY_ID,
  POSITION_BY_ID,
  formatMoney,
  type CareerSummary,
} from '@uou-ballon/engine';
import { spritePalette, spriteRows } from '../pixel/sprite';
import { keyStatText } from './helpers';
import { playerPhoto } from './photos';

const W = 1080;
const H = 1350;
const C = {
  bg: '#0b0909',
  surface: '#171213',
  raised: '#221a1b',
  sunken: '#120e0f',
  ink: '#f4eeed',
  muted: '#b29d9b',
  leaf: '#e5414b',
  lemon: '#f9e79b',
  photo: '#2a2021',
};

function roundRect(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
}

function text(
  c: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  o: { size: number; weight: number; color: string; maxW?: number },
  family: string,
) {
  let size = o.size;
  c.font = `${o.weight} ${size}px ${family}`;
  while (o.maxW && c.measureText(s).width > o.maxW && size > 18) {
    size -= 2;
    c.font = `${o.weight} ${size}px ${family}`;
  }
  c.fillStyle = o.color;
  c.fillText(s, x, y);
}

function draw(
  c: CanvasRenderingContext2D,
  x: CareerSummary,
  title: string,
  kit: string,
  family: string,
  photo: HTMLImageElement | null,
) {
  c.fillStyle = C.bg;
  c.fillRect(0, 0, W, H);
  roundRect(c, 48, 48, W - 96, H - 96, 44, C.surface);
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  text(
    c,
    '커널에서 발롱까지',
    104,
    132,
    { size: 32, weight: 700, color: C.leaf },
    family,
  );

  if (photo) {
    roundRect(c, 104, 168, 300, 300, 36, C.photo);
    const h = 270;
    const w = (photo.naturalWidth * h) / photo.naturalHeight;
    c.drawImage(photo, 104 + (300 - w) / 2, 168 + 15, w, h);
  } else {
    roundRect(c, 104, 168, 300, 300, 36, C.sunken);
    const rows = spriteRows(x.avatar, 'stand', x.number);
    const pal = spritePalette(x.avatar, kit);
    const px = 8;
    const ox = 104 + (300 - 24 * px) / 2;
    const oy = 168 + (300 - rows.length * px) / 2;
    rows.forEach((row, ry) => {
      [...row].forEach((ch, rx) => {
        const col = pal[ch];
        if (ch === '.' || !col) return;
        c.fillStyle = col;
        c.fillRect(ox + rx * px, oy + ry * px, px, px);
      });
    });
  }

  const left = 440;
  text(
    c,
    title,
    left,
    236,
    { size: 34, weight: 700, color: C.leaf, maxW: 540 },
    family,
  );
  text(
    c,
    x.name,
    left,
    326,
    { size: 76, weight: 800, color: C.ink, maxW: 400 },
    family,
  );
  const nameW = c.measureText(x.name).width;
  text(
    c,
    `#${x.number}`,
    left + nameW + 18,
    326,
    { size: 44, weight: 800, color: C.muted },
    family,
  );
  text(
    c,
    [
      POSITION_BY_ID[x.position].name,
      NATION_BY_ID[x.nationality]?.name,
      `울산대 ${MAJOR_BY_ID[x.major]?.name ?? ''}`,
    ]
      .filter(Boolean)
      .join(' · '),
    left,
    384,
    { size: 28, weight: 600, color: C.muted, maxW: 540 },
    family,
  );

  const stats: [string, number, boolean][] = [
    ['발롱도르', x.ballon, x.ballon > 0],
    ['최고 OVR', x.peak, false],
    ['우승', x.titles, false],
    ['개인상', x.awards, false],
  ];
  const gap = 16;
  const bw = (W - 208 - gap * 3) / 4;
  stats.forEach(([label, value, gold], i) => {
    const bx = 104 + i * (bw + gap);
    roundRect(c, bx, 512, bw, 184, 28, C.raised);
    c.textAlign = 'center';
    text(
      c,
      String(value),
      bx + bw / 2,
      620,
      { size: 84, weight: 800, color: gold ? C.lemon : C.ink },
      family,
    );
    text(
      c,
      label,
      bx + bw / 2,
      668,
      { size: 28, weight: 600, color: C.muted },
      family,
    );
    c.textAlign = 'left';
  });

  const lines: [string, string][] = [
    ['프로 통산 (A매치 포함)', `${x.apps}경기 · ${keyStatText(x.position, x)}`],
    ['평균 평점', x.avgRating.toFixed(2)],
    ['대표 구단', x.clubName],
    ['거친 구단', `${x.clubs}곳${x.oneClub ? ' · 원클럽맨' : ''}`],
    ['A매치', `${x.caps}경기`],
  ];
  if ((x.runnerUps ?? 0) > 0) lines.push(['준우승', `${x.runnerUps}회`]);
  if ((x.topFee ?? 0) > 0) lines.push(['최고 이적료', formatMoney(x.topFee)]);
  const top = 790 + (7 - lines.length) * 31;
  lines.forEach(([k, v], i) => {
    const ly = top + i * 62;
    text(c, k, 104, ly, { size: 30, weight: 600, color: C.muted }, family);
    c.textAlign = 'right';
    text(
      c,
      v,
      W - 104,
      ly,
      { size: 30, weight: 700, color: C.ink, maxW: 560 },
      family,
    );
    c.textAlign = 'left';
  });

  c.textAlign = 'center';
  text(
    c,
    `${x.retiredAge}세 은퇴 · 프로 ${x.seasons}시즌`,
    W / 2,
    H - 96,
    { size: 28, weight: 600, color: C.muted },
    family,
  );
}

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  const img = new Image();
  img.src = src;
  try {
    await img.decode();
    return img;
  } catch {
    return null;
  }
}

export async function saveCardImage(
  summary: CareerSummary,
  title: string,
  kit: string,
): Promise<void> {
  const family =
    getComputedStyle(document.documentElement)
      .getPropertyValue('--font-ui')
      .trim() || 'sans-serif';
  await Promise.all(
    ['600', '700', '800'].map((w) =>
      document.fonts.load(`${w} 40px ${family}`).catch(() => []),
    ),
  );
  const src = playerPhoto(summary.circle, summary.name);
  const photo = src ? await loadImage(src) : null;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('이미지를 그리지 못했어요.');
  draw(c, summary, title, kit, family, photo);
  const blob = await new Promise<Blob | null>((res) =>
    canvas.toBlob(res, 'image/png'),
  );
  if (!blob) throw new Error('이미지를 만들지 못했어요.');
  const file = new File([blob], `커널에서발롱까지-${summary.name}.png`, {
    type: 'image/png',
  });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `${summary.name} 커리어` });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
