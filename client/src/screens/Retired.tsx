import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CIRCLE_BY_ID,
  MAJOR_BY_ID,
  NATION_BY_ID,
  POSITION_BY_ID,
  formatMoney,
  retireNews,
  type CareerState,
  type CareerSummary,
  type StoryEvent,
} from '@uou-ballon/engine';
import { Avatar } from '../components/Avatar';
import { saveCardImage } from '../lib/cardImage';
import { keyStatText, kitColor } from '../lib/helpers';
import { FarewellStory } from './Farewell';
import { useGame } from './GameShell';
import { Reactions } from './ReactionsTab';
import { resetCareer } from '../lib/store';
import ui from '../components/ui.module.css';
import g from './game.module.css';

export function CareerCard({
  summary,
  title,
  kit,
  onReplay,
}: {
  summary: CareerSummary;
  title: string;
  kit: string;
  onReplay?: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  return (
    <section className={g.card}>
      <div className={g.cardTop}>
        <div className={g.avatarBox}>
          <Avatar
            spec={summary.avatar}
            who={summary}
            kit={kit}
            size={48}
            number={summary.number}
          />
        </div>
        <div style={{ minWidth: 0 }}>
          <p className={g.cardTitle}>{title}</p>
          <h2 className={ui.h2}>
            {summary.name}{' '}
            <span
              className="num"
              style={{ color: 'var(--muted)', fontSize: 16 }}
            >
              #{summary.number}
            </span>
          </h2>
          <p className={ui.rowSub}>
            {POSITION_BY_ID[summary.position].name} ·{' '}
            {NATION_BY_ID[summary.nationality]?.name} · 울산대{' '}
            {MAJOR_BY_ID[summary.major]?.name}
            {summary.circle && CIRCLE_BY_ID[summary.circle]
              ? ` · ${CIRCLE_BY_ID[summary.circle].name}`
              : ''}
          </p>
        </div>
      </div>
      <div className={g.cardStats}>
        <div className={g.cardStat}>
          <p
            className={`${g.cardStatValue} ${summary.ballon > 0 ? ui.gold : ''}`}
          >
            {summary.ballon}
          </p>
          <p className={g.cardStatLabel}>발롱도르</p>
        </div>
        <div className={g.cardStat}>
          <p className={g.cardStatValue}>{summary.peak}</p>
          <p className={g.cardStatLabel}>최고 OVR</p>
        </div>
        <div className={g.cardStat}>
          <p className={g.cardStatValue}>{summary.titles}</p>
          <p className={g.cardStatLabel}>우승</p>
        </div>
        <div className={g.cardStat}>
          <p className={g.cardStatValue}>{summary.awards}</p>
          <p className={g.cardStatLabel}>개인상</p>
        </div>
      </div>
      <dl className={ui.kv} style={{ marginTop: 16 }}>
        <dt>프로 통산 (A매치 포함)</dt>
        <dd>
          {summary.apps}경기 · {keyStatText(summary.position, summary)}
        </dd>
        <dt>평균 평점</dt>
        <dd>{summary.avgRating.toFixed(2)}</dd>
        <dt>대표 구단</dt>
        <dd>{summary.clubName}</dd>
        <dt>거친 구단</dt>
        <dd>
          {summary.clubs}곳{summary.oneClub ? ' · 원클럽맨' : ''}
        </dd>
        <dt>A매치</dt>
        <dd>{summary.caps}경기</dd>
        {(summary.runnerUps ?? 0) > 0 && (
          <>
            <dt>준우승</dt>
            <dd>{summary.runnerUps}회</dd>
          </>
        )}
        {(summary.topFee ?? 0) > 0 && (
          <>
            <dt>최고 이적료</dt>
            <dd>{formatMoney(summary.topFee)}</dd>
          </>
        )}
        {summary.youthApps > 0 && (
          <>
            <dt>중·고 시절</dt>
            <dd>
              {summary.youthApps}경기 {summary.youthGoals}골
              {summary.school ? ` · ${summary.school}` : ''}
            </dd>
          </>
        )}
        {summary.circleApps > 0 && (
          <>
            <dt>동아리 시절</dt>
            <dd>
              {summary.circleApps}경기 {summary.circleGoals}골
            </dd>
          </>
        )}
        {summary.uniApps > 0 && (
          <>
            <dt>축구부 시절</dt>
            <dd>
              {summary.uniApps}경기 {summary.uniGoals}골
            </dd>
          </>
        )}
        <dt>통산 수입</dt>
        <dd>{formatMoney(summary.earnings)}</dd>
      </dl>
      <div className={ui.btnRow} style={{ marginTop: 16 }}>
        {onReplay && (
          <button className={ui.btnSmall} onClick={onReplay}>
            커리어 요약 다시 보기
          </button>
        )}
        <button
          className={ui.btnSmall}
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            setSaveError(null);
            try {
              await saveCardImage(summary, title, kit);
            } catch (e) {
              setSaveError(
                e instanceof Error ? e.message : '저장하지 못했어요.',
              );
            } finally {
              setSaving(false);
            }
          }}
        >
          {saving ? '그리는 중…' : '카드 이미지 저장'}
        </button>
      </div>
      {saveError && (
        <p className={ui.down} style={{ marginTop: 8, fontSize: 13 }}>
          {saveError}
        </p>
      )}
    </section>
  );
}

export function RetireNewsPanel({
  summary,
  legends,
}: {
  summary: CareerSummary;
  legends: number;
}) {
  const news = retireNews(summary, legends);
  return (
    <section className={ui.panel}>
      <div className={ui.panelHead}>
        <h2 className={ui.panelTitle}>은퇴 뉴스</h2>
      </div>
      <div className={g.article}>
        <p className={g.articleSource}>{news.source} · 기사</p>
        <p className={g.articleTitle}>{news.headline}</p>
        <p className={g.articleLead}>{news.lead}</p>
      </div>
      <Reactions
        list={news.comments}
        team={{ clubId: summary.club || null, name: summary.clubName }}
      />
      <p className={ui.note} style={{ marginTop: 12 }}>
        실제 매체·커뮤니티가 아닌 게임 속 가상 반응이에요.
      </p>
    </section>
  );
}

export function Story({ story }: { story: StoryEvent[] }) {
  return (
    <div className={g.timeline}>
      {story.map((e, i) => (
        <div key={i} className={g.timelineItem}>
          <span className={g.timelineYear}>
            {e.year}
            <br />
            {e.age}세
          </span>
          <span>{e.text}</span>
        </div>
      ))}
    </div>
  );
}

export function Retired({ career }: { career: CareerState }) {
  const navigate = useNavigate();
  const r = career.retired;
  const { farewell, endFarewell } = useGame();
  const [replay, setReplay] = useState(false);
  if (!r) return null;

  return (
    <main className={ui.page}>
      <CareerCard
        summary={r.summary}
        title={r.title}
        kit={kitColor(career)}
        onReplay={() => setReplay(true)}
      />

      <RetireNewsPanel summary={r.summary} legends={r.legends.length} />

      {r.legends.length > 0 && (
        <section className={ui.panel}>
          <h2 className={ui.panelTitle} style={{ marginBottom: 8 }}>
            클럽 레전드
          </h2>
          {r.legends.map((l) => (
            <p key={l.clubId} className={ui.gold} style={{ fontWeight: 700 }}>
              {l.name} · {l.number}번 영구결번
            </p>
          ))}
        </section>
      )}

      <section className={ui.panel}>
        <h2 className={ui.panelTitle} style={{ marginBottom: 4 }}>
          인생 이야기
        </h2>
        <Story story={career.story} />
      </section>

      <button
        className={ui.btn}
        onClick={() => {
          resetCareer();
          navigate('/new');
        }}
      >
        새로운 인생 시작하기
      </button>

      {(farewell || replay) && (
        <FarewellStory
          career={career}
          r={r}
          onClose={() => {
            endFarewell();
            setReplay(false);
          }}
        />
      )}
    </main>
  );
}
