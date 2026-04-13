/**
 * api.js
 * ------
 * Every fetch() call to the SQL Copilot backend lives here.
 *
 * The "proxy" in package.json forwards /api/* requests to
 * http://localhost:8000 during development — no CORS issues.
 *
 * For client demos via ngrok, set BASE_URL to your ngrok URL:
 *   export const BASE_URL = 'https://abc123.ngrok-free.app';
 */

export const BASE_URL = '';   // empty = use package.json proxy

/* ── Health check ────────────────────────────────────────────────────────── */
export async function fetchHealth() {
  const res = await fetch(`${BASE_URL}/health`);
  if (!res.ok) throw new Error(`Health check failed: HTTP ${res.status}`);
  return res.json();
  // Returns: { status, db_connected, llm_model, ollama_url, database_url }
}

/* ── Database schema ─────────────────────────────────────────────────────── */
export async function fetchSchema() {
  const res = await fetch(`${BASE_URL}/schema`);
  if (!res.ok) throw new Error(`Schema fetch failed: HTTP ${res.status}`);
  return res.json();
  // Returns: { schema: { table: [{ name, type, nullable }] }, row_counts, tables }
}

/* ── Suggested example questions ─────────────────────────────────────────── */
export async function fetchSuggestions() {
  const res = await fetch(`${BASE_URL}/suggest`);
  if (!res.ok) throw new Error(`Suggest fetch failed: HTTP ${res.status}`);
  return res.json();
  // Returns: { questions: string[] }
}

/* ── Run a natural language query ────────────────────────────────────────── */
export async function runQuery(question, sessionId = null) {
  const res = await fetch(`${BASE_URL}/query`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ question, session_id: sessionId }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }

  return res.json();
  // Returns: { question, sql, columns, rows, row_count, truncated, chart_type, session_id }
}

/* ── Explain a SQL query in plain English ────────────────────────────────── */
export async function explainSQL(sql) {
  const res = await fetch(`${BASE_URL}/query/explain`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ sql }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }

  return res.json();
  // Returns: { explanation: string }
}

/* ── Export results as CSV ───────────────────────────────────────────────── */
export async function exportCSV(columns, rows) {
  const res = await fetch(`${BASE_URL}/export/csv`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ columns, rows }),
  });

  if (!res.ok) throw new Error(`Export failed: HTTP ${res.status}`);

  // Return as a Blob so the browser can trigger a file download
  return res.blob();
}

/* ── Helper: trigger a file download in the browser ─────────────────────── */
export function downloadBlob(blob, filename = 'query_results.csv') {
  const url = URL.createObjectURL(blob);
  const a   = document.createElement('a');
  a.href     = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
