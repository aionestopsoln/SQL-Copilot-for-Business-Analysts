/**
 * SchemaDrawer.jsx
 * ----------------
 * Collapsible right-side panel showing the full database schema.
 * Each table shows column names, types, and row count.
 * Clicking a table name inserts it into the query input.
 *
 * Props:
 *   open       : bool
 *   schema     : { tableName: [{ name, type, nullable }] }
 *   rowCounts  : { tableName: number }
 *   onClose    : function
 *   onTableClick: function(tableName) — fills query input with example
 */

import React, { useState } from 'react';

const TYPE_COLOR = {
  INTEGER: '#4f8ef7',
  REAL:    '#00d49a',
  TEXT:    '#f0b030',
  BLOB:    '#9070f0',
  NUMERIC: '#4f8ef7',
  BOOLEAN: '#f06060',
};

function typeColor(type) {
  const upper = (type || '').toUpperCase();
  for (const [key, color] of Object.entries(TYPE_COLOR)) {
    if (upper.includes(key)) return color;
  }
  return 'var(--text-tertiary)';
}

export default function SchemaDrawer({ open, schema, rowCounts, onClose, onTableClick }) {
  const [expanded, setExpanded] = useState({});

  if (!open) return null;

  const tables = Object.keys(schema || {});

  const toggleTable = (t) =>
    setExpanded(prev => ({ ...prev, [t]: !prev[t] }));

  return (
    <aside style={s.drawer}>
      {/* Header */}
      <div style={s.drawerHead}>
        <span style={s.drawerTitle}>Database schema</span>
        <button style={s.closeBtn} onClick={onClose} title="Close schema">✕</button>
      </div>

      {/* Table count */}
      <div style={s.meta}>
        {tables.length} table{tables.length !== 1 ? 's' : ''} found
      </div>

      {/* Table list */}
      <div style={s.tableList}>
        {tables.length === 0 && (
          <div style={s.empty}>No tables found. Run python create_sample_db.py</div>
        )}

        {tables.map(tableName => {
          const cols    = schema[tableName] || [];
          const count   = rowCounts?.[tableName];
          const isOpen  = expanded[tableName] ?? true;   // open by default

          return (
            <div key={tableName} style={s.tableCard}>
              {/* Table header row */}
              <div style={s.tableHeader} onClick={() => toggleTable(tableName)}>
                <div style={s.tableLeft}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
                    <ellipse cx="12" cy="6" rx="8" ry="3" stroke="var(--accent-blue)" strokeWidth="1.5"/>
                    <path d="M4 6v12c0 1.657 3.582 3 8 3s8-1.343 8-3V6" stroke="var(--accent-blue)" strokeWidth="1.5" fill="none"/>
                  </svg>
                  <span style={s.tableName}>{tableName}</span>
                </div>
                <div style={s.tableRight}>
                  {count !== undefined && (
                    <span style={s.rowCount}>{count.toLocaleString()} rows</span>
                  )}
                  <span style={{ color: 'var(--text-tertiary)', fontSize: 10 }}>
                    {isOpen ? '▲' : '▼'}
                  </span>
                </div>
              </div>

              {/* Example query button */}
              {isOpen && (
                <button
                  style={s.exampleBtn}
                  onClick={() => onTableClick && onTableClick(
                    `Show me all records from ${tableName} limit 10`
                  )}
                >
                  Ask about {tableName} →
                </button>
              )}

              {/* Columns list */}
              {isOpen && (
                <div style={s.colList}>
                  {cols.map(col => (
                    <div key={col.name} style={s.colRow}>
                      <span style={s.colName}>{col.name}</span>
                      <span style={{ ...s.colType, color: typeColor(col.type) }}>
                        {col.type}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}

const s = {
  drawer: {
    width: 'var(--sidebar-w)',
    flexShrink: 0,
    background: 'var(--bg-surface)',
    borderLeft: '1px solid var(--border-dim)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    animation: 'fadeIn .18s ease',
  },
  drawerHead: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 14px',
    borderBottom: '1px solid var(--border-dim)',
    flexShrink: 0,
  },
  drawerTitle: {
    fontSize: 12, fontWeight: 500,
    color: 'var(--text-secondary)',
    letterSpacing: '.5px',
  },
  closeBtn: {
    background: 'none', border: 'none',
    cursor: 'pointer', color: 'var(--text-tertiary)',
    fontSize: 13, padding: 2,
    lineHeight: 1,
  },
  meta: {
    fontSize: 10, fontFamily: 'var(--font-mono)',
    color: 'var(--text-tertiary)',
    padding: '6px 14px 8px',
    borderBottom: '1px solid var(--border-dim)',
    flexShrink: 0,
  },
  tableList: {
    flex: 1, overflowY: 'auto',
    padding: '8px 10px',
    display: 'flex', flexDirection: 'column', gap: 6,
  },
  empty: {
    fontSize: 12, color: 'var(--text-tertiary)',
    padding: '16px 4px', textAlign: 'center', lineHeight: 1.5,
  },
  tableCard: {
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-dim)',
    borderRadius: 'var(--r-md)',
    overflow: 'hidden',
  },
  tableHeader: {
    display: 'flex', alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 10px',
    cursor: 'pointer',
    userSelect: 'none',
  },
  tableLeft: { display: 'flex', alignItems: 'center', gap: 6 },
  tableName: {
    fontSize: 12, fontWeight: 500,
    fontFamily: 'var(--font-mono)',
    color: 'var(--text-primary)',
  },
  tableRight: { display: 'flex', alignItems: 'center', gap: 6 },
  rowCount: {
    fontSize: 10, fontFamily: 'var(--font-mono)',
    color: 'var(--text-tertiary)',
  },
  exampleBtn: {
    display: 'block',
    width: 'calc(100% - 20px)',
    margin: '0 10px 6px',
    fontSize: 10, fontFamily: 'var(--font-mono)',
    color: 'var(--accent-blue)',
    background: 'rgba(79,142,247,0.07)',
    border: '1px solid rgba(79,142,247,0.2)',
    borderRadius: 'var(--r-sm)',
    padding: '4px 8px',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'background .15s',
  },
  colList: {
    borderTop: '1px solid var(--border-dim)',
    padding: '4px 0',
  },
  colRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '3px 10px',
    fontSize: 11,
  },
  colName: {
    fontFamily: 'var(--font-mono)',
    color: 'var(--text-secondary)',
  },
  colType: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10, fontWeight: 500,
  },
};
