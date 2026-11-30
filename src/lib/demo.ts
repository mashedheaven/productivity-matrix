/**
 * Synthetic demo data for a fictional field-service organisation.
 * Every name, team, asset and number here is invented and generated from a seed.
 */
import type { Dataset, Incident, Person, Task, TimeLog } from './types';

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ['Alex', 'Jordan', 'Sam', 'Taylor', 'Morgan', 'Casey', 'Riley', 'Jamie', 'Avery', 'Quinn', 'Rowan', 'Harper', 'Elliot', 'Skyler', 'Reese', 'Dakota', 'Emerson', 'Finley', 'Hayden', 'Kai', 'Logan', 'Micah', 'Noel', 'Parker', 'Remy', 'Sage', 'Toby', 'Wren', 'Ari', 'Blake', 'Cameron', 'Drew', 'Ellis', 'Frankie', 'Gray', 'Indy'];
const LAST = ['Rivera', 'Chen', 'Okafor', 'Novak', 'Haddad', 'Larsen', 'Moreau', 'Silva', 'Kowalski', 'Nakamura', 'Patel', 'Reyes', 'Schmidt', 'Tanaka', 'Walsh', 'Yilmaz', 'Abara', 'Berg', 'Costa', 'Duval', 'Eriksen', 'Fischer', 'Garcia', 'Holm', 'Ibsen', 'Jensen', 'Khan', 'Lund', 'Mendes', 'Ng', 'Olsen', 'Price', 'Quist', 'Ross', 'Soto', 'Varga'];

const TEAMS: Record<string, { cats: [string, number][]; incident: string[] }> = {
  Electrical: { cats: [['Wiring repair', 2.5], ['Sensor replacement', 1.2], ['Lighting fix', 0.8], ['Battery service', 1.6]], incident: ['Electrical'] },
  Mechanical: { cats: [['Bearing replacement', 3.2], ['Lubrication service', 0.7], ['Belt adjustment', 1.1], ['Pump overhaul', 4.5]], incident: ['Mechanical', 'Hydraulics'] },
  Climate: { cats: [['Filter change', 0.6], ['Refrigerant top-up', 1.4], ['Compressor repair', 3.8], ['Thermostat calibration', 0.9]], incident: ['HVAC'] },
  Controls: { cats: [['Firmware update', 1.0], ['Display repair', 2.1], ['Network fault', 1.7], ['Controller swap', 2.8]], incident: ['Software', 'Display'] },
  Structures: { cats: [['Panel repair', 2.6], ['Door alignment', 1.3], ['Seal replacement', 1.0], ['Welding job', 3.4]], incident: ['Doors', 'Body'] },
};
const SITES = ['North Yard', 'South Yard'];
const ROLES = ['Trainee', 'Specialist', 'Specialist', 'Specialist', 'Senior Specialist', 'Team Lead'];
const SYMPTOMS: Record<string, string[]> = {
  Electrical: ['Intermittent power loss', 'Warning light on', 'Fuse keeps tripping'],
  Mechanical: ['Unusual noise', 'Excess vibration', 'Leak detected'],
  Hydraulics: ['Pressure drop', 'Slow actuation'],
  HVAC: ['Not cooling', 'Weak airflow', 'Odour from vents'],
  Software: ['Unit unresponsive', 'Error code shown', 'Sync failure'],
  Display: ['Screen blank', 'Flickering display'],
  Doors: ['Door will not close', 'Door slow to open'],
  Body: ['Rattling panel', 'Water ingress'],
};

const DAY = 86_400_000;
const HOUR = 3_600_000;

export function generateDemo(seed = 7, months = 6): Dataset {
  const r = rng(seed);
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const normal = () => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = today.getTime() - DAY;
  const startD = new Date(end);
  startD.setMonth(startD.getMonth() - months);
  const start = startD.getTime();

  const people: (Person & { speed: number; care: number; pace: number; drive: number; attend: number })[] = [];
  const teamNames = Object.keys(TEAMS);
  const used = new Set<string>();
  let idn = 1001;
  for (const site of SITES) {
    for (const team of teamNames) {
      const n = 3 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        let name = '';
        do name = `${pick(FIRST)} ${pick(LAST)}`;
        while (used.has(name));
        used.add(name);
        const struggling = r() < 0.15;
        people.push({
          id: `E${idn++}`,
          name,
          team,
          site,
          role: pick(ROLES),
          email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
          speed: Math.exp(normal() * 0.32) * (struggling ? 1.6 : 1), // >1 = slower
          care: struggling ? 0.3 + r() * 0.2 : 0.03 + r() ** 2 * 0.3, // rework probability
          pace: struggling ? 50 + r() * 60 : 2 + r() ** 1.5 * 60, // mean hours to pick up work
          drive: struggling ? 0.4 + r() * 0.15 : 0.5 + r() * 0.48, // share of the shift booked
          attend: 0.9 + r() * 0.08,
        });
      }
    }
  }

  const assets = Array.from({ length: 700 }, (_, i) => ({ id: `AST-${String(2001 + i)}`, site: SITES[i % 2] }));
  const assetsBySite = Object.fromEntries(SITES.map((s) => [s, assets.filter((a) => a.site === s)]));
  const tasks: Task[] = [];
  const logs: TimeLog[] = [];
  const incidents: Incident[] = [];
  let taskN = 50001;

  for (let day = start; day <= end; day += DAY) {
    const dow = new Date(day).getDay();
    if (dow === 0 || dow === 6) continue;
    for (const p of people) {
      if (r() > p.attend) continue;
      const shift = 8 + (r() < 0.15 ? 1 : 0);
      const target = shift * Math.min(1.05, p.drive + normal() * 0.05);
      let booked = 0;
      let clock = day + 8 * HOUR + Math.floor(r() * 20) * 60_000;
      while (booked < target - 0.4) {
        const [cat, base] = pick(TEAMS[p.team!].cats);
        const hours = Math.max(0.2, +(base * p.speed * Math.exp(normal() * 0.25)).toFixed(2));
        const asset = pick(assetsBySite[p.site!]);
        const created = clock - Math.max(0.1, p.pace * Math.exp(normal() * 0.6)) * HOUR;
        const finish = clock + hours * HOUR;
        const recent = end - finish < 4 * DAY;
        const status = recent && r() < 0.35 ? 'In progress' : 'Completed';
        const task: Task = {
          id: String(taskN++),
          title: `${cat} — ${asset.id}`,
          assetId: asset.id,
          team: p.team,
          site: p.site,
          category: cat,
          type: r() < 0.3 ? 'Preventive' : 'Corrective',
          status,
          assignee: p.id,
          createdAt: Math.round(created),
          startAt: clock,
          finishAt: status === 'Completed' ? Math.round(finish) : undefined,
        };
        tasks.push(task);
        logs.push({ personId: p.id, personName: p.name, date: day, start: clock, taskId: task.id, activity: cat, hours, availableHours: shift });
        // Occasionally a teammate helps out.
        if (r() < 0.08) {
          const mate = pick(people.filter((q) => q.team === p.team && q.site === p.site && q.id !== p.id));
          if (mate) logs.push({ personId: mate.id, personName: mate.name, date: day, start: clock + 30 * 60_000, taskId: task.id, activity: cat, hours: +(hours * 0.4).toFixed(2), availableHours: shift });
        }
        if (status === 'Completed' && r() < p.care) {
          const cats = TEAMS[p.team!].incident;
          const c = pick(cats);
          incidents.push({
            date: Math.round(finish + (0.3 + r() * 6) * DAY),
            assetId: asset.id,
            category: c,
            description: pick(SYMPTOMS[c]),
            severity: pick(['Low', 'Low', 'Medium', 'High']),
            disruptive: r() < 0.3,
            site: asset.site,
          });
        }
        booked += hours;
        clock += hours * HOUR + Math.floor(r() * 15) * 60_000;
      }
    }
    // Background incidents not caused by recent work.
    const n = Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const asset = pick(assets);
      const c = pick(Object.keys(SYMPTOMS));
      incidents.push({
        date: day + Math.floor(r() * 16 + 6) * HOUR,
        assetId: asset.id,
        category: c,
        description: pick(SYMPTOMS[c]),
        severity: pick(['Low', 'Medium', 'Medium', 'High']),
        disruptive: r() < 0.35,
        site: asset.site,
      });
    }
  }

  return {
    people: people.map(({ id, name, team, site, role, email }) => ({ id, name, team, site, role, email })),
    logs,
    tasks,
    incidents: incidents.filter((i) => i.date <= end + DAY).sort((a, b) => a.date - b.date),
  };
}
