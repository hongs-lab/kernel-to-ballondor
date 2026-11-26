import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { CSSProperties } from 'react';
import { AppHeader } from '../components/AppHeader';
import { prefersReducedMotion } from '../lib/motion';
import { dismissStaleSave, useStaleSave } from '../lib/store';
import ui from '../components/ui.module.css';
import g from './game.module.css';
import l from './landing.module.css';
import clubArt from '../assets/journey/club.webp';
import debutArt from '../assets/journey/debut.webp';
import goalArt from '../assets/journey/goal.webp';
import trophyArt from '../assets/journey/trophy.webp';
import ballonArt from '../assets/journey/ballon.webp';

// 첫 화면 여정 카드. 그림(assets/journey)은 보여 줄 크기의 2배로 저장한다 (srcSet 2x).
const JOURNEY = [
  { label: '커널', text: '커널 동아리에서', art: clubArt },
  { label: '데뷔', text: '첫 프로 데뷔를 하고', art: debutArt },
  { label: '첫 골', text: '잊지 못할 첫 골을 넣고', art: goalArt },
  { label: '우승', text: '빅이어를 들어올려', art: trophyArt },
  { label: '발롱도르', text: '마침내 발롱도르까지', art: ballonArt },
];
const STEP_MS = 2400;
const LAST_MS = 3600;

function Journey() {
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(() => !prefersReducedMotion());
  useEffect(() => {
    if (!auto) return;
    const last = step === JOURNEY.length - 1;
    const t = window.setTimeout(
      () => setStep(last ? 0 : step + 1),
      last ? LAST_MS : STEP_MS,
    );
    return () => window.clearTimeout(t);
  }, [auto, step]);

  return (
    <section className={`${ui.panel} ${l.journey}`} aria-label="커리어 여정">
      <div className={l.stage}>
        {JOURNEY.map((j, i) => (
          <img
            key={j.label}
            src={j.art}
            srcSet={`${j.art} 2x`}
            alt=""
            className={i === step ? l.on : undefined}
            draggable={false}
            decoding="async"
          />
        ))}
      </div>
      <p key={step} className={l.caption}>
        {JOURNEY[step].text}
      </p>
      <ol
        className={l.steps}
        style={{ '--done': step / (JOURNEY.length - 1) } as CSSProperties}
      >
        {JOURNEY.map((j, i) => (
          <li key={j.label}>
            <button
              type="button"
              className={i === step ? l.now : i < step ? l.past : undefined}
              aria-current={i === step ? 'step' : undefined}
              onClick={() => {
                setAuto(false);
                setStep(i);
              }}
            >
              <i aria-hidden="true" />
              {j.label}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

function staleReason(v: number): string {
  if (v >= 15) return '이제 중학교 1학년부터 시작해요.';
  if (v >= 9) return '명단 선수의 시작 능력치가 바뀌었어요.';
  if (v >= 8) return '포지션마다 쌓는 기록과 평가 기준이 달라졌어요.';
  if (v >= 7) return '명단 선수마다 시작 실력이 달라졌어요.';
  if (v >= 6)
    return '명단 선수의 강점이 시작 능력치에 잘 드러나도록 계산이 바뀌었어요.';
  if (v >= 5) return '커널과 옵티마에 팀 색깔이 생겨 경기 계산이 바뀌었어요.';
  if (v >= 2)
    return '시작 방식이 바뀌었어요. 이제 커널 명단에서 선수를 골라 시작해요.';
  return '규칙이 바뀌었어요. 이제 울산대 축구 동아리에서 시작해요.';
}

export function Landing() {
  const navigate = useNavigate();
  const stale = useStaleSave();
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.screen = 'landing';
    return () => {
      delete root.dataset.screen;
    };
  }, []);

  return (
    <>
      <AppHeader bare />
      <main className={ui.page}>
        {stale && (
          <div className={ui.noticeWarn} role="status">
            <p>
              {stale.removed
                ? `${stale.name || '키우던'} 선수가 명단에서 빠져서 이어 할 수 없어요.`
                : `${staleReason(stale.v)} 이전 버전에서 키우던${
                    stale.name ? ` ${stale.name}` : ''
                  } 선수는 이어 할 수 없어요.`}
            </p>
            <button
              className={ui.linkBtn}
              onClick={dismissStaleSave}
              style={{ marginTop: 6 }}
            >
              확인했어요
            </button>
          </div>
        )}
        <section className={l.hero}>
          <h1 className={l.title}>
            <span>커널에서</span>
            <span>발롱까지</span>
          </h1>
          <p className={l.lede}>
            중학교 축구부에서 시작해 고등학교를 거쳐 ICT융합학부 축구 동아리
            커널로. 축구부, 프로, 국가대표를 지나 발롱도르까지. 한 시즌의 활약과
            선택이 쌓여 커리어가 돼요.
          </p>
        </section>

        <Journey />

        <footer className={g.footer}>
          <div className={g.footerLinks}>
            <Link to="/guide">게임 가이드</Link>
          </div>
          <p>
            킥루(벤치에서 발롱까지)를 벤치마킹해 울산대 버전으로 새로 만든 팬
            게임이에요. 울산대학교 공식 서비스가 아니에요.
          </p>
          <p>
            구단·대회 명칭의 권리는 각 권리자에게 있어요. 게임 속 경기 결과와
            능력치는 실제 평가가 아니에요.
          </p>
        </footer>
      </main>
      <div className={ui.dock}>
        <button className={ui.btn} onClick={() => navigate('/new')}>
          새로운 인생 시작하기
        </button>
      </div>
    </>
  );
}
