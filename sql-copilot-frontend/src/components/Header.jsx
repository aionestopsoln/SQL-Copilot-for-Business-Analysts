/**
 * Header.jsx
 * ----------
 * Top navigation bar.
 * Shows: logo, status badge, schema toggle button, history count.
 *
 * Props:
 *   status      : 'connecting' | 'ready' | 'error'
 *   modelName   : string  e.g. "llama3.2:3b"
 *   dbUrl       : string  database URL (password masked by backend)
 *   schemaOpen  : bool
 *   historyCount: number
 *   onSchemaToggle : function
 *   onHistoryToggle: function
 *   historyOpen : bool
 */

import React from 'react';

const STATUS = {
  connecting: { color: '#f0b030', label: 'Connecting…' },
  ready:      { color: '#00d49a', label: null },
  error:      { color: '#f06060', label: 'Backend offline' },
};

export default function Header({
  status, modelName, dbUrl,
  schemaOpen, onSchemaToggle,
  historyOpen, historyCount, onHistoryToggle,
}) {
  const st    = STATUS[status] || STATUS.connecting;
  const label = status === 'ready' && modelName
    ? `${modelName} · Ready`
    : st.label;

  return (
    <header style={s.header}>
      {/* Logo */}
      <div style={s.logo}>
        <div style={s.logoIcon}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <ellipse cx="12" cy="5" rx="8" ry="3" stroke="#4f8ef7" strokeWidth="1.5"/>
            <path d="M4 5v5c0 1.657 3.582 3 8 3s8-1.343 8-3V5" stroke="#4f8ef7" strokeWidth="1.5" fill="none"/>
            <path d="M4 10v5c0 1.657 3.582 3 8 3s8-1.343 8-3v-5" stroke="#4f8ef7" strokeWidth="1.5" fill="none"/>
            <circle cx="12" cy="5" r="1.5" fill="#00d49a"/>
          </svg>
        </div>
        <div>
          <div style={s.logoName}>SQL Copilot</div>
          <div style={s.logoSub}>Ask questions in plain English</div>
        </div>
      </div>

      {/* Right controls */}
      <div style={s.right}>
        {/* DB URL chip */}
        {dbUrl && status === 'ready' && (
          <div style={s.dbChip} title={dbUrl}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
              <ellipse cx="12" cy="5" rx="8" ry="3" stroke="currentColor" strokeWidth="1.8"/>
              <path d="M4 5v14c0 1.657 3.582 3 8 3s8-1.343 8-3V5" stroke="currentColor" strokeWidth="1.8" fill="none"/>
            </svg>
            <span style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {dbUrl.replace(/^.*\/\//, '').split('/').pop() || 'database'}
            </span>
          </div>
        )}

        {/* History toggle */}
        <button
          style={{ ...s.iconBtn, ...(historyOpen ? s.iconBtnActive : {}) }}
          onClick={onHistoryToggle}
          title="Query history"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6"/>
            <path d="M12 7v5l3 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
          </svg>
          {historyCount > 0 && (
            <span style={s.badge}>{historyCount}</span>
          )}
        </button>

        {/* Schema toggle */}
        <button
          style={{ ...s.iconBtn, ...(schemaOpen ? s.iconBtnActive : {}) }}
          onClick={onSchemaToggle}
          title="Database schema"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="3" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.6"/>
            <rect x="13" y="3" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.6"/>
            <rect x="3" y="13" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.6"/>
            <rect x="13" y="13" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.6"/>
          </svg>
          Schema
        </button>

        {/* Status badge */}
        <div style={s.statusBadge}>
          <span style={{ ...s.dot, background: st.color }} />
          <span style={s.statusText}>{label}</span>
        </div>
      </div>
    </header>
  );
}

const s = {
  header: {
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 20px',
    background: 'var(--bg-surface)',
    borderBottom: '1px solid var(--border-dim)',
    gap: 12,
    zIndex: 10,
  },
  logo: { display: 'flex', alignItems: 'center', gap: 10 },
  logoIcon: {
    width: 34, height: 34,
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-mid)',
    borderRadius: 10,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  logoName: {
    fontFamily: 'var(--font-ui)',
    fontSize: 15, fontWeight: 600,
    letterSpacing: '-0.3px',
    color: 'var(--text-primary)',
    lineHeight: 1.2,
  },
  logoSub: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10, color: 'var(--text-tertiary)',
    marginTop: 2, letterSpacing: '0.3px',
  },
  right: { display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 },
  dbChip: {
    display: 'flex', alignItems: 'center', gap: 5,
    fontSize: 11, fontFamily: 'var(--font-mono)',
    color: 'var(--text-tertiary)',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-dim)',
    borderRadius: 'var(--r-full)',
    padding: '4px 10px',
  },
  iconBtn: {
    display: 'flex', alignItems: 'center', gap: 5,
    fontSize: 12, fontFamily: 'var(--font-ui)',
    color: 'var(--text-secondary)',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-dim)',
    borderRadius: 'var(--r-full)',
    padding: '5px 12px',
    cursor: 'pointer',
    position: 'relative',
    transition: 'border-color .15s, color .15s',
  },
  iconBtnActive: {
    borderColor: 'var(--accent-blue)',
    color: 'var(--accent-blue)',
  },
  badge: {
    position: 'absolute', top: -4, right: -4,
    width: 16, height: 16,
    background: 'var(--accent-blue)',
    color: '#fff', fontSize: 9, fontWeight: 600,
    borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  statusBadge: {
    display: 'flex', alignItems: 'center', gap: 6,
    fontSize: 11, fontFamily: 'var(--font-mono)',
    color: 'var(--text-secondary)',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-dim)',
    borderRadius: 'var(--r-full)',
    padding: '5px 12px',
    whiteSpace: 'nowrap',
  },
  dot: {
    width: 7, height: 7, borderRadius: '50%',
    flexShrink: 0, transition: 'background .3s',
  },
  statusText: { fontSize: 11 },
};
