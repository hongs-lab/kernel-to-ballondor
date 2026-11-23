import { useState } from 'react';
import {
  ATTR_LABEL,
  C0,
  DERBY_NAME,
  POSITION_BY_ID,
  ROLE_LABEL,
  UNI_ROLE_LABEL,
  gradeLetter,
  keysFor,
  leagueRecords,
  type CareerState,
  type CompLine,
  type DerbyGame,
  type Position,
  type SeasonRecord,
} from '@uou-ballon/engine';
import { ClubBadge } from '../components/ClubBadge';
import { InlineIcon, PixelIcon } from '../components/PixelIcon';
import { Sheet } from '../components/Sheet';
import { IconChevron } from '../components/Icons';
import {
  avg,
  finalGame,
  gameMine,
  gameWon,
  gameWord,
  keyStatText,
  resultTone,
  seasonEndTitle,
} from '../lib/helpers';
import { trophyIcon } from '../pixel/icons';
import { finalInfo, type FinalInfo } from '../lib/finals';
import { FinalBroadcast } from './FinalBroadcast';
import { Reactions } from './ReactionsTab';
import ui from '../components/ui.module.css';
import g from './game.module.css';

function CompRow({
  line,
  clubId,
  position,
  banned,
  onWatch,
}: {
  line: CompLine;
  clubId: string | null;
  position: Position;
  banned?: boolean;
  onWatch?: () => void;
}) {
  const tone = resultTone(line.result);
  const icon = trophyIcon(line.id);
  const [open, setOpen] = useState(false);
  const games = line.games ?? [];
  const fin = finalGame(line);
  return (
    <div>
      <div className={g.compRow}>
        <ClubBadge
          clubId={line.kind === 'national' ? null : clubId}
          name={line.team}
          size={30}
        />
        <div className={g.compText}>
          <p className={g.compName}>{line.name}</p>
          <p className={g.compSub}>
            {banned ? (
              '학점 C0 미만으로 출전 정지 · 팀 성적'
            ) : (
              <>
                {line.apps}경기 · {keyStatText(position, line, 2)} · 평점{' '}
                {avg(line)}
                {!fin && line.final ? ` · 결승 ${line.final}` : ''}
              </>
            )}
          </p>
          {fin && (
            <p className={g.compFinal}>
              결승 {fin.opp}{' '}
              <span className={gameWon(fin) ? ui.up : ui.down}>
                {fin.gf}-{fin.ga} {gameWord(fin)}
              </span>
              {gameMine(fin) && ` · ${gameMine(fin)}`}
            </p>
          )}
          {(games.length > 0 || onWatch) && (
            <div className={g.compActions}>
              {games.length > 0 && (
                <button
                  type="button"
                  className={g.gamesToggle}
                  aria-expanded={open}
                  onClick={() => setOpen(!open)}
                >
                  경기별 결과
                  <span className={open ? g.chevUp : g.chevDown}>
                    <IconChevron size={14} />
                  </span>
                </button>
              )}
              {onWatch && (
                <button type="button" className={g.watchBtn} onClick={onWatch}>
                  ▶ 결승 중계
                </button>
              )}
            </div>
          )}
        </div>
        <span
          className={`${g.compResult} ${tone === 'gold' ? ui.gold : tone === 'up' ? ui.up : ''}`}
        >
          {line.won ? (
            <>
              {line.result}{' '}
              <InlineIcon
                name={icon}
                label={icon === 'goldMedal' ? '금메달' : '트로피'}
              />
            </>
          ) : (
            line.result || '-'
          )}
        </span>
      </div>
      {open && (
        <ol className={g.games}>
          {games.map((x, i) => (
            <li key={i} className={x.stage === '결승' ? g.gameFinal : g.game}>
              <span className={g.gameStage}>{x.stage}</span>
              <span className={g.gameOpp}>
                {x.opp}
                {x.agg ? ' (합계)' : ''}
              </span>
              <b
                className={
                  gameWon(x) ? ui.up : x.gf < x.ga || x.pk ? ui.down : undefined
                }
              >
                {x.gf}-{x.ga} {gameWord(x)}
              </b>
              <span className={g.gameMe}>{gameMine(x)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function DerbyRow({ games }: { games: DerbyGame[] }) {
  const w = games.filter((x) => x.gf > x.ga).length;
  const d = games.filter((x) => x.gf === x.ga).length;
  const l = games.length - w - d;
  const record = [w && `${w}승`, d && `${d}무`, l && `${l}패`]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={g.compRow}>
      <ClubBadge clubId={games[0].oppId} name={games[0].opp} size={30} />
      <div className={g.compText}>
        <p className={g.compName}>
          {DERBY_NAME} · {games[0].opp}
        </p>
        <p className={g.compSub}>
          {games
            .map((x) => `${x.home ? '홈' : '원정'} ${x.gf}:${x.ga}`)
            .join(' · ')}
        </p>
      </div>
      <span className={`${g.compResult} ${w > l ? ui.up : ''}`}>{record}</span>
    </div>
  );
}

export function SeasonResult({
  rec,
  career,
  onConfirm,
  readOnly,
}: {
  rec: SeasonRecord;
  career: CareerState;
  onConfirm: () => void;
  readOnly?: boolean;
}) {
  const delta = rec.ovrEnd - rec.ovrStart;
  const [watch, setWatch] = useState<FinalInfo | null>(null);
  const watchFor = (line: CompLine) => {
    const info = finalInfo(rec, line);
    return info ? () => setWatch(info) : undefined;
  };
  const at = career.history.findIndex(
    (h) => h === rec || (h.year === rec.year && h.label === rec.label),
  );
  const records = at >= 0 ? (leagueRecords(career.history)[at] ?? []) : [];
  const keys = keysFor(career.position);
  const changes = keys
    .map((k) => ({
      k,
      from: Math.round(rec.attrsStart[k]),
      to: Math.round(rec.attrsEnd[k]),
    }))
    .filter((x) => x.to !== x.from)
    .sort((a, b) => Math.abs(b.to - b.from) - Math.abs(a.to - a.from))
    .slice(0, 3);

  return (
    <Sheet full onClose={readOnly ? onConfirm : undefined}>
      <div className={g.resultHead}>
        <p className={ui.kicker}>
          {rec.label} · {seasonEndTitle(rec)}
        </p>
        <h2 className={g.big}>
          종합 능력치가
          <br />
          <span className={delta >= 0 ? ui.up : ui.down}>{rec.ovrEnd}</span>
          {rec.ovrEnd % 10 === 0 || [1, 3, 6, 7, 8].includes(rec.ovrEnd % 10)
            ? '이'
            : '가'}{' '}
          됐어요
        </h2>
      </div>

      <dl className={ui.kv}>
        <dt>소속</dt>
        <dd>
          {rec.team}
          {rec.role
            ? ` · ${(rec.stage === 'uni' || rec.stage === 'club' ? UNI_ROLE_LABEL : ROLE_LABEL)[rec.role]}`
            : ''}
        </dd>
        <dt>출전</dt>
        <dd>
          {rec.apps}경기 · 선발 {rec.starts}
        </dd>
        <dt>{POSITION_BY_ID[career.position].name} 기록</dt>
        <dd>{keyStatText(career.position, rec)}</dd>
        <dt>평균 평점</dt>
        <dd>{rec.apps > 0 ? rec.avgRating.toFixed(2) : '-'}</dd>
        <dt>종합 능력치</dt>
        <dd>
          {rec.ovrStart} → {rec.ovrEnd}{' '}
          <span className={delta > 0 ? ui.up : delta < 0 ? ui.down : ui.kicker}>
            {delta >= 0 ? '+' : ''}
            {delta}
          </span>
        </dd>
        {changes.map((x) => (
          <Frag key={x.k} label={ATTR_LABEL[x.k]} from={x.from} to={x.to} />
        ))}
        {rec.caps > 0 && (
          <>
            <dt>A매치</dt>
            <dd>{rec.caps}경기</dd>
          </>
        )}
        {rec.gpa !== undefined && (
          <>
            <dt>학점</dt>
            <dd>
              {rec.gpa.toFixed(2)} · {gradeLetter(rec.gpa)}
              {rec.gpa < C0 && <span className={ui.down}> · C0 미만</span>}
            </dd>
          </>
        )}
      </dl>

      {rec.c0Ban && (
        <p className={ui.noticeWarn} style={{ marginTop: 14 }}>
          학점 C0 미만으로 U리그(권역리그·왕중왕전)에 못 나간 시즌이에요.
        </p>
      )}
      {rec.gpa !== undefined && rec.gpa < C0 && (
        <p className={ui.noticeWarn} style={{ marginTop: 14 }}>
          학점이 C0 아래예요. 다음 시즌에도 축구부에 있으면 U리그에 못 나가요.
        </p>
      )}

      {rec.injuries.length > 0 && (
        <p className={ui.noticeWarn} style={{ marginTop: 14 }}>
          {rec.injuries.join(' · ')}
        </p>
      )}

      <div className={g.section}>
        <h3 className={g.sectionTitle}>대회 결과</h3>
        {rec.comps.length === 0 && (
          <p className={ui.empty}>이번 시즌은 공식 경기가 없었어요.</p>
        )}
        {rec.comps.map((line) => (
          <CompRow
            key={line.id}
            line={line}
            clubId={rec.clubId}
            position={career.position}
            onWatch={watchFor(line)}
            banned={
              rec.c0Ban && (line.id === 'uni-league' || line.id === 'uni-kings')
            }
          />
        ))}
        {rec.derby && rec.derby.length > 0 && <DerbyRow games={rec.derby} />}
        {rec.national.map((line) => (
          <CompRow
            key={`n-${line.id}`}
            line={line}
            clubId={null}
            position={career.position}
            onWatch={watchFor(line)}
          />
        ))}
      </div>

      {(rec.awards.length > 0 ||
        rec.ballonRank !== null ||
        records.length > 0) && (
        <div className={g.section}>
          <h3 className={g.sectionTitle}>수상</h3>
          {records.map((r) => (
            <div key={r.name} className={g.trophy}>
              <span className={g.trophyIcon}>
                <PixelIcon name="star" size={24} />
              </span>
              <span>
                <b>{r.name}</b>
                <span className={ui.rowSub} style={{ display: 'block' }}>
                  {r.detail}
                </span>
              </span>
            </div>
          ))}
          {rec.ballonRank !== null && rec.ballonRank > 1 && (
            <div className={g.trophy}>
              <span className={g.trophyIcon}>
                <PixelIcon name="medal" size={24} />
              </span>
              <span>
                발롱도르 <b className="num">{rec.ballonRank}위</b>
              </span>
            </div>
          )}
          {rec.awards.map((a) => (
            <div key={a.id + a.name} className={g.trophy}>
              <span className={g.trophyIcon}>
                <PixelIcon
                  name={a.id === 'ballon' ? 'ballon' : 'star'}
                  size={24}
                />
              </span>
              <span>
                <b>{a.name}</b>
                <span className={ui.rowSub} style={{ display: 'block' }}>
                  {a.detail}
                </span>
              </span>
            </div>
          ))}
        </div>
      )}

      <div className={g.section}>
        <h3 className={g.sectionTitle}>언론·팬 반응</h3>
        <Reactions
          list={rec.reactions}
          team={{ clubId: rec.clubId, name: rec.team }}
        />
        <p className={ui.note} style={{ marginTop: 8 }}>
          게임 속 가상 매체와 커뮤니티의 반응이에요.
        </p>
      </div>

      <div style={{ height: 90 }} />
      <div className={ui.dock}>
        <button className={ui.btn} onClick={onConfirm} autoFocus>
          {readOnly ? '닫기' : '확인'}
        </button>
      </div>
      {watch && (
        <FinalBroadcast
          info={watch}
          position={career.position}
          name={career.name}
          onDone={() => setWatch(null)}
        />
      )}
    </Sheet>
  );
}

function Frag({
  label,
  from,
  to,
}: {
  label: string;
  from: number;
  to: number;
}) {
  const d = to - from;
  return (
    <>
      <dt>{label}</dt>
      <dd>
        {to}{' '}
        <span className={d >= 0 ? ui.up : ui.down}>
          {d >= 0 ? '+' : ''}
          {d}
        </span>
      </dd>
    </>
  );
}
