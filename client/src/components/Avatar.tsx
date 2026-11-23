import { memo, useMemo } from 'react';
import type { Avatar as AvatarSpec } from '@uou-ballon/engine';
import {
  SPRITE_W,
  spritePalette,
  spriteRows,
  type Pose,
} from '../pixel/sprite';
import { rowsToRuns } from '../pixel/grid';
import { playerPhoto } from '../lib/photos';
import { PixelRuns } from './PixelArt';

const BUST_ROWS = 21;
const FULL_ROWS = 34;

interface Props {
  spec: AvatarSpec;
  kit?: string;
  size?: number;
  title?: string;
  pose?: Pose;
  crop?: 'full' | 'bust';
  number?: number;
  who?: { circle: string; name: string };
}

function AvatarImpl(props: Props) {
  const { who, size = 64, crop = 'full', title } = props;
  const photo = who && playerPhoto(who.circle, who.name);
  if (!photo) return <Sprite {...props} />;
  const bust = crop === 'bust';
  return (
    <img
      src={photo}
      alt={title ?? '선수'}
      width={size}
      height={bust ? size : (size * FULL_ROWS) / SPRITE_W}
      draggable={false}
      style={{
        display: 'block',
        flex: 'none',
        objectFit: bust ? 'cover' : 'contain',
        objectPosition: bust ? '50% 0' : '50% 100%',
        ...(bust && { background: 'var(--photo)', borderRadius: 10 }),
      }}
    />
  );
}

function Sprite({
  spec,
  kit = '#00A05A',
  size = 64,
  title,
  pose = 'stand',
  crop = 'full',
  number,
}: Props) {
  const runs = useMemo(() => {
    let rows = spriteRows(spec, pose, number);
    if (crop === 'bust') rows = rows.slice(0, BUST_ROWS);
    return { list: rowsToRuns(rows, spritePalette(spec, kit)), h: rows.length };
  }, [spec, kit, pose, crop, number]);
  return (
    <svg
      width={size}
      height={(size * runs.h) / SPRITE_W}
      viewBox={`0 0 ${SPRITE_W} ${runs.h}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={title ?? '픽셀 선수'}
      style={{ display: 'block', flex: 'none' }}
    >
      <PixelRuns runs={runs.list} />
    </svg>
  );
}

export const Avatar = memo(AvatarImpl);
