import {
  ATTR_LABEL,
  C0,
  COLLEGE_BY_ID,
  MAJOR_BY_ID,
  VARSITY_NAME,
  circleOf,
  NATION_BY_ID,
  POSITION_BY_ID,
  SCHOOL_BY_ID,
  TRACK_BY_ID,
  UNI_YEAR_LABEL,
  formatMoney,
  gradeLetter,
  isYouth,
  keysFor,
  ovr,
  preseasonInfo,
  styleOf,
  valueOf,
  type CareerState,
} from '@uou-ballon/engine';
import { Avatar } from '../components/Avatar';
import { ClubBadge } from '../components/ClubBadge';
import { InlineIcon, PixelFlag } from '../components/PixelIcon';
import { kitColor } from '../lib/helpers';
import { TRACK_ICON } from '../pixel/icons';
import ui from '../components/ui.module.css';
import g from './game.module.css';

const MILITARY: Record<CareerState['military'], string> = {
  none: '해당 없음',
  pending: '미필',
  sangmu: '김천 상무 복무 중',
  active: '현역 복무 중',
  done: '군필',
  exempt: '병역 특례',
};

function stageText(s: CareerState): string {
  if (s.phase === 'retired') return '은퇴';
  if (isYouth(s))
    return `${SCHOOL_BY_ID[s.school]?.name ?? ''} ${UNI_YEAR_LABEL[s.uniYear] ?? ''}`;
  if (s.stage === 'club')
    return `${circleOf(s.circle).name} ${UNI_YEAR_LABEL[s.uniYear] ?? ''}`;
  if (s.stage === 'uni')
    return `${VARSITY_NAME} ${UNI_YEAR_LABEL[s.uniYear] ?? ''}`;
  if (s.stage === 'military') return '현역 복무';
  if (s.contract?.loan) return '임대 중';
  const n = s.history.filter((h) => h.stage === 'pro').length;
  return `프로 ${n + (s.phase === 'preseason' ? 1 : 0)}년차`;
}

export function PlayerTab({ career }: { career: CareerState }) {
  const keys = keysFor(career.position);
  const last = career.history[career.history.length - 1];
  const clubId =
    career.stage === 'pro'
      ? (career.contract?.clubId ?? null)
      : career.stage === 'club'
        ? career.circle
        : isYouth(career)
          ? career.school
          : null;
  const teamName =
    career.phase === 'retired'
      ? (last?.team ?? '은퇴')
      : preseasonInfo(career).team;
  const major = MAJOR_BY_ID[career.major];
  const gpa = career.history.findLast((h) => h.gpa !== undefined)?.gpa;
  return (
    <main className={ui.page}>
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
              <ClubBadge clubId={clubId} name={teamName} size={18} />
              {teamName}
            </p>
            <h2
              className={ui.h2}
              style={{ display: 'flex', gap: 8, alignItems: 'center' }}
            >
              {career.name}{' '}
              <span className={ui.badge}>
                {POSITION_BY_ID[career.position].name}
              </span>
            </h2>
            <p className={ui.rowSub}>
              {styleOf(career.position, career.styleId).name} ·{' '}
              {career.weakFoot >= 70
                ? '양발'
                : career.foot === 'right'
                  ? '오른발'
                  : '왼발'}{' '}
              · {career.age}세 · 등번호 {career.number}
            </p>
          </div>
        </div>
        <div className={g.totals}>
          <div className={g.total}>
            <span className={g.totalLabel}>종합 능력치</span>
            <span className={g.totalValue}>{ovr(career)}</span>
          </div>
          <div className={g.total}>
            <span className={g.totalLabel}>최고 OVR</span>
            <span className={g.totalValue}>{career.peak}</span>
          </div>
          <div className={g.total}>
            <span className={g.totalLabel}>발롱도르</span>
            <span className={g.totalValue}>{career.ballon.length}</span>
          </div>
        </div>
      </section>

      <section className={ui.panel}>
        <div className={ui.panelHead}>
          <h2 className={ui.panelTitle}>능력치</h2>
          <span className={ui.panelMeta}>빨간색은 집중 육성</span>
        </div>
        <div className={ui.bars}>
          {keys.map((k) => {
            const v = Math.round(career.attrs[k]);
            const d = last ? v - Math.round(last.attrsStart[k]) : 0;
            const focus = career.focus.includes(k);
            return (
              <div key={k} className={ui.bar}>
                <span>{ATTR_LABEL[k]}</span>
                <span className={ui.barTrack}>
                  <span
                    className={focus ? ui.barFillFocus : ui.barFill}
                    style={{ width: `${v}%`, display: 'block' }}
                  />
                </span>
                <span className={ui.barValue}>
                  {v}{' '}
                  {d !== 0 && (
                    <span
                      className={d > 0 ? ui.up : ui.down}
                      style={{ fontSize: 12 }}
                    >
                      {d > 0 ? '+' : ''}
                      {d}
                    </span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {career.position !== 'GK' && (
        <section className={ui.panel}>
          <div className={ui.panelHead}>
            <h2 className={ui.panelTitle}>약발 숙련도</h2>
            <span className={ui.panelMeta}>
              {career.foot === 'right' ? '왼발' : '오른발'}
            </span>
          </div>
          <div className={ui.barTrack}>
            <span
              className={ui.barFillFocus}
              style={{ width: `${career.weakFoot}%`, display: 'block' }}
            />
          </div>
          <p className={ui.rowSub} style={{ marginTop: 8 }}>
            {career.weakFootPlan > 0
              ? `약발 훈련 중 · ${career.weakFootPlan}시즌 남음`
              : career.weakFoot >= 70
                ? '양발을 자유롭게 써요'
                : career.weakFoot >= 45
                  ? '약발도 제법 쓸 만해요'
                  : '아직은 주발이 편해요'}
          </p>
        </section>
      )}

      <section className={ui.panel}>
        <h2 className={ui.panelTitle} style={{ marginBottom: 14 }}>
          선수 정보
        </h2>
        <dl className={ui.kv}>
          <dt>단계</dt>
          <dd>{stageText(career)}</dd>
          <dt>국적</dt>
          <dd>
            <PixelFlag
              nation={career.nationality}
              height={13}
              fallback={NATION_BY_ID[career.nationality]?.flag}
              style={{ verticalAlign: '-1px' }}
            />{' '}
            {NATION_BY_ID[career.nationality]?.name}
          </dd>
          <dt>{isYouth(career) ? '진학할 전공' : '전공'}</dt>
          <dd>
            {major?.name}
            {major?.college && COLLEGE_BY_ID[major.college]
              ? ` · ${COLLEGE_BY_ID[major.college].name}`
              : ''}
          </dd>
          {career.stage === 'uni' && gpa !== undefined && (
            <>
              <dt>학점</dt>
              <dd className={gpa < C0 ? ui.down : undefined}>
                {gpa.toFixed(2)} · {gradeLetter(gpa)}
              </dd>
            </>
          )}
          {career.track && (
            <>
              <dt>트랙</dt>
              <dd>
                <InlineIcon name={TRACK_ICON[career.track]} size={14} />{' '}
                {TRACK_BY_ID[career.track]?.name}
              </dd>
            </>
          )}
          {career.circle && (
            <>
              <dt>{isYouth(career) ? '들어갈 동아리' : '소속 동아리'}</dt>
              <dd>{circleOf(career.circle).name}</dd>
            </>
          )}
          {career.contract && !career.contract.sangmu && (
            <>
              <dt>연봉</dt>
              <dd>{formatMoney(career.contract.wage)}</dd>
              <dt>계약</dt>
              <dd>
                {career.contract.loan
                  ? '임대 (1시즌)'
                  : career.contract.years > 0
                    ? `${career.contract.years}년 남음`
                    : '이번 비시즌 만료'}
              </dd>
            </>
          )}
          {!isYouth(career) && (
            <>
              <dt>추정 가치</dt>
              <dd>{formatMoney(valueOf(career))}</dd>
            </>
          )}
          <dt>보유 자금</dt>
          <dd>{formatMoney(career.cash)}</dd>
          <dt>통산 수입</dt>
          <dd>{formatMoney(career.earnings)}</dd>
          <dt>병역</dt>
          <dd>{MILITARY[career.military]}</dd>
          <dt>명성</dt>
          <dd>{Math.round(career.reputation)}</dd>
          <dt>사기</dt>
          <dd>{Math.round(career.morale)}</dd>
        </dl>
        {major && (
          <p className={ui.rowSub} style={{ marginTop: 12 }}>
            전공 특성 · {major.perk}
          </p>
        )}
      </section>
    </main>
  );
}
