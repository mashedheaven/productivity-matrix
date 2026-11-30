# Productivity Matrix

A configurable, multi-metric **workforce productivity scorecard**. Import your own work logs, tasks and incidents from Excel or CSV. Productivity Matrix scores every person on five weighted metrics and rolls the results up to teams, sites and the whole organisation.

**Your data never leaves your browser.** Files are parsed and scored on your machine and kept in the browser's local database. There is no backend and nothing is uploaded.

## Why

Measuring productivity by booked hours alone rewards the wrong things and is easy to game. Productivity Matrix uses several independent, objective signals taken from the operational data you already have. It needs no self-reporting.

| Metric | Question it answers | How it's measured |
|---|---|---|
| **Utilisation** | How much of their available time was productive? | Hours booked ÷ hours available (shift length) |
| **Throughput** | How many tasks did they finish? | Completed tasks per worked day vs. a target (auto: 90th percentile of team peers) |
| **Responsiveness** | How quickly do they pick up new work? | Hours from task creation to first time logged, vs. a target |
| **Efficiency** | Do they finish work in a typical time for its kind? | Median hours for that category of work ÷ hours they took |
| **Quality** | Does their work stay fixed? | Share of completed tasks whose asset had no incident within N days (last-touch attribution) |

Each metric becomes a 0–100 score. The **overall score** is a weighted average, and the weights are adjustable (they must total 100%). A metric that your data can't support is left out automatically and the remaining weights are re-balanced.

## Features

- **Overview**: headline KPIs, score trend over time, score distribution, top performers and people who need attention, team comparison, and recent incidents.
- **Scorecard**: the full matrix as a heat-mapped table. Switch between scores and raw measures, sort, search, paginate and export to CSV. Click a person for a detailed breakdown with a radar chart, their trend and recent activity.
- **Teams & sites**: group roll-ups at three levels (person, team/site, organisation), shown as a metric matrix and a ranked comparison. Click through to the members.
- **People**: a directory built from your roster and logs, with search, filters, sorting and CSV export.
- **Data**: import any spreadsheet layout with a column-mapping wizard. Columns are auto-matched by header name, and you get a live preview, validation, and CSV templates. A metric-coverage check shows what your data supports.
- **Settings**: matrix weights (sliders with a live ranking preview), scoring rules (quality window, target response time, shift length, throughput target, the statuses that count as "completed") and appearance (light/dark/auto, accent colour, density, text size).
- Global date range, site and team filters apply across pages.
- Responsive from phone to widescreen, keyboard-accessible, and respects reduced motion.
- A built-in **synthetic demo dataset** so you can explore without real data.

## Getting started

Requires [Node.js](https://nodejs.org/) 20 or later.

```bash
npm install
npm run dev        # http://localhost:5173
```

Then open the app and choose **Explore with demo data**, or go to **Data** and import your files.

```bash
npm test           # unit tests for parsing and the scoring engine
npm run build      # static production build in dist/
npm run preview    # serve the production build
```

The production build is a static site, so you can host `dist/` anywhere (or open it from a local web server). It needs no server-side code.

## Your data

Import one file per dataset. Column names don't need to match: you map them in the wizard. Only **time logs** are required.

| Dataset | Key columns | Enables |
|---|---|---|
| **Time logs** (required) | Person ID, work date, hours; optionally person name, start time, task ID, activity, available hours | Utilisation; plus throughput, responsiveness and efficiency when a task ID is present |
| **Tasks** | Task ID; optionally asset ID, team, site, category, type, status, created / started / finished | Completion status, response time, efficiency baselines, quality |
| **Incidents** | Date; optionally time, asset ID, category, description, severity, disruptive (yes/no), site | Quality |
| **People** | Person ID, name; optionally team, site, role, email | Team & site roll-ups, the directory |

Each dataset card on the Data page has a CSV template you can download.

> **Never commit real data.** `.gitignore` excludes spreadsheets and CSV files. The demo data is generated from a seed in `src/lib/demo.ts`, and every name and number in it is invented.

## Tech stack

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/), built with [Vite](https://vite.dev/)
- [Tailwind CSS v4](https://tailwindcss.com/), with design tokens for light and dark themes
- [Recharts](https://recharts.org/) for charts and [lucide](https://lucide.dev/) for icons
- [SheetJS](https://sheetjs.com/) to parse Excel/CSV in the browser
- [Zustand](https://zustand.docs.pmnd.rs/) for state; IndexedDB (via `idb-keyval`) for imported data, `localStorage` for settings
- [Vitest](https://vitest.dev/) for unit tests

## Project structure

```
src/
├── App.tsx                 # Shell: sidebar, header, global filters, routing
├── index.css               # Design tokens (light/dark), base styles
├── lib/
│   ├── metrics.ts          # Scoring engine (pure functions) + roll-ups + trends
│   ├── metrics.test.ts     # Unit tests
│   ├── schema.ts           # Dataset/field definitions and header auto-mapping
│   ├── parse.ts            # Excel/CSV reading, type coercion, date detection
│   ├── demo.ts             # Seeded synthetic demo data
│   ├── store.ts            # Settings + data stores with persistence
│   ├── hooks.ts            # Memoised scores, trends, facets, routing
│   └── format.ts           # Formatting, score bands, CSV export
├── components/
│   ├── ui.tsx              # Design-system primitives
│   ├── shared.tsx          # Person drawer, empty state, metric helpers
│   └── ImportWizard.tsx    # File import + column mapping
└── pages/                  # Overview, Scorecard, Teams, People, Data, Settings
```

## Licence

MIT
