/**
 * useQueryHistory.js
 * ------------------
 * Custom React hook that manages the in-session query history.
 *
 * Each history entry stores:
 *   id         : unique ID for React key
 *   question   : the original plain English question
 *   sql        : the generated SQL
 *   columns    : column names
 *   rows       : result rows
 *   row_count  : number of rows
 *   chart_type : suggested chart type
 *   timestamp  : when the query ran
 *
 * History persists for the browser session (in React state).
 * It is NOT saved to localStorage — intentional for privacy.
 */

import { useState, useCallback } from 'react';

let entryCounter = 0;

export default function useQueryHistory() {
  const [history, setHistory] = useState([]);

  /**
   * Add a successful query result to the history list.
   * Most recent entries appear first (prepend).
   */
  const addEntry = useCallback((result) => {
    const entry = {
      id:         `q-${++entryCounter}`,
      question:   result.question,
      sql:        result.sql,
      columns:    result.columns,
      rows:       result.rows,
      row_count:  result.row_count,
      truncated:  result.truncated,
      chart_type: result.chart_type,
      session_id: result.session_id,
      timestamp:  new Date(),
    };
    setHistory(prev => [entry, ...prev]);
    return entry.id;
  }, []);

  /**
   * Remove a specific entry from history by ID.
   */
  const removeEntry = useCallback((id) => {
    setHistory(prev => prev.filter(e => e.id !== id));
  }, []);

  /**
   * Clear all history entries.
   */
  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  return { history, addEntry, removeEntry, clearHistory };
}
