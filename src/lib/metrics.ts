import type { Dataset, Filters, Incident, MetricKey, Parameters, Person, Task, Weights } from './types';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export interface MetricDef {
  key: MetricKey;
  label: string;
  short: string;
  question: string;
  description: string;
  unit: string;
}

export const METRICS: MetricDef[] = [
  {
    key: 'utilization',
    label: 'Utilisation',
    short: 'Util.',
    question: 'How much of their available time was spent on productive work?',
    description: 'Hours booked to work ÷ hours available. 100% or more earns full marks.',
    unit: '%',
  },
  {
    key: 'throughput',
    label: 'Throughput',
    short: 'Thru.',
    question: 'How many tasks did they finish?',
    description: 'Completed tasks per worked day, compared with the target (or, on auto, the 90th percentile of peers in the same team).',
    unit: '/day',
  },
  {
    key: 'responsiveness',
    label: 'Responsiveness',
    short: 'Resp.',
    question: 'How quickly do they pick up new work?',
    description: 'Average hours from a task being created to the first time logged against it. At or under target earns full marks.',
    unit: 'h',
  },
  {
    key: 'efficiency',
    label: 'Efficiency',
    short: 'Eff.',
    question: 'Do they finish work in a typical time for its kind?',
    description: 'Typical (median) hours for each category of work ÷ hours they actually took. Equal to or faster than typical earns full marks.',
    unit: '×',
  },
  {
    key: 'quality',
    label: 'Quality',
    short: 'Qual.',
    question: 'Does their work stay fixed?',
    description: 'Share of completed tasks whose asset had no incident within the quality window afterwards.',
    unit: '%',
  },
];

export const METRIC_KEYS = METRICS.map((m) => m.key);
export const metricDef = (k: MetricKey) => METRICS.find((m) => m.key === k)!;

export const DEFAULT_WEIGHTS: Weights = { utilization: 25, throughput: 20, responsiveness: 15, efficiency: 20, quality: 20 };

export const DEFAULT_PARAMS: Parameters = {
  qualityWindowDays: 7,
  targetResponseHours: 24,
  shiftHours: 8,
  throughputTargetPerDay: 0,
  minBaselineSamples: 3,
  completedStatuses: ['complete', 'completed', 'done', 'closed', 'resolved', 'finished', 'fixed'],
};

export interface MetricResult {
  score: number | null;
  /** The underlying measure, in the metric's unit. */
  raw: number | null;
  samples: number;
}

export interface PersonScore {
  person: Person;
  metrics: Record<MetricKey, MetricResult>;
  overall: number | null;
  hours: number;
  availableHours: number;
  daysWorked: number;
  tasksTouched: number;
  tasksCompleted: number;
  rank?: number;
}

export interface GroupScore {
  key: string;
  label: string;
  members: number;
  overall: number | null;
  metrics: Record<MetricKey, number | null>;
  hours: number;
  tasksCompleted: number;
}

export interface ScoreResult {
  people: PersonScore[];
  teams: GroupScore[];
  sites: GroupScore[];
  org: GroupScore;
  /** Whether the loaded data can support each metric at all. */
  available: Record<MetricKey, boolean>;
  throughputTarget: number;
}

const median = (xs: number[]) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const quantile = (xs: number[], q: number) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (pos - lo);
};

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const clamp = (x: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x));

const mode = (xs: (string | undefined)[]) => {
  const counts = new Map<string, number>();
  for (const x of xs) if (x) counts.set(x, (counts.get(x) ?? 0) + 1);
  let best: string | undefined;
  let n = 0;
  for (const [k, c] of counts) if (c > n) [best, n] = [k, c];
  return best;
};

/** Combine metric scores using weights, re-normalising over the metrics that have a value. */
export function weightedOverall(metrics: Record<MetricKey, MetricResult | number | null>, weights: Weights): number | null {
  let sum = 0;
  let w = 0;
  for (const k of METRIC_KEYS) {
    const m = metrics[k];
    const s = typeof m === 'number' || m === null ? m : m.score;
    if (s === null || s === undefined || !weights[k]) continue;
    sum += s * weights[k];
    w += weights[k];
  }
  return w ? sum / w : null;
}

export function isCompleted(task: Task | undefined, params: Parameters): boolean {
  if (!task) return true; // No task record: booked work is treated as done.
  if (task.status) {
    const s = task.status.toLowerCase();
    const tokens = new Set(s.split(/[^a-z0-9]+/).filter(Boolean));
    return params.completedStatuses.some((c) => {
      const cs = c.trim().toLowerCase();
      return cs && (s === cs || tokens.has(cs));
    });
  }
  return task.finishAt !== undefined;
}

/** People from the roster plus anyone appearing in the logs, with team/site inferred from tasks when missing. */
export function resolvePeople(data: Dataset): Map<string, Person> {
  const people = new Map<string, Person>();
  for (const p of data.people) people.set(p.id, { ...p });
  const taskById = new Map(data.tasks.map((t) => [t.id, t]));
  const teamVotes = new Map<string, (string | undefined)[]>();
  const siteVotes = new Map<string, (string | undefined)[]>();
  for (const l of data.logs) {
    if (!people.has(l.personId)) people.set(l.personId, { id: l.personId, name: l.personName ?? l.personId });
    const p = people.get(l.personId)!;
    if (p.name === p.id && l.personName) p.name = l.personName;
    const t = l.taskId ? taskById.get(l.taskId) : undefined;
    if (t) {
      if (!teamVotes.has(l.personId)) teamVotes.set(l.personId, []);
      if (!siteVotes.has(l.personId)) siteVotes.set(l.personId, []);
      teamVotes.get(l.personId)!.push(t.team);
      siteVotes.get(l.personId)!.push(t.site);
    }
  }
  for (const p of people.values()) {
    if (!p.team) p.team = mode(teamVotes.get(p.id) ?? []);
    if (!p.site) p.site = mode(siteVotes.get(p.id) ?? []);
  }
  return people;
}

export const inRange = (t: number, f: Pick<Filters, 'from' | 'to'>) =>
  (f.from === null || t >= f.from) && (f.to === null || t < f.to + DAY);

export function computeScores(data: Dataset, weights: Weights, params: Parameters, filters: Filters): ScoreResult {
  const people = resolvePeople(data);
  const taskById = new Map(data.tasks.map((t) => [t.id, t]));
  const hasTasks = data.tasks.length > 0;

  const rangeLogs = data.logs.filter((l) => inRange(l.date, filters));

  // ---- Per (task) and per (person, task) aggregates across the whole org in range (baselines must not depend on the team filter).
  const pairHours = new Map<string, number>(); // `${person}\u0000${task}` → hours
  const pairFirst = new Map<string, number>(); // first touch per pair
  const taskFirst = new Map<string, number>(); // first touch per task
  const taskLast = new Map<string, number>();
  const taskActivity = new Map<string, string>();
  for (const l of rangeLogs) {
    if (!l.taskId) continue;
    const key = `${l.personId}\u0000${l.taskId}`;
    pairHours.set(key, (pairHours.get(key) ?? 0) + l.hours);
    const touch = l.start ?? l.date;
    if (!pairFirst.has(key) || touch < pairFirst.get(key)!) pairFirst.set(key, touch);
    if (!taskFirst.has(l.taskId) || touch < taskFirst.get(l.taskId)!) taskFirst.set(l.taskId, touch);
    if (!taskLast.has(l.taskId) || l.date > taskLast.get(l.taskId)!) taskLast.set(l.taskId, l.date);
    if (l.activity && !taskActivity.has(l.taskId)) taskActivity.set(l.taskId, l.activity);
  }

  const categoryOf = (taskId: string) => {
    const t = taskById.get(taskId);
    return t?.category ?? t?.type ?? taskActivity.get(taskId) ?? null;
  };

  // Efficiency baselines: median hours a person spends on a task, per category.
  const catSamples = new Map<string, number[]>();
  for (const [key, h] of pairHours) {
    if (h <= 0) continue;
    const cat = categoryOf(key.split('\u0000')[1]);
    if (!cat) continue;
    if (!catSamples.has(cat)) catSamples.set(cat, []);
    catSamples.get(cat)!.push(h);
  }
  const baseline = new Map<string, number>();
  for (const [cat, xs] of catSamples) if (xs.length >= params.minBaselineSamples) baseline.set(cat, median(xs));

  // Completion time per task.
  const completionOf = (taskId: string): number | undefined => {
    const t = taskById.get(taskId);
    if (hasTasks && !t) return taskLast.get(taskId); // logged against an unknown task
    if (t && !isCompleted(t, params)) return undefined;
    return t?.finishAt ?? taskLast.get(taskId);
  };

  // Quality, with last-touch attribution: an incident counts against the most recent task completed on
  // that asset before it, if that task finished within the quality window.
  const doneByAsset = new Map<string, { at: number; id: string }[]>();
  for (const t of data.tasks) {
    if (!t.assetId) continue;
    const at = completionOf(t.id);
    if (at === undefined) continue;
    if (!doneByAsset.has(t.assetId)) doneByAsset.set(t.assetId, []);
    doneByAsset.get(t.assetId)!.push({ at, id: t.id });
  }
  for (const xs of doneByAsset.values()) xs.sort((a, b) => a.at - b.at);
  const windowMs = params.qualityWindowDays * DAY;
  const failedTasks = new Set<string>();
  for (const i of data.incidents) {
    const xs = i.assetId ? doneByAsset.get(i.assetId) : undefined;
    if (!xs) continue;
    // binary search for the last completion strictly before the incident
    let lo = 0, hi = xs.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (xs[mid].at < i.date) lo = mid + 1;
      else hi = mid;
    }
    const last = xs[lo - 1];
    if (last && i.date - last.at <= windowMs) failedTasks.add(last.id);
  }

  const available: Record<MetricKey, boolean> = {
    utilization: rangeLogs.length > 0,
    throughput: rangeLogs.some((l) => l.taskId),
    responsiveness: data.tasks.some((t) => t.createdAt !== undefined),
    efficiency: baseline.size > 0,
    quality: data.incidents.length > 0 && data.tasks.some((t) => t.assetId),
  };

  // ---- Per person.
  interface Acc {
    days: Map<number, { logged: number; avail: number }>;
    tasks: Set<string>;
  }
  const acc = new Map<string, Acc>();
  for (const l of rangeLogs) {
    const p = people.get(l.personId)!;
    if (filters.site && p.site !== filters.site) continue;
    if (filters.team && p.team !== filters.team) continue;
    if (!acc.has(l.personId)) acc.set(l.personId, { days: new Map(), tasks: new Set() });
    const a = acc.get(l.personId)!;
    const d = a.days.get(l.date) ?? { logged: 0, avail: 0 };
    d.logged += l.hours;
    if (l.availableHours && l.availableHours > d.avail) d.avail = l.availableHours;
    a.days.set(l.date, d);
    if (l.taskId) a.tasks.add(l.taskId);
  }

  const partial: (Omit<PersonScore, 'metrics' | 'overall'> & { rate: number; m: Omit<Record<MetricKey, MetricResult>, 'throughput'> })[] = [];
  for (const [pid, a] of acc) {
    let logged = 0, avail = 0;
    for (const d of a.days.values()) {
      logged += d.logged;
      avail += d.avail > 0 ? d.avail : params.shiftHours;
    }
    const util = avail > 0 ? (logged / avail) * 100 : null;

    let completed = 0;
    const responses: number[] = [];
    let baseSum = 0, actualSum = 0, effSamples = 0;
    let qualTotal = 0, qualClean = 0;
    for (const taskId of a.tasks) {
      const t = taskById.get(taskId);
      const key = `${pid}\u0000${taskId}`;
      const doneAt = completionOf(taskId);
      if (doneAt !== undefined && inRange(doneAt, filters)) {
        completed++;
        if (t?.assetId) {
          qualTotal++;
          if (!failedTasks.has(taskId)) qualClean++;
        }
      }
      // Responsiveness: only the initial responders (first touch within a day of the task's first touch).
      if (t?.createdAt !== undefined) {
        const first = pairFirst.get(key)!;
        if (first <= taskFirst.get(taskId)! + DAY) {
          const r = Math.max(0, first - t.createdAt) / HOUR;
          if (r < 90 * 24) responses.push(r);
        }
      }
      const cat = categoryOf(taskId);
      const base = cat ? baseline.get(cat) : undefined;
      const actual = pairHours.get(key) ?? 0;
      if (base && actual > 0) {
        baseSum += base;
        actualSum += actual;
        effSamples++;
      }
    }
    const resp = mean(responses);
    const eff = actualSum > 0 ? baseSum / actualSum : null;
    const daysWorked = a.days.size;

    partial.push({
      person: people.get(pid)!,
      hours: logged,
      availableHours: avail,
      daysWorked,
      tasksTouched: a.tasks.size,
      tasksCompleted: completed,
      rate: daysWorked ? completed / daysWorked : 0,
      m: {
        utilization: { raw: util, score: util === null ? null : clamp(util), samples: daysWorked },
        responsiveness: {
          raw: resp,
          score: resp === null ? null : resp <= params.targetResponseHours ? 100 : clamp((params.targetResponseHours / resp) * 100),
          samples: responses.length,
        },
        efficiency: { raw: eff, score: eff === null ? null : clamp(eff * 100), samples: effSamples },
        quality: {
          raw: qualTotal ? (qualClean / qualTotal) * 100 : null,
          score: qualTotal && available.quality ? (qualClean / qualTotal) * 100 : null,
          samples: qualTotal,
        },
      },
    });
  }

  // Throughput target: fixed, or the 90th percentile of peers. Peers are people in the same team when the
  // team is big enough, because the size of a typical task varies a lot between kinds of work.
  const p90 = (xs: number[]) => quantile(xs, 0.9);
  const eligible = partial.filter((p) => p.daysWorked >= 3);
  const orgAuto = p90((eligible.length ? eligible : partial).map((p) => p.rate));
  const throughputTarget = params.throughputTargetPerDay > 0 ? params.throughputTargetPerDay : orgAuto > 0 ? orgAuto : 1;
  const teamTargets = new Map<string, number>();
  if (!(params.throughputTargetPerDay > 0)) {
    const byTeam = new Map<string, number[]>();
    for (const p of eligible) {
      const t = p.person.team ?? '';
      if (!byTeam.has(t)) byTeam.set(t, []);
      byTeam.get(t)!.push(p.rate);
    }
    for (const [t, rates] of byTeam) if (rates.length >= 3 && p90(rates) > 0) teamTargets.set(t, p90(rates));
  }

  const scored: PersonScore[] = partial.map(({ rate, m, ...rest }) => {
    const target = teamTargets.get(rest.person.team ?? '') ?? throughputTarget;
    const metrics: Record<MetricKey, MetricResult> = {
      utilization: m.utilization,
      throughput: {
        raw: available.throughput ? rate : null,
        score: available.throughput ? clamp((rate / target) * 100) : null,
        samples: rest.tasksCompleted,
      },
      responsiveness: m.responsiveness,
      efficiency: m.efficiency,
      quality: m.quality,
    };
    return { ...rest, metrics, overall: weightedOverall(metrics, weights) };
  });

  scored.sort((a, b) => (b.overall ?? -1) - (a.overall ?? -1));
  scored.forEach((p, i) => (p.rank = i + 1));

  return {
    people: scored,
    teams: groupBy(scored, (p) => p.person.team, weights),
    sites: groupBy(scored, (p) => p.person.site, weights),
    org: summarise('all', 'Organisation', scored, weights),
    available,
    throughputTarget,
  };
}

function summarise(key: string, label: string, members: PersonScore[], weights: Weights): GroupScore {
  const metrics = Object.fromEntries(
    METRIC_KEYS.map((k) => [k, mean(members.map((p) => p.metrics[k].score).filter((s): s is number => s !== null))]),
  ) as Record<MetricKey, number | null>;
  const overalls = members.map((p) => p.overall).filter((s): s is number => s !== null);
  return {
    key,
    label,
    members: members.length,
    overall: overalls.length ? mean(overalls) : weightedOverall(metrics, weights),
    metrics,
    hours: members.reduce((s, p) => s + p.hours, 0),
    tasksCompleted: members.reduce((s, p) => s + p.tasksCompleted, 0),
  };
}

function groupBy(people: PersonScore[], keyOf: (p: PersonScore) => string | undefined, weights: Weights): GroupScore[] {
  const groups = new Map<string, PersonScore[]>();
  for (const p of people) {
    const k = keyOf(p) ?? 'Unassigned';
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(p);
  }
  return [...groups]
    .map(([k, members]) => summarise(k, k, members, weights))
    .sort((a, b) => (b.overall ?? -1) - (a.overall ?? -1));
}

// ---------------------------------------------------------------- Time series

export interface Period {
  key: string;
  label: string;
  from: number;
  to: number;
}

/** Calendar months (or ISO weeks for short ranges) spanning [from, to]. */
export function periods(from: number, to: number): Period[] {
  const out: Period[] = [];
  const spanDays = (to - from) / DAY;
  if (spanDays <= 70) {
    const d = new Date(from);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Monday
    d.setHours(0, 0, 0, 0);
    while (d.getTime() <= to) {
      const start = d.getTime();
      const end = new Date(d);
      end.setDate(end.getDate() + 6);
      out.push({ key: `w${start}`, label: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), from: start, to: end.getTime() });
      d.setDate(d.getDate() + 7);
    }
    return out;
  }
  const d = new Date(from);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  while (d.getTime() <= to) {
    const start = d.getTime();
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0).getTime();
    out.push({ key: `m${start}`, label: d.toLocaleDateString(undefined, { month: 'short', year: '2-digit' }), from: start, to: end });
    d.setMonth(d.getMonth() + 1);
  }
  return out;
}

export interface TrendPoint {
  period: Period;
  org: GroupScore;
  byPerson: Map<string, PersonScore>;
}

export function computeTrend(data: Dataset, weights: Weights, params: Parameters, filters: Filters, bounds: { min: number; max: number }): TrendPoint[] {
  const from = filters.from ?? bounds.min;
  const to = filters.to ?? bounds.max;
  if (!isFinite(from) || !isFinite(to)) return [];
  return periods(from, to).map((period) => {
    const r = computeScores(data, weights, params, { ...filters, from: Math.max(period.from, from), to: Math.min(period.to, to) });
    return { period, org: r.org, byPerson: new Map(r.people.map((p) => [p.person.id, p])) };
  });
}

// ---------------------------------------------------------------- Helpers for views

export function dataBounds(data: Dataset): { min: number; max: number } {
  let min = Infinity, max = -Infinity;
  for (const l of data.logs) {
    if (l.date < min) min = l.date;
    if (l.date > max) max = l.date;
  }
  if (!isFinite(min)) {
    for (const i of data.incidents) {
      if (i.date < min) min = i.date;
      if (i.date > max) max = i.date;
    }
  }
  return { min, max };
}

export function filterIncidents(data: Dataset, filters: Filters): Incident[] {
  return data.incidents.filter((i) => inRange(i.date, filters) && (!filters.site || !i.site || i.site === filters.site));
}

export function filterTasks(data: Dataset, filters: Filters): Task[] {
  return data.tasks.filter((t) => {
    const at = t.finishAt ?? t.startAt ?? t.createdAt;
    if (at !== undefined && !inRange(at, filters)) return false;
    if (filters.site && t.site && t.site !== filters.site) return false;
    if (filters.team && t.team && t.team !== filters.team) return false;
    return true;
  });
}

export function countBy<T>(xs: T[], keyOf: (x: T) => string | undefined, top = 8): { name: string; value: number }[] {
  const m = new Map<string, number>();
  for (const x of xs) {
    const k = keyOf(x) ?? 'Unspecified';
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  const sorted = [...m].sort((a, b) => b[1] - a[1]);
  const head = sorted.slice(0, top).map(([name, value]) => ({ name, value }));
  const rest = sorted.slice(top).reduce((s, [, v]) => s + v, 0);
  if (rest) head.push({ name: 'Other', value: rest });
  return head;
}

