import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import type { CareerState } from '@uou-ballon/engine';
import { AppHeader } from '../components/AppHeader';
import {
  IconChart,
  IconChat,
  IconHome,
  IconPerson,
  IconTrophy,
} from '../components/Icons';
import { act } from '../lib/store';
import { SeasonReveal } from './Reveal';
import { SeasonResult } from './SeasonResult';
import { SeasonRun } from './SeasonRun';
import { SigningReveal, type SigningInfo } from './Signing';
import g from './game.module.css';

interface GameApi {
  startSeason: () => void;
  showSeason: (index: number) => void;
  celebrateSigning: (info: SigningInfo) => void;
  farewell: boolean;
  endFarewell: () => void;
}

const GameContext = createContext<GameApi>({
  startSeason: () => {},
  showSeason: () => {},
  celebrateSigning: () => {},
  farewell: false,
  endFarewell: () => {},
});

// eslint-disable-next-line react-refresh/only-export-components
export function useGame(): GameApi {
  return useContext(GameContext);
}

const TITLES: Record<string, string> = {
  '/reactions': '언론·팬 반응',
  '/season': '시즌',
  '/player': '선수',
  '/records': '기록',
};

export function GameShell({ career }: { career: CareerState }) {
  const [show, setShow] = useState<'run' | 'reveal' | null>(null);
  const [signing, setSigning] = useState<SigningInfo | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const location = useLocation();
  const last = career.history[career.history.length - 1];
  const finishRun = useCallback(
    () => setShow((s) => (s === 'run' ? 'reveal' : s)),
    [],
  );
  const finishReveal = useCallback(() => setShow(null), []);
  const finishSigning = useCallback(() => setSigning(null), []);

  const [phase, setPhase] = useState(career.phase);
  const [farewell, setFarewell] = useState(false);
  if (phase !== career.phase) {
    setPhase(career.phase);
    if (career.phase === 'retired') setFarewell(true);
  }
  const navigate = useNavigate();
  useEffect(() => {
    if (!farewell) return;
    navigate('/');
    window.scrollTo(0, 0);
  }, [farewell, navigate]);
  const endFarewell = useCallback(() => setFarewell(false), []);

  const api: GameApi = {
    startSeason: () => {
      const err = act({ t: 'play' });
      if (err) setError(err);
      else setShow('run');
    },
    showSeason: (i) => setViewing(i),
    celebrateSigning: (info) => setSigning(info),
    farewell,
    endFarewell,
  };

  const decisionPending = career.phase === 'offseason';
  const tabs = [
    { to: '/', label: '홈', icon: <IconHome />, dot: false },
    { to: '/reactions', label: '반응', icon: <IconChat />, dot: false },
    { to: '/season', label: '시즌', icon: <IconChart />, dot: decisionPending },
    { to: '/player', label: '선수', icon: <IconPerson />, dot: false },
    { to: '/records', label: '기록', icon: <IconTrophy />, dot: false },
  ];

  return (
    <GameContext.Provider value={api}>
      <AppHeader title={TITLES[location.pathname]} />
      {error && (
        <p
          className="num"
          role="alert"
          style={{ margin: '0 16px', color: 'var(--clay)', fontSize: 14 }}
        >
          {error}
        </p>
      )}
      <Outlet />
      <nav className={g.tabbar} aria-label="게임 메뉴">
        <div className={g.tabs}>
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end
              className={({ isActive }) => (isActive ? g.tabOn : g.tab)}
            >
              {t.icon}
              {t.label}
              {t.dot && (
                <span className={g.tabDot} aria-label="확인할 일 있음" />
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {show === 'run' && last && (
        <SeasonRun
          rec={last}
          position={career.position}
          name={career.name}
          onDone={finishRun}
        />
      )}
      {show === 'reveal' && last && (
        <SeasonReveal rec={last} career={career} onDone={finishReveal} />
      )}
      {show === null && career.phase === 'summary' && last && (
        <SeasonResult
          rec={last}
          career={career}
          onConfirm={() => {
            act({ t: 'ack' });
            navigate('/');
            window.scrollTo(0, 0);
          }}
        />
      )}
      {viewing !== null && career.history[viewing] && (
        <SeasonResult
          rec={career.history[viewing]}
          career={career}
          onConfirm={() => setViewing(null)}
          readOnly
        />
      )}
      {signing && (
        <SigningReveal info={signing} career={career} onDone={finishSigning} />
      )}
    </GameContext.Provider>
  );
}
