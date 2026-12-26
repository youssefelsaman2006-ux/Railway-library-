/* Railway Study Library — Shared Utilities & Safe Storage Layer (Phase 3)
 * Single source of truth for storage keys, HTML escaping, JSON guards, and helpers.
 */
(function () {
  'use strict';

  const KEYS = Object.freeze({
    THEME: 'rsl_theme_v1',
    RECENT: 'rsl_recent_v1',
    BOOKMARKS: 'rsl_bookmarks_v1',
    NOTES: 'rsl_notes_v1',
    POSITIONS: 'rsl_positions_v1',
    FLASHCARDS: 'rsl_flashcards_v1',
    HISTORY: 'rsl_exam_history_v1',
    PROGRESS: 'rsl_progress_v1',
    EXAM_SCORES: 'rsl_exam_scores_v1',
    QUIZ_SCORES: 'rsl_quiz_scores_v1',
    ACADEMY: 'rsl_academy_v1'
  });

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  function readJSON(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (parsed == null) return fallback;
      if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
      if (typeof fallback === 'object' && !Array.isArray(fallback) && (typeof parsed !== 'object' || Array.isArray(parsed))) {
        return fallback;
      }
      return parsed;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function fmtTimer(sec) {
    const s = Math.max(0, sec | 0);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function filterQuestions(allQs, filterKey) {
    if (!Array.isArray(allQs)) return [];
    if (!filterKey || filterKey === 'all') return allQs;
    if (String(filterKey).startsWith('__prefix:')) {
      const pref = String(filterKey).slice('__prefix:'.length);
      return allQs.filter((q) => (q.sheet || '').startsWith(pref));
    }
    return allQs.filter((q) => q.sheet === filterKey);
  }

  function filterDisplayLabel(filterKey) {
    if (!filterKey || filterKey === 'all') return 'كل المنهج';
    if (String(filterKey).startsWith('__prefix:')) {
      return String(filterKey).slice('__prefix:'.length) + ' (الكل)';
    }
    return String(filterKey);
  }

  // Minimal non-intrusive error boundary for production resilience
  window.addEventListener('error', (ev) => {
    if (ev && ev.message) console.warn('[RSL]', ev.message);
  });
  window.addEventListener('unhandledrejection', (ev) => {
    if (ev && ev.reason) console.warn('[RSL async]', ev.reason);
  });

  window.RSL_UTILS = Object.freeze({
    KEYS,
    esc,
    readJSON,
    writeJSON,
    fmtTimer,
    filterQuestions,
    filterDisplayLabel
  });
})();
