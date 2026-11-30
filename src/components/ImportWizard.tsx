import { useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileSpreadsheet, Loader2, UploadCloud, Wand2 } from 'lucide-react';
import { autoMap, type DatasetDef } from '../lib/schema';
import { convertRows, readWorkbook, type SheetData } from '../lib/parse';
import { useData } from '../lib/store';
import type { DatasetKey } from '../lib/types';
import { fmtNum } from '../lib/format';
import { Badge, Button, cx, Modal, Select } from './ui';

const MAX_MB = 100;

export function ImportWizard({ def, open, onClose }: { def: DatasetDef; open: boolean; onClose: () => void }) {
  const replace = useData((s) => s.replace);
  const [file, setFile] = useState<File | null>(null);
  const [sheets, setSheets] = useState<SheetData[]>([]);
  const [sheetIdx, setSheetIdx] = useState(0);
  const [mapping, setMapping] = useState<Record<string, string | null>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const sheet = sheets[sheetIdx];

  const reset = () => {
    setFile(null);
    setSheets([]);
    setSheetIdx(0);
    setMapping({});
    setError(null);
    setBusy(false);
  };
  const close = () => {
    reset();
    onClose();
  };

  const pickSheet = (list: SheetData[], idx: number) => {
    setSheetIdx(idx);
    setMapping(list[idx] ? autoMap(def, list[idx].headers) : {});
  };

  const handleFile = async (f: File) => {
    setError(null);
    if (!/\.(xlsx|xlsm|xls|csv|tsv|ods)$/i.test(f.name)) return setError('Please choose an Excel (.xlsx, .xls), OpenDocument (.ods) or CSV file.');
    if (f.size > MAX_MB * 1024 * 1024) return setError(`That file is larger than ${MAX_MB} MB.`);
    setBusy(true);
    try {
      const list = (await readWorkbook(f)).filter((s) => s.headers.length);
      if (!list.length) throw new Error('No table with a header row was found in this file.');
      setFile(f);
      setSheets(list);
      // Prefer the sheet whose headers best match this dataset.
      const scores = list.map((s) => Object.values(autoMap(def, s.headers)).filter(Boolean).length);
      pickSheet(list, scores.indexOf(Math.max(...scores)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read that file.');
    } finally {
      setBusy(false);
    }
  };

  const preview = useMemo(() => {
    if (!sheet) return null;
    const sample = sheet.rows.slice(0, 2000);
    const { records, skipped } = convertRows(def as DatasetDef & { key: DatasetKey }, sample, mapping);
    return { records: (records as unknown as Record<string, unknown>[]).slice(0, 5), skippedRatio: sample.length ? skipped / sample.length : 0 };
  }, [sheet, mapping, def]);

  const missing = def.fields.filter((f) => f.required && !mapping[f.key]);
  // Time-of-day columns are merged into their date, so preview the combined value instead.
  const previewFields = def.fields.filter((f) => mapping[f.key] && !(def.key === 'incidents' && f.key === 'time'));
  const typeFor = (f: (typeof def.fields)[number]) =>
    (def.key === 'incidents' && f.key === 'date' && mapping.time) || (def.key === 'logs' && f.key === 'start') ? 'datetime' : f.type;

  const doImport = async () => {
    if (!sheet || !file) return;
    setBusy(true);
    await new Promise((r) => setTimeout(r, 20)); // let the spinner paint
    const { records, skipped } = convertRows(def as DatasetDef & { key: DatasetKey }, sheet.rows, mapping);
    if (!records.length) {
      setBusy(false);
      return setError('No valid rows were found with this mapping. Check the required columns.');
    }
    await replace(def.key, records, { fileName: `${file.name}${sheets.length > 1 ? ` › ${sheet.name}` : ''}`, rows: records.length, skipped, importedAt: Date.now() });
    close();
  };

  const show = (v: unknown, type: string) => {
    if (v === undefined || v === null) return <span className="text-muted">—</span>;
    if (typeof v === 'number' && (type === 'date' || type === 'datetime'))
      return new Date(v).toLocaleString(undefined, type === 'date' ? { dateStyle: 'medium' } : { dateStyle: 'medium', timeStyle: 'short' });
    if (typeof v === 'boolean') return v ? 'Yes' : 'No';
    if (typeof v === 'number') return v.toLocaleString(undefined, { maximumFractionDigits: 2 });
    return String(v);
  };

  return (
    <Modal open={open} onClose={close} title={`Import ${def.label.toLowerCase()}`} wide={!!sheet}>
      {!sheet ? (
        <div className="p-5">
          <label
            onDragOver={(e) => (e.preventDefault(), setDrag(true))}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              const f = e.dataTransfer.files[0];
              if (f) handleFile(f);
            }}
            className={cx(
              'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors',
              drag ? 'border-accent bg-accent-soft' : 'border-line-strong hover:border-accent hover:bg-surface-2/50',
            )}
          >
            {busy ? <Loader2 className="size-8 animate-spin text-accent" /> : <UploadCloud className="size-8 text-accent" />}
            <div className="mt-3 text-sm font-medium">{busy ? 'Reading file…' : 'Drop a file here, or click to browse'}</div>
            <div className="mt-1 text-xs text-muted">Excel, OpenDocument or CSV · up to {MAX_MB} MB · read locally, never uploaded</div>
            <input ref={inputRef} type="file" className="sr-only" accept=".xlsx,.xlsm,.xls,.csv,.tsv,.ods" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
          </label>
          <div className="mt-4 rounded-xl bg-surface-2/60 p-4 text-xs text-muted">
            <div className="mb-2 font-medium text-ink-2">{def.description}</div>
            <div className="flex flex-wrap gap-1.5">
              {def.fields.map((f) => (
                <Badge key={f.key} tone={f.required ? 'accent' : 'neutral'}>
                  {f.label}
                  {f.required && ' *'}
                </Badge>
              ))}
            </div>
          </div>
          {error && <ErrorNote>{error}</ErrorNote>}
        </div>
      ) : (
        <div>
          <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3 text-sm">
            <FileSpreadsheet className="size-4 text-accent" />
            <span className="font-medium">{file?.name}</span>
            <Badge>{fmtNum(sheet.rows.length)} rows</Badge>
            {sheets.length > 1 && (
              <Select aria-label="Sheet" className="h-8 text-xs" value={sheetIdx} onChange={(e) => pickSheet(sheets, +e.target.value)}>
                {sheets.map((s, i) => (
                  <option key={s.name} value={i}>
                    Sheet: {s.name}
                  </option>
                ))}
              </Select>
            )}
            <Button size="sm" variant="ghost" className="ml-auto" onClick={reset}>
              Choose another file
            </Button>
          </div>

          <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <div className="border-line p-5 lg:border-r">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <Wand2 className="size-4 text-accent" /> Match your columns
              </div>
              <div className="space-y-2.5">
                {def.fields.map((f) => (
                  <div key={f.key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] items-center gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm">
                        {f.label}
                        {f.required && <span className="text-low"> *</span>}
                      </div>
                      {f.hint && <div className="truncate text-[0.68rem] text-muted" title={f.hint}>{f.hint}</div>}
                    </div>
                    <Select
                      aria-label={f.label}
                      className={cx('h-8 w-full text-xs', f.required && !mapping[f.key] && 'border-low/60')}
                      value={mapping[f.key] ?? ''}
                      onChange={(e) => setMapping((m) => ({ ...m, [f.key]: e.target.value || null }))}
                    >
                      <option value="">— Not in this file —</option>
                      {sheet.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </Select>
                  </div>
                ))}
              </div>
            </div>

            <div className="min-w-0 p-5">
              <div className="mb-3 text-sm font-semibold">Preview</div>
              {preview && preview.records.length ? (
                <div className="overflow-x-auto rounded-lg border border-line">
                  <table className="w-full text-xs">
                    <thead className="bg-surface-2 text-left text-muted">
                      <tr>
                        {previewFields.map((f) => (
                          <th key={f.key} className="px-2.5 py-2 font-medium whitespace-nowrap">{f.label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {preview.records.map((r, i) => (
                        <tr key={i}>
                          {previewFields.map((f) => (
                            <td key={f.key} className="max-w-40 truncate px-2.5 py-1.5 whitespace-nowrap">{show(r[f.key], typeFor(f))}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-line px-4 py-8 text-center text-xs text-muted">
                  {missing.length ? `Map the required fields (${missing.map((m) => m.label).join(', ')}) to see a preview.` : 'No valid rows with the current mapping.'}
                </div>
              )}
              {preview && preview.skippedRatio > 0.05 && !missing.length && (
                <ErrorNote warn>
                  About {Math.round(preview.skippedRatio * 100)}% of rows are missing a required value or have one that can’t be read, and will be skipped.
                </ErrorNote>
              )}
              {error && <ErrorNote>{error}</ErrorNote>}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
            <span className="text-xs text-muted">Importing replaces any existing {def.label.toLowerCase()}.</span>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={close}>
                Cancel
              </Button>
              <Button variant="primary" disabled={!!missing.length || busy} onClick={doImport} icon={busy ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}>
                Import {fmtNum(sheet.rows.length)} rows
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function ErrorNote({ children, warn }: { children: React.ReactNode; warn?: boolean }) {
  return (
    <div className={cx('mt-3 flex gap-2 rounded-lg px-3 py-2 text-xs', warn ? 'bg-fair/10 text-fair' : 'bg-low/10 text-low')}>
      <AlertCircle className="mt-px size-3.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}
