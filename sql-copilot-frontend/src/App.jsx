/**
 * App.jsx
 * -------
 * Root component — owns all application state and layout.
 *
 * Layout:
 *   ┌──────────────────────────────────────────────┐
 *   │  Header (status badge, schema toggle, history)│
 *   ├──────────────────────────────────────────────┤
 *   │  QueryInput (textarea + hint chips)           │
 *   ├────────────────────────────┬─────────────────┤
 *   │                            │                  │
 *   │  Results area              │  SchemaDrawer    │
 *   │  (SQL + Table + Chart)     │  (collapsible)   │
 *   │                            │                  │
 *   └────────────────────────────┴─────────────────┘
 *
 * State owned here:
 *   - queryInput       : controlled textarea value
 *   - backendStatus    : 'connecting' | 'ready' | 'error'
 *   - modelName        : LLM model name for header badge
 *   - dbUrl            : database URL for header chip
 *   - schemaData       : table → columns mapping
 *   - rowCounts        : table → row count
 *   - suggestions      : LLM-generated example questions
 *   - schemaOpen       : schema drawer visible
 *   - historyOpen      : history panel visible
 *   - activeTab        : 'table' | 'chart' (results view toggle)
 *
 * Query state delegated to useQuery() hook.
 */

import React, { useState, useEffect, useCallback } from 'react';
import Header        from './components/Header';
import QueryInput    from './components/QueryInput';
import SQLDisplay    from './components/SQLDisplay';
import ResultsTable  from './components/ResultsTable';
import ChartPanel    from './components/ChartPanel';
import SchemaDrawer  from './components/SchemaDrawer';
import HistoryPanel  from './components/HistoryPanel';
import EmptyState    from './components/EmptyState';
import useQuery      from './hooks/useQuery';
import { fetchHealth, fetchSchema, fetchSuggestions } from './api';


export default function App() {
  /* ── Input state ──────────────────────────────────────────────────────── */
  const [queryInput,   setQueryInput]   = useState('');

  /* ── Backend meta ─────────────────────────────────────────────────────── */
  const [backendStatus, setBackendStatus] = useState('connecting');
  const [modelName,     setModelName]     = useState('');
  const [dbUrl,         setDbUrl]         = useState('');

  /* ── Schema & suggestions ─────────────────────────────────────────────── */
  const [schemaData,    setSchemaData]    = useState({});
  const [rowCounts,     setRowCounts]     = useState({});
  const [suggestions,   setSuggestions]   = useState([]);

  /* ── UI panels ────────────────────────────────────────────────────────── */
  const [schemaOpen,    setSchemaOpen]    = useState(false);
  const [historyOpen,   setHistoryOpen]   = useState(false);
  const [activeTab,     setActiveTab]     = useState('table');   // 'table' | 'chart'

  /* ── Query state (hook) ───────────────────────────────────────────────── */
  const {
    result, loading, error,
    history, explanation, explaining,
    submitQuery, rerunQuery,
    explain, downloadCSV, clearResult,
  } = useQuery();


  /* ── On mount: health check + schema + suggestions ───────────────────── */
  useEffect(() => {
    (async () => {
      try {
        const health = await fetchHealth();
        setBackendStatus(health.db_connected ? 'ready' : 'error');
        setModelName(health.llm_model || '');
        setDbUrl(health.database_url || '');
      } catch {
        setBackendStatus('error');
      }
    })();

    (async () => {
      try {
        const data = await fetchSchema();
        setSchemaData(data.schema || {});
        setRowCounts(data.row_counts || {});
      } catch { /* silent fail — schema drawer just stays empty */ }
    })();

    (async () => {
      try {
        const data = await fetchSuggestions();
        setSuggestions(data.questions || []);
      } catch { /* silent fail — no hint chips */ }
    })();
  }, []);


  /* ── Submit query ─────────────────────────────────────────────────────── */
  const handleSubmit = useCallback(() => {
    if (!queryInput.trim() || loading) return;
    setActiveTab('table');   // reset to table view on new query
    submitQuery(queryInput);
    // Don't clear input — let user see/edit their question
  }, [queryInput, loading, submitQuery]);


  /* ── Suggestion / example clicked ────────────────────────────────────── */
  const handleSuggestion = useCallback((text) => {
    setQueryInput(text);
    setActiveTab('table');
    submitQuery(text);
  }, [submitQuery]);


  /* ── History item selected ────────────────────────────────────────────── */
  const handleHistorySelect = useCallback((question) => {
    setQueryInput(question);
    rerunQuery(question);
    setActiveTab('table');
  }, [rerunQuery]);


  /* ── Schema table clicked → fill input ───────────────────────────────── */
  const handleTableClick = useCallback((exampleQuestion) => {
    setQueryInput(exampleQuestion);
    setSchemaOpen(false);
  }, []);


  /* ── Render ───────────────────────────────────────────────────────────── */
  const hasResult = result !== null;

  return (
    <div style={layout.app}>

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <Header
        status={backendStatus}
        modelName={modelName}
        dbUrl={dbUrl}
        schemaOpen={schemaOpen}
        onSchemaToggle={() => { setSchemaOpen(o => !o); setHistoryOpen(false); }}
        historyOpen={historyOpen}
        historyCount={history.length}
        onHistoryToggle={() => { setHistoryOpen(o => !o); setSchemaOpen(false); }}
      />

      {/* ── Main body ───────────────────────────────────────────────────── */}
      <div style={layout.body}>

        {/* ── Left: query + results ─────────────────────────────────────── */}
        <div style={layout.main}>

          {/* Query input */}
          <QueryInput
            value={queryInput}
            onChange={setQueryInput}
            onSubmit={handleSubmit}
            loading={loading}
            suggestions={!hasResult ? suggestions : []}
            onSuggestion={handleSuggestion}
          />

          {/* Results area */}
          <div style={layout.results}>

            {/* Error banner */}
            {error && (
              <div style={layout.errBanner} className="fade-in">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
                  <circle cx="12" cy="12" r="9" stroke="#f06060" strokeWidth="1.6"/>
                  <path d="M12 8v4M12 16h.01" stroke="#f06060" strokeWidth="1.6" strokeLinecap="round"/>
                </svg>
                <span>{error}</span>
                <button style={layout.errClose} onClick={clearResult}>✕</button>
              </div>
            )}

            {/* Loading placeholder */}
            {loading && (
              <div style={layout.loadingWrap} className="fade-in">
                <div style={layout.loadingCard}>
                  <div style={layout.loadingSpinner} />
                  <div>
                    <div style={layout.loadingTitle}>Generating SQL…</div>
                    <div style={layout.loadingSub}>Ollama is writing your query</div>
                  </div>
                </div>
              </div>
            )}

            {/* Empty state (before first query) */}
            {!loading && !hasResult && !error && (
              <EmptyState onExample={handleSuggestion} />
            )}

            {/* Results */}
            {!loading && hasResult && (
              <div style={layout.resultsInner}>

                {/* SQL display */}
                <SQLDisplay
                  sql={result.sql}
                  onExplain={explain}
                  explanation={explanation}
                  explaining={explaining}
                />

                {/* Tab switcher: Table / Chart */}
                <div style={layout.tabBar}>
                  {['table', 'chart'].map(tab => (
                    <button
                      key={tab}
                      style={{ ...layout.tabBtn, ...(activeTab === tab ? layout.tabBtnActive : {}) }}
                      onClick={() => setActiveTab(tab)}
                    >
                      {tab === 'table' ? (
                        <>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                            <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.6"/>
                            <path d="M3 9h18M9 3v18" stroke="currentColor" strokeWidth="1.6"/>
                          </svg>
                          Table
                        </>
                      ) : (
                        <>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                            <rect x="2"  y="12" width="5" height="9" rx="1" fill="currentColor" opacity=".7"/>
                            <rect x="10" y="7"  width="5" height="14" rx="1" fill="currentColor" opacity=".7"/>
                            <rect x="18" y="3"  width="5" height="18" rx="1" fill="currentColor" opacity=".7"/>
                          </svg>
                          Chart
                        </>
                      )}
                    </button>
                  ))}

                  {/* Row count (right side) */}
                  <span style={layout.tabRowCount}>
                    {result.row_count.toLocaleString()} row{result.row_count !== 1 ? 's' : ''}
                    {result.truncated && ' (capped)'}
                  </span>
                </div>

                {/* Table view */}
                {activeTab === 'table' && (
                  <ResultsTable
                    columns={result.columns}
                    rows={result.rows}
                    rowCount={result.row_count}
                    truncated={result.truncated}
                    onDownload={() => downloadCSV(result.columns, result.rows)}
                  />
                )}

                {/* Chart view */}
                {activeTab === 'chart' && (
                  <ChartPanel
                    columns={result.columns}
                    rows={result.rows}
                    chartType={result.chart_type}
                  />
                )}

              </div>
            )}
          </div>
        </div>

        {/* ── Right: Schema drawer ─────────────────────────────────────── */}
        <SchemaDrawer
          open={schemaOpen}
          schema={schemaData}
          rowCounts={rowCounts}
          onClose={() => setSchemaOpen(false)}
          onTableClick={handleTableClick}
        />

        {/* ── Right: History panel ─────────────────────────────────────── */}
        <HistoryPanel
          open={historyOpen && !schemaOpen}
          history={history}
          onSelect={handleHistorySelect}
          onClose={() => setHistoryOpen(false)}
        />

      </div>
    </div>
  );
}

/* ── Layout styles ──────────────────────────────────────────────────────── */
const layout = {
  app: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    overflow: 'hidden',
    background: 'var(--bg-base)',
  },
  body: {
    flex: 1,
    display: 'flex',
    overflow: 'hidden',
    minHeight: 0,
  },
  main: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    minWidth: 0,
  },
  results: {
    flex: 1,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
  },
  resultsInner: {
    padding: '16px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    animation: 'fadeUp .2s ease',
  },
  errBanner: {
    display: 'flex', alignItems: 'flex-start', gap: 10,
    margin: '14px 20px 0',
    padding: '10px 14px',
    background: 'var(--err-bg)',
    border: '1px solid var(--err-border)',
    borderRadius: 'var(--r-md)',
    fontSize: 13,
    color: 'var(--err-text)',
    lineHeight: 1.5,
  },
  errClose: {
    background: 'none', border: 'none', cursor: 'pointer',
    color: 'var(--err-text)', fontSize: 13,
    marginLeft: 'auto', flexShrink: 0, padding: '0 2px',
  },
  loadingWrap: {
    padding: '24px 20px',
  },
  loadingCard: {
    display: 'flex', alignItems: 'center', gap: 14,
    background: 'var(--bg-card)',
    border: '1px solid var(--border-dim)',
    borderRadius: 'var(--r-lg)',
    padding: '18px 20px',
  },
  loadingSpinner: {
    width: 28, height: 28,
    border: '2px solid var(--border-mid)',
    borderTopColor: 'var(--accent-blue)',
    borderRadius: '50%',
    animation: 'spin .8s linear infinite',
    flexShrink: 0,
  },
  loadingTitle: {
    fontSize: 14, fontWeight: 500,
    color: 'var(--text-primary)', marginBottom: 3,
  },
  loadingSub: {
    fontSize: 12, color: 'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)',
  },
  tabBar: {
    display: 'flex', alignItems: 'center', gap: 4,
  },
  tabBtn: {
    display: 'flex', alignItems: 'center', gap: 5,
    fontSize: 12, fontFamily: 'var(--font-ui)',
    color: 'var(--text-secondary)',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-dim)',
    borderRadius: 'var(--r-full)',
    padding: '5px 13px',
    cursor: 'pointer',
    transition: 'border-color .15s, color .15s',
  },
  tabBtnActive: {
    background: 'var(--accent-blue)',
    borderColor: 'var(--accent-blue)',
    color: '#fff',
  },
  tabRowCount: {
    fontSize: 11, fontFamily: 'var(--font-mono)',
    color: 'var(--text-tertiary)',
    marginLeft: 'auto',
  },
};
