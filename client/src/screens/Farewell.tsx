import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AMATEUR_KINDS,
  KEY_STATS,
  STAT_LABEL,
  retireNews,
  type CareerState,
  type Position,
  type Retired,
  type SeasonRecord,
  type StatKey,
} from '@uou-ballon/engine';
import { IconClose } from '../components/Icons';
import { statText, sumStats } from '../lib/helpers';
import { playerBack, playerBallon } from '../lib/photos';
import { Reactions } from './ReactionsTab';
import fx from '../components/fx.module.css';
import ui from '../components/ui.module.css';

interface Stint {
  team: string;
  stage: SeasonRecord['stage'];
  from: number;
  to: number;
  seasons: number;
  league: string;
  apps: number;
  stats: Record<StatKey, number>;
  loan: boolean;
}

function stintsOf(career: CareerState): Stint[] {
  const out: Stint[] = [];
  for (const h of career.history) {
    const loan = h.stageLabel === '임대';
    const last = out[out.length - 1];
    if (
      last &&
      last.team === h.team &&
      last.stage === h.stage &&
      last.loan === loan
    ) {
      last.to = h.year;
      last.seasons += 1;
      last.apps += h.apps;
      last.stats = sumStats([last.stats, h]);
      continue;
    }
    out.push({
      team: h.team,
      stage: h.stage,
      from: h.year,
      to: h.year,
      seasons: 1,
      league: h.leagueName,
      apps: h.apps,
      stats: sumStats([h]),
      loan,
    });
  }
  return out;
}

const years = (s: Stint) =>
  s.from === s.to ? `${s.from}` : `${s.from}–${String(s.to).slice(2)}`;

function stintSub(s: Stint, position: Position): string {
  if (s.stage === 'military') return '';
  const main = KEY_STATS[position][0];
  return [
    s.league,
    s.loan ? '임대' : '',
    s.seasons > 1 ? `${s.seasons}시즌` : '',
    `${s.apps}경기 ${statText(main, s.stats[main])}`,
  ]
    .filter(Boolean)
    .join(' · ');
}

function lastTeam(stints: Stint[]): Stint | undefined {
  return [...stints].reverse().find((s) => s.stage !== 'military');
}

interface Scene {
  eyebrow: string;
  title: ReactNode;
  headline?: boolean;
  body?: ReactNode;
}

function tally(names: string[]): [string, number][] {
  const m = new Map<string, number>();
  for (const n of names) m.set(n, (m.get(n) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]);
}

function Rows({ rows }: { rows: [string, string][] }) {
  return (
    <div className={fx.storyKv}>
      {rows.map(([k, v]) => (
        <div key={k}>
          <span>{k}</span>
          <b>{v}</b>
        </div>
      ))}
    </div>
  );
}

const times = (list: [string, number][]): [string, string][] =>
  list.slice(0, 5).map(([n, c]) => [n, `${c}회`]);

function scenesOf(career: CareerState, r: Retired): Scene[] {
  const x = r.summary;
  const out: Scene[] = [];

  const from = career.history[0]?.year ?? r.year;
  const life = r.year - from + 1;
  const back = playerBack(career.input.player);
  out.push({
    eyebrow: `${from}–${r.year} · ${r.age}세 은퇴`,
    title: back ? (
      <>
        {x.name} 선수의
        <br />
        {life}년
      </>
    ) : (
      <>
        {x.name} 선수의
        <br />
        {life}년 축구 인생이
        <br />
        끝났어요
      </>
    ),
    body: back ? (
      <img
        className={fx.storyBack}
        src={back}
        alt={`${x.name} 뒷모습, 등번호 ${x.number}`}
        draggable={false}
      />
    ) : (
      <p className={fx.storySign}>등번호 {x.number}</p>
    ),
  });

  const stints = stintsOf(career);
  const first = stints[0];
  const end = lastTeam(stints) ?? first;
  if (first) {
    const teams = new Set(stints.map((s) => s.team)).size;
    const seasons = stints
      .filter((s) => s.team === first.team)
      .reduce((a, s) => a + s.seasons, 0);
    out.push({
      eyebrow: `걸어온 길 · ${teams}개 팀`,
      title:
        first.team === end.team ? (
          <>
            {first.team}에서 보낸
            <br />
            {seasons}시즌
          </>
        ) : (
          <>
            {first.team}에서
            <br />
            {end.team}까지
          </>
        ),
      body: (
        <div className={fx.storyScroll}>
          <ol className={fx.storyTimeline}>
            {stints.map((s, i) => {
              const sub = stintSub(s, career.position);
              return (
                <li key={i}>
                  <span className={fx.storyWhen}>{years(s)}</span>
                  <p>
                    <b>{s.team}</b>
                    {sub && ` · ${sub}`}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      ),
    });
  }

  const peak = career.history.find((h) => h.ovrEnd === x.peak);
  const main = KEY_STATS[x.position][0];
  const rows: [string, string][] = [
    ['평균 평점', x.apps > 0 ? x.avgRating.toFixed(2) : '—'],
    ['최고 능력치', peak ? `${x.peak} (${peak.year})` : `${x.peak}`],
  ];
  if (x.position !== 'GK' && main !== 'goals')
    rows.push([STAT_LABEL[main], `${x[main]}`]);
  out.push({
    eyebrow: '프로 통산',
    title:
      x.position === 'GK' ? (
        <>
          {x.apps}경기에 나서
          <br />
          무실점 {x.cleanSheets}경기를
          <br />
          기록했어요
        </>
      ) : (
        <>
          {x.apps}경기에 나서
          <br />
          {x.goals}골 {x.assists}도움을
          <br />
          기록했어요
        </>
      ),
    body: <Rows rows={rows} />,
  });

  const trophies = tally(
    career.trophies
      .filter((t) => !AMATEUR_KINDS.has(t.kind))
      .map((t) => t.name),
  );
  const won = trophies.reduce((n, [, c]) => n + c, 0);
  out.push(
    won > 0
      ? {
          eyebrow: '트로피',
          title: (
            <>
              트로피를
              <br />
              <em>{won}번</em> 들어 올렸어요
            </>
          ),
          body: <Rows rows={times(trophies)} />,
        }
      : {
          eyebrow: '트로피',
          title: (
            <>
              우승은 없었지만
              <br />
              끝까지 달렸어요
            </>
          ),
        },
  );

  if (career.awards.length > 0) {
    const ballon = career.awards.find((a) => a.id === 'ballon')?.name;
    const rows = times(
      tally(career.awards.map((a) => a.name)).sort(
        ([a], [b]) => Number(b === ballon) - Number(a === ballon),
      ),
    );
    const art = ballon ? playerBallon(career.input.player) : undefined;
    out.push({
      eyebrow: '개인상',
      title: (
        <>
          개인상을
          <br />
          <em>{career.awards.length}번</em> 받았어요
        </>
      ),
      body: art ? (
        <div className={fx.storyAside}>
          <Rows rows={rows} />
          <img
            className={fx.storyArt}
            src={art}
            alt={`${x.name} 발롱도르 수상`}
            draggable={false}
          />
        </div>
      ) : (
        <Rows rows={rows} />
      ),
    });
  }

  if (x.seasons > 0) {
    const news = retireNews(x, r.legends.length);
    out.push({
      eyebrow: `${news.source} · 기사`,
      title: news.headline,
      headline: true,
      body: (
        <div className={fx.storyScroll}>
          <p className={fx.storyLead}>{news.lead}</p>
          <Reactions
            list={news.comments}
            team={{ clubId: x.club || null, name: x.clubName }}
          />
          <p className={ui.note} style={{ marginTop: 12 }}>
            실제 매체·커뮤니티가 아닌 게임 속 가상 반응이에요.
          </p>
        </div>
      ),
    });
  }

  out.push({
    eyebrow: `${x.name} 선수의 커리어는`,
    title: r.title,
    body: (
      <>
        {r.legends.length > 0 && (
          <p className={fx.storyMatch}>
            {r.legends
              .map((l) => `${l.name} ${l.number}번 영구결번`)
              .join(' · ')}
          </p>
        )}
      </>
    ),
  });
  return out;
}

export function FarewellStory({
  career,
  r,
  onClose,
}: {
  career: CareerState;
  r: Retired;
  onClose: () => void;
}) {
  const scenes = useMemo(() => scenesOf(career, r), [career, r]);
  const [at, setAt] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    next.current?.focus();
  }, []);
  const last = at === scenes.length - 1;
  const go = (step: 1 | -1) => {
    if (step > 0 && last) onClose();
    else setAt(Math.max(0, Math.min(scenes.length - 1, at + step)));
  };
  const s = scenes[at];

  return (
    <dialog
      ref={dialog}
      className={fx.story}
      aria-label="커리어 요약"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        else if (e.key === 'ArrowLeft') go(-1);
      }}
    >
      <div className={fx.storyBars} aria-hidden="true">
        {scenes.map((_, i) => (
          <i key={i} className={i <= at ? fx.storyBarOn : undefined} />
        ))}
      </div>
      <button
        className={fx.storyClose}
        aria-label="요약 닫기"
        onClick={onClose}
      >
        <IconClose size={24} />
      </button>
      <div className={fx.storyTap}>
        <button aria-label="이전 장면" onClick={() => go(-1)} />
        <button aria-label="다음 장면" onClick={() => go(1)} />
      </div>
      <div
        key={at}
        className={fx.storyBody}
        onClick={(e) => go(e.clientX < window.innerWidth / 3 ? -1 : 1)}
      >
        <p className={fx.storyEyebrow}>{s.eyebrow}</p>
        <h2 className={s.headline ? fx.storyHeadline : undefined}>{s.title}</h2>
        {s.body}
      </div>
      <div className={fx.storyFoot}>
        <button ref={next} className={ui.btn} onClick={() => go(1)}>
          {last ? '요약 보기' : '다음'}
        </button>
      </div>
    </dialog>
  );
}
