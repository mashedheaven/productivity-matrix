import { useMemo, useState } from 'react';
import { Activity, AlertTriangle, ArrowRight, CheckCircle2, Gauge, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, ComposedChart } from 'recharts';
import { useData, useSettings } from '../lib/store';
import { useBounds, useHasData, useScores, useTrend } from '../lib/hooks';
import { countBy, filterIncidents, METRICS, type PersonScore } from '../lib/metrics';
import type { MetricKey } from '../lib/types';
import { band, BAND_LABEL, fmtCompact, fmtDate, fmtNum, fmtScore } from '../lib/format';
import { Avatar, Badge, bandColor, Button, Card, CardHeader, ChartTooltip, cx, Kpi, ScorePill } from '../components/ui';
import { NoData, PersonDrawer } from '../components/shared';

const DAY = 86_400_000;
const SERIES: Record<MetricKey, string> = {
  utilization: 'var(--series-1)',
  throughput: 'var(--series-2)',
  responsiveness: 'var(--series-3)',
  efficiency: 'var(--series-4)',
  quality: 'var(--series-7)',
};

export default function Overview({ go }: { go: (r: string) => void }) {
  const hasData = useHasData();
  if (!hasData) return <NoData go={go} />;
  return <Dashboard go={go} />;
}

function Dashboard({ go }: { go: (r: string) => void }) {
  const result = useScores();
  const trend = useTrend();
  const filters = useSettings((s) => s.filters);
  const data = useData((s) => s.data);
  const bounds = useBounds();
  const [selected, setSelected] = useState<PersonScore | null>(null);
  const [shown, setShown] = useState<Set<MetricKey>>(new Set());

  const incidents = useMemo(() => filterIncidents(data, filters), [data, filters]);
  const disruptive = incidents.filter((i) => i.disruptive).length;
  const totalHours = result.org.hours;
  const avail = result.people.reduce((s, p) => s + p.availableHours, 0);

  const delta = useMemo(() => {
    const pts = trend.filter((t) => t.org.overall !== null);
    if (pts.length < 2) return null;
    return pts[pts.length - 1].org.overall! - pts[pts.length - 2].org.overall!;
  }, [trend]);

  const trendData = trend.map((t) => ({
    label: t.period.label,
    overall: t.org.overall === null ? null : Math.round(t.org.overall * 10) / 10,
    ...Object.fromEntries(METRICS.map((m) => [m.key, t.org.metrics[m.key] === null ? null : Math.round(t.org.metrics[m.key]! * 10) / 10])),
  }));

  const histogram = useMemo(() => {
    const bins = Array.from({ length: 10 }, (_, i) => ({ range: `${i * 10}–${i * 10 + 10}`, mid: i * 10 + 5, count: 0 }));
    for (const p of result.people) if (p.overall !== null) bins[Math.min(9, Math.floor(p.overall / 10))].count++;
    return bins.slice(bins.findIndex((b) => b.count > 0) === -1 ? 0 : Math.max(0, bins.findIndex((b) => b.count > 0) - 1));
  }, [result]);

  const scored = result.people.filter((p) => p.overall !== null);
  const top = scored.slice(0, 5);
  const bottom = scored.slice(-5).reverse();

  const groups = result.teams.length > 1 ? result.teams : result.sites;
  const byCategory = countBy(incidents, (i) => i.category, 7);

  const latestIncident = incidents.reduce((m, i) => Math.max(m, i.date), -Infinity);
  const recent = incidents
    .filter((i) => i.date > latestIncident - 7 * DAY)
    .sort((a, b) => b.date - a.date)
    .slice(0, 50);

  const toggle = (k: MetricKey) =>
    setShown((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi
          label="Average score"
          icon={<Gauge className="size-4" />}
          tone={bandColor(band(result.org.overall))}
          value={
            <span className="flex items-baseline gap-2">
              {fmtScore(result.org.overall)}
              <span className="text-sm font-normal text-muted">/ 100</span>
            </span>
          }
          sub={
            delta === null ? (
              BAND_LABEL[band(result.org.overall)]
            ) : (
              <span className={cx('inline-flex items-center gap-1', delta >= 0 ? 'text-excellent' : 'text-low')}>
                {delta >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
                {delta >= 0 ? '+' : ''}
                {delta.toFixed(1)} vs previous period
              </span>
            )
          }
        />
        <Kpi
          label="People scored"
          delay={50}
          icon={<Users className="size-4" />}
          tone="var(--series-1)"
          value={fmtNum(result.people.length)}
          sub={`${result.teams.length} team${result.teams.length === 1 ? '' : 's'} · ${result.sites.length} site${result.sites.length === 1 ? '' : 's'}`}
        />
        <Kpi
          label="Tasks completed"
          delay={100}
          icon={<CheckCircle2 className="size-4" />}
          tone="var(--series-3)"
          value={fmtCompact(result.org.tasksCompleted)}
          sub={`${fmtCompact(totalHours)} hours booked · ${avail ? Math.round((totalHours / avail) * 100) : 0}% utilised`}
        />
        <Kpi
          label="Incidents"
          delay={150}
          icon={<AlertTriangle className="size-4" />}
          tone="var(--series-2)"
          value={fmtCompact(incidents.length)}
          sub={data.incidents.length ? `${disruptive} disruptive (${incidents.length ? Math.round((disruptive / incidents.length) * 100) : 0}%)` : 'No incident data imported'}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Score trend"
            subtitle="Organisation average per period. Add metrics to compare."
            action={
              <div className="flex flex-wrap gap-1 sm:justify-end">
                {METRICS.map((m) => (
                  <button
                    key={m.key}
                    onClick={() => toggle(m.key)}
                    aria-pressed={shown.has(m.key)}
                    className={cx(
                      'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[0.7rem] font-medium transition-colors',
                      shown.has(m.key) ? 'border-line-strong bg-surface-2 text-ink' : 'border-line text-muted hover:text-ink',
                    )}
                  >
                    <span className="size-2 rounded-full" style={{ background: shown.has(m.key) ? SERIES[m.key] : 'var(--line-strong)' }} />
                    {m.label}
                  </button>
                ))}
              </div>
            }
          />
          <div className="h-72 px-2 pb-3">
            <ResponsiveContainer>
              <ComposedChart data={trendData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="g-overall" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} width={44} />
                <Tooltip content={<ChartTooltip digits={1} />} />
                <Area name="Overall" dataKey="overall" type="monotone" stroke="var(--accent)" strokeWidth={2.5} fill="url(#g-overall)" activeDot={{ r: 5, strokeWidth: 2, stroke: 'var(--surface)' }} />
                {METRICS.filter((m) => shown.has(m.key)).map((m) => (
                  <Line key={m.key} name={m.label} dataKey={m.key} type="monotone" stroke={SERIES[m.key]} strokeWidth={2} dot={false} activeDot={{ r: 4 }} connectNulls />
                ))}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="Score distribution" subtitle="How many people fall in each band" />
          <div className="h-72 px-2 pb-3">
            <ResponsiveContainer>
              <BarChart data={histogram} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="range" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar name="People" dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={36}>
                  {histogram.map((b) => (
                    <Cell key={b.range} fill={bandColor(band(b.mid))} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <PeopleList title="Top performers" icon={<TrendingUp className="size-4 text-excellent" />} people={top} onSelect={setSelected} />
        <PeopleList title="Needs attention" icon={<TrendingDown className="size-4 text-low" />} people={bottom} onSelect={setSelected} />
        <Card className="lg:col-span-2 xl:col-span-1">
          <CardHeader
            title={result.teams.length > 1 ? 'Teams' : 'Sites'}
            subtitle="Average overall score"
            action={
              <Button size="sm" variant="ghost" onClick={() => go('teams')}>
                Compare <ArrowRight className="size-3.5" />
              </Button>
            }
          />
          <div className="space-y-3 px-5 pb-5">
            {groups.slice(0, 7).map((g) => (
              <div key={g.key}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="truncate font-medium">{g.label}</span>
                  <span className="tabular text-xs text-muted">
                    {g.members} people · <b className="text-ink">{fmtScore(g.overall)}</b>
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${g.overall ?? 0}%`, background: bandColor(band(g.overall)) }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {data.incidents.length > 0 && (
        <div className="grid gap-4 xl:grid-cols-3">
          <Card>
            <CardHeader title="Incidents by category" subtitle="Within the selected range" />
            <div className="h-80 px-2 pb-3">
              <ResponsiveContainer>
                <BarChart data={byCategory} layout="vertical" margin={{ top: 0, right: 24, left: 8, bottom: 0 }}>
                  <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                  <XAxis type="number" tickLine={false} axisLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={96} tick={{ fontSize: 11 }} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar name="Incidents" dataKey="value" fill="var(--series-1)" radius={[0, 4, 4, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="xl:col-span-2">
            <CardHeader
              title="Recent incidents"
              subtitle={recent.length ? `The 7 days up to ${fmtDate(latestIncident)}` : 'None in the selected range'}
              action={<Badge>{recent.length} shown</Badge>}
            />
            <div className="max-h-80 overflow-auto border-t border-line">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-surface text-left text-xs text-muted">
                  <tr className="border-b border-line">
                    <th className="px-5 py-2 font-medium">When</th>
                    <th className="px-3 py-2 font-medium">Asset</th>
                    <th className="px-3 py-2 font-medium">Category</th>
                    <th className="px-3 py-2 font-medium">Description</th>
                    <th className="px-5 py-2 text-right font-medium">Impact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {recent.map((i, idx) => (
                    <tr key={idx} className="hover:bg-surface-2/60">
                      <td className="density-pad px-5 py-2.5 whitespace-nowrap text-ink-2">{fmtDate(i.date, true)}</td>
                      <td className="density-pad px-3 py-2.5 font-mono text-xs">{i.assetId ?? '—'}</td>
                      <td className="density-pad px-3 py-2.5">{i.category ?? '—'}</td>
                      <td className="density-pad max-w-xs truncate px-3 py-2.5 text-ink-2">{i.description ?? '—'}</td>
                      <td className="density-pad px-5 py-2.5 text-right">
                        {i.disruptive ? <Badge tone="low">Disruptive</Badge> : <Badge>{i.severity ?? 'Minor'}</Badge>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {data.incidents.length === 0 && isFinite(bounds.min) && <ActivityChart />}

      <PersonDrawer person={selected} result={result} onClose={() => setSelected(null)} />
    </div>
  );
}

function ActivityChart() {
  const trend = useTrend();
  const d = trend.map((t) => ({ label: t.period.label, hours: Math.round(t.org.hours), tasks: t.org.tasksCompleted }));
  return (
    <Card>
      <CardHeader title="Hours booked" subtitle="Total per period" />
      <div className="h-64 px-2 pb-3">
        <ResponsiveContainer>
          <AreaChart data={d} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} />
            <Tooltip content={<ChartTooltip unit="h" />} />
            <Area name="Hours" dataKey="hours" stroke="var(--series-1)" fill="var(--series-1)" fillOpacity={0.12} strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

function PeopleList({ title, icon, people, onSelect }: { title: string; icon: React.ReactNode; people: PersonScore[]; onSelect: (p: PersonScore) => void }) {
  return (
    <Card>
      <CardHeader title={<span className="flex items-center gap-2">{icon}{title}</span>} />
      <ul className="px-2 pb-2">
        {people.map((p) => (
          <li key={p.person.id}>
            <button onClick={() => onSelect(p)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-surface-2">
              <span className="tabular w-5 text-xs text-muted">{p.rank}</span>
              <Avatar name={p.person.name} size={30} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{p.person.name}</span>
                <span className="block truncate text-xs text-muted">{[p.person.team, p.person.site].filter(Boolean).join(' · ') || '—'}</span>
              </span>
              <ScorePill score={p.overall} size="sm" />
            </button>
          </li>
        ))}
        {!people.length && (
          <li className="flex items-center gap-2 px-3 py-6 text-sm text-muted">
            <Activity className="size-4" /> Nobody to show for this selection.
          </li>
        )}
      </ul>
    </Card>
  );
}
