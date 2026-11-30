import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown, Download, Search, SlidersHorizontal } from 'lucide-react';
import { useHasData, useScores } from '../lib/hooks';
import { useSettings } from '../lib/store';
import { METRICS, type PersonScore } from '../lib/metrics';
import type { MetricKey } from '../lib/types';
import { band, downloadCsv, fmtNum, fmtScore } from '../lib/format';
import { Avatar, Badge, Button, Card, cx, InfoTip, Input, Segmented, Select, ScorePill, bandColor } from '../components/ui';
import { fmtRaw, NoData, PersonDrawer } from '../components/shared';

type SortKey = 'rank' | 'name' | 'team' | MetricKey | 'hours' | 'tasks';

export default function Scorecard() {
  const hasData = useHasData();
  if (!hasData) return <NoData go={(r) => (window.location.hash = `/${r}`)} />;
  return <Matrix />;
}

function Matrix() {
  const result = useScores();
  const weights = useSettings((s) => s.weights);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'rank', dir: 1 });
  const [view, setView] = useState<'score' | 'raw'>('score');
  const [pageSize, setPageSize] = useState(25);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<PersonScore | null>(null);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = needle
      ? result.people.filter((p) => [p.person.name, p.person.id, p.person.team, p.person.site, p.person.role].some((v) => v?.toLowerCase().includes(needle)))
      : result.people;
    const val = (p: PersonScore): number | string => {
      switch (sort.key) {
        case 'rank':
          return p.rank ?? 1e9;
        case 'name':
          return p.person.name.toLowerCase();
        case 'team':
          return (p.person.team ?? '~').toLowerCase();
        case 'hours':
          return -p.hours;
        case 'tasks':
          return -p.tasksCompleted;
        default:
          return -(p.metrics[sort.key].score ?? -1);
      }
    };
    return [...filtered].sort((a, b) => {
      const x = val(a), y = val(b);
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
    });
  }, [result, q, sort]);

  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(current * pageSize, current * pageSize + pageSize);

  const header = (key: SortKey, label: React.ReactNode, className = '') => (
    <th className={cx('px-3 py-2.5 font-medium whitespace-nowrap', className)}>
      <button
        onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : 1 }))}
        className={cx('inline-flex items-center gap-1 hover:text-ink', sort.key === key && 'text-ink')}
      >
        {label}
        {sort.key === key ? sort.dir === 1 ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" /> : <ChevronsUpDown className="size-3 opacity-40" />}
      </button>
    </th>
  );

  const exportCsv = () =>
    downloadCsv('productivity-scorecard.csv', [
      ['Rank', 'ID', 'Name', 'Team', 'Site', 'Overall', ...METRICS.flatMap((m) => [`${m.label} score`, `${m.label} (${m.unit})`]), 'Hours', 'Days worked', 'Tasks completed'],
      ...rows.map((p) => [
        p.rank,
        p.person.id,
        p.person.name,
        p.person.team,
        p.person.site,
        p.overall === null ? '' : p.overall.toFixed(1),
        ...METRICS.flatMap((m) => [p.metrics[m.key].score?.toFixed(1) ?? '', p.metrics[m.key].raw?.toFixed(2) ?? '']),
        p.hours.toFixed(1),
        p.daysWorked,
        p.tasksCompleted,
      ]),
    ]);

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-3.5">
        <div className="flex items-center gap-2 text-sm font-medium">
          <SlidersHorizontal className="size-4 text-accent" /> Weighting
        </div>
        <div className="order-last flex min-w-0 basis-full flex-wrap gap-1.5 md:order-none md:basis-0 md:flex-1">
          {METRICS.map((m, i) => (
            <span
              key={m.key}
              className={cx('inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-xs', !result.available[m.key] && 'opacity-50 line-through')}
              title={result.available[m.key] ? undefined : 'Not available from the imported data'}
            >
              <span className="size-2 rounded-full" style={{ background: `var(--series-${[1, 2, 3, 4, 7][i]})` }} />
              {m.label}
              <b className="tabular">{weights[m.key]}%</b>
            </span>
          ))}
        </div>
        <Button size="sm" variant="ghost" className="ml-auto md:ml-0" onClick={() => (window.location.hash = '/settings')}>
          Adjust
        </Button>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          <Input icon={<Search className="size-4" />} placeholder="Search name, ID, team…" value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} className="w-full sm:w-72" />
          <Segmented
            size="sm"
            value={view}
            onChange={setView}
            options={[
              { value: 'score', label: 'Scores' },
              { value: 'raw', label: 'Measures' },
            ]}
          />
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-xs text-muted sm:inline">{rows.length} people</span>
            <Button size="sm" icon={<Download className="size-3.5" />} onClick={exportCsv}>
              Export CSV
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b border-line">
                {header('rank', '#', 'pl-5 w-12')}
                {header('name', 'Person')}
                {header('team', 'Team')}
                {METRICS.map((m) => (
                  <th key={m.key} className="px-2 py-2.5 text-center font-medium whitespace-nowrap">
                    <div className="flex flex-col items-center gap-0.5">
                      <span className="inline-flex items-center gap-1">
                        <button onClick={() => setSort((s) => ({ key: m.key, dir: s.key === m.key ? (s.dir === 1 ? -1 : 1) : 1 }))} className={cx('inline-flex items-center gap-1 hover:text-ink', sort.key === m.key && 'text-ink')}>
                          {m.label}
                          {sort.key === m.key && (sort.dir === 1 ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />)}
                        </button>
                        <InfoTip>
                          <b className="block">{m.question}</b>
                          {m.description}
                        </InfoTip>
                      </span>
                      <span className="text-[0.65rem] font-normal opacity-70">{weights[m.key]}%</span>
                    </div>
                  </th>
                ))}
                {header('hours', 'Hours', 'text-right')}
                {header('tasks', 'Tasks', 'text-right')}
                {header('rank', 'Overall', 'pr-5 text-right')}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {visible.map((p) => (
                <tr key={p.person.id} onClick={() => setSelected(p)} className="cursor-pointer transition-colors hover:bg-surface-2/70">
                  <td className="density-pad tabular py-2.5 pl-5 text-xs text-muted">{p.rank}</td>
                  <td className="density-pad px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={p.person.name} size={28} />
                      <div className="min-w-0">
                        <div className="truncate font-medium">{p.person.name}</div>
                        <div className="truncate font-mono text-[0.68rem] text-muted">{p.person.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="density-pad px-3 py-2.5">
                    <div className="truncate text-ink-2">{p.person.team ?? '—'}</div>
                    {p.person.site && <div className="truncate text-[0.68rem] text-muted">{p.person.site}</div>}
                  </td>
                  {METRICS.map((m) => (
                    <td key={m.key} className="density-pad px-1.5 py-1.5 text-center">
                      <HeatCell score={p.metrics[m.key].score} label={view === 'score' ? fmtScore(p.metrics[m.key].score) : fmtRaw(m.key, p.metrics[m.key].raw)} />
                    </td>
                  ))}
                  <td className="density-pad tabular px-3 py-2.5 text-right text-ink-2">{fmtNum(p.hours)}</td>
                  <td className="density-pad tabular px-3 py-2.5 text-right text-ink-2">{fmtNum(p.tasksCompleted)}</td>
                  <td className="density-pad py-2.5 pr-5 text-right">
                    <ScorePill score={p.overall} />
                  </td>
                </tr>
              ))}
              {!visible.length && (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-sm text-muted">
                    No one matches “{q}”.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-muted">
          <div className="flex items-center gap-3">
            <Legend />
          </div>
          <div className="flex items-center gap-2">
            <Select aria-label="Rows per page" value={pageSize} onChange={(e) => (setPageSize(+e.target.value), setPage(0))} className="h-8 text-xs">
              {[10, 25, 50, 100, 10000].map((n) => (
                <option key={n} value={n}>
                  {n === 10000 ? 'All rows' : `${n} rows`}
                </option>
              ))}
            </Select>
            <Button size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>
              Prev
            </Button>
            <span className="tabular">
              {current + 1} / {pages}
            </span>
            <Button size="sm" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
              Next
            </Button>
          </div>
        </div>
      </Card>

      <PersonDrawer person={selected} result={result} onClose={() => setSelected(null)} />
    </div>
  );
}

function HeatCell({ score, label }: { score: number | null; label: string }) {
  const b = band(score);
  return (
    <span
      className="tabular inline-flex h-8 w-full min-w-16 items-center justify-center rounded-md text-xs font-medium text-ink"
      style={{ background: b === 'none' ? 'transparent' : `color-mix(in oklab, ${bandColor(b)} ${8 + ((score ?? 0) / 100) * 14}%, transparent)` }}
    >
      {label}
    </span>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {[
        { s: 90, l: '80+ Excellent' },
        { s: 70, l: '65–79 Good' },
        { s: 55, l: '50–64 Fair' },
        { s: 20, l: '<50 Needs attention' },
      ].map((x) => (
        <span key={x.l} className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: bandColor(band(x.s)) }} />
          {x.l}
        </span>
      ))}
      <Badge>— no data for this metric</Badge>
    </div>
  );
}
