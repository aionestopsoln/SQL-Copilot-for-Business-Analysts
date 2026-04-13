/**
 * SchemaSidebar.jsx
 * -----------------
 * Left sidebar showing the database schema (tables + columns).
 * Lets users browse the database structure before writing queries.
 * Collapsible per table. Shows column types and row counts.
 *
 * Props:
 *   schema      : { tableName: [{name, type, nullable}] }
 *   rowCounts   : { tableName: number }
 *   loading     : boolean
 *   onTableClick: function(tableName) — inserts table name into query input
 */

import React, { useState } from 'react';

const TYPE_COLORS = {
  INTEGER: '#3b82f6',
  TEXT:    '#10b981',
  REAL:    '#f59e0b',
  BLOB:    '#8b5cf6',
  NUMERIC: '#06b6d4',
  BOOLEAN: '#ec4899',
};

function typeColor(type) {
  const upper = (type || '').toUpperCase();
  for (const [k, v] of Object.entries(TYPE_COLORS)) {
    if (upper.includes(k)) return v;
  }
  return '#7a8fb5';
}

function TypeBadge({ type }) {
  const short = (type || '').replace('VARCHAR', 'TEXT').split('(')[0].toUpperCase();
  return (
    <span style={{
      fontSize:     9,
      fontFamily:   'var(--font-mono)',
      padding:      '1px 5px',
      borderRadius: 3,
      color:        typeColor(type),
      background:   `${typeColor(type)}18`,
      border:       `1px solid ${typeColor(type)}30`,
      flexShrink:   0,
    }}>
      {short}
    </span>
  );
}

function TableBlock({ tableName, columns, rowCount, onTableClick }) {
  const [open, setOpen] = useState(true);

  return (
    <div style={styles.tableBlock}>
      {/* Table header row */}
      <div
        style={styles.tableHeader}
        onClick={() => setOpen(o => !o)}
      >
        <div style={styles.tableLeft}>
          <span style={styles.tableIcon}>▤</span>
          <button
            style={styles.tableName}
            onClick={(e) => { e.stopPropagation(); onTableClick(tableName); }}
            title={`Insert "${tableName}" into query`}
          >
            {tableName}
          </button>
        </div>
        <div style={styles.tableRight}>
          {rowCount !== undefined && (
            <span style={styles.rowCount}>{rowCount.toLocaleString()} rows</span>
          )}
          <span style={{ ...styles.chevron, transform: open ? 'rotate(90deg)' : 'rotate(0deg)' }}>
            ›
          </span>
        </div>
      </div>

      {/* Columns list */}
      {open && (
        <div style={styles.columnList}>
          {columns.map((col, i) => (
            <div key={i} style={styles.columnRow}>
              <button
                style={styles.columnName}
                onClick={() => onTableClick(col.name)}
                title={`Insert column "${col.name}"`}
              >
                {col.name}
              </button>
              <TypeBadge type={col.type} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SchemaSidebar({ schema, rowCounts, loading, onTableClick }) {
  return (
    <aside style={styles.sidebar}>
      {/* Sidebar header */}
      <div style={styles.sidebarHeader}>
        <span style={styles.sidebarTitle}>Schema</span>
        {schema && (
          <span style={styles.tableCount}>
            {Object.keys(schema).length} table{Object.keys(schema).length !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Content */}
      <div style={styles.sidebarBody}>
        {loading ? (
          <div style={styles.loadingWrap}>
            {[1,2,3].map(i => (
              <div key={i} style={{ ...styles.skeleton, width: `${60 + i*15}%` }} />
            ))}
          </div>
        ) : schema && Object.keys(schema).length > 0 ? (
          Object.entries(schema).map(([tableName, columns]) => (
            <TableBlock
              key={tableName}
              tableName={tableName}
              columns={columns}
              rowCount={rowCounts?.[tableName]}
              onTableClick={onTableClick}
            />
          ))
        ) : (
          <div style={styles.emptyMsg}>
            <span style={{ fontSize: 20, marginBottom: 8, display: 'block' }}>🗄</span>
            No schema loaded.
            <br />
            Check backend health.
          </div>
        )}
      </div>

      {/* Tip at bottom */}
      <div style={styles.tip}>
        Click any table or column name to insert it into the query box.
      </div>
    </aside>
  );
}

const styles = {
  sidebar: {
    width:        'var(--sidebar-w)',
    flexShrink:   0,
    display:      'flex',
    flexDirection:'column',
    background:   'var(--bg-surface)',
    borderRight:  '1px solid var(--border-faint)',
    overflow:     'hidden',
  },
  sidebarHeader: {
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'space-between',
    padding:        '12px 14px 10px',
    borderBottom:   '1px solid var(--border-faint)',
    flexShrink:     0,
  },
  sidebarTitle: {
    fontFamily:    'var(--font-display)',
    fontSize:      12,
    fontWeight:    600,
    color:         'var(--text-secondary)',
    letterSpacing: '0.8px',
    textTransform: 'uppercase',
  },
  tableCount: {
    fontSize:   10,
    fontFamily: 'var(--font-mono)',
    color:      'var(--text-tertiary)',
    background: 'var(--bg-elevated)',
    border:     '1px solid var(--border-faint)',
    borderRadius: 'var(--r-full)',
    padding:    '1px 7px',
  },
  sidebarBody: {
    flex:       1,
    overflowY:  'auto',
    padding:    '8px 0',
  },
  tableBlock: {
    marginBottom: 2,
  },
  tableHeader: {
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'space-between',
    padding:        '6px 14px',
    cursor:         'pointer',
    transition:     'background 0.1s',
    userSelect:     'none',
  },
  tableLeft: {
    display:    'flex',
    alignItems: 'center',
    gap:        6,
    overflow:   'hidden',
  },
  tableIcon: {
    fontSize:   13,
    color:      'var(--accent-blue)',
    flexShrink: 0,
  },
  tableName: {
    fontFamily:   'var(--font-mono)',
    fontSize:     12,
    fontWeight:   500,
    color:        'var(--text-primary)',
    background:   'none',
    border:       'none',
    cursor:       'pointer',
    padding:      0,
    textAlign:    'left',
    overflow:     'hidden',
    textOverflow: 'ellipsis',
    whiteSpace:   'nowrap',
    transition:   'color 0.15s',
  },
  tableRight: {
    display:    'flex',
    alignItems: 'center',
    gap:        6,
    flexShrink: 0,
  },
  rowCount: {
    fontSize:   9,
    fontFamily: 'var(--font-mono)',
    color:      'var(--text-tertiary)',
  },
  chevron: {
    fontSize:    13,
    color:       'var(--text-tertiary)',
    transition:  'transform 0.2s',
    lineHeight:  1,
  },
  columnList: {
    padding:    '2px 0 6px 26px',
  },
  columnRow: {
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'space-between',
    padding:        '3px 14px 3px 0',
    gap:            6,
  },
  columnName: {
    fontFamily:   'var(--font-mono)',
    fontSize:     11,
    color:        'var(--text-secondary)',
    background:   'none',
    border:       'none',
    cursor:       'pointer',
    padding:      0,
    textAlign:    'left',
    overflow:     'hidden',
    textOverflow: 'ellipsis',
    whiteSpace:   'nowrap',
    flex:         1,
    transition:   'color 0.15s',
  },
  loadingWrap: {
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  skeleton: {
    height:     10,
    borderRadius: 4,
    background: 'linear-gradient(90deg, var(--bg-elevated) 25%, var(--bg-card) 50%, var(--bg-elevated) 75%)',
    backgroundSize: '400px 100%',
    animation:  'shimmer 1.4s ease infinite',
  },
  emptyMsg: {
    textAlign:  'center',
    padding:    '40px 20px',
    fontSize:   12,
    color:      'var(--text-tertiary)',
    lineHeight: 1.7,
  },
  tip: {
    padding:    '10px 14px',
    fontSize:   10,
    color:      'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)',
    borderTop:  '1px solid var(--border-faint)',
    lineHeight: 1.5,
    flexShrink: 0,
  },
};
