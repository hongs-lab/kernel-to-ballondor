import { useEffect, type CSSProperties } from 'react';
import {
  NATION_BY_ID,
  UOU_NAME,
  clubName,
  formatMoney,
  leagueOfClub,
  ovr,
  type CareerState,
} from '@uou-ballon/engine';
import { ClubBadge } from '../components/ClubBadge';
import { Beams, Burst, Flash, Pillars, Ring } from '../components/Fx';
import { PixelFlag } from '../components/PixelIcon';
import { clubColors } from '../lib/colors';
import { useBeats } from '../lib/motion';
import { luminance } from '../pixel/grid';
import fx from '../components/fx.module.css';

export interface SigningInfo {
  clubId: string;
  loan: boolean;
  role: string;
  wage: number;
  years: number;
  varsity?: boolean;
}

const BEATS = [250, 1050, 1850, 2900, 3900];

export function SigningReveal({
  info,
  career,
  onDone,
}: {
  info: SigningInfo;
  career: CareerState;
  onDone: () => void;
}) {
  const [beat, skip] = useBeats(BEATS);
  const varsity = info.varsity === true;
  const name = varsity ? UOU_NAME : clubName(info.clubId);
  const league = varsity
    ? 'U리그'
    : (leagueOfClub(career.world, info.clubId)?.name ?? '');
  const nation = NATION_BY_ID[career.nationality];
  const rating = ovr(career);
  const [first, second] = clubColors(info.clubId, name);
  const glow =
    luminance(first) > 0.2
      ? first
      : luminance(second) > 0.2
        ? second
        : '#ff6b73';
  const style = {
    '--glow': glow,
    '--accent': `color-mix(in srgb, ${glow} 55%, #fff)`,
  } as CSSProperties;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDone]);

  const scene = beat >= 3 ? 'crest' : beat === 2 ? 'pos' : 'flag';
  const strength = 0.35 + Math.min(0.55, Math.max(0, rating - 50) / 70);

  return (
    <div
      className={fx.stage}
      style={style}
      role="dialog"
      aria-modal="true"
      aria-label={`${name} 입단 연출`}
      onClick={skip}
    >
      <div className={fx.stageTop}>
        <span className={fx.stageKicker}>
          {varsity ? '대학 축구부' : info.loan ? '임대 이적' : '새 소속 팀'}
        </span>
        <button
          className={fx.skip}
          onClick={(e) => {
            e.stopPropagation();
            onDone();
          }}
        >
          건너뛰기
        </button>
      </div>
      <Pillars />
      {beat >= 3 && <Beams key="beams" fast={beat >= 4} strength={strength} />}
      <div className={fx.stageBody}>
        {beat >= 1 && scene === 'flag' && (
          <div key="flag" className={fx.reveal}>
            <PixelFlag
              nation={career.nationality}
              height={66}
              fallback={nation?.flag}
            />
            <span className={fx.revealLabel}>{nation?.name ?? ''}</span>
          </div>
        )}
        {scene === 'pos' && (
          <div key="pos" className={fx.reveal}>
            <span className={fx.revealBig}>{career.position}</span>
            <span className={fx.revealLabel}>{league}</span>
          </div>
        )}
        {scene === 'crest' && (
          <div
            key="crest"
            className={fx.reveal}
            style={{ position: 'relative' }}
          >
            <Flash />
            <Ring at="40%" />
            <ClubBadge clubId={info.clubId} name={name} size={120} />
            {!varsity && <span className={fx.revealLabel}>{name}</span>}
            {beat >= 4 && (
              <Burst
                colors={[glow, '#f9e79b', '#ffffff']}
                count={40}
                spread={220}
                seed={13}
                at="40%"
              />
            )}
          </div>
        )}
        {beat >= 4 && varsity && (
          <>
            <span className={fx.bannerSmall}>
              울산대학교
              <br />
              축구부 입단!
            </span>
            <p className={fx.lead} aria-live="polite">
              동아리를 떠나 U리그 무대에 서요
            </p>
          </>
        )}
        {beat >= 4 && !varsity && (
          <>
            <span className={fx.bannerSmall}>
              {info.loan ? '임대 이적!' : '입단!'}
            </span>
            <p className={fx.lead} aria-live="polite">
              {name} · {info.role}
              <br />
              연봉 {formatMoney(info.wage)} ·{' '}
              {info.loan ? '1시즌 임대' : `${info.years}년 계약`}
            </p>
          </>
        )}
      </div>
      <div className={fx.stageFoot}>
        {beat >= 5 && (
          <button
            className={fx.next}
            autoFocus
            onClick={(e) => {
              e.stopPropagation();
              onDone();
            }}
          >
            계속
          </button>
        )}
      </div>
    </div>
  );
}
