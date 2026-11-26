import {
  ATTR_LABEL,
  keysFor,
  type Attrs,
  type Position,
} from '@uou-ballon/engine';
import { useTween } from '../lib/motion';
import s from './statSummary.module.css';

const STAGGER = 0.07;
const W = 260;
const H = 224;
const CX = W / 2;
const CY = H / 2;
const R = 80;

const ease = (t: number) => 1 - (1 - t) ** 3;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

function point(i: number, n: number, v: number, top: number): [number, number] {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const d = (R * Math.max(0, v)) / top;
  return [CX + d * Math.cos(a), CY + d * Math.sin(a)];
}

function shape(list: [number, number][]): string {
  return list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

export function StatSummary({
  position,
  from,
  to,
}: {
  position: Position;
  from: Attrs;
  to: Attrs;
}) {
  const keys = keysFor(position);
  const n = keys.length;
  const raw = useTween(1500);
  const rows = keys.map((k, i) => {
    const a = Math.round(from[k]);
    const b = Math.round(to[k]);
    const p = ease(clamp01((raw - i * STAGGER) / (1 - (n - 1) * STAGGER)));
    const cur = a + (b - a) * p;
    return { k, a, b, d: b - a, cur, now: Math.round(cur) };
  });
  const ups = rows.filter((r) => r.d > 0).length;
  const total = rows.reduce((sum, r) => sum + r.d, 0);
  const high = Math.max(...rows.map((r) => Math.max(r.a, r.b)));
  const top = Math.min(99, Math.max(50, Math.ceil(high / 10) * 10 + 10));
  const at = (i: number, v: number) => point(i, n, v, top);
  const ring = (f: number) => shape(keys.map((_, i) => at(i, top * f)));

  return (
    <section className={s.wrap} aria-label="능력치 결산">
      <p className={s.head}>
        {ups > 0
          ? `이번 시즌 능력치 ${ups}개가 올랐어요`
          : '이번 시즌 오른 능력치가 없어요'}
        <b className={total > 0 ? s.up : total < 0 ? s.down : undefined}>
          합계 {total > 0 ? '+' : ''}
          {total}
        </b>
      </p>
      <svg
        className={s.radar}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={rows
          .map((r) => `${ATTR_LABEL[r.k]} ${r.a}에서 ${r.b}`)
          .join(', ')}
      >
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <polygon key={f} points={ring(f)} className={s.ring} />
        ))}
        {keys.map((k, i) => {
          const [x, y] = at(i, top);
          return (
            <line key={k} x1={CX} y1={CY} x2={x} y2={y} className={s.spoke} />
          );
        })}
        <polygon
          points={shape(rows.map((r, i) => at(i, r.a)))}
          className={s.before}
        />
        <polygon
          points={shape(rows.map((r, i) => at(i, r.cur)))}
          className={total < 0 ? s.afterDown : s.after}
        />
        {rows.map((r, i) => {
          const [x, y] = at(i, top * 1.24);
          return (
            <text
              key={r.k}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="middle"
              className={r.d > 0 ? s.labelUp : r.d < 0 ? s.labelDown : s.label}
            >
              {ATTR_LABEL[r.k]} {r.now}
            </text>
          );
        })}
      </svg>
      <ul className={s.list}>
        {rows.map((r) => {
          const lo = Math.min(r.a, r.cur);
          return (
            <li key={r.k} className={s.row}>
              <span className={s.name}>{ATTR_LABEL[r.k]}</span>
              <span className={s.track} aria-hidden="true">
                <span className={s.base} style={{ width: `${lo}%` }} />
                {r.d !== 0 && (
                  <span
                    className={r.d > 0 ? s.gain : s.loss}
                    style={{
                      left: `${lo}%`,
                      width: `${Math.abs(r.cur - r.a)}%`,
                    }}
                  />
                )}
              </span>
              <span
                className={
                  r.d > 0 ? s.valueUp : r.d < 0 ? s.valueDown : s.value
                }
              >
                {r.d === 0 ? (
                  <b>{r.b}</b>
                ) : (
                  <>
                    {r.a} → <b>{r.now}</b>{' '}
                    <em>
                      ({r.d > 0 ? '+' : ''}
                      {r.d})
                    </em>
                  </>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
