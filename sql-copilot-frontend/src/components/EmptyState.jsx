/**
 * EmptyState.jsx
 * --------------
 * Shown in the results area before the user runs their first query.
 * Displays capability cards and example questions.
 *
 * Props:
 *   onExample : function(question) — called when an example is clicked
 */

import React from 'react';

const CAPABILITIES = [
  {
    icon: '📊',
    title: 'Instant charts',
    desc: 'Results automatically become bar, line, or pie charts.',
  },
  {
    icon: '🔒',
    title: 'Read-only safe',
    desc: 'AI can only SELECT data — never modify or delete.',
  },
  {
    icon: '💡',
    title: 'Plain English',
    desc: 'No SQL knowledge needed. Ask in plain language.',
  },
  {
    icon: '📥',
    title: 'CSV export',
    desc: 'Download any result set as a spreadsheet instantly.',
  },
];

const EXAMPLES = [
  'Show me the top 10 products by price',
  'How many orders did each customer place?',
  'What is the total revenue by product category?',
  'Which city has the most customers?',
  'Show me all orders from the last 30 days',
  'What is the average order value per customer?',
];

export default function EmptyState({ onExample }) {
  return (
    <div style={s.wrap}>
      {/* Capability cards */}
      <div style={s.caps}>
        {CAPABILITIES.map((cap, i) => (
          <div key={i} style={s.capCard}>
            <div style={s.capIcon}>{cap.icon}</div>
            <div style={s.capTitle}>{cap.title}</div>
            <div style={s.capDesc}>{cap.desc}</div>
          </div>
        ))}
      </div>

      {/* Example queries */}
      <div style={s.exSection}>
        <div style={s.exLabel}>Try these examples</div>
        <div style={s.exGrid}>
          {EXAMPLES.map((ex, i) => (
            <button key={i} style={s.exBtn} onClick={() => onExample(ex)}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, marginTop: 1 }}>
                <path d="M5 12h14M12 5l7 7-7 7" stroke="var(--accent-blue)"
                      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              {ex}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const s = {
  wrap: {
    flex: 1, overflowY: 'auto',
    padding: '28px 24px',
    display: 'flex', flexDirection: 'column', gap: 28,
  },
  caps: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: 12,
  },
  capCard: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border-dim)',
    borderRadius: 'var(--r-lg)',
    padding: '16px 18px',
  },
  capIcon: { fontSize: 22, marginBottom: 8 },
  capTitle: {
    fontSize: 13, fontWeight: 500,
    color: 'var(--text-primary)',
    marginBottom: 4,
  },
  capDesc: {
    fontSize: 12, color: 'var(--text-secondary)',
    lineHeight: 1.5,
  },
  exSection: {},
  exLabel: {
    fontSize: 11, fontWeight: 500,
    color: 'var(--text-tertiary)',
    letterSpacing: '1px',
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  exGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: 8,
  },
  exBtn: {
    display: 'flex', alignItems: 'flex-start', gap: 8,
    textAlign: 'left',
    fontSize: 12, fontFamily: 'var(--font-ui)',
    color: 'var(--text-secondary)',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-dim)',
    borderRadius: 'var(--r-md)',
    padding: '10px 12px',
    cursor: 'pointer',
    lineHeight: 1.4,
    transition: 'border-color .15s, color .15s',
  },
};
