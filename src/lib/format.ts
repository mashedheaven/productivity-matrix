export const fmtScore = (s: number | null | undefined) => (s === null || s === undefined || !isFinite(s) ? '—' : Math.round(s).toString());

export const fmtNum = (n: number | null | undefined, digits = 0) =>
  n === null || n === undefined || !isFinite(n) ? '—' : n.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: digits });

export const fmtCompact = (n: number) => Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(n);

export const fmtDate = (ms: number | null | undefined, withTime = false) =>
  ms === null || ms === undefined
    ? '—'
    : new Date(ms).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) });

export const toInputDate = (ms: number | null) => {
  if (ms === null || !isFinite(ms)) return '';
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const fromInputDate = (s: string) => {
  if (!s) return null;
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
};

export const fmtHours = (h: number | null | undefined) => {
  if (h === null || h === undefined || !isFinite(h)) return '—';
  if (h < 1) return `${Math.round(h * 60)}m`;
  if (h < 48) return `${h.toFixed(1)}h`;
  return `${(h / 24).toFixed(1)}d`;
};

export type Band = 'excellent' | 'good' | 'fair' | 'low' | 'none';

export const band = (s: number | null | undefined): Band =>
  s === null || s === undefined || !isFinite(s) ? 'none' : s >= 80 ? 'excellent' : s >= 65 ? 'good' : s >= 50 ? 'fair' : 'low';

export const BAND_LABEL: Record<Band, string> = { excellent: 'Excellent', good: 'Good', fair: 'Fair', low: 'Needs attention', none: 'No data' };

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

/** Download rows as a CSV file. */
export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const esc = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const blob = new Blob([rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
