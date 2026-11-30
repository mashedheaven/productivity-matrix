import { useMemo } from 'react';
import { CalendarDays, Clock, ListChecks, Sparkles, Upload, Trophy } from 'lucide-react';
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Line, LineChart, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { METRICS, inRange, type PersonScore, type ScoreResult } from '../lib/metrics';
import type { MetricKey } from '../lib/types';
import { band, BAND_LABEL, fmtDate, fmtHours, fmtNum } from '../lib/format';
import { useData, useSettings } from '../lib/store';
import { useTrend } from '../lib/hooks';
import { Avatar, Badge, Button, Card, ChartTooltip, Drawer, EmptyState, InfoTip, ScoreBar, ScorePill } from './ui';

export function fmtRaw(k: MetricKey, raw: number | null): string {
  if (raw === null || !isFinite(raw)) return '—';
  switch (k) {
    case 'utilization':
    case 'quality':
      return `${raw.toFixed(0)}%`;
    case 'throughput':
      return `${raw.toFixed(2)}/day`;
    case 'responsiveness':
      return fmtHours(raw);
    case 'efficiency':
      return `${raw.toFixed(2)}×`;
  }
}

export function NoData({ go }: { go?: (r: string) => void }) {
  const loadDemo = useData((s) => s.loadDemo);
  return (
    <Card className="overflow-hidden">
      <div className="relative">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{ background: 'radial-gradient(600px 200px at 50% 0%, var(--accent-soft), transparent)' }}
        />
        <EmptyState
          icon={<Sparkles className="size-6" />}
          title="Bring your workforce data to life"
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="primary" icon={<Upload className="size-4" />} onClick={() => go?.('data')}>
                Import your files
              </Button>
              <Button icon={<Sparkles className="size-4" />} onClick={loadDemo}>
                Explore with demo data
              </Button>
            </div>
          }
        >
          Import time logs (plus tasks and incidents if you have them) from Excel or CSV. Productivity Matrix scores everyone on five weighted
          metrics and rolls them up to teams and sites. Everything is processed locally in your browser.
        </EmptyState>
      </div>
      <div className="grid border-t border-line sm:grid-cols-5">
        {METRICS.map((m) => (
          <div key={m.key} className="border-line p-4 not-last:border-b sm:not-last:border-r sm:not-last:border-b-0">
            <div className="text-xs font-semibold text-ink">{m.label}</div>
            <div className="mt-1 text-xs leading-relaxed text-muted">{m.question}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function MetricHeader({ k, align = 'left' }: { k: MetricKey; align?: 'left' | 'right' | 'center' }) {
  const m = METRICS.find((x) => x.key === k)!;
  return (
    <span className={`inline-flex items-center gap-1 ${align === 'right' ? 'justify-end' : align === 'center' ? 'justify-center' : ''}`}>
      {m.label}
      <InfoTip>
        <b className="block">{m.question}</b>
        {m.description}
      </InfoTip>
    </span>
  );
}

export function PersonDrawer({ person, result, onClose }: { person: PersonScore | null; result: ScoreResult; onClose: () => void }) {
  return (
    <Drawer open={!!person} onClose={onClose} title="Person details" width={600}>
      {person && <PersonDetail p={person} result={result} />}
    </Drawer>
  );
}

function PersonDetail({ p, result }: { p: PersonScore; result: ScoreResult }) {
  const weights = useSettings((s) => s.weights);
  const filters = useSettings((s) => s.filters);
  const data = useData((s) => s.data);
  const trend = useTrend();
  const team = result.teams.find((t) => t.key === (p.person.team ?? 'Unassigned'));

  const radar = METRICS.map((m) => ({
    metric: m.label,
    person: p.metrics[m.key].score ?? 0,
    team: team?.metrics[m.key] ?? 0,
  }));
  const series = trend.map((t) => ({ label: t.period.label, score: t.byPerson.get(p.person.id)?.overall ?? null, org: t.org.overall }));

  const recent = useMemo(() => {
    const tasks = new Map(data.tasks.map((t) => [t.id, t]));
    return data.logs
      .filter((l) => l.personId === p.person.id && inRange(l.date, filters))
      .sort((a, b) => b.date - a.date)
      .slice(0, 8)
      .map((l) => ({ ...l, task: l.taskId ? tasks.get(l.taskId) : undefined }));
  }, [data, p.person.id, filters]);

  const b = band(p.overall);
  return (
    <div className="space-y-5 p-5">
      <div className="flex items-center gap-4">
        <Avatar name={p.person.name} size={56} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-semibold tracking-tight">{p.person.name}</h2>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {p.person.role && <Badge>{p.person.role}</Badge>}
            {p.person.team && <Badge tone="accent">{p.person.team}</Badge>}
            {p.person.site && <Badge>{p.person.site}</Badge>}
            <Badge className="font-mono">#{p.person.id}</Badge>
          </div>
        </div>
        <div className="text-right">
          <ScorePill score={p.overall} size="lg" />
          <div className="mt-1 text-xs text-muted">{BAND_LABEL[b]}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { icon: Trophy, label: 'Rank', value: `${p.rank ?? '—'} / ${result.people.length}` },
          { icon: Clock, label: 'Hours booked', value: fmtNum(p.hours, 1) },
          { icon: CalendarDays, label: 'Days worked', value: fmtNum(p.daysWorked) },
          { icon: ListChecks, label: 'Tasks done', value: fmtNum(p.tasksCompleted) },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-line bg-surface p-3">
            <div className="flex items-center gap-1.5 text-[0.7rem] text-muted">
              <s.icon className="size-3.5" />
              {s.label}
            </div>
            <div className="tabular mt-1 text-base font-semibold">{s.value}</div>
          </div>
        ))}
      </div>

      <Card>
        <div className="px-5 pt-4 pb-1 text-sm font-semibold">Score breakdown</div>
        <div className="divide-y divide-line">
          {METRICS.map((m) => {
            const r = p.metrics[m.key];
            const w = weights[m.key];
            return (
              <div key={m.key} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 px-5 py-3 sm:grid-cols-[140px_1fr_90px]">
                <div>
                  <div className="text-sm font-medium">{m.label}</div>
                  <div className="text-[0.7rem] text-muted">{w ? `${w}% weight` : 'Not weighted'}</div>
                </div>
                <div className="tabular text-right text-sm text-ink-2 sm:order-last">{fmtRaw(m.key, r.raw)}</div>
                <ScoreBar score={r.score} className="col-span-2 sm:col-span-1" />
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <div className="px-4 pt-3 text-sm font-semibold">Profile vs. team average</div>
          <div className="h-60">
            <ResponsiveContainer>
              <RadarChart data={radar} outerRadius="70%">
                <PolarGrid stroke="var(--line)" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: 'var(--muted)' }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Team avg" dataKey="team" stroke="var(--series-2)" fill="var(--series-2)" fillOpacity={0.08} strokeWidth={2} strokeDasharray="4 3" />
                <Radar name={p.person.name.split(' ')[0]} dataKey="person" stroke="var(--series-1)" fill="var(--series-1)" fillOpacity={0.2} strokeWidth={2} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Tooltip content={<ChartTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <div className="px-4 pt-3 text-sm font-semibold">Overall score over time</div>
          <div className="h-60 pr-3">
            <ResponsiveContainer>
              <LineChart data={series} margin={{ top: 16, left: -4, right: 8, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} width={40} />
                <Tooltip content={<ChartTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Line name="Organisation" dataKey="org" stroke="var(--muted)" strokeWidth={2} strokeDasharray="4 3" dot={false} />
                <Line name="This person" dataKey="score" stroke="var(--series-1)" strokeWidth={2} connectNulls dot={{ r: 3, strokeWidth: 2, fill: 'var(--surface)' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {recent.length > 0 && (
        <Card>
          <div className="px-5 pt-4 pb-2 text-sm font-semibold">Recent activity</div>
          <ul className="divide-y divide-line">
            {recent.map((l, i) => (
              <li key={i} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-ink">{l.task?.title ?? l.activity ?? l.taskId ?? 'Time booked'}</div>
                  <div className="text-[0.7rem] text-muted">
                    {fmtDate(l.date)}
                    {l.taskId && ` · Task ${l.taskId}`}
                    {l.task?.status && ` · ${l.task.status}`}
                  </div>
                </div>
                <span className="tabular text-xs font-medium text-ink-2">{fmtHours(l.hours)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
