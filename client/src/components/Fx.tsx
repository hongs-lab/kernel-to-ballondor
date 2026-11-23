import { useMemo, type CSSProperties } from 'react';
import { seeded } from '../lib/motion';
import fx from './fx.module.css';

type Vars = CSSProperties & Record<`--${string}`, string | number>;

export function Beams({
  fast,
  strength = 0.6,
  top = '40%',
}: {
  fast?: boolean;
  strength?: number;
  top?: string;
}) {
  const style: Vars = { '--beam': strength, '--beam-top': top };
  return (
    <span
      className={fast ? fx.beamsFast : fx.beams}
      style={style}
      aria-hidden="true"
    />
  );
}

export function Pillars() {
  return (
    <>
      <span className={fx.pillarL} aria-hidden="true" />
      <span className={fx.pillarR} aria-hidden="true" />
    </>
  );
}

export function Burst({
  colors,
  count = 28,
  spread = 150,
  seed = 1,
  at = '50%',
}: {
  colors: readonly string[];
  count?: number;
  spread?: number;
  seed?: number;
  at?: string;
}) {
  const parts = useMemo(() => {
    const r = seeded(seed);
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + r() * 0.5;
      const dist = spread * (0.45 + r() * 0.65);
      return {
        x: Math.round(Math.cos(a) * dist),
        y: Math.round(Math.sin(a) * dist),
        s: 4 + Math.floor(r() * 3) * 2,
        c: colors[Math.floor(r() * colors.length)],
        d: Math.round(r() * 120),
        t: 700 + Math.round(r() * 500),
      };
    });
  }, [colors, count, spread, seed]);
  const style: Vars = { '--at': at };
  return (
    <span className={fx.burst} style={style} aria-hidden="true">
      {parts.map((p, i) => {
        const v: Vars = {
          '--x': `${p.x}px`,
          '--y': `${p.y}px`,
          '--s': `${p.s}px`,
          '--c': p.c,
          '--d': `${p.d}ms`,
          '--t': `${p.t}ms`,
        };
        return <span key={i} className={fx.spark} style={v} />;
      })}
    </span>
  );
}

export function Confetti({
  colors,
  count = 70,
  seed = 7,
  loop,
}: {
  colors: readonly string[];
  count?: number;
  seed?: number;
  loop?: boolean;
}) {
  const parts = useMemo(() => {
    const r = seeded(seed);
    return Array.from({ length: count }, () => {
      const big = r() < 0.35;
      return {
        x: `${Math.round(r() * 100)}%`,
        w: big ? 8 : 6,
        h: big ? 12 : 6,
        c: colors[Math.floor(r() * colors.length)],
        t: 2200 + Math.round(r() * 1800),
        d: Math.round(r() * 1600),
        sway: Math.round((r() - 0.5) * 120),
        rot: Math.round((r() - 0.5) * 900),
      };
    });
  }, [colors, count, seed]);
  return (
    <span className={fx.confetti} aria-hidden="true">
      {parts.map((p, i) => {
        const v: Vars = {
          '--x': p.x,
          '--w': `${p.w}px`,
          '--h': `${p.h}px`,
          '--c': p.c,
          '--t': `${p.t}ms`,
          '--d': `${p.d}ms`,
          '--sway': `${p.sway}px`,
          '--r': `${p.rot}deg`,
        };
        return (
          <span key={i} className={loop ? fx.pieceLoop : fx.piece} style={v} />
        );
      })}
    </span>
  );
}

export function Ring({ color, at = '50%' }: { color?: string; at?: string }) {
  const style: Vars = { '--at': at };
  if (color) style['--c'] = color;
  return <span className={fx.ring} style={style} aria-hidden="true" />;
}

export function Flash() {
  return <span className={fx.flash} aria-hidden="true" />;
}
