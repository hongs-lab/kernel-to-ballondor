import { useEffect, useId, type ReactNode } from 'react';
import { IconClose } from './Icons';
import ui from './ui.module.css';

interface Props {
  title?: ReactNode;
  kicker?: ReactNode;
  onClose?: () => void;
  full?: boolean;
  children: ReactNode;
}

export function Sheet({ title, kicker, onClose, full, children }: Props) {
  const id = useId();
  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  return (
    <div
      className={ui.overlay}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={full ? ui.sheetFull : ui.sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? id : undefined}
      >
        {(title || onClose) && (
          <div className={ui.sheetHead}>
            <div>
              {kicker && <p className={ui.kicker}>{kicker}</p>}
              {title && (
                <h2 id={id} className={ui.h2}>
                  {title}
                </h2>
              )}
            </div>
            {onClose && (
              <button className={ui.close} onClick={onClose} aria-label="닫기">
                <IconClose size={18} />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
