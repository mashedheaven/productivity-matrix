import { describe, expect, it } from 'vitest';
import { computeScores, DEFAULT_PARAMS, DEFAULT_WEIGHTS, isCompleted, periods, weightedOverall } from './metrics';
import { autoMap, datasetDef } from './schema';
import { convertRows, detectDateOrder, parseBool, parseDate, parseTime } from './parse';
import { generateDemo } from './demo';
import type { Dataset, Filters } from './types';

const H = 3_600_000;
const day = (d: number) => new Date(2025, 0, d).getTime();
const NO_FILTER: Filters = { from: null, to: null, site: null, team: null };

const base = (): Dataset => ({
  people: [
    { id: 'a', name: 'Ann', team: 'Red', site: 'One' },
    { id: 'b', name: 'Ben', team: 'Blue', site: 'One' },
  ],
  tasks: [
    { id: 't1', category: 'Fix', assetId: 'X', status: 'Done', createdAt: day(1) + 8 * H, finishAt: day(1) + 12 * H },
    { id: 't2', category: 'Fix', assetId: 'Y', status: 'Done', createdAt: day(1), finishAt: day(2) + 12 * H },
    { id: 't3', category: 'Fix', assetId: 'Z', status: 'Done', createdAt: day(2), finishAt: day(2) + 15 * H },
    { id: 't4', category: 'Fix', assetId: 'Z', status: 'Open', createdAt: day(2) },
  ],
  logs: [
    { personId: 'a', date: day(1), start: day(1) + 9 * H, taskId: 't1', hours: 2, availableHours: 8 },
    { personId: 'a', date: day(1), start: day(1) + 11 * H, taskId: 't2', hours: 2, availableHours: 8 },
    { personId: 'b', date: day(2), start: day(2) + 9 * H, taskId: 't3', hours: 6, availableHours: 8 },
    { personId: 'b', date: day(2), start: day(2) + 15 * H, taskId: 't4', hours: 2, availableHours: 8 },
  ],
  incidents: [{ date: day(4), assetId: 'Z' }],
});

describe('computeScores', () => {
  const r = computeScores(base(), DEFAULT_WEIGHTS, DEFAULT_PARAMS, NO_FILTER);
  const ann = r.people.find((p) => p.person.id === 'a')!;
  const ben = r.people.find((p) => p.person.id === 'b')!;

  it('computes utilisation from logged vs available hours', () => {
    expect(ann.metrics.utilization.raw).toBeCloseTo(50);
    expect(ben.metrics.utilization.raw).toBeCloseTo(100);
  });

  it('counts only completed tasks for throughput', () => {
    expect(ann.tasksCompleted).toBe(2);
    expect(ben.tasksCompleted).toBe(1);
  });

  it('measures response time from creation to first touch', () => {
    // t1: 1h, t2: 11h → mean 6h, under the 24h target.
    expect(ann.metrics.responsiveness.raw).toBeCloseTo(6);
    expect(ann.metrics.responsiveness.score).toBe(100);
  });

  it('compares hours with the category median for efficiency', () => {
    // samples 2,2,6,2 → median 2. Ann: (2+2)/(2+2)=1, Ben: (2+2)/(6+2)=0.5
    expect(ann.metrics.efficiency.raw).toBeCloseTo(1);
    expect(ben.metrics.efficiency.raw).toBeCloseTo(0.5);
    expect(ben.metrics.efficiency.score).toBeCloseTo(50);
  });

  it('penalises quality when the asset fails inside the window', () => {
    expect(ann.metrics.quality.score).toBe(100);
    expect(ben.metrics.quality.score).toBe(0);
  });

  it('ignores the quality failure if the window is shorter than the gap', () => {
    const r2 = computeScores(base(), DEFAULT_WEIGHTS, { ...DEFAULT_PARAMS, qualityWindowDays: 1 }, NO_FILTER);
    expect(r2.people.find((p) => p.person.id === 'b')!.metrics.quality.score).toBe(100);
  });

  it('respects team filters and builds roll-ups', () => {
    const red = computeScores(base(), DEFAULT_WEIGHTS, DEFAULT_PARAMS, { ...NO_FILTER, team: 'Red' });
    expect(red.people.map((p) => p.person.id)).toEqual(['a']);
    expect(r.teams.map((t) => t.key).sort()).toEqual(['Blue', 'Red']);
    expect(r.sites[0].members).toBe(2);
  });

  it('respects the date range', () => {
    const d1 = computeScores(base(), DEFAULT_WEIGHTS, DEFAULT_PARAMS, { ...NO_FILTER, from: day(1), to: day(1) });
    expect(d1.people.map((p) => p.person.id)).toEqual(['a']);
  });

  it('ranks people by overall score', () => {
    expect(r.people[0].rank).toBe(1);
    expect(r.people[0].overall!).toBeGreaterThanOrEqual(r.people[1].overall!);
  });
});

describe('weightedOverall', () => {
  it('re-normalises across available metrics and skips zero weights', () => {
    const m = { utilization: 80, throughput: null, responsiveness: 60, efficiency: 100, quality: 40 };
    expect(weightedOverall(m, { utilization: 50, throughput: 50, responsiveness: 50, efficiency: 0, quality: 0 })).toBeCloseTo(70);
  });
  it('returns null when nothing is weighted', () => {
    expect(weightedOverall({ utilization: 1, throughput: 1, responsiveness: 1, efficiency: 1, quality: 1 }, { utilization: 0, throughput: 0, responsiveness: 0, efficiency: 0, quality: 0 })).toBeNull();
  });
});

describe('isCompleted', () => {
  it('matches status tokens case-insensitively', () => {
    expect(isCompleted({ id: '1', status: 'DONE' }, DEFAULT_PARAMS)).toBe(true);
    expect(isCompleted({ id: '1', status: 'closed / billed' }, DEFAULT_PARAMS)).toBe(true);
    expect(isCompleted({ id: '1', status: 'In progress' }, DEFAULT_PARAMS)).toBe(false);
    expect(isCompleted({ id: '1', finishAt: 1 }, DEFAULT_PARAMS)).toBe(true);
  });
});

describe('parsing', () => {
  it('parses common date formats', () => {
    expect(parseDate('2025-03-04')).toBe(new Date(2025, 2, 4).getTime());
    expect(parseDate('04/03/2025')).toBe(new Date(2025, 2, 4).getTime());
    expect(parseDate('13/12/2025 14:30')).toBe(new Date(2025, 11, 13, 14, 30).getTime());
    expect(parseDate(45000)).toBe(new Date(2023, 2, 15).getTime());
    expect(parseDate('-')).toBeUndefined();
    expect(parseDate('03/11/2026', 'mdy')).toBe(new Date(2026, 2, 11).getTime());
  });
  it('detects day-first vs month-first columns', () => {
    expect(detectDateOrder(['01/02/2025', '25/02/2025'])).toBe('dmy');
    expect(detectDateOrder(['01/02/2025', '02/25/2025'])).toBe('mdy');
    expect(detectDateOrder(['01/02/2025'])).toBe('dmy');
  });
  it('parses times and booleans', () => {
    expect(parseTime('07:30')).toBe(7.5 * H);
    expect(parseTime('2:15 pm')).toBe(14.25 * H);
    expect(parseTime(0.5)).toBe(12 * H);
    expect(parseBool('Y')).toBe(true);
    expect(parseBool('no')).toBe(false);
  });
  it('auto-maps headers and converts rows, skipping invalid ones', () => {
    const def = datasetDef('logs');
    const headers = ['Employee ID', 'Employee Name', 'Date', 'Work Order', 'Hours Worked'];
    const mapping = autoMap(def, headers);
    expect(mapping).toMatchObject({ personId: 'Employee ID', personName: 'Employee Name', date: 'Date', taskId: 'Work Order', hours: 'Hours Worked' });
    const { records, skipped } = convertRows(def as typeof def & { key: 'logs' }, [
      { 'Employee ID': 7, 'Employee Name': 'Zed', Date: '2025-01-02', 'Work Order': 'W1', 'Hours Worked': '1.5' },
      { 'Employee ID': null, Date: '2025-01-02', 'Hours Worked': 1 },
    ], mapping);
    expect(skipped).toBe(1);
    expect(records[0]).toMatchObject({ personId: '7', hours: 1.5, taskId: 'W1' });
  });
});

describe('periods', () => {
  it('uses weeks for short ranges and months for long ones', () => {
    expect(periods(day(1), day(20)).length).toBeGreaterThanOrEqual(3);
    expect(periods(new Date(2025, 0, 1).getTime(), new Date(2025, 5, 30).getTime())).toHaveLength(6);
  });
});

describe('demo data', () => {
  it('produces a full, scoreable dataset', () => {
    const d = generateDemo(1, 2);
    expect(d.people.length).toBeGreaterThan(20);
    const r = computeScores(d, DEFAULT_WEIGHTS, DEFAULT_PARAMS, NO_FILTER);
    expect(Object.values(r.available).every(Boolean)).toBe(true);
    expect(r.people.every((p) => p.overall !== null && p.overall >= 0 && p.overall <= 100)).toBe(true);
  });
});
