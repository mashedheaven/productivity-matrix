# Productivity Matrix

**Bus Maintenance Technician Productivity Management System**

A web application for analyzing technical employee data and deriving productivity insights based on configurable matrix weights.

## Features

- **Dashboard** — Overview with charts, stats, and recent incident reports
- **Employee Directory** — Searchable, sortable, filterable employee table with CSV import/export
- **Efficiency Report** — Maintenance orders, work logs, and productivity visualizations at technician/section/workshop levels
- **Settings** — Configurable productivity matrix weights (must sum to 100%), Excel data upload, UI customization, and account management

## Tech Stack

- **Backend:** Node.js + Express.js
- **Frontend:** Vanilla HTML/CSS/JS (single-page application)
- **Charts:** Chart.js
- **File Upload:** Multer

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or later

### Installation

```bash
npm install
```

### Run

```bash
npm start
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

### Development (auto-reload)

```bash
npm run dev
```

## Project Structure

```
productivity-matrix/
├── server.js              # Express backend
├── package.json
├── public/                # Static frontend files
│   ├── index.html         # SPA shell
│   ├── css/styles.css     # Unified stylesheet
│   ├── js/
│   │   ├── app.js         # SPA routing & navigation
│   │   ├── dashboard.js   # Dashboard charts & data
│   │   ├── employees.js   # Employee table & CSV handling
│   │   ├── efficiency.js  # Efficiency reports & charts
│   │   └── settings.js    # Matrix control, uploads, UI settings
│   └── data/
│       └── sample_technicians.csv
└── uploads/               # Uploaded files (gitignored)
```

## Productivity Matrix

The productivity score is calculated using 5 configurable metrics:

| Metric | Description |
|--------|-------------|
| Avg Jobs Completed | Average job cards completed within date range |
| Productivity Score | Workshop productivity report score |
| Avg Response Time | Time taken to self-assign tasks |
| Accomplishment Rate | Task completion rate (AI-assessed difficulty) |
| Service Quality | Quality based on zero-fault days |

Weights are adjustable via the Settings page and must total 100%.

## Data Upload

Upload Excel files via Settings → Data Upload:
- Component Replacement Records (.xlsx)
- Faults Report (.xlsx)
- Jobcards Information (.xlsx)
- Workshop Productivity Report (.xlsx)
