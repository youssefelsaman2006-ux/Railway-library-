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


  // Shared clean math & rich-text formatter (no stray *, **, #, `, $, real stacked fractions)
  function cleanLatexText(raw) {
    let s = String(raw == null ? '' : raw);
    // Remove LaTeX block/inline delimiters
    s = s.replace(/\\\[/g, '').replace(/\\\]/g, '')
         .replace(/\\\(/g, '').replace(/\\\)/g, '');
    s = s.replace(/\$\$/g, '').replace(/\$/g, '');

    function readBraced(str, startIdx) {
      while (startIdx < str.length && /\s/.test(str[startIdx])) startIdx++;
      if (str[startIdx] !== '{') return null;
      let depth = 0, i = startIdx;
      for (; i < str.length; i++) {
        if (str[i] === '{') depth++;
        else if (str[i] === '}') {
          depth--;
          if (depth === 0) return { inner: str.slice(startIdx + 1, i), end: i + 1 };
        }
      }
      return null;
    }

    // \frac{A}{B} -> [كسر: A | B]
    for (let pass = 0; pass < 4; pass++) {
      const m = /\\(?:d|t)?frac\s*\{/.exec(s);
      if (!m) break;
      const g1 = readBraced(s, m.index + m[0].length - 1);
      if (!g1) break;
      const g2 = readBraced(s, g1.end);
      if (!g2) break;
      s = s.slice(0, m.index) + '[كسر: ' + g1.inner.trim() + ' | ' + g2.inner.trim() + ']' + s.slice(g2.end);
    }
    // \sqrt{A} -> √(A)
    for (let pass = 0; pass < 4; pass++) {
      const m = /\\sqrt\s*\{/.exec(s);
      if (!m) break;
      const g1 = readBraced(s, m.index + m[0].length - 1);
      if (!g1) break;
      s = s.slice(0, m.index) + '√(' + g1.inner.trim() + ')' + s.slice(g1.end);
    }

    s = s.replace(/\\(?:text|mathrm|mathbf|mathit|operatorname)\s*\{([^{}]+)\}/g, '$1');
    s = s.replace(/\\(?:left|right|big|Big|quad|qquad|,|;|!)/g, ' ');
    s = s.replace(/\\bar\s*\{([^{}]+)\}/g, '$1̄').replace(/\\bar\s*([A-Za-z])/g, '$1̄');
    s = s.replace(/\\vec\s*\{([^{}]+)\}/g, '$1⃗');
    s = s.replace(/\\hat\s*\{([^{}]+)\}/g, '$1̂');
    s = s.replace(/\\sqrt\s*([0-9A-Za-z]+)/g, '√$1');

    const syms = [
      [/\\times/g, '×'], [/\\div/g, '÷'], [/\\cdot/g, '·'], [/\\pm/g, '±'],
      [/\\Sigma|\\sum/g, 'Σ'], [/\\Delta/g, 'Δ'], [/\\Omega/g, 'Ω'],
      [/\\alpha/g, 'α'], [/\\beta/g, 'β'], [/\\gamma/g, 'γ'], [/\\delta/g, 'δ'],
      [/\\theta/g, 'θ'], [/\\pi/g, 'π'], [/\\rho/g, 'ρ'], [/\\eta/g, 'η'],
      [/\\mu/g, 'µ'], [/\\sigma/g, 'σ'], [/\\omega/g, 'ω'], [/\\lambda/g, 'λ'],
      [/\\phi/g, 'φ'], [/\\varepsilon|\\epsilon/g, 'ε'],
      [/\\approx/g, '≈'], [/\\neq|\\ne/g, '≠'], [/\\leq|\\le/g, '≤'], [/\\geq|\\ge/g, '≥'],
      [/\\propto/g, '∝'], [/\\infty/g, '∞'], [/\\degree|\^\\circ/g, '°'],
      [/\\Rightarrow|\\implies/g, '⇒'], [/\\rightarrow|\\to/g, '→'],
      [/\\leftarrow/g, '←'], [/\\%/g, '%']
    ];
    for (const [rx, rep] of syms) s = s.replace(rx, rep);
    s = s.replace(/\\([A-Za-z]+)/g, '$1');
    return s;
  }

  function makeFracHTML(num, den) {
    return '<span class="rsl-frac" dir="ltr"><span class="rsl-num">' +
      String(num).trim() +
      '</span><span class="rsl-den">' +
      String(den).trim() +
      '</span></span>';
  }

  const UNIT_FRAC_RX = /^(km\/h|m\/s|m\/s²|m\/s2|N\/m|N\/mm²|N\/mm2|kN\/m|kV\/m|kg\/m|kg\/m³|kg\/m3|kcal\/kg|kJ\/kg|kJ\/kg·K|kJ\/kg\.K|kgf\/s|kcal\/h|cm³\/min|cm3\/min|L\/h|L\/min|m³\/s|m3\/s|rad\/s|rev\/min|km\/h\/s|A\/mm²|W\/m²|J\/kg|V\/m|Hz\/s|t\/axle|c\/s)$/i;

  function convertTextFractions(html) {
    // 1) Explicit [كسر: A | B] tags
    let out = html.replace(/\[كسر:\s*([^|\]]+?)\s*\|\s*([^\]]+?)\s*\]/g, (m, num, den) => makeFracHTML(num, den));

    // Protect HTML tags, URLs, and dates (e.g. 20/7/2026) from slash replacement
    const saved = [];
    const stash = (m) => { const i = saved.length; saved.push(m); return `\u0000${i}\u0000`; };
    out = out
      .replace(/<[^>]+>/g, stash)
      .replace(/https?:\/\/\S+/gi, stash)
      .replace(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g, stash);

    // 2) (expr) / (expr)
    out = out.replace(/\(([^()]{1,48})\)\s*\/\s*\(([^()]{1,48})\)/g, (m, n, d) => makeFracHTML(n, d));
    // 3) token / (expr)
    out = out.replace(/([A-Za-zΑ-Ωα-ωΣΔθμνηαβπρσωλφ0-9_.²³̄]+)\s*\/\s*\(([^()]{1,42})\)/g, (m, n, d) => makeFracHTML(n, d));
    // 4) (expr) / token
    out = out.replace(/\(([^()]{1,42})\)\s*\/\s*([A-Za-zΑ-Ωα-ωΣΔθμνηαβπρσωλφ0-9_.²³̄]+)/g, (m, n, d) => makeFracHTML(n, d));
    // 5) token / token — smartly distinguish math fractions from English word slashes ("or")
    const MATH_ABBR_FRAC_RX = /^(dx\/dt|dv\/dt|dy\/dx|dl\/dt|dθ\/dt|v_?m\/v_?a|vm\/va|ke\/pe|n\/mm|kn\/m|kn\/mm|sin\/cos|ω\/t|l\/r|h\/l|f\/a|p\/a|w\/g)$/i;
    const isPlainWord = (tok) => /^[A-Za-z]{2,}$/.test(tok) && !/^(dx|dy|dv|dt|dl|ke|pe|vm|va|f|a|p|w|g|v|r|l|h|t|m|s|d|n)$/i.test(tok);
    const hasMathSignal = (tok) => /[0-9Α-Ωα-ωΣΔθμνηαβπρσωλφ²³̄_.]/.test(tok);

    out = out.replace(/(^|[\s=+,·×(:\-])([A-Za-zΑ-Ωα-ωΣΔθμνηαβπρσωλφ0-9_.²³̄]+)\s*\/\s*([A-Za-zΑ-Ωα-ωΣΔθμνηαβπρσωλφ0-9_.²³̄]+)(?=$|[\s=+,·×);.,:\-])/g,
      (full, pre, num, den) => {
        const pair = `${num}/${den}`;
        if (UNIT_FRAC_RX.test(pair)) return full;
        if (MATH_ABBR_FRAC_RX.test(pair)) return pre + makeFracHTML(num, den);
        // Skip common English pairs like "and/or", "on/off", "AC/DC", "I/O", "Q/A", "BG/MG", "T/F"
        if (/^(and|or|on|off|ac|dc|bg|mg|ng|yes|no|true|false|in|out|i|o|q|a|t|f|s|v|w|p)$/i.test(num) &&
            /^(and|or|on|off|ac|dc|bg|mg|ng|yes|no|true|false|in|out|i|o|q|a|t|f|s|v|w|p)$/i.test(den)) return full;
        // Keep genuine prose word pairs (e.g. "Compromise / junction", "Oval / slotted", "Baseplates / Bearing") as normal "/"
        if (!MATH_ABBR_FRAC_RX.test(pair) && !hasMathSignal(num) && !hasMathSignal(den)) {
          if (/^[A-Za-z]{2,}$/.test(num) && /^[A-Za-z]{2,}$/.test(den)) return full;
          if (isPlainWord(num) || isPlainWord(den)) return full;
        }
        return pre + makeFracHTML(num, den);
      });

    // Restore protected tokens
    out = out.replace(/\u0000(\d+)\u0000/g, (_, idx) => saved[Number(idx)]);
    return out;
  }

  function formatRichMath(raw) {
    let s = cleanLatexText(raw);
    // Strip markdown heading hashes (#, ##, ###) cleanly at start of lines
    s = s.replace(/^[ \t]*#{1,6}[ \t]+(.+)$/gm, '$1');
    // Convert markdown bullet "* item" to clean "• item" before stripping stray asterisks
    s = s.replace(/^[ \t]*\*[ \t]+/gm, '• ');
    // Normalize weird unicode stray symbols occasionally leaked by models
    s = s.replace(/`([^`]*)`/g, '$1');

    let out = esc(s);
    // Superscripts & subscripts
    out = out.replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>');
    out = out.replace(/\^(-?[0-9A-Za-z]+)/g, '<sup>$1</sup>');
    out = out.replace(/_\{([^}]+)\}/g, '<sub>$1</sub>');
    out = out.replace(/\b([A-Za-zΑ-Ωα-ω])_([0-9A-Za-z]{1,3})\b/g, '$1<sub>$2</sub>');

    // Convert **bold** to <strong>bold</strong>, then strip any leftover raw * or #
    out = out.replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/\*/g, '');
    out = out.replace(/^[ \t]*#+[ \t]*/gm, '');

    // Stacked HTML fractions across the entire text
    out = convertTextFractions(out);
    return out;
  }

  window.RSL_UTILS = Object.freeze({
    KEYS,
    esc,
    readJSON,
    writeJSON,
    fmtTimer,
    filterQuestions,
    filterDisplayLabel,
    cleanLatexText,
    formatRichMath
  });
})();