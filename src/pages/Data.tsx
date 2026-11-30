import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardList, Clock, Download, FileSpreadsheet, ShieldCheck, Sparkles, Trash2, Upload, Users } from 'lucide-react';
import { DATASETS, type DatasetDef } from '../lib/schema';
import { useData } from '../lib/store';
import { useScores } from '../lib/hooks';
import { METRICS } from '../lib/metrics';
import type { DatasetKey } from '../lib/types';
import { downloadCsv, fmtDate, fmtNum } from '../lib/format';
import { Badge, Button, Card, cx, Portal } from '../components/ui';
import { ImportWizard } from '../components/ImportWizard';

const ICONS: Record<DatasetKey, typeof Clock> = { logs: Clock, tasks: ClipboardList, incidents: AlertTriangle, people: Users };

const TEMPLATE_ROWS: Record<DatasetKey, string[][]> = {
  logs: [['P-001', 'Jane Doe', '2025-03-03', '08:30', 'T-1001', 'Inspection', '2.5', '8']],
  tasks: [['T-1001', 'Inspect unit 12', 'U-12', 'Team A', 'Site 1', 'Inspection', 'Preventive', 'Completed', 'P-001', '2025-03-03 08:00', '2025-03-03 08:30', '2025-03-03 11:00']],
  incidents: [['2025-03-05', '14:20', 'U-12', 'Electrical', 'Warning light on', 'Medium', 'No', 'Site 1']],
  people: [['P-001', 'Jane Doe', 'Team A', 'Site 1', 'Specialist', 'jane@example.com']],
};

export default function DataPage() {
  const meta = useData((s) => s.meta);
  const data = useData((s) => s.data);
  const clear = useData((s) => s.clear);
  const loadDemo = useData((s) => s.loadDemo);
  const result = useScores();
  const [importing, setImporting] = useState<DatasetDef | null>(null);
  const [confirm, setConfirm] = useState<DatasetKey | 'all' | null>(null);
  const [loading, setLoading] = useState(false);

  const anyData = Object.keys(meta).length > 0;
  const isDemo = Object.values(meta).some((m) => m?.demo);

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-4 p-5 md:flex-row md:items-center">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <ShieldCheck className="size-5" />
          </div>
          <div className="flex-1">
            <div className="font-semibold">Private by design</div>
            <p className="mt-0.5 text-sm text-muted">
              Files are read and scored inside your browser and stored only in this browser’s local database. Nothing is sent to a server. Import one file per
              dataset below; column names don’t need to match — you’ll map them in the next step.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button
              icon={<Sparkles className="size-4" />}
              disabled={loading}
              onClick={async () => {
                setLoading(true);
                await loadDemo();
                setLoading(false);
              }}
            >
              {isDemo ? 'Regenerate demo' : 'Load demo data'}
            </Button>
            {anyData && (
              <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={() => setConfirm('all')}>
                Clear all
              </Button>
            )}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {DATASETS.map((def) => {
          const m = meta[def.key];
          const Icon = ICONS[def.key];
          const required = def.key === 'logs';
          return (
            <Card key={def.key} className={cx('flex flex-col', !m && required && 'ring-2 ring-accent/30')}>
              <div className="flex items-start gap-3 p-5">
                <div className={cx('flex size-10 shrink-0 items-center justify-center rounded-xl', m ? 'bg-excellent/12 text-excellent' : 'bg-surface-2 text-muted')}>
                  {m ? <CheckCircle2 className="size-5" /> : <Icon className="size-5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{def.label}</h3>
                    {required ? <Badge tone="accent">Required</Badge> : <Badge>Optional</Badge>}
                  </div>
                  <p className="mt-1 text-sm text-muted">{def.description}</p>
                  <p className="mt-2 text-xs text-muted">
                    <span className="font-medium text-ink-2">Powers:</span> {def.usedFor}
                  </p>
                </div>
              </div>
              <div className="mt-auto border-t border-line px-5 py-3">
                {m ? (
                  <div className="flex items-center gap-3">
                    <FileSpreadsheet className="size-4 shrink-0 text-muted" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium" title={m.fileName}>{m.fileName}</div>
                      <div className="text-xs text-muted">
                        <b className="tabular text-ink-2">{fmtNum(m.rows)}</b> rows
                        {m.skipped > 0 && <span className="text-fair"> · {fmtNum(m.skipped)} skipped</span>} · {fmtDate(m.importedAt)}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button size="sm" icon={<Upload className="size-3.5" />} onClick={() => setImporting(def)}>
                        Replace
                      </Button>
                      <Button size="sm" variant="ghost" aria-label={`Clear ${def.label}`} onClick={() => setConfirm(def.key)}>
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" variant={required ? 'primary' : 'secondary'} icon={<Upload className="size-3.5" />} onClick={() => setImporting(def)}>
                      Import file
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Download className="size-3.5" />}
                      onClick={() => downloadCsv(`${def.key}-template.csv`, [def.fields.map((f) => f.label), ...TEMPLATE_ROWS[def.key]])}
                    >
                      CSV template
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {data.logs.length > 0 && (
        <Card className="p-5">
          <h3 className="font-semibold">Metric coverage</h3>
          <p className="mt-0.5 text-sm text-muted">Which metrics your imported data can support. Unsupported metrics are left out and the remaining weights are re-balanced.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {METRICS.map((m) => {
              const ok = result.available[m.key];
              return (
                <div key={m.key} className={cx('rounded-xl border p-3', ok ? 'border-excellent/30 bg-excellent/5' : 'border-line bg-surface-2/50')}>
                  <div className="flex items-center gap-1.5 text-sm font-medium">
                    {ok ? <CheckCircle2 className="size-4 text-excellent" /> : <AlertTriangle className="size-4 text-fair" />}
                    {m.label}
                  </div>
                  <div className="mt-1 text-xs text-muted">{ok ? 'Ready' : NEEDS[m.key]}</div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {importing && <ImportWizard def={importing} open onClose={() => setImporting(null)} />}

      {confirm && (
        <Portal>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="alertdialog" aria-modal="true">
          <div className="animate-fade absolute inset-0 bg-black/40" onClick={() => setConfirm(null)} />
          <Card className="animate-fade-up relative w-full max-w-sm p-5">
            <h3 className="font-semibold">{confirm === 'all' ? 'Clear all data?' : `Clear ${DATASETS.find((d) => d.key === confirm)!.label.toLowerCase()}?`}</h3>
            <p className="mt-1 text-sm text-muted">This removes it from this browser. Your original files are not affected.</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setConfirm(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={async () => {
                  await clear(confirm === 'all' ? undefined : confirm);
                  setConfirm(null);
                }}
              >
                Clear
              </Button>
            </div>
          </Card>
        </div>
        </Portal>
      )}
    </div>
  );
}

const NEEDS: Record<string, string> = {
  utilization: 'Needs time logs',
  throughput: 'Needs a Task ID in time logs',
  responsiveness: 'Needs tasks with a Created date',
  efficiency: 'Needs a category or activity with enough samples',
  quality: 'Needs incidents and tasks with an Asset ID',
};
