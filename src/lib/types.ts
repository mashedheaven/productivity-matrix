/** A member of the workforce. */
export interface Person {
  id: string;
  name: string;
  team?: string;
  site?: string;
  role?: string;
  email?: string;
}

/** One row of time booked by a person, optionally against a task. */
export interface TimeLog {
  personId: string;
  personName?: string;
  /** Local-midnight epoch ms of the work day. */
  date: number;
  /** Epoch ms when work started, if known. */
  start?: number;
  taskId?: string;
  activity?: string;
  hours: number;
  /** Hours the person was available that day (shift length). */
  availableHours?: number;
}

/** A unit of work (work order, ticket, job). */
export interface Task {
  id: string;
  title?: string;
  assetId?: string;
  team?: string;
  site?: string;
  category?: string;
  type?: string;
  status?: string;
  assignee?: string;
  createdAt?: number;
  startAt?: number;
  finishAt?: number;
}

/** A quality failure, defect or rework event tied to an asset. */
export interface Incident {
  date: number;
  assetId?: string;
  category?: string;
  description?: string;
  severity?: string;
  /** Did it disrupt operations / happen in service? */
  disruptive?: boolean;
  site?: string;
}

export interface Dataset {
  people: Person[];
  logs: TimeLog[];
  tasks: Task[];
  incidents: Incident[];
}

export type DatasetKey = keyof Dataset;

export interface DatasetMeta {
  fileName: string;
  rows: number;
  skipped: number;
  importedAt: number;
  demo?: boolean;
}

export type MetricKey = 'utilization' | 'throughput' | 'responsiveness' | 'efficiency' | 'quality';

export type Weights = Record<MetricKey, number>;

export interface Parameters {
  /** Days after completion an asset must stay incident-free for the work to count as "right first time". */
  qualityWindowDays: number;
  /** Target hours between a task being created and someone starting it. */
  targetResponseHours: number;
  /** Default available hours per worked day when the data has none. */
  shiftHours: number;
  /** Completed tasks per worked day that earns full marks. 0 = auto (90th percentile of peers). */
  throughputTargetPerDay: number;
  /** Minimum samples of a category before it is used as an efficiency baseline. */
  minBaselineSamples: number;
  /** Status values (case-insensitive) that mean a task is complete. */
  completedStatuses: string[];
}

export interface Filters {
  from: number | null;
  to: number | null;
  site: string | null;
  team: string | null;
}
