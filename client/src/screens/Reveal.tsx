import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { CareerState, SeasonRecord } from '@uou-ballon/engine';
import { Beams, Burst, Confetti, Flash, Ring } from '../components/Fx';
import { PixelIcon } from '../components/PixelIcon';
import { clubColor } from '../lib/colors';
import { prefersReducedMotion, useBeats } from '../lib/motion';
import { trophyIcon } from '../pixel/icons';
import fx from '../components/fx.module.css';

type Step = 'trophies' | 'ballon';

const PARTY = ['#f9e79b', '#ff6b73', '#ffffff', '#f08c8c', '#6fa8dc'];
const GOLD = ['#ffe680', '#f9d84a', '#fff1b0', '#ffffff', '#c9a24b'];

export function Stage({
  kicker,
  glow,
  onTap,
  onSkip,
  foot,
  label = '시즌 결과 연출',
  children,
}: {
  kicker: string;
  glow: Record<string, string>;
  onTap: () => void;
  onSkip: () => void;
  foot: ReactNode;
  label?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={fx.stage}
      style={glow as CSSProperties}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={onTap}
    >
      <div className={fx.stageTop}>
        <span className={fx.stageKicker}>{kicker}</span>
        <button
          className={fx.skip}
          onClick={(e) => {
            e.stopPropagation();
            onSkip();
          }}
        >
          건너뛰기
        </button>
      </div>
      {children}
      <div className={fx.stageFoot}>{foot}</div>
    </div>
  );
}

export function NextButton({
  last,
  onNext,
}: {
  last: boolean;
  onNext: () => void;
}) {
  return (
    <button
      className={fx.next}
      autoFocus
      onClick={(e) => {
        e.stopPropagation();
        onNext();
      }}
    >
      {last ? '결과 보기' : '계속'}
    </button>
  );
}

function trophyBanner(list: SeasonRecord['trophies']): string {
  const n = list.length;
  if (n >= 4) return `${n}관왕!`;
  if (n === 3) return '트레블!';
  if (n === 2) return '더블!';
  return trophyIcon(list[0].id) === 'goldMedal' ? '금메달!' : '우승!';
}

function TrophyStep({
  rec,
  career,
  last,
  onNext,
  onSkip,
}: {
  rec: SeasonRecord;
  career: CareerState;
  last: boolean;
  onNext: () => void;
  onSkip: () => void;
}) {
  const list = rec.trophies.slice(0, 6);
  const [instant, setInstant] = useState(prefersReducedMotion);
  const kit = clubColor(rec.clubId, rec.team);
  const firstKings =
    rec.trophies.some((t) => t.id === 'uni-kings') &&
    career.trophies.filter((t) => t.id === 'uni-kings').length === 1;
  const colors = useMemo(() => [...PARTY, kit], [kit]);
  return (
    <Stage
      kicker={`${rec.label} · ${rec.team}`}
      glow={{ '--glow': '#f9e79b' }}
      onTap={() => setInstant(true)}
      onSkip={onSkip}
      foot={<NextButton last={last} onNext={onNext} />}
    >
      <Beams strength={0.55} />
      <Confetti colors={colors} loop />
      <Flash />
      <div className={fx.stageBody}>
        <Burst colors={colors} count={34} spread={200} seed={3} at="30%" />
        <span className={fx.banner}>{trophyBanner(rec.trophies)}</span>
        <div className={fx.shelf}>
          {list.map((t, i) => {
            const style = {
              '--d': instant ? '0s' : `${0.35 + i * 0.32}s`,
            } as CSSProperties;
            return (
              <div key={t.id + i} className={fx.prize} style={style}>
                <span className={fx.prizeGlow} />
                <span className={fx.float1}>
                  <PixelIcon name={trophyIcon(t.id)} size={64} />
                </span>
                <span className={fx.prizeName}>{t.name}</span>
              </div>
            );
          })}
        </div>
        {rec.trophies.length > list.length && (
          <p className={fx.lead}>외 {rec.trophies.length - list.length}개</p>
        )}
        {firstKings && (
          <p className={fx.lead}>
            결승에서 번번이 울던 울산대, 대학 최강에 올랐어요
          </p>
        )}
      </div>
    </Stage>
  );
}

function BallonStep({
  rec,
  career,
  last,
  onNext,
  onSkip,
}: {
  rec: SeasonRecord;
  career: CareerState;
  last: boolean;
  onNext: () => void;
  onSkip: () => void;
}) {
  const award = rec.awards.find((a) => a.id === 'ballon');
  const [beat, skip] = useBeats([200, 900, 1500]);
  return (
    <Stage
      kicker={`${rec.label} · 시상식`}
      glow={{ '--glow': '#ffe680' }}
      onTap={skip}
      onSkip={onSkip}
      foot={beat >= 3 && <NextButton last={last} onNext={onNext} />}
    >
      <Beams fast strength={0.85} top="38%" />
      {beat >= 2 && <Confetti colors={GOLD} loop seed={11} />}
      <div className={fx.stageBody}>
        <div style={{ position: 'relative' }}>
          {beat >= 1 && (
            <div className={fx.drop}>
              <div
                className={fx.float1}
                role="img"
                aria-label={`${career.name} 선수의 발롱도르 트로피`}
              >
                <PixelIcon name="ballon" size={128} />
              </div>
            </div>
          )}
          {beat >= 2 && (
            <>
              <Flash />
              <Ring color="#ffe680" />
              <Burst colors={GOLD} count={40} spread={210} seed={9} />
            </>
          )}
        </div>
        {beat >= 2 && <span className={fx.banner}>발롱도르</span>}
        {beat >= 3 && (
          <p className={fx.lead}>
            올해 세계 최고의 선수로 뽑혔어요
            {award?.detail ? ` · ${award.detail}` : ''}
          </p>
        )}
      </div>
    </Stage>
  );
}

export function SeasonReveal({
  rec,
  career,
  onDone,
}: {
  rec: SeasonRecord;
  career: CareerState;
  onDone: () => void;
}) {
  const steps = useMemo(() => {
    const s: Step[] = [];
    if (rec.trophies.length > 0) s.push('trophies');
    if (rec.awards.some((a) => a.id === 'ballon')) s.push('ballon');
    return s;
  }, [rec]);
  const [i, setI] = useState(0);

  useLayoutEffect(() => {
    if (steps.length === 0) onDone();
  }, [steps, onDone]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDone]);

  const last = i === steps.length - 1;
  const next = () => (last ? onDone() : setI(i + 1));
  const step = steps[i];

  if (step === 'trophies')
    return (
      <TrophyStep
        rec={rec}
        career={career}
        last={last}
        onNext={next}
        onSkip={onDone}
      />
    );
  if (step === 'ballon')
    return (
      <BallonStep
        rec={rec}
        career={career}
        last={last}
        onNext={next}
        onSkip={onDone}
      />
    );
  return null;
}
