/**
 * ChartPanel.jsx
 * --------------
 * Automatically renders a Plotly chart based on query results.
 * The backend suggests the best chart type; the user can override it.
 *
 * Chart types:
 *   "bar"   → vertical bar chart (category vs value)
 *   "line"  → line chart (time series)
 *   "pie"   → pie chart (categories with percentages)
 *   "stat"  → single big number (COUNT, SUM, AVG)
 *   "table" → not rendered here (see ResultsTable)
 *
 * Props:
 *   columns   : string[]
 *   rows      : any[][]
 *   chartType : string — suggested type from backend
 */

import React, { useState, lazy, Suspense } from 'react';

const Plot = lazy(() => import('react-plotly.js'));

const CHART_TYPES = ['bar', 'line', 'pie'];

const PLOTLY_LAYOUT_BASE = {
  paper_bgcolor: 'transparent',
  plot_bgcolor:  'transparent',
  margin:        { t: 20, r: 20, b: 60, l: 60 },
  font:          { family: 'JetBrains Mono, monospace', size: 11, color: '#8888b0' },
  xaxis: {
    gridcolor:    'rgba(255,255,255,0.05)',
    linecolor:    'rgba(255,255,255,0.08)',
    tickfont:     { size: 10 },
    automargin:   true,
  },
  yaxis: {
    gridcolor:    'rgba(255,255,255,0.05)',
    linecolor:    'rgba(255,255,255,0.08)',
    tickfont:     { size: 10 },
    automargin:   true,
  },
  showlegend:  false,
  autosize:    true,
};

const COLORS = [
  '#4f8ef7', '#00d49a', '#f0b030', '#9070f0',
  '#f06060', '#40c8e0', '#e070c0', '#70d060',
];

function buildTrace(columns, rows, chartType) {
  if (!columns || !rows || rows.length === 0) return null;

  // For 2-column results: col[0] = labels, col[1] = values
  if (columns.length >= 2) {
    const labels = rows.map(r => r[0]);
    const values = rows.map(r => Number(r[1]) || 0);

    if (chartType === 'pie') {
      return [{
        type:   'pie',
        labels,
        values,
        marker: { colors: COLORS },
        textinfo: 'label+percent',
        textfont: { size: 11 },
        hovertemplate: '%{label}: %{value:,.2f} (%{percent})<extra></extra>',
      }];
    }

    return [{
      type:        chartType === 'line' ? 'scatter' : 'bar',
      mode:        chartType === 'line' ? 'lines+markers' : undefined,
      x:           labels,
      y:           values,
      marker:      { color: '#4f8ef7', opacity: 0.85 },
      line:        { color: '#4f8ef7', width: 2 },
      hovertemplate: '%{x}: %{y:,.2f}<extra></extra>',
    }];
  }

  // Single column — shouldn't reach ChartPanel (stat handles it)
  return null;
}

export default function ChartPanel({ columns, rows, chartType: suggestedType }) {
  const [activeType, setActiveType] = useState(
    CHART_TYPES.includes(suggestedType) ? suggestedType : 'bar'
  );

  // "stat" type — render as a big number card
  if (suggestedType === 'stat' && columns?.length === 1 && rows?.length === 1) {
    const value = rows[0][0];
    const formatted = typeof value === 'number'
      ? value.toLocaleString(undefined, { maximumFractionDigits: 2 })
      : String(value);

    return (
      <div style={s.statCard} className="fade-up">
        <div style={s.statLabel}>{columns[0]}</div>
        <div style={s.statValue}>{formatted}</div>
      </div>
    );
  }

  // Don't render chart if only 1 column or 0 rows
  if (!columns || columns.length < 2 || !rows || rows.length === 0) return null;

  const traces = buildTrace(columns, rows, activeType);
  if (!traces) return null;

  const layout = { ...PLOTLY_LAYOUT_BASE };

  // Adjust margins for pie chart
  if (activeType === 'pie') {
    layout.margin = { t: 20, r: 20, b: 20, l: 20 };
    layout.showlegend = true;
    layout.legend = { font: { size: 10, color: '#8888b0' } };
  }

  return (
    <div style={s.wrap} className="fade-up">
      {/* Chart type switcher */}
      <div style={s.toolbar}>
        <span style={s.toolbarLabel}>Visualisation</span>
        <div style={s.typeSwitcher}>
          {CHART_TYPES.map(t => (
            <button
              key={t}
              style={{ ...s.typeBtn, ...(activeType === t ? s.typeBtnActive : {}) }}
              onClick={() => setActiveType(t)}
            >
              {t === 'bar'  && <BarIcon  active={activeType === t} />}
              {t === 'line' && <LineIcon active={activeType === t} />}
              {t === 'pie'  && <PieIcon  active={activeType === t} />}
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Plotly chart */}
      <div style={s.chartArea}>
        <Suspense fallback={<div style={s.loading}>Loading chart…</div>}>
          <Plot
            data={traces}
            layout={layout}
            config={{ displayModeBar: false, responsive: true }}
            style={{ width: '100%', height: '100%' }}
            useResizeHandler
          />
        </Suspense>
      </div>
    </div>
  );
}

/* ── Tiny inline icons ──────────────────────────────────────────────────────── */
const iconColor = (active) => active ? '#fff' : 'var(--text-secondary)';

function BarIcon({ active }) {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
      <rect x="3"  y="10" width="5" height="11" rx="1" fill={iconColor(active)}/>
      <rect x="10" y="5"  width="5" height="16" rx="1" fill={iconColor(active)}/>
      <rect x="17" y="13" width="5" height="8"  rx="1" fill={iconColor(active)}/>
    </svg>
  );
}

function LineIcon({ active }) {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
      <path d="M3 18L9 10l6 4 6-8" stroke={iconColor(active)} strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function PieIcon({ active }) {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
      <path d="M12 2a10 10 0 0110 10H12V2z" fill={iconColor(active)} opacity=".7"/>
      <circle cx="12" cy="12" r="10" stroke={iconColor(active)} strokeWidth="1.8" fill="none"/>
    </svg>
  );
}

const s = {
  wrap: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border-dim)',
    borderRadius: 'var(--r-lg)',
    overflow: 'hidden',
  },
  toolbar: {
    display: 'flex', alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 14px',
    borderBottom: '1px solid var(--border-dim)',
  },
  toolbarLabel: {
    fontSize: 11, color: 'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)',
  },
  typeSwitcher: {
    display: 'flex', gap: 4,
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-dim)',
    borderRadius: 'var(--r-full)',
    padding: 3,
  },
  typeBtn: {
    display: 'flex', alignItems: 'center', gap: 4,
    fontSize: 11, fontFamily: 'var(--font-ui)',
    color: 'var(--text-secondary)',
    background: 'transparent',
    border: 'none', cursor: 'pointer',
    borderRadius: 'var(--r-full)',
    padding: '3px 10px',
    transition: 'background .15s, color .15s',
  },
  typeBtnActive: {
    background: 'var(--accent-blue)',
    color: '#fff',
  },
  chartArea: {
    height: 280,
    padding: '8px 4px 4px',
  },
  loading: {
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    height: '100%', fontSize: 12,
    color: 'var(--text-tertiary)', fontFamily: 'var(--font-mono)',
  },
  // Stat card styles
  statCard: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border-dim)',
    borderRadius: 'var(--r-lg)',
    padding: '28px 32px',
    textAlign: 'center',
  },
  statLabel: {
    fontSize: 12, fontFamily: 'var(--font-mono)',
    color: 'var(--text-tertiary)',
    textTransform: 'uppercase',
    letterSpacing: '1px',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 48, fontWeight: 600,
    fontFamily: 'var(--font-ui)',
    color: 'var(--accent-blue)',
    letterSpacing: '-2px',
    lineHeight: 1,
  },
};
