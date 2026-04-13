/**
 * QueryHistorySidebar.jsx
 * -----------------------
 * Right sidebar showing the session query history.
 * Users can click any past query to re-run or view it.
 * Entries show: question, row count, timestamp, chart type icon.
 *
 * Props:
 *   history        : array of query history entries
 *   activeId       : string — currently selected entry ID
 *   onSelect       : function(entry) — load a past result
 *   onRemove       : function(id) — delete an entry
 *   onClearAll     : function()
 */

import React from 'react';

const CHART_ICONS = {
  bar:   '▊',
  line:  '〜',
  pie:   '◉',
  stat:  '#',
  table: '⊞',
};

function formatTime(date) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function HistoryEntry({ entry, active, onSelect, onRemove }) {
  return (
    <div
      style={{
        ...styles.entry,
        background: active ? 'rgba(59,130,246,0.08)' : 'transparent',
        borderLeft: `2px solid ${active ? 'var(--accent-blue)' : 'transparent'}`,
      }}
      onClick={() => onSelect(entry)}
    >
      <div style={styles.entryTop}>
        <span style={styles.chartIcon} title={`Chart type: ${entry.chart_type}`}>
          {CHART_ICONS[entry.chart_type] || '⊞'}
        </span>
        <p style={styles.entryQuestion}>{entry.question}</p>
        <button
          style={styles.removeBtn}
          onClick={e => { e.stopPropagation(); onRemove(entry.id); }}
          title="Remove from history"
        >✕</button>
      </div>
      <div style={styles.entryMeta}>
        <span style={styles.metaItem}>{entry.row_count} rows</span>
        <span style={styles.metaDot}>·</span>
        <span style={styles.metaItem}>{formatTime(entry.timestamp)}</span>
      </div>
    </div>
  );
}

export default function QueryHistorySidebar({ history, activeId, onSelect, onRemove, onClearAll }) {
  return (
    <aside style={styles.sidebar}>
      {/* Header */}
      <div style={styles.sidebarHeader}>
        <span style={styles.sidebarTitle}>History</span>
        {history.length > 0 && (
          <button style={styles.clearBtn} onClick={onClearAll} title="Clear all history">
            Clear
          </button>
        )}
      </div>

      {/* Entries */}
      <div style={styles.sidebarBody}>
        {history.length === 0 ? (
          <div style={styles.emptyMsg}>
            <span style={{ fontSize: 20, marginBottom: 8, display: 'block' }}>📋</span>
            No queries yet.
            <br />Run a query to see
            <br />your history here.
          </div>
        ) : (
          history.map(entry => (
            <HistoryEntry
              key={entry.id}
              entry={entry}
              active={entry.id === activeId}
              onSelect={onSelect}
              onRemove={onRemove}
            />
          ))
        )}
      </div>

      {/* Footer count */}
      {history.length > 0 && (
        <div style={styles.footer}>
          {history.length} quer{history.length === 1 ? 'y' : 'ies'} this session
        </div>
      )}
    </aside>
  );
}

const styles = {
  sidebar: {
    width:         'var(--sidebar-w)',
    flexShrink:    0,
    display:       'flex',
    flexDirection: 'column',
    background:    'var(--bg-surface)',
    borderLeft:    '1px solid var(--border-faint)',
    overflow:      'hidden',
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
  clearBtn: {
    fontSize:     10,
    fontFamily:   'var(--font-mono)',
    color:        'var(--text-tertiary)',
    background:   'none',
    border:       '1px solid var(--border-faint)',
    borderRadius: 'var(--r-md)',
    padding:      '2px 8px',
    cursor:       'pointer',
    transition:   'color 0.15s, border-color 0.15s',
  },
  sidebarBody: {
    flex:      1,
    overflowY: 'auto',
    padding:   '6px 0',
  },
  entry: {
    padding:    '8px 14px',
    cursor:     'pointer',
    transition: 'background 0.15s, border-left-color 0.15s',
    borderLeft: '2px solid transparent',
  },
  entryTop: {
    display:    'flex',
    gap:        6,
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  chartIcon: {
    fontSize:   11,
    color:      'var(--accent-blue)',
    flexShrink: 0,
    marginTop:  1,
    fontFamily: 'var(--font-mono)',
  },
  entryQuestion: {
    flex:         1,
    fontSize:     12,
    fontFamily:   'var(--font-body)',
    color:        'var(--text-primary)',
    lineHeight:   1.4,
    margin:       0,
    overflow:     'hidden',
    display:      '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
  },
  removeBtn: {
    fontSize:   10,
    color:      'var(--text-tertiary)',
    background: 'none',
    border:     'none',
    cursor:     'pointer',
    padding:    '0 2px',
    flexShrink: 0,
    lineHeight: 1,
    opacity:    0.6,
    transition: 'opacity 0.15s',
  },
  entryMeta: {
    display:    'flex',
    alignItems: 'center',
    gap:        4,
    paddingLeft: 17,
  },
  metaItem: {
    fontSize:   10,
    fontFamily: 'var(--font-mono)',
    color:      'var(--text-tertiary)',
  },
  metaDot: {
    fontSize: 10,
    color:    'var(--text-tertiary)',
  },
  emptyMsg: {
    textAlign:  'center',
    padding:    '40px 16px',
    fontSize:   12,
    color:      'var(--text-tertiary)',
    lineHeight: 1.7,
  },
  footer: {
    padding:    '8px 14px',
    fontSize:   10,
    fontFamily: 'var(--font-mono)',
    color:      'var(--text-tertiary)',
    borderTop:  '1px solid var(--border-faint)',
    flexShrink: 0,
  },
};
