import { useEffect } from 'react';
import { cx } from '../lib/format.js';
import { kindMeta, TONE_BLOCK, TONE_CHIP } from '../lib/constants.js';
import { XIcon } from './icons.jsx';

/* --------------------------------- Button --------------------------------- */
const BUTTON_VARIANTS = {
  primary: 'bg-fern-500 text-white hover:bg-fern-600 border border-fern-500 shadow-[0_10px_24px_-16px_rgba(18,52,33,0.9)]',
  secondary: 'bg-surface text-ink border border-line hover:border-fern-300 hover:bg-fern-100',
  ghost: 'bg-transparent text-ink-soft border border-transparent hover:bg-fern-100 hover:text-ink',
  danger: 'bg-brick text-white border border-brick hover:brightness-95',
  subtle: 'bg-fern-100 text-fern-600 border border-fern-200 hover:bg-fern-200',
};

const BUTTON_SIZES = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
};

export function Button({ variant = 'primary', size = 'md', className, type = 'button', loading, children, ...rest }) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex items-center justify-center font-semibold transition disabled:cursor-not-allowed disabled:opacity-55',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
      )}
      disabled={rest.disabled || loading}
      {...rest}
    >
      {loading ? <Spinner size={14} /> : null}
      {children}
    </button>
  );
}

export function IconButton({ label, className, children, ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-ink-soft transition sm:h-8 sm:w-8',
        'hover:border-fern-300 hover:bg-fern-100 hover:text-ink',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* --------------------------------- Spinner -------------------------------- */
export function Spinner({ size = 16, className }) {
  return (
    <span
      className={cx('inline-block animate-spin rounded-full border-2 border-current border-t-transparent opacity-70', className)}
      style={{ width: size, height: size }}
      role="status"
      aria-label="Loading"
    />
  );
}

/* ---------------------------------- Card ---------------------------------- */
export function Card({ className, children, ...rest }) {
  return (
    <section className={cx('card', className)} {...rest}>
      {children}
    </section>
  );
}

export function CardHeader({ title, subtitle, action, icon }) {
  return (
    <header className="flex items-start justify-between gap-3 border-b border-line-soft px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        {icon ? <span className="mt-0.5 text-fern-500">{icon}</span> : null}
        <div className="min-w-0">
          <h2 className="truncate text-sm font-bold tracking-tight text-ink">{title}</h2>
          {subtitle ? <p className="mt-0.5 text-xs text-muted">{subtitle}</p> : null}
        </div>
      </div>
      {action ? <div className="shrink-0 whitespace-nowrap">{action}</div> : null}
    </header>
  );
}

/* ---------------------------------- Fields -------------------------------- */
export function Field({ label, hint, error, className, children }) {
  return (
    <label className={cx('block', className)}>
      {label ? <span className="label">{label}</span> : null}
      {children}
      {error ? <span className="mt-1 block text-xs font-medium text-brick">{error}</span> : null}
      {hint && !error ? <span className="mt-1 block text-xs text-faint">{hint}</span> : null}
    </label>
  );
}

export function Input({ className, ...rest }) {
  return <input className={cx('field', className)} {...rest} />;
}

export function Textarea({ className, rows = 3, ...rest }) {
  return <textarea className={cx('field resize-y', className)} rows={rows} {...rest} />;
}

export function Select({ className, children, ...rest }) {
  return (
    <select className={cx('field cursor-pointer pr-8', className)} {...rest}>
      {children}
    </select>
  );
}

/* ---------------------------------- Chips --------------------------------- */
export function Chip({ tone = 'muted', className, children }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap',
        TONE_CHIP[tone] ?? TONE_CHIP.muted,
        className,
      )}
    >
      {children}
    </span>
  );
}

export function KindBadge({ kind, extension, className }) {
  const meta = kindMeta(kind, extension);
  return (
    <span
      className={cx(
        'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[10px] font-black tracking-tight',
        TONE_BLOCK[meta.tone] ?? TONE_BLOCK.muted,
        className,
      )}
      aria-hidden="true"
    >
      {meta.glyph}
    </span>
  );
}

/* ---------------------------------- Modal --------------------------------- */
export function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/35 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          'animate-fade-up card w-full max-h-[92vh] overflow-y-auto scroll-slim rounded-b-none sm:rounded-b-[var(--radius-card)]',
          size === 'xl' ? 'sm:max-w-5xl' : size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-md',
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line-soft px-5 py-4">
          <div>
            <h2 className="text-base font-bold tracking-tight">{title}</h2>
            {description ? <p className="mt-0.5 text-xs text-muted">{description}</p> : null}
          </div>
          <IconButton label="Close" onClick={onClose}>
            <XIcon size={15} />
          </IconButton>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer ? <div className="flex justify-end gap-2 border-t border-line-soft px-5 py-3">{footer}</div> : null}
      </div>
    </div>
  );
}

/* -------------------------------- Empty state ----------------------------- */
/**
 * Empty card. Pass `art` for a scene (library, calendar, medal) or `icon` for a
 * small glyph — `art` wins when both are given.
 */
export function EmptyState({ icon, art, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      {art ? (
        <div className="mb-3 w-full max-w-[210px]" aria-hidden="true">
          {art}
        </div>
      ) : (
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-fern-100 text-fern-500">
          {icon}
        </span>
      )}
      <p className="text-sm font-semibold text-ink">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/* --------------------------------- Stat card ------------------------------ */
export function StatCard({ label, value, hint, icon, tone = 'fern' }) {
  return (
    <div className="card flex items-start gap-3 p-4">
      <span className={cx('flex h-9 w-9 items-center justify-center rounded-xl', TONE_BLOCK[tone] ?? TONE_BLOCK.fern)}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-bold tracking-[0.12em] text-muted uppercase">{label}</p>
        <p className="mt-1 text-xl leading-none font-bold tracking-tight text-ink">{value}</p>
        {hint ? <p className="mt-1.5 text-[11px] text-faint">{hint}</p> : null}
      </div>
    </div>
  );
}
