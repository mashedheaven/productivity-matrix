import { useEffect, useMemo, useState } from 'react';
import { useData, useSettings } from './store';
import { computeScores, computeTrend, dataBounds, resolvePeople } from './metrics';

export function useBounds() {
  const data = useData((s) => s.data);
  return useMemo(() => dataBounds(data), [data]);
}

export function useScores() {
  const data = useData((s) => s.data);
  const weights = useSettings((s) => s.weights);
  const params = useSettings((s) => s.params);
  const filters = useSettings((s) => s.filters);
  return useMemo(() => computeScores(data, weights, params, filters), [data, weights, params, filters]);
}

export function useTrend() {
  const data = useData((s) => s.data);
  const weights = useSettings((s) => s.weights);
  const params = useSettings((s) => s.params);
  const filters = useSettings((s) => s.filters);
  const bounds = useBounds();
  return useMemo(() => computeTrend(data, weights, params, filters, bounds), [data, weights, params, filters, bounds]);
}

export function usePeople() {
  const data = useData((s) => s.data);
  return useMemo(() => resolvePeople(data), [data]);
}

/** Distinct teams/sites for filter menus. */
export function useFacets() {
  const people = usePeople();
  return useMemo(() => {
    const teams = new Set<string>();
    const sites = new Set<string>();
    for (const p of people.values()) {
      if (p.team) teams.add(p.team);
      if (p.site) sites.add(p.site);
    }
    return { teams: [...teams].sort(), sites: [...sites].sort() };
  }, [people]);
}

export function useHasData() {
  return useData((s) => s.data.logs.length > 0);
}

/** Hash-based routing: #/page?query */
export function useRoute(): [string, (to: string) => void] {
  const read = () => window.location.hash.replace(/^#\/?/, '').split('?')[0] || 'overview';
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => setRoute(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return [route, (to) => (window.location.hash = `/${to}`)];
}

export function useMediaQuery(q: string) {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return m;
}
