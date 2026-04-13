/**
 * ResultsTable.jsx
 * ----------------
 * Renders query results as a clean, paginated table.
 *
 * Features:
 *   - Column headers auto-detected from API response
 *   - Sortable columns (click header to sort asc/desc)
 *   - Pagination: 20 rows per page
 *   - Numbers right-aligned, text left-aligned
 *   - Truncation warning if results were capped at MAX_ROWS
 *   - CSV download button
 *   - Row count badge
 *
 * Props:
 *   columns    : string[]
 *   rows       : any[][]
 *   rowCount   : number
 *   truncated  : bool
 *   onDownload : function() — triggers CSV download
 */

import React, { useState, useMemo } from 'react';

const PAGE_SIZE = 20;

function isNumeric(value) {
  return typeof value === 'number' ||
    (typeof value === 'string' && value !== '' && !isNaN(Number(value)));
}

function formatCell(value) {
  if (value === null || value === undefined) return <span style={{ color: 'var(--text-tertiary)', fontStyle: 'italic' }}>null</span>;
  if (typeof value === 'number') {
    if (Number.isInteger(value)) return value.toLocaleString();
    return value.toFixed(2);
  }
  return String(value);
}

export default function ResultsTable({ columns, rows, rowCount, truncated, onDownload }) {
  const [page,      setPage]      = useState(0);
  const [sortCol,   setSortCol]   = useState(null);
  const [sortDir,   setSortDir]   = useState('asc');

  // Determine which columns are numeric (for right-align)
  const numericCols = useMemo(() => {
    if (!rows || rows.length === 0) return new Set();
    return new Set(
      columns.map((_, ci) =>
        rows.every(row => row[ci] === null || isNumeric(row[ci])) ? ci : -1
      ).filter(ci => ci !== -1)
    );
  }, [columns, rows]);

  // Sort rows
  const sortedRows = useMemo(() => {
    if (sortCol === null || !rows) return rows;
    return [...rows].sort((a, b) => {
      const av = a[sortCol], bv = b[sortCol];
      if (av === null) return 1;
      if (bv === null) return -1;
      const diff = isNumeric(av) && isNumeric(bv)
        ? Number(av) - Number(bv)
        : String(av).localeCompare(String(bv));
      return sortDir === 'asc' ? diff : -diff;
    });
  }, [rows, sortCol, sortDir]);

  const totalPages = Math.ceil((sortedRows?.length || 0) / PAGE_SIZE);
  const pageRows   = sortedRows?.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE) || [];

  const handleSort = (ci) => {
    if (sortCol === ci) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortCol(ci);
      setSortDir('asc');
    }
    setPage(0);
  };

  if (!columns || !rows) return null;

  return (
    <div style={s.wrap} className="fade-up">
      {/* Table header bar */}
      <div style={s.bar}>
        <div style={s.barLeft}>
          <span style={s.rowBadge}>{rowCount.toLocaleString()} row{rowCount !== 1 ? 's' : ''}</span>
          {truncated && (
            <span style={s.truncWarn}>
              ⚠ Showing first {rowCount} rows (results capped)
            </span>
          )}
        </div>
        <button style={s.csvBtn} onClick={onDownload} title="Download as CSV">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
            <path d="M12 3v13M7 12l5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M4 20h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
          </svg>
          Download CSV
        </button>
      </div>

      {/* Table */}
      <div style={s.tableWrap}>
        <table style={s.table}>
          <thead>
            <tr style={s.theadRow}>
              <th style={{ ...s.th, ...s.indexTh }}>#</th>
              {columns.map((col, ci) => (
                <th
                  key={ci}
                  style={{ ...s.th, textAlign: numericCols.has(ci) ? 'right' : 'left', cursor: 'pointer' }}
                  onClick={() => handleSort(ci)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4,
                                justifyContent: numericCols.has(ci) ? 'flex-end' : 'flex-start' }}>
                    {col}
                    <span style={{ color: 'var(--text-tertiary)', fontSize: 9 }}>
                      {sortCol === ci ? (sortDir === 'asc' ? '▲' : '▼') : '⇅'}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row, ri) => (
              <tr key={ri} style={{ ...s.tr, ...(ri % 2 === 0 ? s.trEven : {}) }}>
                <td style={{ ...s.td, ...s.indexTd }}>
                  {page * PAGE_SIZE + ri + 1}
                </td>
                {row.map((cell, ci) => (
                  <td
                    key={ci}
                    style={{ ...s.td, textAlign: numericCols.has(ci) ? 'right' : 'left' }}
                  >
                    {formatCell(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={s.pagination}>
          <button style={s.pageBtn} onClick={() => setPage(0)}     disabled={page === 0}>«</button>
          <button style={s.pageBtn} onClick={() => setPage(p => p - 1)} disabled={page === 0}>‹</button>

          <span style={s.pageInfo}>
            Page {page + 1} of {totalPages}
          </span>

          <button style={s.pageBtn} onClick={() => setPage(p => p + 1)} disabled={page >= totalPages - 1}>›</button>
          <button style={s.pageBtn} onClick={() => setPage(totalPages - 1)} disabled={page >= totalPages - 1}>»</button>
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
  bar: {
    display: 'flex', alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 14px',
    borderBottom: '1px solid var(--border-dim)',
    flexShrink: 0,
  },
  barLeft: { display: 'flex', alignItems: 'center', gap: 10 },
  rowBadge: {
    fontSize: 11, fontWeight: 500, fontFamily: 'var(--font-mono)',
    color: 'var(--accent-green)',
    background: 'var(--ok-bg)',
    border: '1px solid var(--ok-border)',
    borderRadius: 'var(--r-full)',
    padding: '2px 9px',
  },
  truncWarn: {
    fontSize: 11, color: 'var(--warn-text)',
    fontFamily: 'var(--font-mono)',
  },
  csvBtn: {
    display: 'flex', alignItems: 'center', gap: 5,
    fontSize: 11, fontFamily: 'var(--font-ui)',
    color: 'var(--text-secondary)',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-dim)',
    borderRadius: 'var(--r-full)',
    padding: '4px 10px',
    cursor: 'pointer',
  },
  tableWrap: { overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 12 },
  theadRow: {
    background: 'var(--bg-elevated)',
    borderBottom: '2px solid var(--border-mid)',
  },
  th: {
    padding: '9px 12px',
    fontFamily: 'var(--font-mono)',
    fontSize: 11, fontWeight: 500,
    color: 'var(--text-secondary)',
    whiteSpace: 'nowrap',
    userSelect: 'none',
  },
  indexTh: {
    color: 'var(--text-tertiary)',
    width: 44, textAlign: 'right',
    paddingRight: 8,
  },
  tr: {
    borderBottom: '1px solid var(--border-dim)',
    transition: 'background .1s',
  },
  trEven: { background: 'rgba(255,255,255,0.015)' },
  td: {
    padding: '8px 12px',
    fontFamily: 'var(--font-mono)',
    fontSize: 12,
    color: 'var(--text-primary)',
    whiteSpace: 'nowrap',
    maxWidth: 300,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  indexTd: {
    color: 'var(--text-tertiary)',
    textAlign: 'right',
    fontSize: 10,
    paddingRight: 8,
  },
  pagination: {
    display: 'flex', alignItems: 'center',
    justifyContent: 'center', gap: 6,
    padding: '10px',
    borderTop: '1px solid var(--border-dim)',
  },
  pageBtn: {
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-dim)',
    borderRadius: 'var(--r-sm)',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    fontSize: 13, padding: '3px 10px',
    transition: 'border-color .15s',
  },
  pageInfo: {
    fontSize: 11, fontFamily: 'var(--font-mono)',
    color: 'var(--text-tertiary)',
    padding: '0 6px',
  },
};
