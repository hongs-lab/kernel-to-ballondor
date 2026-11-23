import { useState, type ReactNode } from 'react';
import { IconGear, IconMegaphone } from './Icons';
import { NoticesSheet, SettingsSheet } from './Sheets';
import { NOTICES, noticeUnread } from '../lib/notices';
import g from '../screens/game.module.css';

export function AppHeader({
  title,
  bare,
}: {
  title?: ReactNode;
  bare?: boolean;
}) {
  const [open, setOpen] = useState<'notices' | 'settings' | null>(null);
  const [, force] = useState(0);
  const unread = noticeUnread();

  return (
    <>
      <header className={g.header}>
        {bare ? (
          <span />
        ) : title ? (
          <h1 className={g.headerTitle}>{title}</h1>
        ) : (
          <div className={g.brand}>
            <span className={g.brandName}>커널에서 발롱까지</span>
            <span className={g.brandSub}>나만의 축구 인생 시뮬레이션</span>
          </div>
        )}
        <div className={g.icons}>
          <button
            className={g.iconBtn}
            onClick={() => setOpen('notices')}
            aria-label="소식"
          >
            <IconMegaphone />
            {unread && <span className={g.iconDot} />}
          </button>
          <button
            className={g.iconBtn}
            onClick={() => setOpen('settings')}
            aria-label="설정"
          >
            <IconGear />
          </button>
        </div>
      </header>
      {open === 'notices' && (
        <NoticesSheet
          notices={NOTICES}
          onClose={() => {
            setOpen(null);
            force((n) => n + 1);
          }}
        />
      )}
      {open === 'settings' && <SettingsSheet onClose={() => setOpen(null)} />}
    </>
  );
}
