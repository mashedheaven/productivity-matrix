import type { DatasetDef, FieldType } from './schema';
import type { Dataset, DatasetKey } from './types';

export interface SheetData {
  name: string;
  headers: string[];
  rows: Record<string, unknown>[];
}

/** Read an .xlsx/.xls/.csv file into sheets of header-keyed rows. Runs fully in the browser. */
export async function readWorkbook(file: File): Promise<SheetData[]> {
  const XLSX = await import('xlsx');
  const buf = await file.arrayBuffer();
  // raw: true stops SheetJS guessing (US-style) dates in text files; we parse them ourselves.
  const wb = XLSX.read(buf, { cellDates: true, dense: true, raw: /\.(csv|tsv|txt)$/i.test(file.name) });
  return wb.SheetNames.map((name) => {
    const ws = wb.Sheets[name];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: true, defval: null, blankrows: false });
    const headerIdx = matrix.findIndex((r) => r.filter((c) => c !== null && String(c).trim() !== '').length >= 2);
    if (headerIdx < 0) return { name, headers: [], rows: [] };
    const seen = new Map<string, number>();
    const headers = matrix[headerIdx].map((h, i) => {
      let label = h === null || String(h).trim() === '' ? `Column ${i + 1}` : String(h).trim();
      const n = seen.get(label) ?? 0;
      seen.set(label, n + 1);
      if (n) label = `${label} (${n + 1})`;
      return label;
    });
    const rows = matrix.slice(headerIdx + 1).map((r) => {
      const o: Record<string, unknown> = {};
      headers.forEach((h, i) => (o[h] = r[i] ?? null));
      return o;
    });
    return { name, headers, rows };
  });
}

const DAY = 86_400_000;

export const startOfDay = (ms: number) => {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** Excel serial date (days since 1899-12-30) to local epoch ms. */
const fromSerial = (n: number) => {
  const utc = Math.round((n - 25569) * DAY);
  const d = new Date(utc);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()).getTime();
};

export type DateOrder = 'dmy' | 'mdy';

const SLASH_DATE = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/;

/** Decide whether slash dates in a column are day-first or month-first. Defaults to day-first. */
export function detectDateOrder(values: unknown[]): DateOrder {
  for (const v of values) {
    if (typeof v !== 'string') continue;
    const m = v.trim().match(SLASH_DATE);
    if (!m) continue;
    if (+m[1] > 12) return 'dmy';
    if (+m[2] > 12) return 'mdy';
  }
  return 'dmy';
}

export function parseDate(v: unknown, order: DateOrder = 'dmy'): number | undefined {
  if (v === null || v === undefined || v === '') return undefined;
  if (v instanceof Date) return isNaN(v.getTime()) ? undefined : v.getTime();
  if (typeof v === 'number') return v > 20000 && v < 80000 ? fromSerial(v) : v > 1e11 ? v : undefined;
  const s = String(v).trim();
  if (!s || s === '-') return undefined;
  // dd/mm/yyyy or mm/dd/yyyy (optionally with time).
  const m = s.match(SLASH_DATE);
  if (m) {
    const [, a, b, y, hh, mm, ss] = m;
    let day = order === 'dmy' ? +a : +b, month = order === 'dmy' ? +b : +a;
    if (month > 12 && day <= 12) [day, month] = [month, day];
    const year = y.length === 2 ? 2000 + +y : +y;
    const d = new Date(year, month - 1, day, +(hh ?? 0), +(mm ?? 0), +(ss ?? 0));
    return isNaN(d.getTime()) ? undefined : d.getTime();
  }
  // yyyy-mm-dd without time → local midnight (Date.parse treats it as UTC).
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return new Date(+iso[1], +iso[2] - 1, +iso[3]).getTime();
  const t = Date.parse(s);
  return isNaN(t) ? undefined : t;
}

/** Time of day → ms since midnight. */
export function parseTime(v: unknown): number | undefined {
  if (v === null || v === undefined || v === '') return undefined;
  if (v instanceof Date) return (v.getHours() * 3600 + v.getMinutes() * 60 + v.getSeconds()) * 1000;
  if (typeof v === 'number') return v >= 0 && v < 1 ? Math.round(v * DAY) : undefined;
  const m = String(v).trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!m) return undefined;
  let h = +m[1];
  if (m[4]) h = (h % 12) + (m[4].toLowerCase() === 'pm' ? 12 : 0);
  return (h * 3600 + +m[2] * 60 + +(m[3] ?? 0)) * 1000;
}

export function parseNumber(v: unknown): number | undefined {
  if (v === null || v === undefined || v === '') return undefined;
  if (typeof v === 'number') return isFinite(v) ? v : undefined;
  const n = parseFloat(String(v).replace(/[,\s%]/g, ''));
  return isFinite(n) ? n : undefined;
}

export function parseBool(v: unknown): boolean | undefined {
  if (v === null || v === undefined || v === '') return undefined;
  if (typeof v === 'boolean') return v;
  const s = String(v).trim().toLowerCase();
  if (['y', 'yes', 'true', '1', 'x'].includes(s)) return true;
  if (['n', 'no', 'false', '0', '-'].includes(s)) return false;
  return undefined;
}

export function parseString(v: unknown): string | undefined {
  if (v === null || v === undefined) return undefined;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v).trim();
  return s === '' || s === '-' ? undefined : s;
}

const PARSERS: Record<FieldType, (v: unknown, order: DateOrder) => unknown> = {
  string: parseString,
  number: parseNumber,
  date: (v, order) => {
    const t = parseDate(v, order);
    return t === undefined ? undefined : startOfDay(t);
  },
  datetime: parseDate,
  time: parseTime,
  boolean: parseBool,
};

export interface ConvertResult<K extends DatasetKey> {
  records: Dataset[K];
  skipped: number;
}

/** Apply a column mapping to raw rows, producing typed records. Rows missing required fields are skipped. */
export function convertRows<K extends DatasetKey>(
  def: DatasetDef & { key: K },
  rows: Record<string, unknown>[],
  mapping: Record<string, string | null>,
): ConvertResult<K> {
  const out: Record<string, unknown>[] = [];
  let skipped = 0;
  const orders: Record<string, DateOrder> = {};
  for (const f of def.fields) {
    const col = mapping[f.key];
    if (col && (f.type === 'date' || f.type === 'datetime')) orders[f.key] = detectDateOrder(rows.slice(0, 1000).map((r) => r[col]));
  }
  for (const row of rows) {
    const rec: Record<string, unknown> = {};
    let ok = true;
    for (const f of def.fields) {
      const col = mapping[f.key];
      const value = col ? PARSERS[f.type](row[col], orders[f.key] ?? 'dmy') : undefined;
      if (value === undefined) {
        if (f.required) {
          ok = false;
          break;
        }
        continue;
      }
      rec[f.key] = value;
    }
    if (!ok) {
      skipped++;
      continue;
    }
    // Combine separate date + time-of-day columns.
    // A start of exactly 00:00 is almost always a placeholder, so treat it as unknown.
    if (def.key === 'logs' && typeof rec.start === 'number') {
      if (rec.start === 0) delete rec.start;
      else rec.start = (rec.date as number) + (rec.start as number);
    }
    if (def.key === 'incidents') {
      if (typeof rec.time === 'number') rec.date = (rec.date as number) + (rec.time as number);
      delete rec.time;
    }
    if (def.key === 'logs' && (rec.hours as number) < 0) {
      skipped++;
      continue;
    }
    out.push(rec);
  }
  return { records: out as unknown as Dataset[K], skipped };
}
