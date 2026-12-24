/* Railway Study Library — Offline Railway Assistant + NotebookLM Launcher
 * Combines:
 *   - Method 3: Instant offline Q&A search across all 538 verified questions,
 *               32 verified bilingual glossary terms, formulas, and course files.
 *   - Method 1: One-tap button to open your shared NotebookLM notebook for deep AI answers.
 */
(function () {
  'use strict';

  // >>> Paste your shared NotebookLM link here when ready <<<
  const NOTEBOOKLM_URL = '';

  const U = window.RSL_UTILS || {
    esc: (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ))
  };
  const esc = U.esc;

  function normalize(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[^\w\u0600-\u06FF\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function tokenize(q) {
    const stop = new Set(['ما', 'هو', 'هي', 'في', 'من', 'على', 'عن', 'ايه', 'إيه', 'يعني', 'ازاي', 'إزاي', 'what', 'is', 'are', 'the', 'of', 'in', 'to', 'a', 'an', 'how', 'why', 'for']);
    return normalize(q).split(' ').filter((t) => t.length > 1 && !stop.has(t));
  }

  function scoreText(text, tokens, rawNorm) {
    const hay = normalize(text);
    if (!hay) return 0;
    let score = 0;
    if (rawNorm.length >= 3 && hay.includes(rawNorm)) score += 10;
    for (const tok of tokens) {
      if (hay.includes(tok)) score += 3;
    }
    return score;
  }

  function buildAnswer(query) {
    const rawNorm = normalize(query);
    const tokens = tokenize(query);
    if (!tokens.length && rawNorm.length < 2) {
      return { hits: [], note: 'اكتب مصطلح أو سؤال (مثلاً: SEJ، rail creep، cant، falling weight، المقياس القياسي).' };
    }

    const hits = [];
    const gloss = window.RAILWAY_GLOSSARY || [];
    for (const g of gloss) {
      const sc = scoreText(`${g.en} ${g.ar} ${g.def} ${(g.related || []).join(' ')}`, tokens, rawNorm);
      if (sc > 0) {
        hits.push({
          score: sc + 2, // Slight boost for exact definitions
          kind: 'مصطلح موثّق',
          title: `${g.en} — ${g.ar}`,
          body: g.def,
          source: g.source
        });
      }
    }

    const data = window.STUDY_DATA || { subjects: [] };
    for (const s of data.subjects) {
      for (const q of (s.questions || [])) {
        const correctOpt = q.options && q.options[q.ans] ? q.options[q.ans] : '';
        const sc = scoreText(`${q.q} ${correctOpt} ${q.idea || ''} ${q.sheet || ''}`, tokens, rawNorm);
        if (sc >= 3) {
          hits.push({
            score: sc,
            kind: `سؤال موثّق • ${s.enTitle}`,
            title: q.q,
            body: `✅ الإجابة: ${correctOpt}${q.idea ? `\n💡 ${q.idea}` : ''}`,
            source: q.sheet || s.enTitle
          });
        }
      }
      for (const grp of ['headlineDocs', 'lectures', 'assignments']) {
        for (const it of (s[grp] || [])) {
          const sc = scoreText(`${it.title || ''} ${it.ar || ''} ${it.pdfUrl || ''}`, tokens, rawNorm);
          if (sc >= 3) {
            hits.push({
              score: sc - 0.5,
              kind: `ملف • ${s.enTitle}`,
              title: it.title,
              body: it.ar || 'افتح الملف مباشرة من المكتبة.',
              source: grp === 'assignments' ? 'شيت / بنك أسئلة' : 'ملف / محاضرة',
              item: it,
              subjId: s.id
            });
          }
        }
      }
    }

    hits.sort((a, b) => b.score - a.score);
    return { hits: hits.slice(0, 6) };
  }

  function injectStyles() {
    if (document.getElementById('rsl-ai-styles')) return;
    const style = document.createElement('style');
    style.id = 'rsl-ai-styles';
    style.textContent = `
      .rsl-ai-fab {
        position: fixed;
        bottom: 18px;
        left: 18px;
        z-index: 90;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 11px 16px;
        border-radius: 999px;
        border: 1px solid rgba(255,255,255,0.18);
        background: linear-gradient(135deg, #138a5e, #0f766e);
        color: #fff;
        font-weight: 900;
        font-size: 0.88rem;
        font-family: inherit;
        cursor: pointer;
        box-shadow: 0 10px 26px rgba(19, 138, 94, 0.35);
        transition: transform 0.16s ease;
      }
      .rsl-ai-fab:hover { transform: translateY(-2px); }
      .rsl-ai-drawer {
        position: fixed;
        bottom: 72px;
        left: 18px;
        width: min(400px, calc(100vw - 24px));
        max-height: min(560px, calc(100vh - 110px));
        z-index: 95;
        display: none;
        flex-direction: column;
        border-radius: 20px;
        background: #ffffff;
        color: #1a1a1c;
        border: 1px solid rgba(15,23,42,0.14);
        box-shadow: 0 20px 48px rgba(0,0,0,0.22);
        overflow: hidden;
      }
      .rsl-ai-drawer.open { display: flex; }
      html[data-theme="dark"] .rsl-ai-drawer {
        background: #12151c;
        color: #f8fafc;
        border-color: rgba(255,255,255,0.16);
      }
      .rsl-ai-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 15px;
        background: #111827;
        color: #fff;
        font-weight: 900;
        font-size: 0.92rem;
      }
      .rsl-ai-head button {
        background: rgba(255,255,255,0.14);
        color: #fff;
        border: none;
        border-radius: 8px;
        padding: 4px 9px;
        cursor: pointer;
        font-weight: 800;
      }
      .rsl-ai-msgs {
        flex: 1;
        overflow-y: auto;
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        font-size: 0.85rem;
      }
      .rsl-ai-hit {
        padding: 10px 12px;
        border-radius: 12px;
        background: rgba(15,23,42,0.05);
        border: 1px solid rgba(15,23,42,0.08);
        line-height: 1.5;
      }
      html[data-theme="dark"] .rsl-ai-hit {
        background: #1a1f2b;
        border-color: rgba(255,255,255,0.12);
        color: #f1f5f9;
      }
      .rsl-ai-hit small { opacity: 0.72; display: block; margin-top: 4px; font-size: 0.73rem; }
      .rsl-ai-kind {
        display: inline-block;
        font-size: 0.7rem;
        font-weight: 800;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(19,138,94,0.14);
        color: #0b5c3e;
        margin-bottom: 4px;
      }
      html[data-theme="dark"] .rsl-ai-kind {
        background: rgba(52,211,153,0.22);
        color: #6ee7b7;
      }
      .rsl-ai-form {
        display: flex;
        gap: 6px;
        padding: 10px;
        border-top: 1px solid rgba(15,23,42,0.1);
      }
      html[data-theme="dark"] .rsl-ai-form { border-top-color: rgba(255,255,255,0.12); }
      .rsl-ai-form input {
        flex: 1;
        padding: 9px 12px;
        border-radius: 10px;
        border: 1px solid rgba(15,23,42,0.18);
        font-family: inherit;
        font-size: 0.86rem;
        background: #fff;
        color: #1a1a1c;
      }
      html[data-theme="dark"] .rsl-ai-form input {
        background: #0f172a;
        color: #f8fafc;
        border-color: rgba(255,255,255,0.2);
      }
      .rsl-ai-send {
        padding: 9px 14px;
        border-radius: 10px;
        border: none;
        background: #138a5e;
        color: #fff;
        font-weight: 800;
        cursor: pointer;
        font-family: inherit;
      }
      .rsl-ai-nb {
        margin: 8px 10px 0;
        padding: 8px 12px;
        border-radius: 10px;
        border: 1px dashed rgba(19,138,94,0.5);
        background: rgba(19,138,94,0.08);
        color: #0b5c3e;
        font-size: 0.8rem;
        font-weight: 800;
        text-align: center;
        cursor: pointer;
        text-decoration: none;
        display: block;
      }
      html[data-theme="dark"] .rsl-ai-nb { color: #6ee7b7; }
    `;
    document.head.appendChild(style);
  }

  function mount() {
    if (document.getElementById('rsl-ai-fab')) return;
    injectStyles();

    const fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'rsl-ai-fab';
    fab.className = 'rsl-ai-fab';
    fab.innerHTML = '🤖 اسأل في المنهج';
    document.body.appendChild(fab);

    const drawer = document.createElement('div');
    drawer.id = 'rsl-ai-drawer';
    drawer.className = 'rsl-ai-drawer';
    drawer.setAttribute('aria-label', 'مساعد السكك الحديدية');
    drawer.innerHTML = `
      <div class="rsl-ai-head">
        <span>🤖 مساعد السكك الحديدية (أوفلاين)</span>
        <button type="button" id="rsl-ai-close" aria-label="إغلاق">✕</button>
      </div>
      <a class="rsl-ai-nb" id="rsl-ai-nb-link" ${NOTEBOOKLM_URL ? `href="${esc(NOTEBOOKLM_URL)}" target="_blank" rel="noopener"` : 'href="#"'}>
        ${NOTEBOOKLM_URL ? '✨ افتح NotebookLM للأسئلة المفتوحة والشرح العميق ↗' : '✨ ربط NotebookLM (ضع رابط الدفتر في assistant.js)'}
      </a>
      <div class="rsl-ai-msgs" id="rsl-ai-msgs">
        <div class="rsl-ai-hit">
          <span class="rsl-ai-kind">جاهز 100% أوفلاين</span>
          اكتب أي مصطلح أو سؤال من الـ 6 مواد (مثلاً: <b>SEJ</b> أو <b>rail creep</b> أو <b>cant</b> أو <b>falling weight</b> أو <b>المقياس القياسي</b>) وهجيبلك الإجابة الموثّقة فوراً من ملفاتك والـ 538 سؤال والقاموس!
        </div>
      </div>
      <form class="rsl-ai-form" id="rsl-ai-form">
        <input type="text" id="rsl-ai-input" placeholder="اسأل عن مصطلح أو سؤال أو ملف..." autocomplete="off" />
        <button type="submit" class="rsl-ai-send">اسأل</button>
      </form>
    `;
    document.body.appendChild(drawer);

    fab.addEventListener('click', () => drawer.classList.toggle('open'));
    drawer.querySelector('#rsl-ai-close').addEventListener('click', () => drawer.classList.remove('open'));
    drawer.querySelector('#rsl-ai-nb-link').addEventListener('click', (e) => {
      if (!NOTEBOOKLM_URL) {
        e.preventDefault();
        alert('لربط NotebookLM:\n1) اعمل Notebook مجاني على notebooklm.google.com وارفع فيه ملفات المواد.\n2) اعمل Share وخُد الرابط.\n3) افتح assets/js/assistant.js وحط الرابط جوه NOTEBOOKLM_URL.');
      }
    });

    const msgs = drawer.querySelector('#rsl-ai-msgs');
    const inp = drawer.querySelector('#rsl-ai-input');

    drawer.querySelector('#rsl-ai-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const q = (inp.value || '').trim();
      if (!q) return;
      const res = buildAnswer(q);
      if (res.note) {
        msgs.innerHTML = `<div class="rsl-ai-hit">${esc(res.note)}</div>`;
        return;
      }
      if (!res.hits.length) {
        msgs.innerHTML = `
          <div class="rsl-ai-hit">
            <strong>مفيش تطابق مباشر لـ «${esc(q)}» في الملفات الموثّقة حالياً.</strong>
            <small>جرّب كلمة أبسط (إنجليزي أو عربي)، أو اضغط على زرار NotebookLM فوق للأسئلة المفتوحة.</small>
          </div>
        `;
        return;
      }
      msgs.innerHTML = res.hits.map((h, i) => `
        <div class="rsl-ai-hit">
          <span class="rsl-ai-kind">${esc(h.kind)}</span>
          <div style="font-weight:800;margin-bottom:3px;direction:auto;">${esc(h.title)}</div>
          <div style="white-space:pre-line;direction:auto;">${esc(h.body)}</div>
          <small>المصدر: ${esc(h.source)}</small>
          ${h.item ? `<button type="button" class="dash-chip" style="margin-top:6px;" data-ai-open="${i}">افتح الملف ←</button>` : ''}
        </div>
      `).join('');

      msgs.querySelectorAll('[data-ai-open]').forEach((b) => {
        b.addEventListener('click', () => {
          const h = res.hits[parseInt(b.dataset.aiOpen, 10)];
          if (h && h.item && typeof window.RSL_OPEN_READER === 'function') {
            drawer.classList.remove('open');
            window.RSL_OPEN_READER({
              title: h.item.title,
              pdfUrl: h.item.externalUrl || h.item.pdfUrl,
              subjectId: h.subjId,
              previewPrefix: h.item.previewPrefix,
              pageCount: h.item.pageCount,
              isDrive: Boolean(h.item.externalUrl),
              externalUrl: h.item.externalUrl || '',
              page: window.RSL_FEATURES ? window.RSL_FEATURES.getPosition(h.item.externalUrl || h.item.pdfUrl) : 1
            });
          }
        });
      });
    });
  }

  // Expose pure matcher for testing
  window.RSL_ASSISTANT = { buildAnswer };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
