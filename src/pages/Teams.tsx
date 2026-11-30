import { useState } from 'react';
import { ArrowRight, Building2, Clock, ListChecks, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from 'recharts';
import { useHasData, useScores } from '../lib/hooks';
import { useSettings } from '../lib/store';
import { METRICS, type GroupScore } from '../lib/metrics';
import { band, BAND_LABEL, fmtCompact, fmtScore } from '../lib/format';
import { bandColor, Button, Card, CardHeader, ChartTooltip, Segmented, ScoreBar, ScorePill } from '../components/ui';
import { MetricHeader, NoData } from '../components/shared';

export default function Teams() {
  const hasData = useHasData();
  if (!hasData) return <NoData go={(r) => (window.location.hash = `/${r}`)} />;
  return <TeamsView />;
}

function TeamsView() {
  const result = useScores();
  const setFilters = useSettings((s) => s.setFilters);
  const [level, setLevel] = useState<'team' | 'site'>(result.teams.length > 1 || result.sites.length <= 1 ? 'team' : 'site');
  const groups = level === 'team' ? result.teams : result.sites;
  const org = result.org;

  const drill = (g: GroupScore) => {
    setFilters(level === 'team' ? { team: g.key === 'Unassigned' ? null : g.key } : { site: g.key === 'Unassigned' ? null : g.key });
    window.location.hash = '/scorecard';
  };

  const chart = groups.map((g) => ({ name: g.label, score: g.overall === null ? null : Math.round(g.overall * 10) / 10 }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          value={level}
          onChange={setLevel}
          options={[
            { value: 'team', label: `Teams (${result.teams.length})`, icon: <Users className="size-3.5" /> },
            { value: 'site', label: `Sites (${result.sites.length})`, icon: <Building2 className="size-3.5" /> },
          ]}
        />
        <p className="text-xs text-muted">Group scores are the average of their members’ overall scores.</p>
      </div>

      <Card className="overflow-hidden">
        <div className="grid gap-6 p-5 md:grid-cols-[auto_1fr] md:items-center">
          <div className="flex items-center gap-4">
            <div
              className="relative flex size-24 items-center justify-center rounded-full"
              style={{ background: `conic-gradient(${bandColor(band(org.overall))} ${(org.overall ?? 0) * 3.6}deg, var(--surface-2) 0)` }}
            >
              <div className="flex size-[78px] flex-col items-center justify-center rounded-full bg-surface">
                <span className="tabular text-2xl font-semibold">{fmtScore(org.overall)}</span>
                <span className="text-[0.65rem] text-muted">overall</span>
              </div>
            </div>
            <div>
              <div className="text-xs font-medium tracking-wide text-muted uppercase">Whole organisation</div>
              <div className="text-lg font-semibold">{BAND_LABEL[band(org.overall)]}</div>
              <div className="mt-1 flex gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1"><Users className="size-3.5" />{org.members}</span>
                <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{fmtCompact(org.hours)}h</span>
                <span className="inline-flex items-center gap-1"><ListChecks className="size-3.5" />{fmtCompact(org.tasksCompleted)}</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 2xl:grid-cols-5">
            {METRICS.map((m) => (
              <div key={m.key}>
                <div className="mb-1 truncate text-xs text-muted">{m.label}</div>
                <ScoreBar score={org.metrics[m.key]} />
              </div>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader title={`Overall score by ${level}`} subtitle="Dashed line marks the organisation average" />
          <div className="px-2 pb-3" style={{ height: Math.max(220, chart.length * 38 + 40) }}>
            <ResponsiveContainer>
              <BarChart data={chart} layout="vertical" margin={{ top: 4, right: 28, left: 8, bottom: 0 }}>
                <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                <XAxis type="number" domain={[0, 100]} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" width={100} tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                <Tooltip content={<ChartTooltip digits={1} />} />
                {org.overall !== null && <ReferenceLine x={org.overall} stroke="var(--muted)" strokeDasharray="4 3" />}
                <Bar name="Overall" dataKey="score" radius={[0, 4, 4, 0]} maxBarSize={20}>
                  {chart.map((c) => (
                    <Cell key={c.name} fill={bandColor(band(c.score))} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader title="Metric matrix" subtitle={`Average metric score per ${level}. Click a row to open its scorecard.`} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-xs text-muted">
                <tr className="border-y border-line">
                  <th className="px-5 py-2.5 text-left font-medium">{level === 'team' ? 'Team' : 'Site'}</th>
                  {METRICS.map((m) => (
                    <th key={m.key} className="px-1.5 py-2.5 text-center font-medium">
                      <MetricHeader k={m.key} align="center" />
                    </th>
                  ))}
                  <th className="px-5 py-2.5 text-right font-medium">Overall</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {groups.map((g) => (
                  <tr key={g.key} onClick={() => drill(g)} className="group cursor-pointer hover:bg-surface-2/70">
                    <td className="density-pad px-5 py-2.5">
                      <div className="flex items-center gap-1 font-medium">
                        {g.label}
                        <ArrowRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-60" />
                      </div>
                      <div className="text-[0.68rem] text-muted">{g.members} people</div>
                    </td>
                    {METRICS.map((m) => {
                      const s = g.metrics[m.key];
                      return (
                        <td key={m.key} className="density-pad px-1.5 py-1.5 text-center">
                          <span
                            className="tabular inline-flex h-8 w-full min-w-14 items-center justify-center rounded-md text-xs font-medium"
                            style={{ background: s === null ? 'transparent' : `color-mix(in oklab, ${bandColor(band(s))} ${8 + (s / 100) * 14}%, transparent)` }}
                          >
                            {fmtScore(s)}
                          </span>
                        </td>
                      );
                    })}
                    <td className="density-pad px-5 py-2.5 text-right">
                      <ScorePill score={g.overall} size="sm" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {groups.map((g) => (
          <Card key={g.key} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate font-semibold">{g.label}</div>
                <div className="mt-0.5 text-xs text-muted">
                  {g.members} people · {fmtCompact(g.hours)}h · {fmtCompact(g.tasksCompleted)} tasks
                </div>
              </div>
              <ScorePill score={g.overall} />
            </div>
            <div className="mt-4 space-y-2">
              {METRICS.map((m) => (
                <div key={m.key} className="grid grid-cols-[100px_1fr] items-center gap-2">
                  <span className="text-xs text-muted">{m.label}</span>
                  <ScoreBar score={g.metrics[m.key]} />
                </div>
              ))}
            </div>
            <Button size="sm" variant="ghost" className="mt-3 -ml-2" onClick={() => drill(g)}>
              View people <ArrowRight className="size-3.5" />
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
