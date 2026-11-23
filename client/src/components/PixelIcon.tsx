import type { CSSProperties } from 'react';
import { flagArt } from '../pixel/flags';
import type { PixelArt } from '../pixel/grid';
import { iconArt, type IconName } from '../pixel/icons';
import { PixelRuns } from './PixelArt';

interface Common {
  label?: string;
  className?: string;
  style?: CSSProperties;
}

function Art({
  art,
  width,
  height,
  label,
  className,
  style,
}: Common & { art: PixelArt; width: number; height: number }) {
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${art.w} ${art.h}`}
      shapeRendering="crispEdges"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
      style={{ display: 'inline-block', flex: 'none', ...style }}
    >
      <PixelRuns runs={art.runs} />
    </svg>
  );
}

export function PixelIcon({
  name,
  size = 24,
  ...rest
}: Common & { name: IconName; size?: number }) {
  return <Art art={iconArt(name)} width={size} height={size} {...rest} />;
}

export function InlineIcon({
  name,
  size = 14,
  label,
}: {
  name: IconName;
  size?: number;
  label?: string;
}) {
  return (
    <PixelIcon
      name={name}
      size={size}
      label={label}
      style={{ verticalAlign: '-2px' }}
    />
  );
}

export function PixelFlag({
  nation,
  height = 13,
  fallback,
  ...rest
}: Common & { nation: string; height?: number; fallback?: string }) {
  const art = flagArt(nation);
  if (!art) return fallback ? <span>{fallback}</span> : null;
  return (
    <Art
      art={art}
      width={Math.round((height * art.w) / art.h)}
      height={height}
      {...rest}
    />
  );
}
