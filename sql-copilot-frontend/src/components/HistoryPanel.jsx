/**
 * HistoryPanel.jsx
 * ----------------
 * Shows the last 10 queries the user ran in this session.
 * Clicking a history item re-runs that query.
 *
 * Props:
 *   open     : bool
 *   history  : [{ question, sql, timestamp }]
 *   onSelect : function(question) — re-runs the query
 *   onClose  : function
 */

import React from 'react';

export default function HistoryPanel({ open, history, onSelect, onClose }) {
  if (!open) return null;

  return (
    <aside style={s.panel}>
      <div style={s.head}>
        <span style={s.title}>Query history</span>
        <button style={s.closeBtn} onClick={onClose}>✕</button>
      </div>

      {history.length === 0 ? (
        <div style={s.empty}>No queries yet. Run your first query above.</div>
      ) : (
        <div style={s.list}>
          {history.map((item, i) => (
            <div key={i} style={s.item} onClick={() => { onSelect(item.question); onClose(); }}>
              <div style={s.itemTop}>
                <span style={s.itemQ}>{item.question}</span>
                <span style={s.itemTime}>{item.timestamp}</span>
              </div>
              <div style={s.itemSQL}>{item.sql.slice(0, 80)}{item.sql.length > 80 ? '…' : ''}</div>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}

const s = {
  panel: {
    width: 'var(--sidebar-w)',
    flexShrink: 0,
    background: 'var(--bg-surface)',
    borderLeft: '1px solid var(--border-dim)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    animation: 'fadeIn .18s ease',
  },
  head: {
    display: 'flex', alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 14px',
    borderBottom: '1px solid var(--border-dim)',
    flexShrink: 0,
  },
  title: { fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', letterSpacing: '.5px' },
  closeBtn: {
    background: 'none', border: 'none',
    cursor: 'pointer', color: 'var(--text-tertiary)', fontSize: 13, padding: 2,
  },
  empty: {
    fontSize: 12, color: 'var(--text-tertiary)',
    padding: '20px 14px', textAlign: 'center', lineHeight: 1.6,
  },
  list: {
    flex: 1, overflowY: 'auto',
    padding: '8px 10px',
    display: 'flex', flexDirection: 'column', gap: 6,
  },
  item: {
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-dim)',
    borderRadius: 'var(--r-md)',
    padding: '9px 11px',
    cursor: 'pointer',
    transition: 'border-color .15s',
  },
  itemTop: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'flex-start', gap: 8, marginBottom: 5,
  },
  itemQ: {
    fontSize: 12, color: 'var(--text-primary)',
    lineHeight: 1.4, flex: 1,
  },
  itemTime: {
    fontSize: 10, color: 'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)', flexShrink: 0,
  },
  itemSQL: {
    fontSize: 10, color: 'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)', lineHeight: 1.4,
  },
};
