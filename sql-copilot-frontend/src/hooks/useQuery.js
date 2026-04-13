/**
 * useQuery.js
 * -----------
 * Custom React hook that owns all query state:
 *   - loading / error / result
 *   - query history (last 10 queries, stored in component memory)
 *   - explanation modal state
 *
 * Keeps App.jsx clean — all async logic lives here.
 *
 * Usage:
 *   const { result, loading, error, submitQuery, history } = useQuery();
 */

import { useState, useCallback, useRef } from 'react';
import { runQuery, explainSQL, exportCSV, downloadBlob } from '../api';

const MAX_HISTORY = 10;

export default function useQuery() {
  const [result,      setResult]      = useState(null);   // latest QueryResponse
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState('');
  const [history,     setHistory]     = useState([]);     // past queries
  const [explanation, setExplanation] = useState('');     // SQL explanation text
  const [explaining,  setExplaining]  = useState(false);  // loading state for explain

  const sessionRef = useRef(null);   // persists session ID across renders


  /* ── Submit a natural language query ────────────────────────────────────── */
  const submitQuery = useCallback(async (question) => {
    if (!question.trim()) return;

    setLoading(true);
    setError('');
    setResult(null);
    setExplanation('');

    try {
      const data = await runQuery(question, sessionRef.current);
      sessionRef.current = data.session_id;
      setResult(data);

      // Add to history (newest first, capped at MAX_HISTORY)
      setHistory(prev => [
        { question, sql: data.sql, timestamp: new Date().toLocaleTimeString() },
        ...prev.slice(0, MAX_HISTORY - 1),
      ]);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);


  /* ── Re-run a query from history ─────────────────────────────────────────── */
  const rerunQuery = useCallback((question) => {
    submitQuery(question);
  }, [submitQuery]);


  /* ── Explain the current SQL ─────────────────────────────────────────────── */
  const explain = useCallback(async (sql) => {
    if (!sql) return;
    setExplaining(true);
    setExplanation('');
    try {
      const data = await explainSQL(sql);
      setExplanation(data.explanation);
    } catch (err) {
      setExplanation(`Could not generate explanation: ${err.message}`);
    } finally {
      setExplaining(false);
    }
  }, []);


  /* ── Download results as CSV ─────────────────────────────────────────────── */
  const downloadCSV = useCallback(async (columns, rows) => {
    try {
      const blob = await exportCSV(columns, rows);
      downloadBlob(blob, 'query_results.csv');
    } catch (err) {
      alert(`CSV export failed: ${err.message}`);
    }
  }, []);


  /* ── Clear current result ────────────────────────────────────────────────── */
  const clearResult = useCallback(() => {
    setResult(null);
    setError('');
    setExplanation('');
  }, []);


  return {
    result,
    loading,
    error,
    history,
    explanation,
    explaining,
    submitQuery,
    rerunQuery,
    explain,
    downloadCSV,
    clearResult,
  };
}
