import { useEffect, useState, lazy, Suspense } from 'react';
import { BarChart3, Database, Gauge, LayoutDashboard, Menu, Moon, Settings2, Sun, Users, Network, X, Monitor, Sparkles } from 'lucide-react';
import { useData, useSettings, ACCENTS } from './lib/store';
import { useBounds, useFacets, useHasData, useMediaQuery, useRoute } from './lib/hooks';
import { fmtDate, fromInputDate, toInputDate } from './lib/format';
import { Button, cx, IconButton, Select } from './components/ui';
import Overview from './pages/Overview';

const Scorecard = lazy(() => import('./pages/Scorecard'));
const Teams = lazy(() => import('./pages/Teams'));
const People = lazy(() => import('./pages/People'));
const DataPage = lazy(() => import('./pages/Data'));
const SettingsPage = lazy(() => import('./pages/Settings'));

const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, desc: 'Headline numbers and trends' },
  { id: 'scorecard', label: 'Scorecard', icon: Gauge, desc: 'Every person, every metric' },
  { id: 'teams', label: 'Teams & sites', icon: Network, desc: 'Compare groups side by side' },
  { id: 'people', label: 'People', icon: Users, desc: 'Directory of everyone in the data' },
  { id: 'data', label: 'Data', icon: Database, desc: 'Import and manage your files' },
  { id: 'settings', label: 'Settings', icon: Settings2, desc: 'Weights, rules and appearance' },
] as const;

function useApplyAppearance() {
  const { theme, fontScale, accent, density } = useSettings((s) => s.appearance);
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark' || (theme === 'system' && prefersDark));
    root.classList.toggle('compact', density === 'compact');
    root.style.setProperty('--font-scale', String(fontScale));
    root.style.setProperty('--accent', ACCENTS[accent] ?? ACCENTS.indigo);
  }, [theme, prefersDark, fontScale, accent, density]);
}

const DAY = 86_400_000;

function GlobalFilters() {
  const filters = useSettings((s) => s.filters);
  const setFilters = useSettings((s) => s.setFilters);
  const bounds = useBounds();
  const { teams, sites } = useFacets();

  const presets: { id: string; label: string; days: number | null }[] = [
    { id: 'all', label: 'All time', days: null },
    { id: '7', label: 'Last 7 days', days: 7 },
    { id: '30', label: 'Last 30 days', days: 30 },
    { id: '90', label: 'Last 90 days', days: 90 },
    { id: '180', label: 'Last 6 months', days: 182 },
  ];
  const active =
    filters.from === null && filters.to === null
      ? 'all'
      : presets.find((p) => p.days && filters.to === bounds.max && filters.from === bounds.max - (p.days - 1) * DAY)?.id ?? 'custom';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        aria-label="Date range"
        value={active}
        onChange={(e) => {
          const p = presets.find((x) => x.id === e.target.value);
          if (!p) return setFilters({ from: filters.from ?? bounds.min, to: filters.to ?? bounds.max });
          setFilters(p.days === null ? { from: null, to: null } : { from: Math.max(bounds.min, bounds.max - (p.days - 1) * DAY), to: bounds.max });
        }}
      >
        {presets.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
        <option value="custom">Custom range…</option>
      </Select>
      {active === 'custom' && (
        <div className="flex items-center gap-1 rounded-lg border border-line bg-surface px-2 shadow-card">
          <input
            type="date"
            aria-label="From"
            className="h-8 bg-transparent text-sm text-ink outline-none"
            value={toInputDate(filters.from ?? bounds.min)}
            min={toInputDate(bounds.min)}
            max={toInputDate(bounds.max)}
            onChange={(e) => setFilters({ from: fromInputDate(e.target.value) })}
          />
          <span className="text-muted">→</span>
          <input
            type="date"
            aria-label="To"
            className="h-8 bg-transparent text-sm text-ink outline-none"
            value={toInputDate(filters.to ?? bounds.max)}
            min={toInputDate(bounds.min)}
            max={toInputDate(bounds.max)}
            onChange={(e) => setFilters({ to: fromInputDate(e.target.value) })}
          />
        </div>
      )}
      {sites.length > 1 && (
        <Select aria-label="Site" value={filters.site ?? ''} onChange={(e) => setFilters({ site: e.target.value || null })}>
          <option value="">All sites</option>
          {sites.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      )}
      {teams.length > 1 && (
        <Select aria-label="Team" value={filters.team ?? ''} onChange={(e) => setFilters({ team: e.target.value || null })}>
          <option value="">All teams</option>
          {teams.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
      )}
      {(filters.site || filters.team || active !== 'all') && (
        <Button variant="ghost" size="sm" onClick={() => setFilters({ from: null, to: null, site: null, team: null })}>
          Reset
        </Button>
      )}
    </div>
  );
}

function ThemeSwitch() {
  const theme = useSettings((s) => s.appearance.theme);
  const setAppearance = useSettings((s) => s.setAppearance);
  const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
  const Icon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor;
  return (
    <IconButton label={`Theme: ${theme} (switch to ${next})`} onClick={() => setAppearance({ theme: next })}>
      <Icon className="size-4" />
    </IconButton>
  );
}

function Sidebar({ route, go, onNavigate }: { route: string; go: (r: string) => void; onNavigate?: () => void }) {
  const meta = useData((s) => s.meta);
  const isDemo = Object.values(meta).some((m) => m?.demo);
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-5 pt-5 pb-6">
        <div className="grid size-8 grid-cols-2 gap-[3px] rounded-lg bg-accent p-[7px] shadow-sm">
          <span className="rounded-[2px] bg-white" />
          <span className="rounded-[2px] bg-white/55" />
          <span className="rounded-[2px] bg-white/55" />
          <span className="rounded-[2px] bg-white" />
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold tracking-tight">Productivity Matrix</div>
          <div className="text-[0.7rem] text-muted">Workforce scorecard</div>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 px-3">
        {NAV.map((n) => {
          const active = route === n.id;
          return (
            <button
              key={n.id}
              onClick={() => {
                go(n.id);
                onNavigate?.();
              }}
              aria-current={active ? 'page' : undefined}
              className={cx(
                'group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors',
                active ? 'bg-accent-soft text-accent-ink' : 'text-ink-2 hover:bg-surface-2 hover:text-ink',
              )}
            >
              <n.icon className={cx('size-4 shrink-0', active ? 'text-accent' : 'text-muted group-hover:text-ink-2')} />
              {n.label}
            </button>
          );
        })}
      </nav>
      <div className="m-3 rounded-xl border border-line bg-surface-2/60 p-3 text-xs text-muted">
        {isDemo ? (
          <div className="flex gap-2">
            <Sparkles className="mt-0.5 size-3.5 shrink-0 text-accent" />
            <span>
              You're exploring <b className="text-ink-2">synthetic demo data</b>. Import your own files from the Data page.
            </span>
          </div>
        ) : (
          <div className="flex gap-2">
            <BarChart3 className="mt-0.5 size-3.5 shrink-0 text-accent" />
            <span>Your data stays in this browser. Nothing is uploaded.</span>
          </div>
        )}
      </div>
    </div>
  );
}

function Loading() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-surface-2" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-surface-2" />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-2xl bg-surface-2" />
    </div>
  );
}

export default function App() {
  useApplyAppearance();
  const [route, go] = useRoute();
  const [menuOpen, setMenuOpen] = useState(false);
  const ready = useData((s) => s.ready);
  const load = useData((s) => s.load);
  const hasData = useHasData();
  const bounds = useBounds();
  const current = NAV.find((n) => n.id === route) ?? NAV[0];

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    document.title = `${current.label} · Productivity Matrix`;
  }, [current]);

  const showFilters = hasData && ['overview', 'scorecard', 'teams'].includes(current.id);

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-line bg-surface lg:block">
        <Sidebar route={current.id} go={go} />
      </aside>
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="animate-fade absolute inset-0 bg-black/30" onClick={() => setMenuOpen(false)} />
          <aside className="animate-fade-up absolute inset-y-0 left-0 w-64 border-r border-line bg-surface shadow-pop">
            <IconButton label="Close menu" className="absolute top-4 right-3" onClick={() => setMenuOpen(false)}>
              <X className="size-4" />
            </IconButton>
            <Sidebar route={current.id} go={go} onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 border-b border-line bg-bg/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6 lg:px-8">
            <IconButton label="Open menu" className="-ml-2 lg:hidden" onClick={() => setMenuOpen(true)}>
              <Menu className="size-5" />
            </IconButton>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg font-semibold tracking-tight">{current.label}</h1>
              <p className="truncate text-xs text-muted">
                {showFilters && isFinite(bounds.min) ? `Data from ${fmtDate(bounds.min)} to ${fmtDate(bounds.max)}` : current.desc}
              </p>
            </div>
            <div className="order-last flex w-full items-center gap-2 sm:order-none sm:w-auto">
              {showFilters && <GlobalFilters />}
            </div>
            <ThemeSwitch />
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
          {!ready ? (
            <Loading />
          ) : (
            <Suspense fallback={<Loading />}>
              <div key={current.id} className="animate-fade-up">
                {current.id === 'overview' && <Overview go={go} />}
                {current.id === 'scorecard' && <Scorecard />}
                {current.id === 'teams' && <Teams />}
                {current.id === 'people' && <People />}
                {current.id === 'data' && <DataPage />}
                {current.id === 'settings' && <SettingsPage />}
              </div>
            </Suspense>
          )}
        </main>
      </div>
    </div>
  );
}
