# SQL Copilot — React Frontend

## File Structure

```
sql-copilot-frontend/
├── package.json                 ← dependencies + proxy to :8001
├── public/
│   └── index.html               ← HTML shell (loads fonts, mounts #root)
└── src/
    ├── index.js                 ← React entry point
    ├── index.css                ← Global CSS variables, keyframes
    ├── App.jsx                  ← Root component — layout + all state
    ├── api.js                   ← All fetch() calls to the backend
    ├── hooks/
    │   └── useQuery.js          ← Query state: loading, result, history, explain, CSV
    └── components/
        ├── Header.jsx           ← Top bar: logo, status badge, schema/history toggles
        ├── QueryInput.jsx       ← Textarea + hint chips + submit button
        ├── SQLDisplay.jsx       ← SQL code block + copy + explain + safe badge
        ├── ResultsTable.jsx     ← Paginated sortable table + CSV download
        ├── ChartPanel.jsx       ← Plotly auto-chart: bar / line / pie + switcher
        ├── SchemaDrawer.jsx     ← Right sidebar: DB tables, columns, row counts
        ├── HistoryPanel.jsx     ← Right sidebar: last 10 queries, click to re-run
        └── EmptyState.jsx       ← Shown before first query: capabilities + examples
```

---

## Component Responsibilities

| Component        | What it does                                                  |
| ---------------- | ------------------------------------------------------------- |
| App.jsx          | Layout, all state, coordinates between components             |
| api.js           | Every fetch() call — change BASE_URL here for ngrok demos     |
| useQuery.js      | Query lifecycle: submit, loading, result, error, history      |
| Header.jsx       | Status badge (green/red dot), schema toggle, history toggle   |
| QueryInput.jsx   | Controlled textarea, Ctrl+Enter shortcut, hint chips          |
| SQLDisplay.jsx   | Syntax-highlighted SQL, copy, explain (calls Ollama)          |
| ResultsTable.jsx | Sortable paginated table, numeric right-align, CSV export     |
| ChartPanel.jsx   | Plotly bar/line/pie with type switcher, auto-stat for 1 value |
| SchemaDrawer.jsx | Shows tables + columns + row counts, click to pre-fill query  |
| HistoryPanel.jsx | Last 10 queries, click to re-run                              |
| EmptyState.jsx   | Welcome screen with capability cards + example questions      |

---

## Setup & Run

### Prerequisites

- Backend running on port 8001 (sql-copilot-backend)
- Ollama running: ollama serve
- Node.js 16+ installed

### Step 1 — Install dependencies (first time only)

```
cd sql-copilot-frontend
npm install
```

Installs: React 18, Plotly.js, react-plotly.js

### Step 2 — Start the dev server

```
npm start
```

Opens http://localhost:3001 automatically.

The "proxy" in package.json forwards all /query, /health, /schema
calls to http://localhost:8000 — no CORS issues.

---

## For Client Demos (ngrok)

1. Start ngrok: ngrok http 8001
2. Copy the URL (e.g. https://abc123.ngrok-free.app)
3. Open src/api.js and change:
   export const BASE_URL = 'https://abc123.ngrok-free.app';
4. Build: npm run build
5. Serve the build/ folder or open build/index.html

---

## Troubleshooting

| Problem                   | Fix                                                   |
| ------------------------- | ----------------------------------------------------- |
| "Backend offline" red dot | Start: uvicorn main:app --reload --port 8001          |
| npm: command not found    | Install Node.js from nodejs.org                       |
| Port 3000 already in use  | React asks to use 3001 — press Y                      |
| Charts not rendering      | npm install (plotly may need re-installing)           |
| Proxy not working         | Ensure backend is on port 8001, matching package.json |
