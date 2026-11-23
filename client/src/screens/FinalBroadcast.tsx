import { useEffect, useMemo, useRef, useState } from 'react';
import type { Position } from '@uou-ballon/engine';
import type { FinalInfo } from '../lib/finals';
import { clockAt, makeScript } from '../lib/matchScript';
import { prefersReducedMotion } from '../lib/motion';
import { luminance } from '../pixel/grid';
import g from './game.module.css';
import r from './run.module.css';
import b from './broadcast.module.css';

export function FinalBroadcast({
  info,
  position,
  name,
  onDone,
}: {
  info: FinalInfo;
  position: Position;
  name: string;
  onDone: () => void;
}) {
  const script = useMemo(
    () => makeScript(info.game, position, name, info.seed),
    [info.game, info.seed, position, name],
  );
  const start = prefersReducedMotion() ? script.end : 0;
  const tRef = useRef(start);
  const [t, setT] = useState(start);
  const away = luminance(info.kit) > 0.7 ? '#2b2f36' : '#e9edf1';
  const done = t >= script.end;

  useEffect(() => {
    if (tRef.current >= script.end) return;
    let raf = 0;
    const base = performance.now() - tRef.current * 1000;
    const tick = (now: number) => {
      if (tRef.current >= script.end) return;
      const nt = Math.min(script.end, (now - base) / 1000);
      tRef.current = nt;
      setT(nt);
      if (nt < script.end) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [script]);

  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => doneRef.current(), 2200);
    return () => clearTimeout(timer);
  }, [done]);

  const skip = () => {
    tRef.current = script.end;
    setT(script.end);
  };

  const minute = clockAt(script, t);
  const pk = script.pkFrom !== null && t >= script.pkFrom;
  const us = script.goals.filter((x) => x.ours && x.t <= t).length;
  const them = script.goals.filter((x) => !x.ours && x.t <= t).length;
  const kicks = script.kicks.filter((k) => k.t <= t);
  const goalNow = script.goals.findIndex(
    (x) => x.ours && t >= x.t && t < x.t + 1,
  );
  const feed = script.feed.filter((f) => f.t <= t).slice(-6);
  const won = info.game.gf > info.game.ga || info.game.pk === 'won';

  return (
    <div
      className={`${g.board} ${b.screen}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${info.comp} 결승 중계`}
    >
      <div className={g.boardInner}>
        <p className={g.boardKicker}>
          {info.comp} · 결승 중계
          {script.on === null && ' · 벤치에서 지켜봐요'}
        </p>

        <div className={b.score} aria-live="polite">
          <span className={b.team}>
            <i style={{ background: info.kit }} />
            {info.team}
          </span>
          <span className={b.goals}>
            {us}
            <em>:</em>
            {them}
          </span>
          <span className={b.teamAway}>
            {info.game.opp}
            <i style={{ background: away }} />
          </span>
        </div>
        <p className={b.clock}>
          {pk
            ? '승부차기'
            : done
              ? '경기 종료'
              : `${Math.min(90, Math.ceil(minute))}'`}
        </p>
        {kicks.length > 0 && (
          <div className={b.pk} aria-label="승부차기">
            {[true, false].map((ours) => (
              <span key={String(ours)}>
                {kicks
                  .filter((k) => k.ours === ours)
                  .map((k, i) => (
                    <i key={i} className={k.scored ? b.pkIn : b.pkOut} />
                  ))}
              </span>
            ))}
          </div>
        )}

        <div className={b.banner}>
          {done ? (
            <div className={b.result}>
              <span className={won ? r.win : b.lost}>
                {won ? '우승!' : '준우승'}
              </span>
              <span className={b.final}>
                {info.game.gf}-{info.game.ga}
                {info.game.pk &&
                  ` · 승부차기 ${kicks.filter((k) => k.ours && k.scored).length}-${kicks.filter((k) => !k.ours && k.scored).length}`}
              </span>
            </div>
          ) : (
            goalNow >= 0 && (
              <span key={`goal-${goalNow}`} className={r.goal}>
                GOAL!
              </span>
            )
          )}
        </div>

        <div className={g.ticker}>
          {feed.map((f, i) => (
            <p key={`${f.t}-${i}`} className={g.tick}>
              <span className={g.tickMonth}>{f.minute}&apos;</span>
              <span
                className={
                  f.tone === 'me' || f.tone === 'goal'
                    ? g.tickGold
                    : f.tone === 'bad'
                      ? g.tickBad
                      : ''
                }
              >
                {f.text}
              </span>
            </p>
          ))}
        </div>
        <button className={g.boardBtn} onClick={done ? onDone : skip} autoFocus>
          {done ? '계속' : '건너뛰기'}
        </button>
      </div>
    </div>
  );
}
