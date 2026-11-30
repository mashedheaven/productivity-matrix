import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download, Mail, Search, Users } from 'lucide-react';
import { usePeople, useScores } from '../lib/hooks';
import type { PersonScore } from '../lib/metrics';
import type { Person } from '../lib/types';
import { downloadCsv } from '../lib/format';
import { Avatar, Button, Card, cx, EmptyState, Input, Select, ScorePill } from '../components/ui';
import { NoData, PersonDrawer } from '../components/shared';

type Col = 'name' | 'id' | 'role' | 'team' | 'site' | 'score';

export default function People() {
  const people = usePeople();
  const result = useScores();
  const [q, setQ] = useState('');
  const [team, setTeam] = useState('');
  const [site, setSite] = useState('');
  const [role, setRole] = useState('');
  const [sort, setSort] = useState<{ col: Col; dir: 1 | -1 }>({ col: 'name', dir: 1 });
  const [selected, setSelected] = useState<PersonScore | null>(null);

  const scoreById = useMemo(() => new Map(result.people.map((p) => [p.person.id, p])), [result]);
  const all = useMemo(() => [...people.values()], [people]);
  const facets = useMemo(() => {
    const f = (k: keyof Person) => [...new Set(all.map((p) => p[k]).filter(Boolean) as string[])].sort();
    return { teams: f('team'), sites: f('site'), roles: f('role') };
  }, [all]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all
      .filter((p) => (!team || p.team === team) && (!site || p.site === site) && (!role || p.role === role))
      .filter((p) => !needle || [p.name, p.id, p.email, p.team, p.site, p.role].some((v) => v?.toLowerCase().includes(needle)))
      .sort((a, b) => {
        if (sort.col === 'score') return ((scoreById.get(b.id)?.overall ?? -1) - (scoreById.get(a.id)?.overall ?? -1)) * sort.dir;
        const x = (a[sort.col] ?? '~').toLowerCase(), y = (b[sort.col] ?? '~').toLowerCase();
        return x.localeCompare(y, undefined, { numeric: true }) * sort.dir;
      });
  }, [all, q, team, site, role, sort, scoreById]);

  if (!all.length) return <NoData go={(r) => (window.location.hash = `/${r}`)} />;

  const th = (col: Col, label: string, className = '') => (
    <th className={cx('px-3 py-2.5 font-medium', className)}>
      <button onClick={() => setSort((s) => ({ col, dir: s.col === col ? (s.dir === 1 ? -1 : 1) : 1 }))} className={cx('inline-flex items-center gap-1 hover:text-ink', sort.col === col && 'text-ink')}>
        {label}
        {sort.col === col && (sort.dir === 1 ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />)}
      </button>
    </th>
  );

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <Input icon={<Search className="size-4" />} placeholder="Search people…" value={q} onChange={(e) => setQ(e.target.value)} className="w-full sm:w-64" />
        {facets.teams.length > 0 && (
          <Select aria-label="Team" value={team} onChange={(e) => setTeam(e.target.value)}>
            <option value="">All teams</option>
            {facets.teams.map((t) => <option key={t}>{t}</option>)}
          </Select>
        )}
        {facets.sites.length > 0 && (
          <Select aria-label="Site" value={site} onChange={(e) => setSite(e.target.value)}>
            <option value="">All sites</option>
            {facets.sites.map((t) => <option key={t}>{t}</option>)}
          </Select>
        )}
        {facets.roles.length > 0 && (
          <Select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All roles</option>
            {facets.roles.map((t) => <option key={t}>{t}</option>)}
          </Select>
        )}
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-muted">
            {rows.length} of {all.length}
          </span>
          <Button
            size="sm"
            icon={<Download className="size-3.5" />}
            onClick={() => downloadCsv('people.csv', [['ID', 'Name', 'Role', 'Team', 'Site', 'Email'], ...rows.map((p) => [p.id, p.name, p.role, p.team, p.site, p.email])])}
          >
            Export
          </Button>
        </div>
      </div>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b border-line">
                {th('name', 'Name', 'pl-5')}
                {th('id', 'ID')}
                {th('role', 'Role')}
                {th('team', 'Team')}
                {th('site', 'Site')}
                <th className="px-3 py-2.5 font-medium">Contact</th>
                {th('score', 'Score', 'pr-5 text-right')}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((p) => {
                const s = scoreById.get(p.id);
                return (
                  <tr key={p.id} onClick={() => s && setSelected(s)} className={cx('transition-colors', s ? 'cursor-pointer hover:bg-surface-2/70' : 'opacity-70')}>
                    <td className="density-pad py-2.5 pl-5">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={p.name} size={28} />
                        <span className="font-medium">{p.name}</span>
                      </div>
                    </td>
                    <td className="density-pad px-3 py-2.5 font-mono text-xs text-muted">{p.id}</td>
                    <td className="density-pad px-3 py-2.5 text-ink-2">{p.role ?? '—'}</td>
                    <td className="density-pad px-3 py-2.5 text-ink-2">{p.team ?? '—'}</td>
                    <td className="density-pad px-3 py-2.5 text-ink-2">{p.site ?? '—'}</td>
                    <td className="density-pad px-3 py-2.5">
                      {p.email ? (
                        <a href={`mailto:${p.email}`} onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 text-xs text-accent hover:underline">
                          <Mail className="size-3.5" />
                          {p.email}
                        </a>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="density-pad py-2.5 pr-5 text-right">
                      {s ? <ScorePill score={s.overall} size="sm" /> : <span className="text-xs text-muted" title="No time logged in the selected range">Not scored</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={<Users className="size-6" />} title="No matches">
          Try a different search or clear the filters.
        </EmptyState>
      )}
      <PersonDrawer person={selected} result={result} onClose={() => setSelected(null)} />
    </Card>
  );
}
