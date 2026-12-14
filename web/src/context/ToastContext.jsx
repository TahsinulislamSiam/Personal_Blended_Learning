import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { cx } from '../lib/format.js';
import { CheckIcon, AlertIcon, XIcon } from '../components/icons.jsx';

const ToastContext = createContext(null);

const TONES = {
  ok: { bar: 'bg-sage', icon: <CheckIcon size={14} />, tile: 'bg-sage-soft text-sage' },
  error: { bar: 'bg-brick', icon: <AlertIcon size={14} />, tile: 'bg-brick-soft text-brick' },
  info: { bar: 'bg-sky', icon: <span className="text-[11px] font-bold">i</span>, tile: 'bg-sky-soft text-sky' },
  warn: { bar: 'bg-amber', icon: <AlertIcon size={14} />, tile: 'bg-amber-soft text-amber' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => setToasts((current) => current.filter((toast) => toast.id !== id)), []);

  const push = useCallback(
    ({ title, description, tone = 'info', timeout = 4000 }) => {
      const id = ++idRef.current;
      setToasts((current) => [...current.slice(-3), { id, title, description, tone }]);
      if (timeout > 0) setTimeout(() => dismiss(id), timeout);
      return id;
    },
    [dismiss],
  );

  const value = useMemo(
    () => ({
      push,
      dismiss,
      success: (title, description) => push({ title, description, tone: 'ok' }),
      error: (title, description) => push({ title, description, tone: 'error', timeout: 6000 }),
      info: (title, description) => push({ title, description, tone: 'info' }),
      warn: (title, description) => push({ title, description, tone: 'warn' }),
    }),
    [push, dismiss],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex justify-center p-4 sm:inset-x-auto sm:right-4 sm:bottom-4">
        <div className="flex w-full max-w-sm flex-col gap-2">
          {toasts.map((toast) => {
            const tone = TONES[toast.tone] ?? TONES.info;
            return (
              <div
                key={toast.id}
                role="status"
                className="card pointer-events-auto animate-fade-up flex items-start gap-3 overflow-hidden p-3.5"
              >
                <span className={cx('absolute left-0 top-0 h-full w-1', tone.bar)} />
                <span className={cx('flex h-6 w-6 shrink-0 items-center justify-center rounded-full', tone.tile)}>{tone.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">{toast.title}</p>
                  {toast.description ? <p className="mt-0.5 text-xs leading-relaxed text-muted">{toast.description}</p> : null}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  aria-label="Dismiss"
                  className="rounded-md p-1 text-faint transition hover:bg-fern-100 hover:text-ink"
                >
                  <XIcon size={13} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside <ToastProvider>');
  return context;
}
