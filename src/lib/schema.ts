import type { DatasetKey } from './types';

export type FieldType = 'string' | 'number' | 'date' | 'datetime' | 'time' | 'boolean';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  hint?: string;
  /** Header names (normalised) that should auto-map to this field. */
  synonyms: string[];
}

export interface DatasetDef {
  key: DatasetKey;
  label: string;
  singular: string;
  description: string;
  usedFor: string;
  fields: FieldDef[];
}

export const DATASETS: DatasetDef[] = [
  {
    key: 'logs',
    label: 'Time logs',
    singular: 'time log',
    description: 'Hours each person booked, one row per entry. The backbone of every score.',
    usedFor: 'Utilisation, throughput, response time, efficiency',
    fields: [
      { key: 'personId', label: 'Person ID', type: 'string', required: true, synonyms: ['personid', 'employeeid', 'empid', 'staffid', 'workerid', 'userid', 'id', 'code', 'employeeno', 'staffno', 'employeecode', 'personnelno'] },
      { key: 'personName', label: 'Person name', type: 'string', synonyms: ['name', 'personname', 'employeename', 'employee', 'staffname', 'worker', 'fullname', 'user'] },
      { key: 'date', label: 'Work date', type: 'date', required: true, synonyms: ['date', 'workdate', 'logdate', 'day', 'entrydate', 'shiftdate'] },
      { key: 'start', label: 'Start time', type: 'time', hint: 'Time of day, combined with the date', synonyms: ['start', 'starttime', 'timein', 'clockin', 'from'] },
      { key: 'taskId', label: 'Task ID', type: 'string', synonyms: ['taskid', 'task', 'order', 'orderno', 'orderid', 'workorder', 'workorderid', 'ticket', 'ticketid', 'jobid', 'job', 'jobno'] },
      { key: 'activity', label: 'Activity', type: 'string', synonyms: ['activity', 'description', 'operation', 'workdescription', 'notes', 'tasktype'] },
      { key: 'hours', label: 'Hours worked', type: 'number', required: true, synonyms: ['hours', 'actualhours', 'hoursworked', 'duration', 'timespent', 'workedhours', 'effort', 'loggedhours'] },
      { key: 'availableHours', label: 'Available hours', type: 'number', hint: 'Shift length for that day; defaults to the setting if empty', synonyms: ['availablehours', 'shifthours', 'scheduledhours', 'capacity', 'attendancehours', 'paidhours'] },
    ],
  },
  {
    key: 'tasks',
    label: 'Tasks',
    singular: 'task',
    description: 'Work orders, tickets or jobs with their lifecycle dates.',
    usedFor: 'Throughput, response time, efficiency baselines, quality',
    fields: [
      { key: 'id', label: 'Task ID', type: 'string', required: true, synonyms: ['taskid', 'id', 'order', 'orderno', 'orderid', 'workorder', 'workorderid', 'ticket', 'ticketid', 'jobid', 'job', 'jobno'] },
      { key: 'title', label: 'Title', type: 'string', synonyms: ['title', 'description', 'summary', 'subject', 'name', 'details'] },
      { key: 'assetId', label: 'Asset ID', type: 'string', hint: 'The equipment / item worked on — links tasks to incidents', synonyms: ['assetid', 'asset', 'equipment', 'equipmentid', 'unit', 'unitid', 'vehicle', 'machine', 'serial', 'serialno', 'location', 'item'] },
      { key: 'team', label: 'Team', type: 'string', synonyms: ['team', 'section', 'department', 'dept', 'group', 'squad', 'unit'] },
      { key: 'site', label: 'Site', type: 'string', synonyms: ['site', 'location', 'plant', 'workshop', 'facility', 'branch', 'region', 'office'] },
      { key: 'category', label: 'Category', type: 'string', hint: 'Similar work is compared within a category', synonyms: ['category', 'activitytype', 'worktype', 'class', 'classification', 'subtype'] },
      { key: 'type', label: 'Type', type: 'string', synonyms: ['type', 'tasktype', 'tickettype', 'priority', 'kind'] },
      { key: 'status', label: 'Status', type: 'string', synonyms: ['status', 'state', 'stage'] },
      { key: 'assignee', label: 'Assignee', type: 'string', synonyms: ['assignee', 'assignedto', 'owner', 'responsible'] },
      { key: 'createdAt', label: 'Created', type: 'datetime', synonyms: ['created', 'createdat', 'createddate', 'opened', 'reported', 'raised', 'requestdate', 'creationdate', 'createdon', 'openedon', 'raisedon', 'reportedon'] },
      { key: 'startAt', label: 'Started', type: 'datetime', synonyms: ['start', 'started', 'startdate', 'startedat', 'begin'] },
      { key: 'finishAt', label: 'Finished', type: 'datetime', synonyms: ['finish', 'finished', 'finishdate', 'completed', 'completeddate', 'completedat', 'closed', 'closeddate', 'resolved', 'end', 'enddate', 'completedon', 'closedon', 'finishedon', 'resolvedon'] },
    ],
  },
  {
    key: 'incidents',
    label: 'Incidents',
    singular: 'incident',
    description: 'Failures, defects or complaints raised after work was done.',
    usedFor: 'Quality (right-first-time rate)',
    fields: [
      { key: 'date', label: 'Incident date', type: 'date', required: true, synonyms: ['date', 'incidentdate', 'reporteddate', 'faultdate', 'occurred', 'eventdate', 'reportedon', 'occurredon', 'raisedon', 'when'] },
      { key: 'time', label: 'Incident time', type: 'time', synonyms: ['time', 'incidenttime', 'reportedtime', 'faulttime'] },
      { key: 'assetId', label: 'Asset ID', type: 'string', synonyms: ['assetid', 'asset', 'equipment', 'equipmentid', 'unit', 'unitid', 'vehicle', 'machine', 'serial', 'serialno', 'item'] },
      { key: 'category', label: 'Category', type: 'string', synonyms: ['category', 'system', 'component', 'faulttype', 'type', 'area'] },
      { key: 'description', label: 'Description', type: 'string', synonyms: ['description', 'symptom', 'details', 'summary', 'fault', 'issue'] },
      { key: 'severity', label: 'Severity', type: 'string', synonyms: ['severity', 'priority', 'impact', 'level'] },
      { key: 'disruptive', label: 'Disruptive?', type: 'boolean', hint: 'Yes / No — did it disrupt operations?', synonyms: ['disruptive', 'inservice', 'downtime', 'outage', 'critical'] },
      { key: 'site', label: 'Site', type: 'string', synonyms: ['site', 'location', 'zone', 'plant', 'region', 'area'] },
    ],
  },
  {
    key: 'people',
    label: 'People',
    singular: 'person',
    description: 'Optional roster. Adds teams, sites and roles to people found in time logs.',
    usedFor: 'Team & site roll-ups, directory',
    fields: [
      { key: 'id', label: 'Person ID', type: 'string', required: true, synonyms: ['id', 'personid', 'employeeid', 'empid', 'staffid', 'workerid', 'code', 'employeeno', 'employeecode'] },
      { key: 'name', label: 'Name', type: 'string', required: true, synonyms: ['name', 'fullname', 'employeename', 'personname', 'staffname'] },
      { key: 'team', label: 'Team', type: 'string', synonyms: ['team', 'section', 'department', 'dept', 'group', 'squad'] },
      { key: 'site', label: 'Site', type: 'string', synonyms: ['site', 'location', 'plant', 'workshop', 'facility', 'branch', 'office'] },
      { key: 'role', label: 'Role', type: 'string', synonyms: ['role', 'position', 'title', 'jobtitle', 'designation', 'grade'] },
      { key: 'email', label: 'Email', type: 'string', synonyms: ['email', 'emailaddress', 'mail'] },
    ],
  },
];

export const datasetDef = (key: DatasetKey) => DATASETS.find((d) => d.key === key)!;

export const normHeader = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Guess a header → field mapping. Each header is used at most once. */
export function autoMap(def: DatasetDef, headers: string[]): Record<string, string | null> {
  const normalised = headers.map(normHeader);
  const used = new Set<number>();
  const mapping: Record<string, string | null> = {};

  const pick = (field: FieldDef, test: (h: string, syn: string) => boolean) => {
    for (const syn of field.synonyms) {
      const idx = normalised.findIndex((h, i) => !used.has(i) && h && test(h, syn));
      if (idx >= 0) return idx;
    }
    return -1;
  };

  // Pass 1: exact matches for all fields; pass 2: fuzzy containment for the rest.
  for (const pass of [0, 1]) {
    for (const field of def.fields) {
      if (mapping[field.key]) continue;
      const idx = pick(field, pass === 0 ? (h, s) => h === s : (h, s) => s.length > 3 && (h.includes(s) || (h.length > 3 && s.includes(h))));
      if (idx >= 0) {
        used.add(idx);
        mapping[field.key] = headers[idx];
      } else mapping[field.key] = null;
    }
  }
  return mapping;
}
