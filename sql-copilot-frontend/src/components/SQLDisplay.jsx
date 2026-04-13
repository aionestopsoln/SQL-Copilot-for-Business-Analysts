/**
 * SQLDisplay.jsx
 * --------------
 * Renders the LLM-generated SQL query in a code block.
 * Shows a "Read-only · Safe" badge, copy button, and explain button.
 *
 * Props:
 *   sql         : string   — the generated SQL
 *   onExplain   : function — called when "Explain" is clicked
 *   explanation : string   — plain-English explanation text (shown below)
 *   explaining  : bool     — loading state for explain
 */

import React, { useState } from 'react';

/* Minimal SQL keyword highlighter */
function highlightSQL(sql) {
  if (!sql) return '';
  const keywords = [
    'SELECT','FROM','WHERE','JOIN','LEFT','RIGHT','INNER','OUTER','FULL',
    'ON','GROUP BY','ORDER BY','HAVING','LIMIT','OFFSET','AS','AND','OR',
    'NOT','IN','IS','NULL','COUNT','SUM','AVG','MIN','MAX','DISTINCT',
    'WITH','UNION','ALL','EXISTS','CASE','WHEN','THEN','ELSE','END',
    'ASC','DESC','BETWEEN','LIKE','ILIKE',
  ];
  const pattern = new RegExp(`\\b(${keywords.join('|')})\\b`, 'gi');
  // We return a flat string with span markers — dangerouslySetInnerHTML used below
  return sql
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(pattern, '<span style="color:#4f8ef7;font-weight:500">$1</span>')
    .replace(/('[^']*')/g, '<span style="color:#f0b030">$1</span>')
    .replace(/(\b\d+\b)/g, '<span style="color:#00d49a">$1</span>');
}

export default function SQLDisplay({ sql, onExplain, explanation, explaining }) {
  const [copied, setCopied] = useState(false);

  if (!sql) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(sql).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <div style={s.wrap} className="fade-up">
      {/* Header row */}
      <div style={s.header}>
        <div style={s.left}>
          {/* Safe badge */}
          <div style={s.safeBadge}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L4 6v6c0 5.25 3.5 10.15 8 11.5C16.5 22.15 20 17.25 20 12V6L12 2z"
                    fill="rgba(0,212,154,0.15)" stroke="#00d49a" strokeWidth="1.5"/>
              <path d="M9 12l2 2 4-4" stroke="#00d49a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Read-only · Safe
          </div>
          <span style={s.label}>Generated SQL</span>
        </div>

        <div style={s.btnRow}>
          {/* Explain button */}
          <button style={s.actionBtn} onClick={() => onExplain(sql)} disabled={explaining}>
            {explaining ? (
              <span style={s.spinner} />
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6"/>
                <path d="M12 8v4M12 16h.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
              </svg>
            )}
            {explaining ? 'Explaining…' : 'Explain SQL'}
          </button>

          {/* Copy button */}
          <button style={s.actionBtn} onClick={handleCopy}>
            {copied ? (
              <>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                  <path d="M5 12l5 5L20 7" stroke="#00d49a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span style={{ color: '#00d49a' }}>Copied!</span>
              </>
            ) : (
              <>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                  <rect x="9" y="9" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.6"/>
                  <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" stroke="currentColor" strokeWidth="1.6"/>
                </svg>
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      {/* SQL code block */}
      <div style={s.codeBlock}>
        <pre
          style={s.code}
          dangerouslySetInnerHTML={{ __html: highlightSQL(sql) }}
        />
      </div>

      {/* Plain-English explanation */}
      {explanation && (
        <div style={s.explanation} className="fade-in">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, marginTop: 1 }}>
            <circle cx="12" cy="12" r="9" stroke="var(--accent-violet)" strokeWidth="1.6"/>
            <path d="M12 8v4M12 16h.01" stroke="var(--accent-violet)" strokeWidth="1.6" strokeLinecap="round"/>
          </svg>
          <span>{explanation}</span>
        </div>
      )}
    </div>
  );
}

const s = {
  wrap: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border-dim)',
    borderRadius: 'var(--r-lg)',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 14px',
    borderBottom: '1px solid var(--border-dim)',
  },
  left: { display: 'flex', alignItems: 'center', gap: 10 },
  safeBadge: {
    display: 'flex', alignItems: 'center', gap: 5,
    fontSize: 10, fontWeight: 500, fontFamily: 'var(--font-mono)',
    color: '#00d49a',
    background: 'rgba(0,212,154,0.08)',
    border: '1px solid rgba(0,212,154,0.2)',
    borderRadius: 'var(--r-full)',
    padding: '3px 9px',
  },
  label: {
    fontSize: 11, color: 'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)',
  },
  btnRow: { display: 'flex', gap: 6 },
  actionBtn: {
    display: 'flex', alignItems: 'center', gap: 5,
    fontSize: 11, fontFamily: 'var(--font-ui)',
    color: 'var(--text-secondary)',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-dim)',
    borderRadius: 'var(--r-full)',
    padding: '4px 10px',
    cursor: 'pointer',
    transition: 'border-color .15s',
  },
  spinner: {
    display: 'inline-block',
    width: 10, height: 10,
    border: '1.5px solid var(--border-mid)',
    borderTopColor: 'var(--accent-blue)',
    borderRadius: '50%',
    animation: 'spin .7s linear infinite',
  },
  codeBlock: {
    padding: '14px 16px',
    overflowX: 'auto',
  },
  code: {
    fontFamily: 'var(--font-mono)',
    fontSize: 12,
    lineHeight: 1.75,
    color: '#c0c8e8',
    margin: 0,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  explanation: {
    display: 'flex',
    gap: 8,
    alignItems: 'flex-start',
    padding: '10px 14px',
    borderTop: '1px solid var(--border-dim)',
    fontSize: 12,
    color: 'var(--text-secondary)',
    lineHeight: 1.6,
    background: 'rgba(144,112,240,0.05)',
    fontStyle: 'italic',
  },
};
