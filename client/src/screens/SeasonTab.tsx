import { useState } from 'react';
import {
  SANGMU_ID,
  formatMoney,
  schoolTestChance,
  trackPending,
  tryoutChance,
  type CareerState,
  type PathOption,
  type TableRow,
} from '@uou-ballon/engine';
import { ClubBadge } from '../components/ClubBadge';
import { IconChevron, IconSpark } from '../components/Icons';
import { InlineIcon, PixelIcon } from '../components/PixelIcon';
import { keyStatText, teamBadge } from '../lib/helpers';
import { act } from '../lib/store';
import { useGame } from './GameShell';
import { Kickoff } from './Home';
import {
  CounterSheet,
  OptionSheet,
  TrackSheet,
  TurningPointSheet,
} from './Sheets';
import ui from '../components/ui.module.css';
import g from './game.module.css';

const MARK_COLOR: Record<TableRow['mark'], string> = {
  '': 'transparent',
  champion: 'var(--lemon)',
  continental: 'var(--leaf)',
  promotion: 'var(--leaf)',
  relegation: 'var(--clay)',
};

export function LeagueTable({
  rows,
  me,
  title,
  youth,
}: {
  rows: TableRow[];
  me: string | null;
  title: string;
  youth?: boolean;
}) {
  return (
    <section className={ui.panel}>
      <div className={ui.panelHead}>
        <h2 className={ui.panelTitle}>리그 순위</h2>
        <span className={ui.panelMeta}>{title} · 지난 시즌</span>
      </div>
      <div className={g.table} role="table" aria-label={`${title} 순위표`}>
        <div className={g.tableHead} role="row">
          <span>#</span>
          <span>팀</span>
          <span>승</span>
          <span>무</span>
          <span>패</span>
          <span>승점</span>
        </div>
        {rows.map((r, i) => (
          <div
            key={r.id}
            role="row"
            className={r.id === me ? g.tableMe : g.tableRow}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span
                className={g.mark}
                style={{ background: MARK_COLOR[r.mark] }}
              />
              {i + 1}
            </span>
            <span className={g.tableTeam}>
              <ClubBadge clubId={r.id} name={r.name} size={18} />
              <span className={g.tableTeamName}>{r.name}</span>
            </span>
            <span>{r.w}</span>
            <span>{r.d}</span>
            <span>{r.l}</span>
            <span>{r.pts}</span>
          </div>
        ))}
      </div>
      <p className={ui.note} style={{ marginTop: 10 }}>
        {youth
          ? rows.some((r) => r.mark === 'continental')
            ? '레몬색 리그 1위 · 빨간색 왕중왕전 진출'
            : '레몬색 리그 1위 · 전국대회 진출'
          : title.startsWith('U리그')
            ? '레몬색 권역 1위 · 빨간색 왕중왕전 진출'
            : title.startsWith('교내')
              ? '레몬색 교내 리그 우승'
              : '레몬색 우승 · 빨간색 대륙 대회 또는 승격 · 파란색 강등'}
      </p>
    </section>
  );
}

function OptionMark({
  option,
  career,
}: {
  option: PathOption;
  career: CareerState;
}) {
  const o = option.offer;
  if (o) return <ClubBadge clubId={o.clubId} name={option.title} size={40} />;
  if (option.school)
    return <ClubBadge clubId={option.school} name={option.title} size={40} />;
  if (option.kind === 'enroll')
    return <ClubBadge clubId={career.circle} name={option.title} size={40} />;
  if (option.kind === 'tryout' || option.kind === 'scout')
    return <ClubBadge name="울산대학교" size={40} />;
  if (option.kind === 'sangmu')
    return <ClubBadge clubId={SANGMU_ID} name="김천 상무" size={40} />;
  const team = option.kind === 'stay' ? teamBadge(career) : null;
  if (team)
    return <ClubBadge clubId={team.clubId} name={team.name} size={40} />;
  return (
    <span className={ui.rowIcon} aria-hidden="true">
      <PixelIcon
        name={
          option.kind === 'retire'
            ? 'boots'
            : option.kind === 'active'
              ? 'helmet'
              : 'house'
        }
        size={26}
      />
    </span>
  );
}

function OptionRow({
  option,
  career,
  chance,
  onClick,
}: {
  option: PathOption;
  career: CareerState;
  chance?: number;
  onClick: () => void;
}) {
  const o = option.offer;
  return (
    <button className={ui.row} onClick={onClick}>
      <OptionMark option={option} career={career} />
      <span className={ui.rowText}>
        <span className={ui.rowTitle}>{option.title}</span>
        <span className={ui.rowSub}>{option.subtitle}</span>
        {chance !== undefined && (
          <span className={ui.rowSub} style={{ display: 'block' }}>
            합격 확률 {Math.round(chance * 100)}%
          </span>
        )}
        {o && (
          <span className={ui.rowSub} style={{ display: 'block' }}>
            연봉 {formatMoney(o.wage)}
            {o.kind !== 'loan' ? ` · ${o.years}년` : ''}
            {o.fee > 0 ? ` · 이적료 ${formatMoney(o.fee)}` : ''}
          </span>
        )}
      </span>
      <span className={ui.chevron}>
        <IconChevron size={18} />
      </span>
    </button>
  );
}

export function SeasonTab({ career }: { career: CareerState }) {
  const { showSeason } = useGame();
  const [option, setOption] = useState<PathOption | null>(null);
  const [sheet, setSheet] = useState<'tp' | 'counter' | 'track' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const d = career.phase === 'offseason' ? career.decision : null;
  const last = career.history[career.history.length - 1];

  const request = (kind: 'transfer' | 'loan' | 'raise') => {
    const err = act({ t: 'request', kind });
    setError(err);
  };

  return (
    <main className={ui.page}>
      {d && (
        <>
          <section className={ui.panel}>
            <p className={ui.kicker}>다음 이야기</p>
            <h2 className={ui.h1} style={{ margin: '4px 0 6px' }}>
              {d.title}
            </h2>
            <p className={ui.body}>{d.body}</p>
            {d.notice && (
              <p className={ui.noticeWarn} style={{ marginTop: 12 }}>
                {d.notice}
              </p>
            )}
            {d.advice && (
              <p className={ui.notice} style={{ marginTop: 12 }}>
                {d.advice}
              </p>
            )}
            {d.messages.map((m, i) => (
              <p key={i} className={ui.notice} style={{ marginTop: 10 }}>
                {m}
              </p>
            ))}
          </section>

          {trackPending(career) && (
            <section className={ui.panelTight}>
              <button className={ui.row} onClick={() => setSheet('track')}>
                <span className={ui.rowIcon}>
                  <PixelIcon name="grad" size={24} />
                </span>
                <span className={ui.rowText}>
                  <span className={ui.rowTitle}>
                    먼저 2학년 트랙을 골라요 <span className={ui.dot} />
                  </span>
                  <span className={ui.rowSub}>
                    트랙을 골라야 아래 길 가운데 하나를 고를 수 있어요
                  </span>
                </span>
                <span className={ui.chevron}>
                  <IconChevron size={18} />
                </span>
              </button>
            </section>
          )}
          {career.tp && (
            <section className={ui.panelTight}>
              <button className={ui.row} onClick={() => setSheet('tp')}>
                <span className={ui.rowIcon}>
                  <IconSpark size={20} />
                </span>
                <span className={ui.rowText}>
                  <span className={ui.rowTitle}>
                    전환점 · {career.tp.title} <span className={ui.dot} />
                  </span>
                  <span className={ui.rowSub}>이야기 확인하기</span>
                </span>
                <span className={ui.chevron}>
                  <IconChevron size={18} />
                </span>
              </button>
            </section>
          )}
          {career.tpResult && (
            <section className={ui.panel}>
              <p className={ui.kicker}>나의 선택 · {career.tpResult.title}</p>
              <p style={{ fontWeight: 700, margin: '4px 0' }}>
                {career.tpResult.choice}
              </p>
              <p
                className={career.tpResult.good ? ui.up : ui.down}
                style={{ fontSize: 14 }}
              >
                {career.tpResult.text}
              </p>
            </section>
          )}

          <section className={ui.panelTight}>
            <div className={ui.panelHead} style={{ padding: '12px 12px 0' }}>
              <h2 className={ui.panelTitle}>고를 수 있는 길</h2>
              <span className={ui.panelMeta}>{d.options.length}개</span>
            </div>
            {d.options.map((o) => (
              <OptionRow
                key={o.id}
                option={o}
                career={career}
                chance={
                  o.kind === 'tryout'
                    ? tryoutChance(career)
                    : o.test && o.school
                      ? schoolTestChance(career, o.school)
                      : undefined
                }
                onClick={() => setOption(o)}
              />
            ))}
          </section>

          {(d.canTransfer || d.canLoan || d.canRaise || d.counterLeft > 0) && (
            <section className={ui.panel}>
              <p className={ui.label} style={{ marginBottom: 10 }}>
                직접 움직여 보기
              </p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {d.canTransfer && (
                  <button
                    className={ui.btnSmall}
                    onClick={() => request('transfer')}
                  >
                    이적 요청
                  </button>
                )}
                {d.canLoan && (
                  <button
                    className={ui.btnSmall}
                    onClick={() => request('loan')}
                  >
                    임대 요청
                  </button>
                )}
                {d.canRaise && (
                  <button
                    className={ui.btnSmall}
                    onClick={() => request('raise')}
                  >
                    연봉 인상 요청
                  </button>
                )}
                {d.counterLeft > 0 && (
                  <button
                    className={ui.btnSmall}
                    onClick={() => setSheet('counter')}
                  >
                    역제안 보내기 ({d.counterLeft})
                  </button>
                )}
              </div>
              {error && (
                <p className={ui.noticeWarn} style={{ marginTop: 10 }}>
                  {error}
                </p>
              )}
            </section>
          )}
        </>
      )}

      {career.phase === 'preseason' && <Kickoff career={career} />}

      {last?.table && (
        <LeagueTable
          rows={last.table}
          me={
            last.stage === 'club' ? career.circle : (last.clubId ?? 'uni-ulsan')
          }
          title={last.tableName}
          youth={last.stage === 'middle' || last.stage === 'high'}
        />
      )}

      {career.history.length > 0 && (
        <section className={ui.panelTight}>
          <h2 className={ui.panelTitle} style={{ padding: '12px 12px 4px' }}>
            지난 시즌
          </h2>
          {career.history
            .map((h, i) => ({ h, i }))
            .reverse()
            .map(({ h, i }) => (
              <button key={i} className={ui.row} onClick={() => showSeason(i)}>
                <ClubBadge clubId={h.clubId} name={h.team} size={32} />
                <span className={ui.rowText}>
                  <span className={ui.rowTitle}>
                    {h.label} · {h.team}
                  </span>
                  <span className={ui.rowSub}>
                    {h.apps}경기 · {keyStatText(career.position, h, 2)} · 평점{' '}
                    {h.apps ? h.avgRating.toFixed(2) : '-'} · OVR {h.ovrEnd}
                    {h.trophies.length > 0 && (
                      <>
                        {' · '}
                        <InlineIcon name="trophy" label="트로피" />
                        {h.trophies.length}
                      </>
                    )}
                  </span>
                </span>
                <span className={ui.chevron}>
                  <IconChevron size={18} />
                </span>
              </button>
            ))}
        </section>
      )}

      {option && (
        <OptionSheet
          career={career}
          option={option}
          onClose={() => setOption(null)}
        />
      )}
      {sheet === 'tp' && (
        <TurningPointSheet career={career} onClose={() => setSheet(null)} />
      )}
      {sheet === 'counter' && (
        <CounterSheet career={career} onClose={() => setSheet(null)} />
      )}
      {sheet === 'track' && (
        <TrackSheet career={career} onClose={() => setSheet(null)} />
      )}
    </main>
  );
}
