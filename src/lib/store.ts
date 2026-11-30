import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval';
import type { Dataset, DatasetKey, DatasetMeta, Filters, Parameters, Weights } from './types';
import { DEFAULT_PARAMS, DEFAULT_WEIGHTS } from './metrics';

export type Theme = 'light' | 'dark' | 'system';
export type Density = 'comfortable' | 'compact';

export interface Appearance {
  theme: Theme;
  density: Density;
  fontScale: number;
  accent: string;
}

interface SettingsState {
  weights: Weights;
  params: Parameters;
  appearance: Appearance;
  filters: Filters;
  setWeights: (w: Weights) => void;
  setParams: (p: Partial<Parameters>) => void;
  setAppearance: (a: Partial<Appearance>) => void;
  setFilters: (f: Partial<Filters>) => void;
  resetScoring: () => void;
}

export const ACCENTS: Record<string, string> = {
  indigo: '#4f46e5',
  violet: '#7c3aed',
  sky: '#0284c7',
  teal: '#0d9488',
  rose: '#e11d48',
  amber: '#d97706',
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      weights: DEFAULT_WEIGHTS,
      params: DEFAULT_PARAMS,
      appearance: { theme: 'system', density: 'comfortable', fontScale: 1, accent: 'indigo' },
      filters: { from: null, to: null, site: null, team: null },
      setWeights: (weights) => set({ weights }),
      setParams: (p) => set((s) => ({ params: { ...s.params, ...p } })),
      setAppearance: (a) => set((s) => ({ appearance: { ...s.appearance, ...a } })),
      setFilters: (f) => set((s) => ({ filters: { ...s.filters, ...f } })),
      resetScoring: () => set({ weights: DEFAULT_WEIGHTS, params: DEFAULT_PARAMS }),
    }),
    {
      name: 'pm-settings',
      version: 1,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<SettingsState>;
        return {
          ...current,
          ...p,
          params: { ...current.params, ...p.params },
          appearance: { ...current.appearance, ...p.appearance },
          filters: { ...current.filters, ...p.filters },
        };
      },
    },
  ),
);

const EMPTY: Dataset = { people: [], logs: [], tasks: [], incidents: [] };
const KEYS: DatasetKey[] = ['people', 'logs', 'tasks', 'incidents'];

interface DataState {
  data: Dataset;
  meta: Partial<Record<DatasetKey, DatasetMeta>>;
  ready: boolean;
  /** Bumped on every change so derived values can memoise cheaply. */
  version: number;
  load: () => Promise<void>;
  replace: <K extends DatasetKey>(key: K, records: Dataset[K], meta: DatasetMeta) => Promise<void>;
  clear: (key?: DatasetKey) => Promise<void>;
  loadDemo: () => Promise<void>;
}

export const useData = create<DataState>()((set, get) => ({
  data: EMPTY,
  meta: {},
  ready: false,
  version: 0,
  load: async () => {
    try {
      const entries = await Promise.all(KEYS.map((k) => idbGet<{ records: unknown[]; meta: DatasetMeta }>(`pm-data-${k}`)));
      const data = { ...EMPTY } as Dataset;
      const meta: DataState['meta'] = {};
      KEYS.forEach((k, i) => {
        const e = entries[i];
        if (e) {
          (data as unknown as Record<string, unknown[]>)[k] = e.records;
          meta[k] = e.meta;
        }
      });
      set({ data, meta, ready: true, version: get().version + 1 });
    } catch {
      set({ ready: true });
    }
  },
  replace: async (key, records, meta) => {
    set((s) => ({ data: { ...s.data, [key]: records }, meta: { ...s.meta, [key]: meta }, version: s.version + 1 }));
    try {
      await idbSet(`pm-data-${key}`, { records, meta });
    } catch {
      /* storage unavailable: keep in memory for this session */
    }
  },
  clear: async (key) => {
    const keys = key ? [key] : KEYS;
    set((s) => {
      const data = { ...s.data };
      const meta = { ...s.meta };
      for (const k of keys) {
        (data as unknown as Record<string, unknown[]>)[k] = [];
        delete meta[k];
      }
      return { data, meta, version: s.version + 1 };
    });
    await Promise.all(keys.map((k) => idbDel(`pm-data-${k}`).catch(() => undefined)));
  },
  loadDemo: async () => {
    const { generateDemo } = await import('./demo');
    const demo = generateDemo();
    const now = Date.now();
    for (const k of KEYS) {
      await get().replace(k, demo[k] as never, { fileName: 'Demo data (synthetic)', rows: demo[k].length, skipped: 0, importedAt: now, demo: true });
    }
    useSettings.getState().setFilters({ from: null, to: null, site: null, team: null });
  },
}));
