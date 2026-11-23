import { useState } from 'react';
import type { CareerState, Reaction } from '@uou-ballon/engine';
import { ClubBadge } from '../components/ClubBadge';
import { PixelIcon } from '../components/PixelIcon';
import { isIconName } from '../pixel/icons';
import ui from '../components/ui.module.css';
import g from './game.module.css';

export interface FanTeam {
  clubId: string | null;
  name: string;
}

function Profile({ c, team }: { c: Reaction; team?: FanTeam }) {
  if (c.fan && team)
    return (
      <span className={g.commentAvatarPic} aria-hidden="true">
        <ClubBadge clubId={team.clubId} name={team.name} size={26} />
      </span>
    );
  if (c.pic && isIconName(c.pic))
    return (
      <span className={g.commentAvatarPic} aria-hidden="true">
        <PixelIcon name={c.pic} size={26} />
      </span>
    );
  return (
    <span className={g.commentAvatar} aria-hidden="true">
      {c.user.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function Reactions({
  list,
  team,
}: {
  list: Reaction[];
  team?: FanTeam;
}) {
  const article = list.find((r) => r.kind === 'article');
  const comments = list.filter((r) => r.kind === 'comment');
  return (
    <div>
      {article && (
        <div className={g.article}>
          <p className={g.articleSource}>{article.source} · 기사</p>
          <p className={g.articleTitle}>{article.text}</p>
        </div>
      )}
      {comments.map((c, i) => (
        <div key={i} className={g.comment}>
          <Profile c={c} team={team} />
          <div className={g.commentBody}>
            <p className={g.commentUser}>
              {c.user}
              {c.tag && <span className={ui.badgeGold}>{c.tag}</span>}
            </p>
            <p className={g.commentText}>{c.text}</p>
            <p className={g.commentMeta}>
              <span>
                {c.source} · {c.ago}
              </span>
              <span className="num">♡ {c.likes.toLocaleString('ko-KR')}</span>
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ReactionsTab({ career }: { career: CareerState }) {
  const seasons = career.history.slice().reverse();
  const [index, setIndex] = useState(0);
  const rec = seasons[index];
  return (
    <main className={ui.page}>
      {seasons.length === 0 ? (
        <section className={ui.panel}>
          <p className={ui.empty}>
            첫 시즌을 치르면 언론과 팬들의 반응이 여기에 쌓여요.
          </p>
        </section>
      ) : (
        <>
          <div className={ui.chips} role="tablist" aria-label="시즌">
            {seasons.map((h, i) => (
              <button
                key={h.year + h.label}
                role="tab"
                aria-selected={i === index}
                className={i === index ? ui.chipOn : ui.chip}
                onClick={() => setIndex(i)}
              >
                {h.year}
              </button>
            ))}
          </div>
          <section className={ui.panel}>
            <div className={ui.panelHead}>
              <h2 className={ui.panelTitle}>언론·팬 반응</h2>
              <span className={ui.panelMeta}>
                {rec.label} · {rec.team}
              </span>
            </div>
            <Reactions
              list={rec.reactions}
              team={{ clubId: rec.clubId, name: rec.team }}
            />
            <p className={ui.note} style={{ marginTop: 12 }}>
              실제 매체·커뮤니티가 아닌 게임 속 가상 반응이에요.
            </p>
          </section>
        </>
      )}
    </main>
  );
}
