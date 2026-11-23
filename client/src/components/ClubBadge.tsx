import { UNIVERSITIES } from '@uou-ballon/engine';
import { circleLogo } from '../lib/circleLogos';
import { clubColors } from '../lib/colors';
import { CREST_SIZE, crestRuns } from '../pixel/crest';
import { PixelRuns } from './PixelArt';

const UNI_ID: Readonly<Record<string, string>> = Object.fromEntries(
  UNIVERSITIES.map((u) => [u.name, u.id]),
);

interface Props {
  clubId?: string | null;
  name: string;
  size?: number;
}

export function ClubBadge({ clubId, name, size = 22 }: Props) {
  const [bg, accent] = clubColors(clubId, name);
  const logo = circleLogo(clubId, name);
  if (logo?.endsWith('.svg'))
    return (
      <img
        src={logo}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        style={{ display: 'block', flex: 'none', imageRendering: 'pixelated' }}
      />
    );
  if (logo)
    return (
      <img
        src={logo}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        loading="lazy"
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          background: '#FFFFFF',
          border: `1.5px solid ${bg}`,
          boxSizing: 'border-box',
          flex: 'none',
        }}
      />
    );
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${CREST_SIZE} ${CREST_SIZE}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={{ display: 'block', flex: 'none' }}
    >
      <PixelRuns runs={crestRuns(clubId ?? UNI_ID[name] ?? name, bg, accent)} />
    </svg>
  );
}
