import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { markNoticeRead, type Notice } from '../lib/notices';
import { act, resetCareer, useCareer } from '../lib/store';
import { setTheme, useTheme, type ThemeMode } from '../lib/theme';
import { Sheet } from './Sheet';
import { isIconName, type IconName } from '../pixel/icons';
import { IconChevron } from './Icons';
import { InlineIcon, PixelIcon } from './PixelIcon';
import ui from './ui.module.css';

export function NoticesSheet({
  notices,
  onClose,
}: {
  notices: Notice[];
  onClose: () => void;
}) {
  useEffect(() => {
    if (notices[0]) markNoticeRead(notices[0].id);
  }, [notices]);
  return (
    <Sheet title="소식" onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {notices.map((n) => (
          <article key={n.id}>
            <p className={ui.note}>{n.date}</p>
            <h3 className={ui.panelTitle} style={{ margin: '4px 0 12px' }}>
              {n.title}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {n.items.map((it) => (
                <div key={it.title}>
                  <p style={{ fontWeight: 700, fontSize: 14 }}>
                    {isIconName(it.icon) ? (
                      <InlineIcon name={it.icon} size={16} />
                    ) : (
                      it.icon
                    )}{' '}
                    {it.title}
                  </p>
                  <p className={ui.body}>{it.body}</p>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
      <button className={ui.btn} style={{ marginTop: 24 }} onClick={onClose}>
        확인
      </button>
    </Sheet>
  );
}

const MODES: { id: ThemeMode; label: string }[] = [
  { id: 'system', label: '시스템' },
  { id: 'light', label: '라이트' },
  { id: 'dark', label: '다크' },
];

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const career = useCareer();
  const mode = useTheme();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState<'reset' | 'retire' | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (confirm) {
    const retire = confirm === 'retire';
    return (
      <Sheet
        title={retire ? '정말 은퇴할까요?' : '새로운 인생을 시작할까요?'}
        onClose={() => setConfirm(null)}
      >
        <p className={ui.body}>
          {retire
            ? '은퇴하면 커리어가 끝나요. 되돌릴 수 없어요.'
            : '지금 커리어는 이 기기에서 지워져요. 되돌릴 수 없어요.'}
        </p>
        <div className={ui.btnRow} style={{ marginTop: 22 }}>
          <button className={ui.btnGhost} onClick={() => setConfirm(null)}>
            취소
          </button>
          <button
            className={ui.btnDanger}
            onClick={() => {
              if (retire) {
                const err = act({ t: 'retire' });
                if (err) setMessage(err);
                else onClose();
              } else {
                resetCareer();
                onClose();
                navigate('/new');
              }
            }}
          >
            {retire ? '은퇴하기' : '새로 시작하기'}
          </button>
        </div>
      </Sheet>
    );
  }

  const canRetire =
    career && (career.phase === 'preseason' || career.phase === 'offseason');

  return (
    <Sheet title="설정" onClose={onClose}>
      <p className={ui.label} style={{ marginBottom: 8 }}>
        화면 모드
      </p>
      <div className={ui.segment} role="radiogroup" aria-label="화면 모드">
        {MODES.map((m) => (
          <button
            key={m.id}
            role="radio"
            aria-checked={mode === m.id}
            className={mode === m.id ? ui.segmentOn : ui.segmentItem}
            onClick={() => setTheme(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>
      <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column' }}>
        <MenuRow
          icon="book"
          title="게임 가이드"
          sub="시작부터 은퇴까지"
          onClick={() => navigate('/guide')}
        />
        {career && (
          <MenuRow
            icon="sprout"
            title="새로운 인생 시작"
            sub="현재 커리어를 지워요"
            onClick={() => setConfirm('reset')}
          />
        )}
        {canRetire && (
          <MenuRow
            icon="boots"
            title="은퇴하기"
            sub="선수 생활을 마치고 기록을 남겨요"
            onClick={() => setConfirm('retire')}
          />
        )}
      </div>
      {message && (
        <p className={ui.notice} style={{ marginTop: 12 }}>
          {message}
        </p>
      )}
      <p className={ui.note} style={{ marginTop: 16 }}>
        커리어는 이 브라우저에 자동 저장돼요. 브라우저 데이터를 지우거나 기기를
        바꾸면 이어서 할 수 없어요.
      </p>
    </Sheet>
  );
}

function MenuRow({
  icon,
  title,
  sub,
  onClick,
}: {
  icon: IconName;
  title: string;
  sub: string;
  onClick: () => void;
}) {
  return (
    <button className={ui.row} onClick={onClick}>
      <span className={ui.rowIcon} aria-hidden="true">
        <PixelIcon name={icon} size={26} />
      </span>
      <span className={ui.rowText}>
        <span className={ui.rowTitle}>{title}</span>
        <span className={ui.rowSub}>{sub}</span>
      </span>
      <span className={ui.chevron}>
        <IconChevron size={18} />
      </span>
    </button>
  );
}
