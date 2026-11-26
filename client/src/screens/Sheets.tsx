import { Fragment, useMemo, useState } from 'react';
import {
  ATTR_LABEL,
  LEAGUES,
  MAJOR_BY_ID,
  ROLE_LABEL,
  SCHOOL_BY_ID,
  SCHOOL_KIND_LABEL,
  SHOP_BY_ID,
  TRACKS,
  UNI_ROLE_LABEL,
  UOU_ID,
  VARSITY_NAME,
  bestTrack,
  clubName,
  clubStrength,
  formatMoney,
  keysFor,
  leagueOfClub,
  ovr,
  posTrain,
  roleFromGap,
  schoolTestChance,
  tryoutChance,
  type AttrKey,
  type CareerState,
  type PathOption,
  type TpOption,
  type TurningPoint,
} from '@uou-ballon/engine';
import { ClubBadge } from '../components/ClubBadge';
import { IconCheck } from '../components/Icons';
import { PixelIcon } from '../components/PixelIcon';
import { Sheet } from '../components/Sheet';
import { SHOP_ICON, TRACK_ICON } from '../pixel/icons';
import { subjectJosa, trackGrowsText } from '../lib/teams';
import { act, currentCareer } from '../lib/store';
import { useGame } from './GameShell';
import ui from '../components/ui.module.css';
import g from './game.module.css';

export function TurningPointSheet({
  career,
  onClose,
}: {
  career: CareerState;
  onClose: () => void;
}) {
  const tp = career.tp;
  const [error, setError] = useState<string | null>(null);
  if (!tp) return null;
  const hasPicks = tp.options.some((o) => o.id.startsWith('pick:'));
  const choose = (id: string) => {
    const err = act({ t: 'tp', id });
    if (err) setError(err);
    else onClose();
  };
  return (
    <Sheet
      kicker={`${career.name} · 전환점`}
      title={tp.title}
      onClose={onClose}
    >
      <p className={ui.body} style={{ marginBottom: 16 }}>
        {tp.body}
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {tp.options.map((o) =>
          o.id.startsWith('pick:') ? null : o.id === 'keep' && hasPicks ? (
            <Fragment key={o.id}>
              <FocusPick career={career} tp={tp} onPick={choose} />
              <OptionButton option={o} onPick={choose} />
            </Fragment>
          ) : (
            <OptionButton key={o.id} option={o} onPick={choose} />
          ),
        )}
      </div>
      {error && (
        <p className={ui.noticeWarn} style={{ marginTop: 12 }}>
          {error}
        </p>
      )}
      <p className={ui.note} style={{ marginTop: 14 }}>
        진로를 먼저 정하면 이번 전환점은 지나가요.
      </p>
    </Sheet>
  );
}

function OptionButton({
  option: o,
  onPick,
}: {
  option: TpOption;
  onPick: (id: string) => void;
}) {
  return (
    <button className={g.option} onClick={() => onPick(o.id)}>
      <span className={g.optionTop}>
        <span>{o.label}</span>
        {o.chance !== undefined && (
          <span className={ui.badge}>성공 {Math.round(o.chance * 100)}%</span>
        )}
      </span>
      <span className={g.optionDesc}>{o.desc}</span>
    </button>
  );
}

function FocusPick({
  career,
  tp,
  onPick,
}: {
  career: CareerState;
  tp: TurningPoint;
  onPick: (id: string) => void;
}) {
  const keys = keysFor(career.position);
  const [sel, setSel] = useState<AttrKey[]>([]);
  const pair = (ks: readonly string[]) =>
    keys.filter((k) => ks.includes(k)).join(',');
  const id =
    sel.length < 2
      ? null
      : pair(sel) === pair(tp.param.split(','))
        ? 'accept'
        : `pick:${pair(sel)}`;
  const ok = id !== null && tp.options.some((o) => o.id === id);
  const toggle = (k: AttrKey) =>
    setSel((cur) =>
      cur.includes(k)
        ? cur.filter((x) => x !== k)
        : cur.length < 2
          ? [...cur, k]
          : cur,
    );
  return (
    <div className={g.pick}>
      <p className={g.pickHead}>
        직접 고르기 <span>{sel.length}/2</span>
      </p>
      {keys.map((k) => {
        const on = sel.includes(k);
        return (
          <button
            key={k}
            type="button"
            role="checkbox"
            aria-checked={on}
            className={on ? g.pickRowOn : g.pickRow}
            onClick={() => toggle(k)}
          >
            <span>
              {ATTR_LABEL[k]}
              {career.focus.includes(k) && (
                <span className={g.pickNow}>지금</span>
              )}
            </span>
            <b>{Math.round(career.attrs[k])}</b>
            <span className={g.pickCheck} aria-hidden="true">
              {on && <IconCheck size={12} />}
            </span>
          </button>
        );
      })}
      <button
        className={ui.btn}
        disabled={!ok}
        onClick={() => id && onPick(id)}
        style={{ marginTop: 6 }}
      >
        {sel.length < 2
          ? '두 개를 골라 주세요'
          : ok
            ? '이 두 능력치로 바꾼다'
            : '지금 방향과 같아요'}
      </button>
    </div>
  );
}

export function TrackSheet({
  career,
  onClose,
}: {
  career: CareerState;
  onClose: () => void;
}) {
  const rec = bestTrack(career.position).id;
  const [sel, setSel] = useState(rec);
  const [error, setError] = useState<string | null>(null);
  const choose = () => {
    const err = act({ t: 'track', id: sel });
    if (err) setError(err);
    else onClose();
  };
  return (
    <Sheet
      kicker={`${career.name} · 1학년을 마치며`}
      title="2학년 트랙 고르기"
      onClose={onClose}
    >
      <p className={ui.body} style={{ marginBottom: 14 }}>
        ICT융합학부는 1학년이 끝나면 트랙을 정해요. 대학에 있는 동안 고른 트랙의
        능력치가 더 잘 자라요. 한 번 정하면 바꿀 수 없어요.
      </p>
      <div role="radiogroup" aria-label="트랙" className={g.tracks}>
        {TRACKS.map((t) => {
          const on = t.id === sel;
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={on}
              className={on ? g.trackOn : g.track}
              onClick={() => setSel(t.id)}
            >
              <span className={g.trackIcon}>
                <PixelIcon name={TRACK_ICON[t.id]} size={40} />
              </span>
              <span className={g.trackText}>
                <span className={g.trackName}>
                  {t.name}
                  {t.id === rec && <span className={g.pickNow}>추천</span>}
                </span>
                <span className={g.trackGrows}>
                  {trackGrowsText(t.id, career.position)}
                </span>
                <span className={g.trackDesc}>{t.desc}</span>
              </span>
              <span className={g.pickCheck} aria-hidden="true">
                {on && <IconCheck size={12} />}
              </span>
            </button>
          );
        })}
      </div>
      {error && (
        <p className={ui.noticeWarn} style={{ marginTop: 12 }}>
          {error}
        </p>
      )}
      <button className={ui.btn} style={{ marginTop: 16 }} onClick={choose}>
        {TRACKS.find((t) => t.id === sel)?.name} 트랙으로 할게요
      </button>
    </Sheet>
  );
}

export function ShopSheet({
  career,
  onClose,
}: {
  career: CareerState;
  onClose: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const discount = 1 - (MAJOR_BY_ID[career.major]?.shop ?? 0);
  return (
    <Sheet title="상점" onClose={onClose}>
      <div className={ui.panelHead}>
        <span className={ui.kicker}>
          {career.shopBought
            ? '이번 비시즌 쇼핑 완료'
            : '이번 시즌 입고 · 하나를 골라 보세요'}
        </span>
        <span className="num" style={{ fontWeight: 700 }}>
          보유 {formatMoney(career.cash)}
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {career.shop.length === 0 && (
          <p className={ui.empty}>
            상점을 다 털었어요. 더 들어올 물건이 없어요.
          </p>
        )}
        {career.shop.map((id) => {
          const item = SHOP_BY_ID[id];
          const price = Math.round((item.price * discount) / 1e4) * 1e4;
          const can = !career.shopBought && career.cash >= price;
          return (
            <div key={id} className={g.item}>
              <span className={g.itemIcon} aria-hidden="true">
                {SHOP_ICON[id] ? (
                  <PixelIcon name={SHOP_ICON[id]} size={32} />
                ) : (
                  item.icon
                )}
              </span>
              <span className={ui.rowText}>
                <span className={ui.rowTitle}>{item.name}</span>
                <span className={ui.rowSub}>{item.effect}</span>
              </span>
              <button
                className={ui.btnSmall}
                disabled={!can}
                onClick={() => {
                  const err = act({ t: 'buy', id });
                  if (err) setError(err);
                }}
              >
                {formatMoney(price)}
              </button>
            </div>
          );
        })}
      </div>
      {error && (
        <p className={ui.noticeWarn} style={{ marginTop: 12 }}>
          {error}
        </p>
      )}
      <p className={ui.note} style={{ marginTop: 14 }}>
        비시즌마다 하나만 살 수 있고, 다음 비시즌에 새 상품 3개가 들어와요.
        비쌀수록 효과가 커요.
        {discount < 1 ? ' 회계학과 할인이 적용됐어요.' : ''}
      </p>
    </Sheet>
  );
}

function SchoolInfo({
  career,
  option,
}: {
  career: CareerState;
  option: PathOption;
}) {
  const x = SCHOOL_BY_ID[option.school ?? ''];
  if (!x) return null;
  const grows = (Object.keys(posTrain(x.train, career.position)) as AttrKey[])
    .map((k) => ATTR_LABEL[k])
    .join('·');
  return (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <ClubBadge clubId={x.id} name={x.name} size={44} />
        <div>
          <p style={{ fontWeight: 800 }}>{x.name}</p>
          <p className={ui.rowSub}>
            {SCHOOL_KIND_LABEL[x.kind]} · {x.region}
          </p>
        </div>
      </div>
      <p className={ui.body}>{x.desc}</p>
      <dl className={ui.kv} style={{ marginTop: 14 }}>
        <dt>경기 색깔</dt>
        <dd>
          {x.style.name} · {x.style.desc}
        </dd>
        {grows && (
          <>
            <dt>훈련</dt>
            <dd>
              {grows}
              {subjectJosa(grows)} 더 잘 자라요
            </dd>
          </>
        )}
        <dt>팀 전력</dt>
        <dd>{x.s}</dd>
        <dt>1학년 예상 역할</dt>
        <dd>{UNI_ROLE_LABEL[roleFromGap(ovr(career) - x.s)]}</dd>
        {option.test && (
          <>
            <dt>합격 확률</dt>
            <dd>{Math.round(schoolTestChance(career, x.id) * 100)}%</dd>
          </>
        )}
      </dl>
      {option.test ? (
        <p className={ui.notice} style={{ marginTop: 12 }}>
          감독은 OVR, 지난 시즌 평점, 명성, 중학교 때 든 트로피를 봐요. 떨어지면
          사기가 조금 떨어지고 다른 학교를 고를 수 있어요.
        </p>
      ) : (
        x.kind === 'normal' && (
          <p className={ui.noticeWarn} style={{ marginTop: 12 }}>
            축구부가 없어 훈련 환경이 떨어져요. 대신 경기는 많이 뛰어요.
          </p>
        )
      )}
    </>
  );
}

function levelText(career: CareerState, clubId: string): string {
  const now = career.contract
    ? clubStrength(career.world, career.contract.clubId)
    : 55;
  const diff = clubStrength(career.world, clubId) - now;
  if (diff >= 4) return '지금보다 높은 수준';
  if (diff <= -4) return '지금보다 낮은 수준';
  return '지금과 비슷한 수준';
}

export function OptionSheet({
  career,
  option,
  onClose,
}: {
  career: CareerState;
  option: PathOption;
  onClose: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const { celebrateSigning } = useGame();
  const o = option.offer;
  const decide = () => {
    const err = act({ t: 'decide', id: option.id });
    if (err) {
      setError(err);
      return;
    }
    if (o)
      celebrateSigning({
        clubId: o.clubId,
        loan: o.kind === 'loan',
        role: ROLE_LABEL[o.role],
        wage: o.wage,
        years: o.years,
      });
    else if (
      (option.kind === 'tryout' || option.kind === 'scout') &&
      currentCareer()?.stage === 'uni'
    )
      celebrateSigning({
        clubId: UOU_ID,
        loan: false,
        role: '',
        wage: 0,
        years: 0,
        varsity: true,
      });
    onClose();
  };
  const cta =
    option.kind === 'retire'
      ? option.title
      : option.kind === 'sangmu'
        ? '상무에 지원할게요'
        : option.kind === 'active'
          ? '현역으로 입대할게요'
          : option.kind === 'tryout' || option.test
            ? '입단 테스트를 볼게요'
            : option.kind === 'school'
              ? '이 학교로 진학할게요'
              : option.kind === 'enroll'
                ? '울산대에 입학할게요'
                : option.kind === 'scout'
                  ? '축구부에 들어갈게요'
                  : option.kind === 'stay'
                    ? '이 길로 갈게요'
                    : '이 제안을 받아들일게요';
  return (
    <Sheet kicker="고를 수 있는 길" title={option.title} onClose={onClose}>
      {o ? (
        <>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginBottom: 16,
            }}
          >
            <ClubBadge clubId={o.clubId} name={clubName(o.clubId)} size={44} />
            <div>
              <p style={{ fontWeight: 800 }}>{clubName(o.clubId)}</p>
              <p className={ui.rowSub}>
                {leagueOfClub(career.world, o.clubId).name} ·{' '}
                {levelText(career, o.clubId)}
              </p>
            </div>
          </div>
          <dl className={ui.kv}>
            <dt>역할</dt>
            <dd>{ROLE_LABEL[o.role]}</dd>
            <dt>연봉</dt>
            <dd>{formatMoney(o.wage)}</dd>
            <dt>계약 기간</dt>
            <dd>{o.kind === 'loan' ? '1시즌 임대' : `${o.years}년`}</dd>
            {o.fee > 0 && (
              <>
                <dt>이적료</dt>
                <dd>{formatMoney(o.fee)}</dd>
              </>
            )}
          </dl>
          <p className={ui.note} style={{ marginTop: 12 }}>
            역할이 출전 시간을 거의 결정해요. 연봉이 높아도 후보라면 벤치에 오래
            머물 수 있어요.
          </p>
        </>
      ) : option.school ? (
        <SchoolInfo career={career} option={option} />
      ) : (
        <p className={ui.body}>{option.subtitle}</p>
      )}
      {option.kind === 'enroll' && (
        <p className={ui.notice} style={{ marginTop: 12 }}>
          ICT융합학부 1학년으로 입학해 동아리 리그와 KUSF 클럽챔피언십을 뛰어요.
          1학년이 끝나면 트랙을 고르고 {VARSITY_NAME} 입단 테스트를 볼 수
          있어요.
        </p>
      )}
      {option.kind === 'tryout' && (
        <>
          <dl className={ui.kv} style={{ marginTop: 14 }}>
            <dt>합격 확률</dt>
            <dd>{Math.round(tryoutChance(career) * 100)}%</dd>
            <dt>내 OVR</dt>
            <dd>{ovr(career)}</dd>
          </dl>
          <p className={ui.notice} style={{ marginTop: 12 }}>
            {VARSITY_NAME} 감독은 OVR과 지난 시즌 평점을 봐요. 전환점이나
            상점으로 능력치가 오르면 합격 확률도 올라요. 떨어지면 사기가 조금
            떨어져요.
          </p>
        </>
      )}
      {option.kind === 'scout' && (
        <p className={ui.notice} style={{ marginTop: 12 }}>
          감독이 직접 부른 자리라 테스트 없이 들어가요. 다음 시즌부터 U리그와
          대학 대회에 나서요. 축구부 첫 시즌은 감독의 믿음을 얻는 데 시간이
          걸려요.
        </p>
      )}
      {option.kind === 'sangmu' && (
        <p className={ui.notice} style={{ marginTop: 12 }}>
          김천 상무에서 한 시즌 동안 군 복무를 하며 경기에 나서요. 선발 시험에서
          떨어질 수도 있어요.
        </p>
      )}
      {option.kind === 'active' && (
        <p className={ui.noticeWarn} style={{ marginTop: 12 }}>
          한 시즌 동안 공식 경기에 나설 수 없어요. 복무를 마치면 원래 소속으로
          돌아와요.
        </p>
      )}
      {error && (
        <p className={ui.noticeWarn} style={{ marginTop: 12 }}>
          {error}
        </p>
      )}
      <div className={ui.btnRow} style={{ marginTop: 22 }}>
        <button className={ui.btnGhost} onClick={onClose}>
          더 생각해 볼게요
        </button>
        <button
          className={option.kind === 'retire' ? ui.btnDanger : ui.btn}
          onClick={decide}
        >
          {cta}
        </button>
      </div>
    </Sheet>
  );
}

export function CounterSheet({
  career,
  onClose,
}: {
  career: CareerState;
  onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const [error, setError] = useState<string | null>(null);
  const d = career.decision;
  const me = ovr(career);
  const clubs = useMemo(
    () =>
      LEAGUES.flatMap((l) =>
        l.clubs.map((c) => ({ id: c.id, name: c.name, league: l.name })),
      )
        .filter((c) => c.id !== 'kr-gimcheon')
        .map((c) => ({ ...c, s: clubStrength(career.world, c.id) }))
        .sort((a, b) => b.s - a.s),
    [career.world],
  );
  if (!d) return null;
  const shown = (
    q ? clubs.filter((c) => c.name.includes(q) || c.league.includes(q)) : clubs
  ).slice(0, 60);
  return (
    <Sheet title="역제안 보내기" onClose={onClose}>
      <p className={ui.body} style={{ marginBottom: 12 }}>
        가고 싶은 구단에 직접 연락해요. 이번 비시즌 {d.counterLeft}번 남았어요.
        내 수준보다 높은 구단일수록 가능성이 낮아요.
      </p>
      <input
        className={ui.input}
        placeholder="구단·리그 검색"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div style={{ maxHeight: '50dvh', overflowY: 'auto', marginTop: 8 }}>
        {shown.map((c) => {
          const gap = c.s - me;
          const chance = gap <= -3 ? '높음' : gap <= 3 ? '보통' : '낮음';
          const tried = d.counterTried.includes(c.id);
          return (
            <button
              key={c.id}
              className={ui.row}
              disabled={tried || d.counterLeft <= 0}
              style={{ opacity: tried ? 0.45 : 1 }}
              onClick={() => {
                const err = act({ t: 'counter', clubId: c.id });
                if (err) setError(err);
                else onClose();
              }}
            >
              <ClubBadge clubId={c.id} name={c.name} size={30} />
              <span className={ui.rowText}>
                <span className={ui.rowTitle}>{c.name}</span>
                <span className={ui.rowSub}>{c.league}</span>
              </span>
              <span
                className={
                  chance === '높음'
                    ? ui.badge
                    : chance === '보통'
                      ? ui.badgeGold
                      : ui.badgeWarn
                }
              >
                {tried ? '보냄' : `가능성 ${chance}`}
              </span>
            </button>
          );
        })}
      </div>
      {error && (
        <p className={ui.noticeWarn} style={{ marginTop: 12 }}>
          {error}
        </p>
      )}
    </Sheet>
  );
}
