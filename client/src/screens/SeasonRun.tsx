import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  KEY_STATS,
  STAT_LABEL,
  type Position,
  type SeasonRecord,
} from '@uou-ballon/engine';
import { Burst, Flash } from '../components/Fx';
import { PixelIcon } from '../components/PixelIcon';
import { clubColor } from '../lib/colors';
import { monthStatus } from '../lib/helpers';
import { prefersReducedMotion } from '../lib/motion';
import { seasonFinals } from '../lib/finals';
import { FinalBroadcast } from './FinalBroadcast';
import g from './game.module.css';
import r from './run.module.css';

const STEP_MS = 560;
const BANNER_MS = 1300;

const GOAL_RE = /골|해트트릭/;
const WIN_RE = /우승|금메달|승격|1위!/;

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const MINE = [
  [16, 50, 3, 6, 2.2],
  [30, 24, 5, 7, 1.9],
  [30, 76, 5, -7, 2.1],
  [44, 38, 7, 8, 1.7],
  [44, 64, 6, -8, 2.3],
] as const;
const THEIRS = [
  [84, 50, -3, 6, 2.0],
  [70, 26, -6, 7, 2.2],
  [70, 74, -5, -7, 1.8],
  [58, 40, -7, 8, 2.4],
  [58, 62, -6, -8, 1.9],
] as const;
const ME = [52, 50, 8, -10, 1.6] as const;

function Dot({
  spot,
  className,
  delay,
}: {
  spot: readonly [number, number, number, number, number];
  className: string;
  delay: number;
}) {
  const [x, y, mx, my, t] = spot;
  const style: Vars = {
    left: `${x}%`,
    top: `${y}%`,
    '--mx': `${mx * 3}px`,
    '--my': `${my * 1.6}px`,
    '--t': `${t}s`,
    '--d': `${-delay}s`,
  };
  return <span className={className} style={style} />;
}

function upTo(total: number, step: number, months: number): number {
  return Math.round((total * Math.min(step, months)) / months);
}

export function SeasonRun({
  rec,
  position,
  name,
  onDone,
}: {
  rec: SeasonRecord;
  position: Position;
  name: string;
  onDone: () => void;
}) {
  const total = rec.months.length;
  const [step, setStep] = useState(0);
  const finished = step >= total;
  const finals = useMemo(() => seasonFinals(rec), [rec]);
  const [aired, setAired] = useState(0);
  const live =
    !finished && finals[aired] && step >= finals[aired].step
      ? finals[aired]
      : null;
  const gk = position === 'GK';

  const fresh = step > 0 ? rec.moments.filter((m) => m.step === step - 1) : [];
  const win = fresh.some((m) => m.tone === 'gold' && WIN_RE.test(m.text));
  const bigGoal =
    !win && fresh.some((m) => m.tone !== 'bad' && GOAL_RE.test(m.text));
  const banner = finished ? null : win ? 'win' : bigGoal ? 'goal' : null;

  const goalsNow = upTo(rec.goals, step, total);
  const goalsBefore = upTo(rec.goals, step - 1, total);
  const scored = !gk && step > 0 && goalsNow > goalsBefore;

  useEffect(() => {
    if (prefersReducedMotion()) {
      const t = setTimeout(onDone, 300);
      return () => clearTimeout(t);
    }
    if (live) return;
    const t = setTimeout(
      () => {
        if (finished) onDone();
        else setStep((s) => s + 1);
      },
      finished ? 900 : banner ? BANNER_MS : STEP_MS,
    );
    return () => clearTimeout(t);
  }, [step, finished, banner, onDone, live]);

  const shown = rec.moments.filter((m) => m.step < step).slice(-5);
  const latest = shown[shown.length - 1];
  const title = finished
    ? '시즌이 끝났어요'
    : latest && latest.step === step - 1
      ? latest.text
      : monthStatus(rec, Math.min(step, total - 1));

  const stats: [string, number, boolean][] = [
    ['경기', upTo(rec.apps, step, total), false],
    ...KEY_STATS[position]
      .slice(0, 2)
      .map((k): [string, number, boolean] => [
        STAT_LABEL[k],
        upTo(rec[k], step, total),
        k === 'goals' && scored,
      ]),
  ];

  const pitchStyle: Vars = { '--kit': clubColor(rec.clubId, rec.team) };
  const service = rec.stage === 'military';

  return (
    <div
      className={g.board}
      role="dialog"
      aria-modal="true"
      aria-label="시즌 진행"
    >
      <div className={g.boardInner}>
        <p className={g.boardKicker}>
          {rec.label} · {rec.team}
        </p>
        <h2 className={g.boardTitle} aria-live="polite">
          {title}
        </h2>

        {!service && (
          <div className={r.stats}>
            {stats.map(([label, value, bump]) => (
              <div key={String(label)} className={r.stat}>
                <span className={r.statLabel}>{label}</span>
                <span
                  key={bump ? `${label}-${step}` : String(label)}
                  className={bump ? r.statBump : r.statValue}
                >
                  {value}
                </span>
                {bump && (
                  <span key={`p-${step}`} className={r.plus} aria-hidden="true">
                    +{goalsNow - goalsBefore}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        {service && (
          <div className={r.service}>
            <PixelIcon name="helmet" size={64} />
            <p>현역 복무 중 · 이번 시즌은 축구를 쉬어요</p>
          </div>
        )}
        {!service && (
          <div className={r.pitch} style={pitchStyle} aria-hidden="true">
            <span className={r.lines} />
            <span className={r.boxL} />
            <span className={r.boxR} />
            <span className={r.netL} />
            <span
              key={scored || banner === 'goal' ? `n-${step}` : 'net'}
              className={scored || banner === 'goal' ? r.netHit : r.netR}
            />
            {MINE.map((s, i) => (
              <Dot key={`m${i}`} spot={s} className={r.mine} delay={i * 0.37} />
            ))}
            {THEIRS.map((s, i) => (
              <Dot
                key={`t${i}`}
                spot={s}
                className={r.theirs}
                delay={i * 0.29}
              />
            ))}
            <Dot spot={ME} className={r.me} delay={0} />
            <span
              key={scored || banner === 'goal' ? `b-${step}` : 'ball'}
              className={scored || banner === 'goal' ? r.shot : r.ball}
            />
            {banner && (
              <div key={`banner-${step}`} className={r.bannerLayer}>
                <Flash />
                <Burst
                  colors={
                    banner === 'win'
                      ? ['#f9e79b', '#ff6b73', '#ffffff']
                      : ['#f9e79b', '#ffffff', '#e5414b']
                  }
                  count={26}
                  spread={120}
                  seed={step + 3}
                />
                <span className={banner === 'win' ? r.win : r.goal}>
                  {banner === 'win' ? '우승!' : 'GOAL!'}
                </span>
              </div>
            )}
            {finished && <span className={r.whistle} />}
          </div>
        )}

        <div
          className={g.segments}
          style={{ gridTemplateColumns: `repeat(${total}, 1fr)` }}
          aria-hidden="true"
        >
          {rec.months.map((m, i) => (
            <span key={m + i} className={i < step ? g.segmentOn : g.segment} />
          ))}
        </div>
        <div className={g.months} aria-hidden="true">
          {rec.months.map((m, i) => (
            <span key={m + i} className={i < step ? g.monthOn : ''}>
              {i === 0 || i === total - 1 || i === step - 1 ? m : ''}
            </span>
          ))}
        </div>
        <div className={g.ticker}>
          {shown.map((m, i) => (
            <p key={`${m.step}-${i}-${m.text}`} className={g.tick}>
              <span className={g.tickMonth}>{rec.months[m.step]}</span>
              <span
                className={
                  m.tone === 'gold'
                    ? g.tickGold
                    : m.tone === 'bad'
                      ? g.tickBad
                      : ''
                }
              >
                {m.text}
              </span>
            </p>
          ))}
        </div>
        <button className={g.boardBtn} onClick={onDone}>
          {finished ? '결과 정리 중…' : '건너뛰기'}
        </button>
      </div>
      {live && (
        <FinalBroadcast
          key={aired}
          info={live}
          position={position}
          name={name}
          onDone={() => setAired((n) => n + 1)}
        />
      )}
    </div>
  );
}
