/**
 * QueryInput.jsx
 * --------------
 * The main query input area — the first thing users interact with.
 *
 * Features:
 *   - Large textarea for multi-word questions
 *   - Ctrl+Enter / Cmd+Enter shortcut to submit
 *   - Clickable hint chips (from LLM-generated suggestions)
 *   - Loading spinner during query execution
 *   - Character counter
 *   - Clear button
 *
 * Props:
 *   value        : string    — controlled input value
 *   onChange     : function(value)
 *   onSubmit     : function()
 *   loading      : bool
 *   suggestions  : string[]  — hint chips shown below input
 *   onSuggestion : function(text) — called when a chip is clicked
 */

import React, { useRef, useEffect } from 'react';

const MAX_CHARS = 1000;

export default function QueryInput({
  value, onChange, onSubmit,
  loading, suggestions, onSuggestion,
}) {
  const textareaRef = useRef(null);

  // Auto-focus on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  // Auto-resize textarea as user types
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 140) + 'px';
  }, [value]);

  const handleKey = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onSubmit();
    }
  };

  const canSubmit = value.trim().length > 0 && !loading;

  return (
    <div style={s.wrap}>
      {/* Input card */}
      <div style={s.card}>
        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Ask anything about your data…  e.g. Show me top 5 products by revenue"
          maxLength={MAX_CHARS}
          disabled={loading}
          rows={1}
          style={s.textarea}
        />

        {/* Footer row */}
        <div style={s.footer}>
          <span style={s.hint}>
            {loading ? 'Generating SQL…' : 'Ctrl+Enter to run'}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* Char counter */}
            {value.length > 0 && (
              <span style={s.charCount}>
                {value.length}/{MAX_CHARS}
              </span>
            )}

            {/* Clear button */}
            {value.length > 0 && !loading && (
              <button style={s.clearBtn} onClick={() => onChange('')} title="Clear">
                ✕
              </button>
            )}

            {/* Submit button */}
            <button
              style={{ ...s.submitBtn, ...(canSubmit ? {} : s.submitBtnDisabled) }}
              onClick={onSubmit}
              disabled={!canSubmit}
              title="Run query"
            >
              {loading ? (
                <span style={s.spinner} />
              ) : (
                <>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                    <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor"
                          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Run
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Suggestion chips */}
      {suggestions && suggestions.length > 0 && !loading && (
        <div style={s.chips}>
          {suggestions.map((q, i) => (
            <button key={i} style={s.chip} onClick={() => onSuggestion(q)}>
              {q}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const s = {
  wrap: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    padding: '16px 20px',
    borderBottom: '1px solid var(--border-dim)',
    background: 'var(--bg-surface)',
    flexShrink: 0,
  },
  card: {
    background: 'var(--bg-input)',
    border: '1px solid var(--border-mid)',
    borderRadius: 'var(--r-lg)',
    overflow: 'hidden',
    transition: 'border-color .2s',
  },
  textarea: {
    display: 'block',
    width: '100%',
    padding: '14px 16px 8px',
    background: 'transparent',
    border: 'none',
    outline: 'none',
    resize: 'none',
    fontFamily: 'var(--font-ui)',
    fontSize: 14,
    color: 'var(--text-primary)',
    lineHeight: 1.6,
    minHeight: 48,
    maxHeight: 140,
    overflowY: 'auto',
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '6px 10px 10px 16px',
  },
  hint: {
    fontSize: 11,
    fontFamily: 'var(--font-mono)',
    color: 'var(--text-tertiary)',
  },
  charCount: {
    fontSize: 10,
    fontFamily: 'var(--font-mono)',
    color: 'var(--text-tertiary)',
  },
  clearBtn: {
    background: 'none', border: 'none',
    cursor: 'pointer',
    color: 'var(--text-tertiary)',
    fontSize: 12, padding: '2px 6px',
    borderRadius: 4,
    lineHeight: 1,
  },
  submitBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 12, fontWeight: 500,
    padding: '6px 14px',
    borderRadius: 'var(--r-full)',
    border: 'none',
    cursor: 'pointer',
    background: 'var(--accent-blue)',
    color: '#fff',
    fontFamily: 'var(--font-ui)',
    transition: 'opacity .15s',
  },
  submitBtnDisabled: {
    opacity: 0.4,
    cursor: 'not-allowed',
  },
  spinner: {
    display: 'inline-block',
    width: 13, height: 13,
    border: '2px solid rgba(255,255,255,0.3)',
    borderTopColor: '#fff',
    borderRadius: '50%',
    animation: 'spin .7s linear infinite',
  },
  chips: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    fontSize: 11,
    padding: '4px 12px',
    borderRadius: 'var(--r-full)',
    border: '1px solid var(--border-mid)',
    background: 'var(--bg-elevated)',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    fontFamily: 'var(--font-ui)',
    transition: 'border-color .15s, color .15s',
    whiteSpace: 'nowrap',
  },
};
