import { clsx } from 'clsx';
import { createPortal } from 'react-dom';
import { Info, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type InputHTMLAttributes } from 'react';
import { band, BAND_LABEL, fmtScore, initials, type Band } from '../lib/format';

export const cx = clsx;

export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx('rounded-2xl border border-line bg-surface shadow-card', className)} {...rest}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx('flex flex-wrap items-start justify-between gap-3 px-5 pt-4 pb-3', className)}>
      <div className="min-w-[10rem] flex-1">
        <h3 className="text-[0.95rem] font-semibold tracking-tight text-ink">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
      </div>
      {action && <div className="max-w-full">{action}</div>}
    </div>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  icon,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: 'sm' | 'md'; icon?: ReactNode }) {
  return (
    <button
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium whitespace-nowrap transition-all select-none disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
        size === 'sm' ? 'h-8 px-2.5 text-xs' : 'h-9 px-3.5 text-sm',
        variant === 'primary' && 'bg-accent text-white shadow-sm hover:brightness-110',
        variant === 'secondary' && 'border border-line bg-surface text-ink-2 shadow-card hover:border-line-strong hover:bg-surface-2 hover:text-ink',
        variant === 'ghost' && 'text-ink-2 hover:bg-surface-2 hover:text-ink',
        variant === 'danger' && 'border border-line bg-surface text-low hover:border-low/40 hover:bg-low/10',
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cx('inline-flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink', className)}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cx(
        'h-9 cursor-pointer appearance-none rounded-lg border border-line bg-surface bg-[length:16px] bg-[right_0.5rem_center] bg-no-repeat pr-8 pl-3 text-sm text-ink shadow-card transition-colors hover:border-line-strong focus:border-accent focus:ring-4 focus:ring-[var(--ring)] focus:outline-none',
        className,
      )}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
      }}
      {...rest}
    >
      {children}
    </select>
  );
}

export function Input({ className, icon, ...rest }: InputHTMLAttributes<HTMLInputElement> & { icon?: ReactNode }) {
  return (
    <div className={cx('relative', className)}>
      {icon && <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">{icon}</span>}
      <input
        className={cx(
          'h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink shadow-card transition-colors placeholder:text-muted hover:border-line-strong focus:border-accent focus:ring-4 focus:ring-[var(--ring)] focus:outline-none',
          icon && 'pl-9',
        )}
        {...rest}
      />
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, size = 'md' }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode; icon?: ReactNode }[]; size?: 'sm' | 'md' }) {
  return (
    <div role="radiogroup" className="inline-flex rounded-lg border border-line bg-surface-2 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'inline-flex items-center gap-1.5 rounded-md font-medium transition-all',
            size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3 text-sm',
            value === o.value ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink',
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx('relative h-6 w-10 rounded-full transition-colors', checked ? 'bg-accent' : 'bg-line-strong')}
    >
      <span className={cx('absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform', checked && 'translate-x-4')} />
    </button>
  );
}

const BAND_CLASSES: Record<Band, string> = {
  excellent: 'text-excellent bg-excellent/12 ring-excellent/25',
  good: 'text-good bg-good/12 ring-good/25',
  fair: 'text-fair bg-fair/12 ring-fair/25',
  low: 'text-low bg-low/12 ring-low/25',
  none: 'text-none bg-none/10 ring-none/20',
};
const BAND_BG: Record<Band, string> = { excellent: 'bg-excellent', good: 'bg-good', fair: 'bg-fair', low: 'bg-low', none: 'bg-none' };
export const bandColor = (b: Band) => `var(--band-${b})`;

export function ScorePill({ score, size = 'md', className }: { score: number | null | undefined; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const b = band(score);
  return (
    <span
      title={BAND_LABEL[b]}
      className={cx(
        'tabular inline-flex items-center justify-center rounded-md font-semibold ring-1 ring-inset',
        size === 'sm' && 'h-6 min-w-8 px-1.5 text-xs',
        size === 'md' && 'h-7 min-w-10 px-2 text-sm',
        size === 'lg' && 'h-10 min-w-14 px-3 text-lg',
        BAND_CLASSES[b],
        className,
      )}
    >
      {fmtScore(score)}
    </span>
  );
}

export function ScoreBar({ score, className, showValue = true }: { score: number | null | undefined; className?: string; showValue?: boolean }) {
  const b = band(score);
  return (
    <div className={cx('flex items-center gap-2', className)}>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
        <div className={cx('h-full rounded-full transition-[width] duration-500', BAND_BG[b])} style={{ width: `${score ?? 0}%` }} />
      </div>
      {showValue && <span className="tabular w-7 text-right text-xs font-medium text-ink-2">{fmtScore(score)}</span>}
    </div>
  );
}

export function BandDot({ score }: { score: number | null | undefined }) {
  return <span className={cx('inline-block size-2 rounded-full', BAND_BG[band(score)])} />;
}

export function Badge({ children, className, tone = 'neutral' }: { children: ReactNode; className?: string; tone?: 'neutral' | 'accent' | Band }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.7rem] font-medium ring-1 ring-inset',
        tone === 'neutral' && 'bg-surface-2 text-ink-2 ring-line',
        tone === 'accent' && 'bg-accent-soft text-accent-ink ring-accent/20',
        tone !== 'neutral' && tone !== 'accent' && BAND_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const AVATAR_HUES = [12, 32, 160, 190, 220, 250, 280, 320, 350, 95];
export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const hue = AVATAR_HUES[h % AVATAR_HUES.length];
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: `oklch(0.92 0.05 ${hue})`,
        color: `oklch(0.38 0.1 ${hue})`,
      }}
    >
      {initials(name)}
    </span>
  );
}

export function InfoTip({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="relative inline-flex" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-describedby={id} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} className="text-muted hover:text-ink">
        <Info className="size-3.5" />
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          className="animate-fade absolute top-full left-1/2 z-50 mt-2 w-64 text-left normal-case -translate-x-1/2 rounded-lg bg-ink px-3 py-2 text-xs leading-relaxed font-normal text-bg shadow-pop"
        >
          {children}
        </span>
      )}
    </span>
  );
}

export function Kpi({ label, value, sub, icon, tone, delay = 0 }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode; tone?: string; delay?: number }) {
  return (
    <Card className="animate-fade-up p-4" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted">{label}</span>
        {icon && (
          <span className="flex size-7 items-center justify-center rounded-lg" style={{ background: `color-mix(in oklab, ${tone ?? 'var(--accent)'} 12%, transparent)`, color: tone ?? 'var(--accent)' }}>
            {icon}
          </span>
        )}
      </div>
      <div className="tabular mt-2 text-2xl font-semibold tracking-tight text-ink">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted">{sub}</div>}
    </Card>
  );
}

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {icon && <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">{icon}</div>}
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {children && <div className="mt-1.5 max-w-md text-sm text-muted">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

function useEscape(onClose: () => void) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [onClose]);
}

export function Drawer({ open, onClose, children, title, width = 560 }: { open: boolean; onClose: () => void; children: ReactNode; title?: ReactNode; width?: number }) {
  useEscape(onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
      <div className="animate-fade absolute inset-0 bg-black/30 backdrop-blur-[2px]" onClick={onClose} />
      <div className="animate-slide-in absolute inset-y-0 right-0 flex w-full flex-col border-l border-line bg-bg shadow-pop" style={{ maxWidth: width }}>
        <div className="flex items-center justify-between border-b border-line bg-surface px-5 py-3">
          <div className="min-w-0 font-semibold">{title}</div>
          <IconButton label="Close" onClick={onClose}>
            <X className="size-4" />
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function Modal({ open, onClose, children, title, wide }: { open: boolean; onClose: () => void; children: ReactNode; title: ReactNode; wide?: boolean }) {
  useEscape(onClose);
  const ref = useRef<HTMLDivElement>(null);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 pt-[6vh]" role="dialog" aria-modal="true">
      <div className="animate-fade fixed inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      <div ref={ref} className={cx('animate-fade-up relative w-full rounded-2xl border border-line bg-surface shadow-pop', wide ? 'max-w-4xl' : 'max-w-lg')}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="font-semibold">{title}</h2>
          <IconButton label="Close" onClick={onClose}>
            <X className="size-4" />
          </IconButton>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Render children at the end of <body>, outside any transformed ancestor. */
export function Portal({ children }: { children: ReactNode }) {
  return createPortal(children, document.body);
}

/** Tooltip body for Recharts. */
export function ChartTooltip({ active, payload, label, unit = '', digits = 0 }: { active?: boolean; payload?: { name?: string; value?: number; color?: string; payload?: { fill?: string } }[]; label?: ReactNode; unit?: string; digits?: number }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-pop">
      {label !== undefined && <div className="mb-1 font-medium text-ink">{label}</div>}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2 text-ink-2">
          <span className="size-2 rounded-full" style={{ background: p.color ?? p.payload?.fill }} />
          <span>{p.name}</span>
          <span className="tabular ml-auto pl-3 font-semibold text-ink">
            {typeof p.value === 'number' ? p.value.toLocaleString(undefined, { maximumFractionDigits: digits }) : p.value}
            {unit}
          </span>
        </div>
      ))}
    </div>
  );
}

export function SectionTitle({ children, sub, action }: { children: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-sm font-semibold text-ink">{children}</h2>
        {sub && <p className="text-xs text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
