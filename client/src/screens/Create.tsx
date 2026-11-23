import { useMemo, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ATTR_LABEL,
  MAJOR_BY_ID,
  PLAYABLE_CIRCLES,
  START_AGE,
  createCareer,
  keysFor,
  ovr,
  rosterAvatar,
  rosterMajor,
  rosterOf,
  rosterPositions,
  rosterRole,
  strengthAttr,
  strengthLabel,
  styleOf,
  type CareerState,
  type CreationInput,
  type Position,
  type RosterPlayer,
} from '@uou-ballon/engine';
import { Avatar } from '../components/Avatar';
import { ClubBadge } from '../components/ClubBadge';
import { IconBack } from '../components/Icons';
import { playerBack, playerPhoto } from '../lib/photos';
import { lastSetup, startCareer } from '../lib/store';
import { teamLook } from '../lib/teams';
import ui from '../components/ui.module.css';
import c from './create.module.css';

const TEAM = PLAYABLE_CIRCLES[0];
const PLAYERS = rosterOf(TEAM.id);

function randomSeed(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0];
}

const LOOK = (() => {
  const l = teamLook(TEAM.id);
  return {
    '--team-bg': l.bg,
    '--team-bg2': l.bg2,
    '--team-accent': l.accent,
    '--team-ink': l.ink,
  } as CSSProperties;
})();

function Face({ p, big }: { p: RosterPlayer; big?: boolean }) {
  const photo = playerPhoto(p.team, p.name);
  return photo ? (
    <img className={c.photo} src={photo} alt="" draggable={false} />
  ) : (
    <Avatar spec={rosterAvatar(p)} kit={TEAM.c} size={big ? 48 : 36} />
  );
}

function Preview({
  p,
  position,
  career,
  onPosition,
}: {
  p: RosterPlayer;
  position: Position;
  career: CareerState;
  onPosition: (pos: Position) => void;
}) {
  const major = MAJOR_BY_ID[rosterMajor(p)];
  const role = rosterRole(p, position);
  const both = rosterPositions(p);
  const chips = [
    both.length > 1 ? null : position,
    styleOf(position, career.styleId).name,
    major?.name,
    p.foot === 'left' ? '왼발' : p.foot === 'both' ? '양발' : '오른발',
  ].filter(Boolean) as string[];
  const strengths = (role.strengths ?? []).map(strengthLabel);
  const strong = new Set((role.strengths ?? []).map(strengthAttr));
  const back = playerBack(p.id);
  return (
    <section
      className={c.preview}
      style={LOOK}
      aria-label={`${p.name} 선수 정보`}
    >
      <div className={c.previewStage}>
        {back ? (
          <img
            className={c.backPhoto}
            src={back}
            alt={`${p.name} 뒷모습`}
            draggable={false}
          />
        ) : (
          <Avatar
            spec={rosterAvatar(p)}
            who={{ circle: p.team, name: p.name }}
            kit={TEAM.c}
            size={96}
            number={p.number}
            title={p.name}
          />
        )}
      </div>
      <div className={c.previewText}>
        <span className={c.previewNumber}>{p.number}</span>
        <h2 className={c.previewName}>
          {p.name}
          {p.example && <span className={c.exampleTag}>예시</span>}
        </h2>
        {both.length > 1 && (
          <div
            className={c.posPick}
            role="radiogroup"
            aria-label="어느 자리로 시작할까요"
          >
            {both.map((pos) => (
              <button
                key={pos}
                type="button"
                role="radio"
                aria-checked={pos === position}
                className={pos === position ? c.posOn : c.posOff}
                onClick={() => onPosition(pos)}
              >
                {pos}
              </button>
            ))}
          </div>
        )}
        <ul className={c.chips}>
          {chips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        {strengths.length > 0 && (
          <p className={c.previewStrengths}>
            <b>강점</b> {strengths.join(', ')}
          </p>
        )}
        {p.intro && <p className={c.intro}>{p.intro}</p>}
      </div>
      <div className={c.stats} key={`${p.id}:${position}`}>
        <p className={c.statsHead}>
          <span>시작 능력치</span>
          <span>
            OVR <b>{ovr(career)}</b>
          </span>
        </p>
        {keysFor(position).map((k, i) => {
          const v = Math.round(career.attrs[k]);
          return (
            <div key={k} className={strong.has(k) ? c.statStrong : c.stat}>
              <span>{ATTR_LABEL[k]}</span>
              <span className={c.statTrack} aria-hidden="true">
                <span
                  style={{
                    width: `${v}%`,
                    animationDelay: `${100 + i * 60}ms`,
                  }}
                />
              </span>
              <b>{v}</b>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function Create() {
  const navigate = useNavigate();
  const last = useMemo(() => lastSetup(), []);
  const [seed] = useState(randomSeed);
  const [player, setPlayer] = useState<string | null>(() =>
    PLAYERS.some((p) => p.id === last?.player)
      ? (last?.player ?? null)
      : (PLAYERS[0]?.id ?? null),
  );
  const [posBy, setPosBy] = useState<Record<string, Position>>(() =>
    last?.player && last.position ? { [last.player]: last.position } : {},
  );
  const [step, setStep] = useState<1 | 2>(1);
  const [back, setBack] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const picked = PLAYERS.find((p) => p.id === player) ?? null;
  const pickedPos =
    picked && rosterPositions(picked).includes(posBy[picked.id])
      ? posBy[picked.id]
      : (picked?.position ?? null);
  const input = useMemo<CreationInput | null>(
    () =>
      picked && pickedPos
        ? {
            seed,
            player: picked.id,
            ...(pickedPos !== picked.position ? { position: pickedPos } : {}),
          }
        : null,
    [seed, picked, pickedPos],
  );
  const preview = useMemo(() => {
    try {
      return input ? createCareer(input) : null;
    } catch {
      return null;
    }
  }, [input]);

  const pick = (id: string) => {
    setPlayer(id);
    setError(null);
  };

  const randomPlayer = () => {
    const others = PLAYERS.filter((p) => p.id !== player);
    if (others.length > 0)
      pick(others[Math.floor(Math.random() * others.length)].id);
  };

  const go = (to: 1 | 2) => {
    setBack(to < step);
    setStep(to);
    setError(null);
    window.scrollTo(0, 0);
  };

  const start = () => {
    if (!input) return;
    try {
      startCareer(input);
      navigate('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : '시작하지 못했어요.');
    }
  };

  return (
    <>
      <div className={c.top}>
        <button
          className={c.back}
          onClick={() => (step === 2 ? go(1) : navigate('/'))}
          aria-label={step === 2 ? '선수 다시 고르기' : '뒤로'}
        >
          <IconBack />
        </button>
        <div className={c.steps} aria-hidden="true">
          <i className={step === 1 ? c.stepOn : undefined} />
          <i className={step === 2 ? c.stepOn : undefined} />
        </div>
        <div className={c.topRight}>
          {step === 1 && PLAYERS.length > 1 && (
            <button className={ui.btnSmall} onClick={randomPlayer}>
              랜덤
            </button>
          )}
        </div>
      </div>

      <main key={step} className={`${c.wrap} ${back ? c.stepBack : c.stepIn}`}>
        <div className={c.rosterHead}>
          <ClubBadge clubId={TEAM.id} name={TEAM.name} size={34} />
          <div>
            <h1 className={c.h1}>
              {step === 1 ? `${TEAM.name} 명단` : '시작 능력치'}
            </h1>
            <p className={ui.rowSub}>
              {step === 1
                ? `함께 뛸 선수를 골라 주세요. 만 ${START_AGE}세 1학년부터 시작해요.`
                : `이 능력치로 만 ${START_AGE}세 1학년 시즌을 시작해요.`}
            </p>
          </div>
        </div>

        {step === 1 &&
          (PLAYERS.length === 0 ? (
            <p className={ui.empty}>아직 명단에 선수가 없어요.</p>
          ) : (
            <section className={c.pick}>
              {picked && (
                <div className={c.pickHead} aria-live="polite">
                  <span className={c.face}>
                    <Face p={picked} big />
                  </span>
                  <div className={c.pickText}>
                    <span className={c.pickNumber}>{picked.number}</span>
                    <h2 className={c.pickName}>
                      {picked.name}
                      {rosterPositions(picked).map((pos) => (
                        <span key={pos} className={c.posTag}>
                          {pos}
                        </span>
                      ))}
                      {picked.example && (
                        <span className={c.exampleTag}>예시</span>
                      )}
                    </h2>
                    {picked.intro && (
                      <p className={c.pickIntro}>{picked.intro}</p>
                    )}
                  </div>
                </div>
              )}
              <div
                className={c.options}
                role="radiogroup"
                aria-label={`${TEAM.name} 명단`}
              >
                {PLAYERS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={p.id === player}
                    aria-label={`${p.number}번 ${p.name}, ${rosterPositions(p).join('/')}`}
                    className={c.option}
                    onClick={() => pick(p.id)}
                  >
                    <span className={c.faceSmall}>
                      <Face p={p} />
                    </span>
                    <span className={c.optionName}>{p.name}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}

        {step === 2 && picked && pickedPos && preview && (
          <Preview
            p={picked}
            position={pickedPos}
            career={preview}
            onPosition={(pos) => setPosBy((m) => ({ ...m, [picked.id]: pos }))}
          />
        )}
        {error && <p className={ui.noticeWarn}>{error}</p>}
      </main>

      <div className={ui.dock}>
        {step === 1 ? (
          <button className={ui.btn} disabled={!picked} onClick={() => go(2)}>
            이 선수로 할게요
          </button>
        ) : (
          <button className={ui.btn} disabled={!input} onClick={start}>
            {picked ? `${picked.name} 선수로 시작` : '선수를 골라 주세요'}
          </button>
        )}
      </div>
    </>
  );
}
