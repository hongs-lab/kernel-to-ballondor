import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ATTR_LABEL,
  KEY_STATS,
  STAT_LABEL,
  STUDY_PLANS,
  TRACK_BY_ID,
  SCHOOL_BY_ID,
  VARSITY_NAME,
  c0Banned,
  circleOf,
  isYouth,
  formatMoney,
  ovr,
  preseasonInfo,
  trackPending,
  type CareerState,
  type StudyPlan,
} from '@uou-ballon/engine';
import { Avatar } from '../components/Avatar';
import { ClubBadge } from '../components/ClubBadge';
import {
  IconBag,
  IconChevron,
  IconFlag,
  IconGrowth,
  IconSpark,
} from '../components/Icons';
import { PixelIcon } from '../components/PixelIcon';
import { Sheet } from '../components/Sheet';
import { kitColor, nationalSchedule, proTotals } from '../lib/helpers';
import { act } from '../lib/store';
import { trackGrowsText } from '../lib/teams';
import { TRACK_ICON } from '../pixel/icons';
import { useGame } from './GameShell';
import { Retired } from './Retired';
import { ShopSheet, TrackSheet, TurningPointSheet } from './Sheets';
import ui from '../components/ui.module.css';
import g from './game.module.css';

export function ProfileCard({ career }: { career: CareerState }) {
  const totals = proTotals(career);
  const team = isYouth(career)
    ? (SCHOOL_BY_ID[career.school]?.name ?? '')
    : career.stage === 'club'
      ? circleOf(career.circle).name
      : career.stage === 'uni'
        ? VARSITY_NAME
        : career.stage === 'military'
          ? '현역 복무'
          : career.contract
            ? preseasonInfo(career).team
            : '무소속';
  const delta = career.lastDelta;
  return (
    <section className={ui.panel}>
      <div className={g.profile}>
        <div className={g.avatarBox}>
          <Avatar
            spec={career.avatar}
            who={career}
            kit={kitColor(career)}
            size={48}
            number={career.number}
          />
        </div>
        <div style={{ minWidth: 0 }}>
          <p className={g.profileMeta}>
            {career.name} ·
            <ClubBadge
              clubId={
                career.stage === 'pro'
                  ? career.contract?.clubId
                  : career.stage === 'club'
                    ? career.circle
                    : isYouth(career)
                      ? career.school
                      : null
              }
              name={career.stage === 'uni' ? '울산대학교' : team}
              size={18}
            />
            {team} · {career.age}세
          </p>
          <p className={g.ovr}>
            <span className={g.ovrLabel}>종합 능력치</span>
            <span className={g.ovrValue}>{ovr(career)}</span>
          </p>
          {career.history.length > 0 && (
            <p
              className={delta > 0 ? ui.up : delta < 0 ? ui.down : ui.kicker}
              style={{ fontSize: 13, fontWeight: 650 }}
            >
              지난 시즌보다 {delta >= 0 ? '+' : ''}
              {delta}
            </p>
          )}
        </div>
      </div>
      <div className={g.totals}>
        <div className={g.total}>
          <span className={g.totalLabel}>프로 통산 경기</span>
          <span className={g.totalValue}>{totals.apps}</span>
        </div>
        {KEY_STATS[career.position].slice(0, 2).map((k) => (
          <div key={k} className={g.total}>
            <span className={g.totalLabel}>{STAT_LABEL[k]}</span>
            <span className={g.totalValue}>{totals[k]}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Kickoff({ career }: { career: CareerState }) {
  const { startSeason } = useGame();
  const info = preseasonInfo(career);
  const schedule = nationalSchedule(career);
  const label = info.label;
  return (
    <section className={`${ui.panel} ${g.kickoff}`}>
      <div>
        <p className={ui.kicker}>
          {career.history.length === 0
            ? '첫 시즌을 앞두고 있어요'
            : '새 시즌을 앞두고 있어요'}
        </p>
        <h2 className={ui.h2}>{label}</h2>
      </div>
      <dl className={ui.kv}>
        <dt>소속</dt>
        <dd>{info.team}</dd>
        {info.league && (
          <>
            <dt>무대</dt>
            <dd>{info.league}</dd>
          </>
        )}
        {info.role && (
          <>
            <dt>예상 역할</dt>
            <dd>{info.role}</dd>
          </>
        )}
        {info.wage > 0 && (
          <>
            <dt>연봉 · 계약</dt>
            <dd>
              {formatMoney(info.wage)} · {info.years}년 남음
            </dd>
          </>
        )}
      </dl>
      {career.stage === 'uni' && (
        <div className={g.study}>
          <p className={ui.label}>이번 시즌 수업</p>
          <div
            className={ui.chips}
            role="radiogroup"
            aria-label="이번 시즌 수업"
          >
            {(Object.keys(STUDY_PLANS) as StudyPlan[]).map((plan) => (
              <button
                key={plan}
                type="button"
                role="radio"
                aria-checked={career.study === plan}
                className={career.study === plan ? ui.chipOn : ui.chip}
                onClick={() => act({ t: 'study', plan })}
              >
                {STUDY_PLANS[plan].label}
              </button>
            ))}
          </div>
          <p className={ui.rowSub}>{STUDY_PLANS[career.study].desc}</p>
          {c0Banned(career) && (
            <p className={ui.noticeWarn}>
              학점이 C0 아래라 이번 시즌 U리그(권역리그·왕중왕전)에 못 나가요.
              춘계·추계연맹전과 전국체전은 뛸 수 있어요.
            </p>
          )}
        </div>
      )}
      {schedule.length > 0 && (
        <div className={g.schedule}>
          <p className={ui.label}>올해 국가대표 일정</p>
          {schedule.map((s) => (
            <div key={s} className={g.scheduleItem}>
              {s}
            </div>
          ))}
        </div>
      )}
      <button className={ui.btn} onClick={startSeason}>
        {label} 시작
      </button>
    </section>
  );
}

export function Home({ career }: { career: CareerState }) {
  const navigate = useNavigate();
  const [sheet, setSheet] = useState<'tp' | 'shop' | 'retire' | 'track' | null>(
    null,
  );

  if (career.phase === 'retired') return <Retired career={career} />;

  const d = career.decision;
  const offseason = career.phase === 'offseason';
  const canRetire =
    career.phase === 'preseason' || career.phase === 'offseason';

  return (
    <main className={ui.page}>
      <ProfileCard career={career} />

      {career.phase === 'preseason' && <Kickoff career={career} />}

      {offseason && (
        <section className={ui.panelTight}>
          <h2 className={ui.panelTitle} style={{ padding: '12px 12px 4px' }}>
            확인할 일
          </h2>
          {trackPending(career) && (
            <button className={ui.row} onClick={() => setSheet('track')}>
              <span className={ui.rowIcon}>
                <PixelIcon name="grad" size={24} />
              </span>
              <span className={ui.rowText}>
                <span className={ui.rowTitle}>
                  2학년 트랙을 정할 차례예요 <span className={ui.dot} />
                </span>
                <span className={ui.rowSub}>
                  트랙을 골라야 다음 진로를 정할 수 있어요
                </span>
              </span>
              <span className={ui.chevron}>
                <IconChevron size={18} />
              </span>
            </button>
          )}
          {c0Banned(career) && (
            <div className={ui.row}>
              <span className={ui.rowIcon}>
                <PixelIcon name="test" size={24} />
              </span>
              <span className={ui.rowText}>
                <span className={ui.rowTitle}>
                  학점 C0 미만 · 다음 시즌 U리그 출전 정지
                </span>
                <span className={ui.rowSub}>
                  축구부에 남으면 권역리그·왕중왕전에 못 나가요.
                  연맹전·전국체전은 뛸 수 있어요
                </span>
              </span>
            </div>
          )}
          {d && (
            <button className={ui.row} onClick={() => navigate('/season')}>
              <span className={ui.rowIcon}>
                <IconFlag size={20} />
              </span>
              <span className={ui.rowText}>
                <span className={ui.rowTitle}>
                  다음 진로를 정할 차례예요 <span className={ui.dot} />
                </span>
                <span className={ui.rowSub}>
                  {d.options
                    .filter((o) => o.kind !== 'retire')
                    .slice(0, 2)
                    .map((o) => o.title)
                    .join(' · ') || d.title}
                </span>
              </span>
              <span className={ui.chevron}>
                <IconChevron size={18} />
              </span>
            </button>
          )}
          {career.tp && (
            <button className={ui.row} onClick={() => setSheet('tp')}>
              <span className={ui.rowIcon}>
                <IconSpark size={20} />
              </span>
              <span className={ui.rowText}>
                <span className={ui.rowTitle}>
                  전환점이 찾아왔어요 <span className={ui.dot} />
                </span>
                <span className={ui.rowSub}>{career.tp.title}</span>
              </span>
              <span className={ui.chevron}>
                <IconChevron size={18} />
              </span>
            </button>
          )}
          {career.tpResult && (
            <div className={ui.row}>
              <span className={ui.rowIcon}>
                <IconSpark size={20} />
              </span>
              <span className={ui.rowText}>
                <span className={ui.rowTitle}>{career.tpResult.choice}</span>
                <span className={ui.rowSub}>{career.tpResult.text}</span>
              </span>
            </div>
          )}
          <div className={ui.row}>
            <span className={ui.rowIcon}>
              <IconGrowth size={20} />
            </span>
            <span className={ui.rowText}>
              <span className={ui.rowTitle}>집중 육성 중</span>
              <span className={ui.rowSub}>
                {career.focus.map((k) => ATTR_LABEL[k]).join(', ') || '없음'}
              </span>
            </span>
          </div>
          {career.track &&
            (career.stage === 'club' || career.stage === 'uni') && (
              <div className={ui.row}>
                <span className={ui.rowIcon}>
                  <PixelIcon name={TRACK_ICON[career.track]} size={24} />
                </span>
                <span className={ui.rowText}>
                  <span className={ui.rowTitle}>
                    {TRACK_BY_ID[career.track]?.name} 트랙
                  </span>
                  <span className={ui.rowSub}>
                    {trackGrowsText(career.track, career.position)}
                  </span>
                </span>
              </div>
            )}
          {career.shop.length > 0 && !career.shopBought && (
            <button className={ui.row} onClick={() => setSheet('shop')}>
              <span className={ui.rowIcon}>
                <IconBag size={20} />
              </span>
              <span className={ui.rowText}>
                <span className={ui.rowTitle}>새 상품이 입고됐어요</span>
                <span className={ui.rowSub}>
                  번 돈으로 비시즌마다 하나를 살 수 있어요 · 보유{' '}
                  {formatMoney(career.cash)}
                </span>
              </span>
              <span className={ui.chevron}>
                <IconChevron size={18} />
              </span>
            </button>
          )}
          {d?.advice && (
            <p className={ui.notice} style={{ margin: 8 }}>
              {d.advice}
            </p>
          )}
        </section>
      )}

      {canRetire && (
        <button
          className={ui.linkBtn}
          style={{ alignSelf: 'center' }}
          onClick={() => setSheet('retire')}
        >
          지금 은퇴하기
        </button>
      )}

      {sheet === 'tp' && (
        <TurningPointSheet career={career} onClose={() => setSheet(null)} />
      )}
      {sheet === 'shop' && (
        <ShopSheet career={career} onClose={() => setSheet(null)} />
      )}
      {sheet === 'track' && (
        <TrackSheet career={career} onClose={() => setSheet(null)} />
      )}
      {sheet === 'retire' && (
        <Sheet title="정말 은퇴할까요?" onClose={() => setSheet(null)}>
          <p className={ui.body}>은퇴하면 커리어가 끝나요. 되돌릴 수 없어요.</p>
          <div className={ui.btnRow} style={{ marginTop: 22 }}>
            <button className={ui.btnGhost} onClick={() => setSheet(null)}>
              계속 뛸게요
            </button>
            <button
              className={ui.btnDanger}
              onClick={() => {
                act({ t: 'retire' });
                setSheet(null);
              }}
            >
              은퇴하기
            </button>
          </div>
        </Sheet>
      )}
    </main>
  );
}
