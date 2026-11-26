import { useMemo, useState } from 'react';
import {
  KEY_STATS,
  STAT_LABEL,
  leagueRecords,
  type CareerState,
  type CompLine,
  type StatKey,
} from '@uou-ballon/engine';
import { PixelIcon } from '../components/PixelIcon';
import { statText, sumStats } from '../lib/helpers';
import { trophyIcon } from '../pixel/icons';
import ui from '../components/ui.module.css';
import g from './game.module.css';

type Kind = 'all' | 'pro' | 'national' | 'uni';

const AMATEUR = new Set([
  'uni-cup',
  'uni-league',
  'circle-cup',
  'circle-league',
  'youth-cup',
  'youth-league',
]);
const amateurAward = (id: string) =>
  id.startsWith('uni-') || id.startsWith('circle-') || id.startsWith('youth-');

function sumLines(lines: CompLine[]) {
  return {
    ...sumStats(lines),
    apps: lines.reduce((n, l) => n + l.apps, 0),
    ratingSum: lines.reduce((n, l) => n + l.ratingSum, 0),
  };
}

export function RecordsTab({ career }: { career: CareerState }) {
  const [tab, setTab] = useState<'trophies' | 'awards'>('trophies');
  const [kind, setKind] = useState<Kind>('all');
  const [season, setSeason] = useState<number | 'all'>('all');
  const [comp, setComp] = useState<string>('all');

  const trophies = career.trophies.filter((t) => {
    if (kind === 'all') return true;
    if (kind === 'uni') return AMATEUR.has(t.kind);
    if (kind === 'national') return t.kind === 'national';
    return !AMATEUR.has(t.kind) && t.kind !== 'national';
  });
  const awards = career.awards.filter((a) => {
    if (kind === 'all') return true;
    if (kind === 'uni') return amateurAward(a.id);
    return !amateurAward(a.id);
  });

  const records = useMemo(
    () =>
      leagueRecords(career.history)
        .flatMap((list, i) =>
          list.map((r) => ({ ...r, year: career.history[i].year })),
        )
        .reverse(),
    [career.history],
  );

  const lines = useMemo(() => {
    const out: (CompLine & { year: number })[] = [];
    for (const h of career.history) {
      if (season !== 'all' && h.year !== season) continue;
      for (const l of [...h.comps, ...h.national])
        out.push({ ...l, year: h.year });
    }
    return out;
  }, [career.history, season]);
  const compNames = [...new Set(lines.map((l) => l.name))];
  const pickSeason = (y: number | 'all') => {
    setSeason(y);
    setComp('all');
  };
  const shown = comp === 'all' ? lines : lines.filter((l) => l.name === comp);
  const t = sumLines(shown);
  const main = KEY_STATS[career.position].slice(0, 2);
  const rest: StatKey[] =
    career.position === 'GK'
      ? []
      : [
          ...new Set<StatKey>([
            ...KEY_STATS[career.position].slice(2),
            'goals',
            'assists',
          ]),
        ].filter((k) => !main.includes(k));

  return (
    <main className={ui.page}>
      <section className={ui.panel}>
        <p className={ui.kicker}>지금까지 모은 트로피</p>
        <h2 className={ui.h1}>
          우승 {career.trophies.length}회 · 개인상 {career.awards.length}회
        </h2>
        {career.ballon.length > 0 && (
          <p className={ui.gold} style={{ marginTop: 6, fontWeight: 700 }}>
            발롱도르 {career.ballon.length}회 ({career.ballon.join(', ')})
          </p>
        )}
      </section>

      <section className={ui.panel}>
        <div className={ui.segment} role="tablist">
          <button
            role="tab"
            aria-selected={tab === 'trophies'}
            className={tab === 'trophies' ? ui.segmentOn : ui.segmentItem}
            onClick={() => setTab('trophies')}
          >
            우승 {career.trophies.length}
          </button>
          <button
            role="tab"
            aria-selected={tab === 'awards'}
            className={tab === 'awards' ? ui.segmentOn : ui.segmentItem}
            onClick={() => setTab('awards')}
          >
            개인상 {career.awards.length}
          </button>
        </div>
        <div className={ui.chips} style={{ marginTop: 12 }}>
          {(
            [
              ['all', '전체'],
              ['pro', '클럽'],
              ['national', '대표팀'],
              ['uni', '학교'],
            ] as [Kind, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              className={kind === k ? ui.chipOn : ui.chip}
              onClick={() => setKind(k)}
            >
              {label}
            </button>
          ))}
        </div>
        <div style={{ marginTop: 8 }}>
          {tab === 'trophies' &&
            (trophies.length === 0 ? (
              <p className={ui.empty}>아직 우승 기록이 없어요.</p>
            ) : (
              trophies
                .slice()
                .reverse()
                .map((tr, i) => (
                  <div key={i} className={g.trophy}>
                    <span className={g.trophyIcon}>
                      <PixelIcon name={trophyIcon(tr.id)} size={24} />
                    </span>
                    <span>
                      <b>{tr.name}</b>
                      <span className={ui.rowSub} style={{ display: 'block' }}>
                        {tr.year} · {tr.team}
                      </span>
                    </span>
                  </div>
                ))
            ))}
          {tab === 'awards' &&
            (awards.length === 0 ? (
              <p className={ui.empty}>아직 개인상이 없어요.</p>
            ) : (
              awards
                .slice()
                .reverse()
                .map((a, i) => (
                  <div key={i} className={g.trophy}>
                    <span className={g.trophyIcon}>
                      <PixelIcon
                        name={a.id === 'ballon' ? 'ballon' : 'star'}
                        size={24}
                      />
                    </span>
                    <span>
                      <b>{a.name}</b>
                      <span className={ui.rowSub} style={{ display: 'block' }}>
                        {a.year} · {a.detail}
                      </span>
                    </span>
                  </div>
                ))
            ))}
        </div>
      </section>

      {records.length > 0 && (
        <section className={ui.panel}>
          <h2 className={ui.panelTitle} style={{ marginBottom: 8 }}>
            리그 신기록
          </h2>
          {records.map((r, i) => (
            <div key={i} className={g.trophy}>
              <span className={g.trophyIcon}>
                <PixelIcon name="star" size={24} />
              </span>
              <span>
                <b>{r.name}</b>
                <span className={ui.rowSub} style={{ display: 'block' }}>
                  {r.year} · {r.detail}
                </span>
              </span>
            </div>
          ))}
        </section>
      )}

      <section className={ui.panel}>
        <h2 className={ui.panelTitle} style={{ marginBottom: 12 }}>
          기록 보기
        </h2>
        <span className={ui.label}>시즌</span>
        <div
          className={ui.chips}
          role="group"
          aria-label="시즌"
          style={{ margin: '6px 0 12px' }}
        >
          <button
            className={season === 'all' ? ui.chipOn : ui.chip}
            aria-pressed={season === 'all'}
            onClick={() => pickSeason('all')}
          >
            커리어 통산
          </button>
          {career.history
            .slice()
            .reverse()
            .map((h) => (
              <button
                key={h.year}
                className={season === h.year ? ui.chipOn : ui.chip}
                aria-pressed={season === h.year}
                onClick={() => pickSeason(h.year)}
              >
                {h.label.replace(' 시즌', '')} · {h.team}
              </button>
            ))}
        </div>
        <span className={ui.label}>대회</span>
        <div
          className={ui.chips}
          role="group"
          aria-label="대회"
          style={{ margin: '6px 0 14px' }}
        >
          {['all', ...compNames].map((n) => (
            <button
              key={n}
              className={comp === n ? ui.chipOn : ui.chip}
              aria-pressed={comp === n}
              onClick={() => setComp(n)}
            >
              {n === 'all' ? '전체 대회' : n}
            </button>
          ))}
        </div>
        <div className={g.statGrid}>
          <div className={g.statCell}>
            <p className={g.statValue}>{t.apps}</p>
            <p className={g.statLabel}>경기</p>
          </div>
          {main.map((k) => (
            <div key={k} className={g.statCell}>
              <p className={g.statValue}>{t[k]}</p>
              <p className={g.statLabel}>{STAT_LABEL[k]}</p>
            </div>
          ))}
          <div className={g.statCell}>
            <p className={g.statValue}>
              {t.apps ? (t.ratingSum / t.apps).toFixed(2) : '-'}
            </p>
            <p className={g.statLabel}>평점</p>
          </div>
        </div>
        {rest.length > 0 && (
          <p className={ui.rowSub} style={{ marginTop: 10 }}>
            {rest.map((k) => statText(k, t[k])).join(' · ')}
          </p>
        )}
        <p className={ui.note} style={{ marginTop: 12 }}>
          A매치 {career.caps}경기 {career.intlGoals}골
        </p>
      </section>
    </main>
  );
}
