import { useEffect, useMemo, useState } from 'react';
import { Check, Equal, Monitor, Moon, RotateCcw, Scale, Sun } from 'lucide-react';
import { ACCENTS, useData, useSettings, type Theme } from '../lib/store';
import { computeScores, DEFAULT_WEIGHTS, METRICS, METRIC_KEYS } from '../lib/metrics';
import type { MetricKey, Weights } from '../lib/types';
import { fmtScore } from '../lib/format';
import { Avatar, Button, Card, CardHeader, cx, Input, Segmented, ScorePill } from '../components/ui';

const SERIES = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)', 'var(--series-7)'];

export default function SettingsPage() {
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="space-y-6">
        <WeightsCard />
        <RulesCard />
      </div>
      <div className="space-y-6">
        <AppearanceCard />
        <MethodCard />
      </div>
    </div>
  );
}

function WeightsCard() {
  const weights = useSettings((s) => s.weights);
  const setWeights = useSettings((s) => s.setWeights);
  const params = useSettings((s) => s.params);
  const filters = useSettings((s) => s.filters);
  const data = useData((s) => s.data);
  const [draft, setDraft] = useState<Weights>(weights);
  useEffect(() => setDraft(weights), [weights]);

  const total = METRIC_KEYS.reduce((s, k) => s + draft[k], 0);
  const dirty = METRIC_KEYS.some((k) => draft[k] !== weights[k]);
  const valid = total === 100;

  const preview = useMemo(() => (data.logs.length && valid ? computeScores(data, draft, params, filters) : null), [data, draft, params, filters, valid]);

  const set = (k: MetricKey, v: number) => setDraft((d) => ({ ...d, [k]: Math.max(0, Math.min(100, Math.round(v))) }));
  const balance = () => {
    if (!total) return setDraft({ ...DEFAULT_WEIGHTS });
    const scaled = METRIC_KEYS.map((k) => (draft[k] / total) * 100);
    const floored = scaled.map(Math.floor);
    let rest = 100 - floored.reduce((a, b) => a + b, 0);
    const order = scaled.map((v, i) => [v - floored[i], i] as const).sort((a, b) => b[0] - a[0]);
    for (const [, i] of order) if (rest-- > 0) floored[i]++;
    setDraft(Object.fromEntries(METRIC_KEYS.map((k, i) => [k, floored[i]])) as Weights);
  };

  return (
    <Card>
      <CardHeader
        title="Matrix weighting"
        subtitle="How much each metric contributes to the overall score. Set a weight to 0% to leave a metric out."
        action={
          <div className="flex gap-1">
            <Button size="sm" variant="ghost" icon={<Equal className="size-3.5" />} onClick={() => setDraft({ utilization: 20, throughput: 20, responsiveness: 20, efficiency: 20, quality: 20 })}>
              Equal
            </Button>
            <Button size="sm" variant="ghost" icon={<RotateCcw className="size-3.5" />} onClick={() => setDraft({ ...DEFAULT_WEIGHTS })}>
              Default
            </Button>
          </div>
        }
      />
      <div className="px-5">
        <div className="flex h-3 overflow-hidden rounded-full bg-surface-2">
          {METRICS.map((m, i) =>
            draft[m.key] ? <div key={m.key} title={`${m.label} ${draft[m.key]}%`} className="h-full border-r-2 border-surface transition-[width] duration-300 last:border-r-0" style={{ width: `${(draft[m.key] / Math.max(100, total)) * 100}%`, background: SERIES[i] }} /> : null,
          )}
        </div>
      </div>
      <div className="space-y-5 px-5 py-5">
        {METRICS.map((m, i) => (
          <div key={m.key}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <label htmlFor={`w-${m.key}`} className="flex items-center gap-2 text-sm font-medium">
                <span className="size-2.5 rounded-full" style={{ background: SERIES[i] }} />
                {m.label}
                <span className="hidden font-normal text-muted sm:inline">— {m.question}</span>
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  aria-label={`${m.label} weight`}
                  min={0}
                  max={100}
                  value={draft[m.key]}
                  onChange={(e) => set(m.key, +e.target.value)}
                  className="tabular h-8 w-14 rounded-md border border-line bg-surface px-2 text-right text-sm focus:border-accent focus:outline-none"
                />
                <span className="text-sm text-muted">%</span>
              </div>
            </div>
            <input id={`w-${m.key}`} type="range" min={0} max={100} value={draft[m.key]} onChange={(e) => set(m.key, +e.target.value)} className="slider w-full" style={{ ['--fill' as string]: `${draft[m.key]}%` }} />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-3">
        <div className={cx('tabular text-sm font-medium', valid ? 'text-excellent' : 'text-low')}>
          Total {total}%{!valid && <span className="font-normal text-muted"> — must add up to 100%</span>}
        </div>
        <div className="ml-auto flex gap-2">
          {!valid && (
            <Button size="sm" icon={<Scale className="size-3.5" />} onClick={balance}>
              Scale to 100%
            </Button>
          )}
          {dirty && (
            <Button size="sm" variant="ghost" onClick={() => setDraft(weights)}>
              Discard
            </Button>
          )}
          <Button size="sm" variant="primary" disabled={!valid || !dirty} icon={<Check className="size-3.5" />} onClick={() => setWeights(draft)}>
            Apply weights
          </Button>
        </div>
      </div>
      {preview && dirty && (
        <div className="animate-fade border-t border-line bg-surface-2/40 px-5 py-4">
          <div className="mb-2 text-xs font-medium text-muted">Preview with these weights — organisation average {fmtScore(preview.org.overall)}</div>
          <div className="flex flex-wrap gap-2">
            {preview.people.slice(0, 5).map((p) => (
              <span key={p.person.id} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1 pr-1 pl-1.5 text-xs">
                <Avatar name={p.person.name} size={20} />
                {p.person.name}
                <ScorePill score={p.overall} size="sm" />
              </span>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

function NumberField({ label, hint, value, onChange, suffix, min = 0, step = 1 }: { label: string; hint: string; value: number; onChange: (v: number) => void; suffix?: string; min?: number; step?: number }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <span className="mt-0.5 block text-xs text-muted">{hint}</span>
      <div className="mt-2 flex items-center gap-2">
        <Input type="number" min={min} step={step} value={value} onChange={(e) => onChange(Math.max(min, +e.target.value || 0))} className="w-28" />
        {suffix && <span className="text-sm text-muted">{suffix}</span>}
      </div>
    </label>
  );
}

function RulesCard() {
  const params = useSettings((s) => s.params);
  const setParams = useSettings((s) => s.setParams);
  const resetScoring = useSettings((s) => s.resetScoring);
  const [statuses, setStatuses] = useState(params.completedStatuses.join(', '));
  useEffect(() => setStatuses(params.completedStatuses.join(', ')), [params.completedStatuses]);

  return (
    <Card>
      <CardHeader
        title="Scoring rules"
        subtitle="Thresholds the metrics are measured against. Changes apply instantly."
        action={
          <Button size="sm" variant="ghost" icon={<RotateCcw className="size-3.5" />} onClick={resetScoring}>
            Reset all scoring
          </Button>
        }
      />
      <div className="grid gap-6 px-5 pt-1 pb-5 sm:grid-cols-2">
        <NumberField label="Quality window" hint="An incident on the same asset within this many days counts against the most recent task done on it." value={params.qualityWindowDays} suffix="days" onChange={(v) => setParams({ qualityWindowDays: v })} />
        <NumberField label="Target response time" hint="Picking up new work within this time earns full marks for responsiveness." value={params.targetResponseHours} suffix="hours" onChange={(v) => setParams({ targetResponseHours: Math.max(0.1, v) })} step={0.5} />
        <NumberField label="Standard shift length" hint="Used as available hours on days where the data doesn’t say." value={params.shiftHours} suffix="hours / day" onChange={(v) => setParams({ shiftHours: Math.max(0.5, v) })} step={0.5} />
        <NumberField label="Throughput target" hint="Completed tasks per worked day for full marks. 0 = auto (90th percentile of team peers)." value={params.throughputTargetPerDay} suffix="tasks / day" onChange={(v) => setParams({ throughputTargetPerDay: v })} step={0.1} />
        <NumberField label="Minimum baseline samples" hint="A category needs at least this many tasks before it is used to judge efficiency." value={params.minBaselineSamples} min={1} onChange={(v) => setParams({ minBaselineSamples: Math.max(1, Math.round(v)) })} />
        <label className="block">
          <span className="text-sm font-medium">“Completed” statuses</span>
          <span className="mt-0.5 block text-xs text-muted">Comma-separated, case-insensitive. A task with no status counts as complete once it has a finish date.</span>
          <Input
            className="mt-2"
            value={statuses}
            onChange={(e) => setStatuses(e.target.value)}
            onBlur={() => setParams({ completedStatuses: statuses.split(',').map((s) => s.trim()).filter(Boolean) })}
          />
        </label>
      </div>
    </Card>
  );
}

function AppearanceCard() {
  const a = useSettings((s) => s.appearance);
  const set = useSettings((s) => s.setAppearance);
  return (
    <Card>
      <CardHeader title="Appearance" subtitle="Saved in this browser" />
      <div className="space-y-5 px-5 pb-5">
        <Row label="Theme">
          <Segmented<Theme>
            size="sm"
            value={a.theme}
            onChange={(theme) => set({ theme })}
            options={[
              { value: 'light', label: 'Light', icon: <Sun className="size-3.5" /> },
              { value: 'dark', label: 'Dark', icon: <Moon className="size-3.5" /> },
              { value: 'system', label: 'Auto', icon: <Monitor className="size-3.5" /> },
            ]}
          />
        </Row>
        <Row label="Accent">
          <div className="flex gap-2">
            {Object.entries(ACCENTS).map(([name, hex]) => (
              <button
                key={name}
                aria-label={`${name} accent`}
                aria-pressed={a.accent === name}
                onClick={() => set({ accent: name })}
                className={cx('flex size-7 items-center justify-center rounded-full ring-offset-2 ring-offset-surface transition-transform hover:scale-110', a.accent === name && 'ring-2')}
                style={{ background: hex, ['--tw-ring-color' as string]: hex }}
              >
                {a.accent === name && <Check className="size-3.5 text-white" />}
              </button>
            ))}
          </div>
        </Row>
        <Row label="Density">
          <Segmented
            size="sm"
            value={a.density}
            onChange={(density) => set({ density })}
            options={[
              { value: 'comfortable', label: 'Comfortable' },
              { value: 'compact', label: 'Compact' },
            ]}
          />
        </Row>
        <Row label={`Text size · ${Math.round(a.fontScale * 100)}%`}>
          <input
            type="range"
            min={0.85}
            max={1.2}
            step={0.05}
            value={a.fontScale}
            onChange={(e) => set({ fontScale: +e.target.value })}
            className="slider w-40"
            style={{ ['--fill' as string]: `${((a.fontScale - 0.85) / 0.35) * 100}%` }}
            aria-label="Text size"
          />
        </Row>
      </div>
    </Card>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </div>
  );
}

function MethodCard() {
  return (
    <Card>
      <CardHeader title="How scoring works" subtitle="Every metric is turned into a 0–100 score" />
      <div className="space-y-4 px-5 pb-5 text-sm">
        {METRICS.map((m, i) => (
          <div key={m.key} className="flex gap-3">
            <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: SERIES[i] }} />
            <div>
              <div className="font-medium">{m.label}</div>
              <div className="text-xs leading-relaxed text-muted">{m.description}</div>
            </div>
          </div>
        ))}
        <div className="rounded-xl bg-surface-2/60 p-3 text-xs leading-relaxed text-muted">
          <b className="text-ink-2">Overall</b> = Σ (metric score × weight) ÷ Σ weights, using only the metrics that can be measured for that person. Team and site
          scores are the average of their members. Ranges and filters at the top of each page apply everywhere.
        </div>
      </div>
    </Card>
  );
}
