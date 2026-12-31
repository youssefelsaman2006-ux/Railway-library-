/* Railway Study Library — Phase 2 Modular Features
 * Free, zero-backend, GitHub Pages compatible:
 *   1. Advanced Search (Ctrl+K) across subjects, lectures, files & glossary
 *   2. Student Dashboard (progress, recent, continue learning, upcoming exam)
 *   3. Bookmarks, personal notes, saved reading positions & JSON export/import
 *   4. Exam history viewer (integrated with timed exams in app.js)
 *   5. Verified Arabic-English Railway Dictionary
 *   6. Flashcards with simple spaced review (Again / Good / Easy)
 *   7. Honest Offline PWA Manager (Cache API + IndexedDB metadata)
 *   8. Persistent Dark Mode (light/dark toggle)
 */
(function () {
  'use strict';

  const U = window.RSL_UTILS;
  const KEYS = U.KEYS;
  const esc = U.esc;
  const readJSON = U.readJSON;
  const writeJSON = U.writeJSON;

  /* ---------------- IndexedDB Lightweight Offline Index ---------------- */
  const IDB_NAME = 'rsl_offline_db';
  const IDB_STORE = 'meta';
  function idbOpen() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('IndexedDB unavailable'));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE, { keyPath: 'key' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbSet(key, value) {
    try {
      const db = await idbOpen();
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put({ key, value, ts: Date.now() });
    } catch {}
  }

  /* ---------------- 8. Persistent Dark Mode ---------------- */
  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(KEYS.THEME, t); } catch {}
    const btn = document.getElementById('rsl-theme-btn');
    if (btn) {
      btn.title = t === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن';
      btn.setAttribute('aria-label', t === 'dark' ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن');
      btn.innerHTML = t === 'dark'
        ? '<svg class="tb-ico" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>'
        : '<svg class="tb-ico" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>';
    }
  }
  // Apply immediately before paint flicker
  try {
    const savedTheme = localStorage.getItem(KEYS.THEME);
    if (savedTheme === 'dark' || savedTheme === 'light') {
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
  } catch {}

  /* ---------------- Reader Hooks (Recent, Position, Bookmarks) ---------------- */
  window.RSL_FEATURES = {
    recordOpen(entry) {
      if (!entry || !entry.title) return;
      const list = readJSON(KEYS.RECENT, []);
      const clean = {
        title: entry.title,
        pdfUrl: entry.pdfUrl || '',
        subjectId: entry.subjectId || '',
        page: entry.page || 1,
        previewPrefix: entry.previewPrefix || null,
        pageCount: entry.pageCount || 0,
        isDrive: Boolean(entry.isDrive),
        externalUrl: entry.externalUrl || '',
        ts: Date.now()
      };
      const filtered = list.filter((x) => !(x.title === clean.title && x.pdfUrl === clean.pdfUrl));
      filtered.unshift(clean);
      const trimmed = filtered.slice(0, 8);
      writeJSON(KEYS.RECENT, trimmed);
      idbSet('recent', trimmed);
      renderDashboard();
    },
    savePosition(pdfUrl, page) {
      if (!pdfUrl || !page) return;
      const map = readJSON(KEYS.POSITIONS, {});
      map[pdfUrl] = page;
      writeJSON(KEYS.POSITIONS, map);
    },
    getPosition(pdfUrl) {
      const map = readJSON(KEYS.POSITIONS, {});
      return pdfUrl && map[pdfUrl] ? parseInt(map[pdfUrl], 10) : 1;
    },
    isBookmarked(pdfUrl) {
      return readJSON(KEYS.BOOKMARKS, []).some((b) => b.pdfUrl === pdfUrl);
    },
    toggleBookmark(entry) {
      if (!entry || !entry.pdfUrl) return false;
      const list = readJSON(KEYS.BOOKMARKS, []);
      const idx = list.findIndex((b) => b.pdfUrl === entry.pdfUrl);
      let added = false;
      if (idx >= 0) list.splice(idx, 1);
      else {
        list.unshift({ title: entry.title, pdfUrl: entry.pdfUrl, subjectId: entry.subjectId || '', ts: Date.now() });
        added = true;
      }
      writeJSON(KEYS.BOOKMARKS, list);
      idbSet('bookmarks', list);
      return added;
    },
    recordExamHistory(rec) {
      const list = readJSON(KEYS.HISTORY, []);
      list.unshift({ ...rec, ts: Date.now() });
      writeJSON(KEYS.HISTORY, list.slice(0, 25));
      renderDashboard();
    },
    renderDashboard,
    openToolsModal,
    openAiSearch: () => openAiSearchModal()
  };

  /* ---------------- 2. Student Dashboard ---------------- */
  function computeProgressStats() {
    const data = window.STUDY_DATA;
    if (!data || !Array.isArray(data.subjects)) return { done: 0, total: 0, pct: 0, qTotal: 0 };
    const mainProg = readJSON('railway_lib_progress_v1', {});
    const legProg = readJSON(KEYS.PROGRESS, {});
    let done = 0, total = 0, qTotal = 0;
    for (const s of data.subjects) {
      const items = [...(s.headlineDocs || []), ...(s.lectures || []), ...(s.assignments || [])];
      total += items.length;
      qTotal += (s.questions || []).length;
      const sp = { ...(legProg[s.id] || {}), ...(mainProg[s.id] || {}) };
      for (const it of items) {
        if (sp[it.id]) done++;
      }
    }
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0, qTotal };
  }

  function nextExamLabel() {
    const sched = (window.STUDY_DATA && window.STUDY_DATA.meta && window.STUDY_DATA.meta.examSchedule) || [];
    const now = Date.now();
    const next = sched.find((e) => new Date(e.end || e.start).getTime() > now);
    if (!next) return 'انتهت الامتحانات 🎉';
    return `${next.title} • ${next.dateLabel}`;
  }

  function renderDashboard() {
    const el = document.getElementById('dashboard-panel');
    if (!el) return;
    const stats = computeProgressStats();
    const recent = readJSON(KEYS.RECENT, []);
    const bookmarks = readJSON(KEYS.BOOKMARKS, []);
    const hist = readJSON(KEYS.HISTORY, []);
    const fcDue = getAllFlashcards().filter((c) => !c.due || c.due <= Date.now()).length;
    const last = recent[0];

    el.innerHTML = `
      <div class="dash-head">
        <h3>📊 لوحة الطالب — Student Dashboard</h3>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${last ? `<button type="button" class="dash-chip continue-btn" id="dash-continue">▶ كمّل آخر ملف</button>` : ''}
          <button type="button" class="dash-chip" data-open-tool="bookmarks">★ المفضلة (${bookmarks.length})</button>
          <button type="button" class="dash-chip" data-open-tool="flashcards">🃏 بطاقات للمراجعة (${fcDue})</button>
          <button type="button" class="dash-chip" data-open-tool="history">📜 سجل الامتحانات (${hist.length})</button>
        </div>
      </div>
      <div class="dash-grid">
        <div class="dash-stat">
          <div class="dash-stat-label">إجمالي التقدم في المواد</div>
          <div class="dash-stat-val tabular">${stats.pct}% <small style="font-size:0.78rem;opacity:0.7;">(${stats.done} / ${stats.total} ملف)</small></div>
        </div>
        <div class="dash-stat">
          <div class="dash-stat-label">بنك الأسئلة التفاعلي المؤكد</div>
          <div class="dash-stat-val tabular">${stats.qTotal} سؤال</div>
        </div>
        <div class="dash-stat">
          <div class="dash-stat-label">أقرب امتحان فاينل</div>
          <div class="dash-stat-val" style="font-size:0.96rem;">${esc(nextExamLabel())}</div>
        </div>
        <div class="dash-stat">
          <div class="dash-stat-label">محفوظات أوفلاين (PWA)</div>
          <div class="dash-stat-val" style="font-size:0.96rem;" id="dash-offline-count">جارٍ الفحص...</div>
        </div>
      </div>
      ${recent.length ? `
        <div class="dash-recent">
          <span class="dash-recent-label">مفتوح مؤخراً:</span>
          ${recent.slice(0, 5).map((r, i) => `<button type="button" class="dash-chip" data-reopen-idx="${i}">${esc(r.title)}</button>`).join('')}
        </div>
      ` : ''}
    `;

    el.querySelector('#dash-continue')?.addEventListener('click', () => {
      if (last && typeof window.RSL_OPEN_READER === 'function') {
        window.RSL_OPEN_READER({ ...last, page: window.RSL_FEATURES.getPosition(last.pdfUrl) });
      }
    });
    el.querySelectorAll('[data-reopen-idx]').forEach((b) => {
      b.addEventListener('click', () => {
        const r = recent[parseInt(b.dataset.reopenIdx, 10)];
        if (r && typeof window.RSL_OPEN_READER === 'function') {
          window.RSL_OPEN_READER({ ...r, page: window.RSL_FEATURES.getPosition(r.pdfUrl) });
        }
      });
    });
    el.querySelectorAll('[data-open-tool]').forEach((b) => {
      b.addEventListener('click', () => openToolsModal(b.dataset.openTool));
    });

    updateOfflineCount();
  }

  async function updateOfflineCount() {
    const out = document.getElementById('dash-offline-count');
    if (!out) return;
    if (!('caches' in window)) {
      out.textContent = 'غير مدعوم بالمتصفح';
      return;
    }
    try {
      const cache = await caches.open('rsl-files-v23');
      const keys = await cache.keys();
      const shell = await caches.open('rsl-shell-v23');
      const skeys = await shell.keys();
      out.textContent = `${keys.length} ملف + ${skeys.length} عنصر واجهة`;
    } catch {
      out.textContent = '0 ملف محفوظ';
    }
  }

  /* ---------------- Tools Modal (Search / Dictionary / Bookmarks+Notes / Flashcards / History / Offline) ---------------- */
  let currentTab = 'search';
  let fcShowBack = false;
  let fcIndex = 0;

  function openToolsModal(tab = 'search') {
    if (tab === 'search') {
      closeToolsModal();
      openAiSearchModal();
      return;
    }
    currentTab = tab;
    const modal = document.getElementById('rsl-tools-modal');
    if (!modal) return;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    renderToolsModal();
  }

  function closeToolsModal() {
    const modal = document.getElementById('rsl-tools-modal');
    if (!modal) return;
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }

  function renderToolsModal() {
    const body = document.getElementById('rsl-tools-body');
    const title = document.getElementById('rsl-tools-title');
    if (!body) return;
    const titles = {
      search: '🔎 بحث متقدم في المكتبة والقاموس',
      glossary: '📘 القاموس الهندسي (عربي ↔ إنجليزي)',
      bookmarks: '★ المفضلة والملاحظات والنسخ الاحتياطي',
      flashcards: '🃏 البطاقات التعليمية (Spaced Review)',
      formulas: '📐 ورقة القوانين المجمعة (جاهزة للطباعة)',
      history: '📜 سجل الامتحانات السابقة',
      offline: '📶 حالة الأوفلاين والـ PWA'
    };
    if (title) title.textContent = titles[currentTab] || 'أدوات المذاكرة';

    const tabsHtml = `
      <div class="rsl-tool-tabs">
        <button type="button" class="rsl-tab ${currentTab === 'search' ? 'active' : ''}" data-tab="search">بحث</button>
        <button type="button" class="rsl-tab ${currentTab === 'glossary' ? 'active' : ''}" data-tab="glossary">القاموس</button>
        <button type="button" class="rsl-tab ${currentTab === 'bookmarks' ? 'active' : ''}" data-tab="bookmarks">المفضلة والملاحظات</button>
        <button type="button" class="rsl-tab ${currentTab === 'flashcards' ? 'active' : ''}" data-tab="flashcards">Flashcards</button>
        <button type="button" class="rsl-tab ${currentTab === 'formulas' ? 'active' : ''}" data-tab="formulas">القوانين</button>
        <button type="button" class="rsl-tab ${currentTab === 'history' ? 'active' : ''}" data-tab="history">السجل</button>
        <button type="button" class="rsl-tab ${currentTab === 'offline' ? 'active' : ''}" data-tab="offline">Offline</button>
      </div>
      <div id="rsl-tab-content"></div>
    `;
    body.innerHTML = tabsHtml;
    body.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.tab === 'search') {
          closeToolsModal();
          openAiSearchModal();
          return;
        }
        currentTab = btn.dataset.tab;
        renderToolsModal();
      });
    });

    const content = body.querySelector('#rsl-tab-content');
    if (currentTab === 'search') renderSearchTab(content);
    else if (currentTab === 'glossary') renderGlossaryTab(content);
    else if (currentTab === 'bookmarks') renderBookmarksTab(content);
    else if (currentTab === 'flashcards') renderFlashcardsTab(content);
    else if (currentTab === 'formulas') renderFormulasTab(content);
    else if (currentTab === 'history') renderHistoryTab(content);
    else if (currentTab === 'offline') renderOfflineTab(content);
  }

  /* ---- Tab 1: Advanced Search ---- */
  function renderSearchTab(el) {
    el.innerHTML = `
      <input type="search" id="rsl-adv-q" class="rsl-search-input" placeholder="ابحث عن مادة، محاضرة، اسم ملف، أو مصطلح هندسي (عربي أو إنجليزي)..." autofocus />
      <div id="rsl-adv-results" class="rsl-result-list"></div>
    `;
    const inp = el.querySelector('#rsl-adv-q');
    const out = el.querySelector('#rsl-adv-results');

    function runSearch() {
      const q = (inp.value || '').trim().toLowerCase();
      const results = [];
      const data = window.STUDY_DATA || { subjects: [] };
      const gloss = window.RAILWAY_GLOSSARY || [];

      for (const s of data.subjects) {
        if (!q || `${s.enTitle} ${s.title} ${s.code || ''}`.toLowerCase().includes(q)) {
          results.push({ kind: 'subject', title: s.enTitle, sub: s.title, subjId: s.id, badge: 'مادة' });
        }
        for (const group of ['headlineDocs', 'lectures', 'assignments']) {
          for (const it of (s[group] || [])) {
            const hay = `${it.title || ''} ${it.ar || ''} ${it.pdfUrl || ''} ${s.enTitle}`.toLowerCase();
            if (q && hay.includes(q)) {
              results.push({ kind: 'file', title: it.title, sub: `${s.enTitle} • ${it.ar || ''}`, item: it, subjId: s.id, badge: group === 'assignments' ? 'شيت/بنك' : 'ملف' });
            }
          }
        }
      }
      for (const g of gloss) {
        const hay = `${g.en} ${g.ar} ${g.def} ${(g.related || []).join(' ')}`.toLowerCase();
        if (q && hay.includes(q)) {
          results.push({ kind: 'term', title: `${g.en} — ${g.ar}`, sub: g.def, term: g.en, badge: 'مصطلح' });
        }
      }

      if (!results.length) {
        out.innerHTML = `<p style="opacity:0.7;text-align:center;padding:24px;">مفيش نتائج مطابقة لـ «${esc(q)}».</p>`;
        return;
      }
      out.innerHTML = results.slice(0, 40).map((r, i) => `
        <div class="rsl-result-item">
          <div>
            <strong>${esc(r.title)} <span class="rsl-badge">${esc(r.badge)}</span></strong>
            <small>${esc(r.sub)}</small>
          </div>
          <button type="button" class="dash-chip" data-sr-idx="${i}">${r.kind === 'term' ? 'عرض' : 'فتح'}</button>
        </div>
      `).join('');

      out.querySelectorAll('[data-sr-idx]').forEach((b) => {
        b.addEventListener('click', () => {
          const r = results[parseInt(b.dataset.srIdx, 10)];
          if (r.kind === 'file' && r.item && typeof window.RSL_OPEN_READER === 'function') {
            closeToolsModal();
            window.RSL_OPEN_READER({
              title: r.item.title,
              pdfUrl: r.item.externalUrl || r.item.pdfUrl,
              subjectId: r.subjId,
              previewPrefix: r.item.previewPrefix,
              pageCount: r.item.pageCount,
              isDrive: Boolean(r.item.externalUrl),
              externalUrl: r.item.externalUrl || '',
              page: window.RSL_FEATURES.getPosition(r.item.externalUrl || r.item.pdfUrl)
            });
          } else if (r.kind === 'subject') {
            closeToolsModal();
            window.location.hash = `#subject/${r.subjId}`;
          } else if (r.kind === 'term') {
            currentTab = 'glossary';
            renderToolsModal();
            const ginp = document.getElementById('rsl-gloss-q');
            if (ginp) { ginp.value = r.term; ginp.dispatchEvent(new Event('input')); }
          }
        });
      });
    }
    inp.addEventListener('input', runSearch);
    runSearch();
  }

  /* ---- Tab 5: AI-Powered Arabic-English Railway Dictionary ---- */
  function gatherDictContext(term) {
    const q = (term || '').trim().toLowerCase();
    if (!q) return '';
    const hits = [];
    // Glossary
    (window.RAILWAY_GLOSSARY || []).forEach((g) => {
      const hay = `${g.en} ${g.ar} ${g.def} ${g.category || ''}`.toLowerCase();
      if (hay.includes(q)) hits.push(`[قاموس: ${g.en} — ${g.ar}] ${g.def}`);
    });
    // Summaries
    const sums = window.LECTURE_SUMMARIES || {};
    Object.entries(sums).forEach(([sid, lecs]) => {
      (lecs || []).forEach((lec) => {
        (lec.points || []).forEach((pt) => {
          const hay = `${pt.en || ''} ${pt.ar || ''} ${lec.title || ''}`.toLowerCase();
          if (hay.includes(q)) hits.push(`[ملخص ${sid} - ${lec.title}] ${pt.en} | ${pt.ar}`);
        });
      });
    });
    // Subjects formulas & Q&A
    const subs = (window.STUDY_DATA && window.STUDY_DATA.subjects) || [];
    subs.forEach((s) => {
      (s.formulas || []).forEach((fc) => {
        (fc.items || []).forEach((it) => {
          const hay = `${it.name || ''} ${it.eq || ''}`.toLowerCase();
          if (hay.includes(q)) hits.push(`[قانون ${s.enTitle || s.title}] ${it.name}: ${it.eq}`);
        });
      });
      (s.questions || []).forEach((qq) => {
        const hay = `${qq.q || ''} ${qq.idea || ''} ${(qq.opts || []).join(' ')}`.toLowerCase();
        if (hay.includes(q)) hits.push(`[سؤال ${s.enTitle || s.title}] ${qq.q} — ${qq.idea || ''}`);
      });
    });
    return hits.slice(0, 8).join('\n');
  }

  function renderAiDictResult(container, term, workerUrl, localMatches) {
    const q = (term || '').trim();
    if (!q) return;
    if (!workerUrl || !navigator.onLine) {
      container.innerHTML = `
        <div class="rsl-dict-ai-box">
          <div class="rsl-dict-ai-head">⚡ وضع أوفلاين</div>
          <p style="margin:0;font-size:0.86rem;">أنت أوفلاين دلوقتي — ${localMatches.length ? 'دي أقرب نتائج محفوظة من القاموس تحت 👇' : 'مفيش اتصال بالإنترنت ولا نتيجة مطابقة في الـ ' + (window.RAILWAY_GLOSSARY || []).length + ' مصطلح المحفوظين. اتصل بالنت عشان الذكاء الاصطناعي يشرحلك المصطلح فوراً.'}</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="rsl-dict-ai-box">
        <div class="rsl-dict-ai-head">✨ جاري البحث والشرح بالذكاء الاصطناعي (Gemini)…</div>
        <p style="margin:0;font-size:0.84rem;opacity:0.8;">بيدور في ملفات المنهج عن «${esc(q)}» وبيجهز الترجمة والشرح بالعربي والإنجليزي.</p>
      </div>
    `;

    const ctx = gatherDictContext(q);
    const prompt = `اشرح لي مصطلح السكك الحديدية أو الميكانيكا/الديزل التالي كقاموس هندسي واضح ومرتب بدون أي علامات دولار أو LaTeX: "${q}".
رتّب الإجابة في 4 نقاط قصيرة وواضحة فقط:
1. الترجمة العربية:
2. المعنى بالعامية المصرية (بإيجاز ووضوح):
3. English Definition:
4. فين بيظهر في المنهج أو مثال عملي:`;

    fetch(workerUrl.replace(/\/$/, ''), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: prompt, context: ctx, history: [] })
    })
      .then((resp) => resp.json().then((data) => ({ ok: resp.ok, data })).catch(() => ({ ok: false, data: {} })))
      .then(({ ok, data }) => {
        if (!ok || !data.answer) {
          container.innerHTML = `
            <div class="rsl-dict-ai-box is-warn">
              <div class="rsl-dict-ai-head">⚠️ تعذّر الشرح بالذكاء الاصطناعي مؤقتاً</div>
              <p style="margin:0;font-size:0.84rem;">${data.error === 'RATE_LIMIT' ? 'في ضغط مؤقت على الخطة المجانية — جرّب تاني بعد ثواني.' : 'تأكد من الاتصال بالإنترنت أو جرّب تاني بعد شوية.'}</p>
            </div>
          `;
          return;
        }
        const formatted = window.RSL_FORMAT_AI
          ? window.RSL_FORMAT_AI(data.answer)
          : esc(data.answer).replace(/\n/g, '<br>');
        container.innerHTML = `
          <div class="rsl-dict-ai-box is-ready">
            <div class="rsl-dict-ai-head">
              <span>✨ قاموس Gemini الذكي — «${esc(q)}»</span>
              ${ctx ? '<span class="rsl-badge">مدعوم بملفات المنهج</span>' : '<span class="rsl-badge">شرح هندسي عام</span>'}
            </div>
            <div class="rsl-dict-ai-body">${formatted}</div>
          </div>
        `;
      })
      .catch(() => {
        container.innerHTML = `
          <div class="rsl-dict-ai-box is-warn">
            <div class="rsl-dict-ai-head">⚠️ تعذّر الاتصال</div>
            <p style="margin:0;font-size:0.84rem;">تحقق من الاتصال بالإنترنت وجرّب تضغط زرار الذكاء الاصطناعي تاني.</p>
          </div>
        `;
      });
  }

  function renderGlossaryTab(el) {
    const gloss = window.RAILWAY_GLOSSARY || [];
    const workerUrl = window.RSL_WORKER_URL || 'https://railway-ai.youssefelsaman2006.workers.dev';
    el.innerHTML = `
      <div class="rsl-dict-search-row">
        <input type="search" id="rsl-gloss-q" class="rsl-search-input" style="margin:0;flex:1;" placeholder="ابحث عن أي مصطلح إنجليزي أو عربي..." />
        <button type="button" class="dash-chip continue-btn" id="rsl-gloss-ai-btn">✨ اشرح بالذكاء الاصطناعي</button>
      </div>
      <p style="font-size:0.78rem;opacity:0.74;margin:0 0 10px;">
        القاموس مدمج بـ <b>${gloss.length}</b> مصطلح محفوظ أوفلاين + <b>بحث ذكي بـ Gemini</b> لأي كلمة تانية في المنهج. اضغط على أي مصطلح لشرحه بالعربي والإنجليزي.
      </p>
      <div id="rsl-gloss-ai-out"></div>
      <div id="rsl-gloss-list" class="rsl-result-list"></div>
    `;
    const inp = el.querySelector('#rsl-gloss-q');
    const aiBtn = el.querySelector('#rsl-gloss-ai-btn');
    const aiOut = el.querySelector('#rsl-gloss-ai-out');
    const out = el.querySelector('#rsl-gloss-list');

    function getFiltered() {
      const q = (inp.value || '').trim().toLowerCase();
      return gloss.filter((g) => !q || `${g.en} ${g.ar} ${g.def} ${g.category} ${(g.related || []).join(' ')}`.toLowerCase().includes(q));
    }

    function draw() {
      const q = (inp.value || '').trim();
      const filtered = getFiltered();
      if (!filtered.length && q) {
        out.innerHTML = `
          <div style="text-align:center;padding:14px 10px;opacity:0.88;">
            <p style="margin:0 0 8px;">«${esc(q)}» مش موجود في المصطلحات المحفوظة أوفلاين.</p>
            <button type="button" class="dash-chip continue-btn" id="rsl-gloss-ai-empty">✨ دوّر واشرحه بالذكاء الاصطناعي</button>
          </div>
        `;
        out.querySelector('#rsl-gloss-ai-empty')?.addEventListener('click', () => {
          renderAiDictResult(aiOut, q, workerUrl, filtered);
        });
        return;
      }
      out.innerHTML = filtered.map((g) => `
        <div class="glossary-card">
          <div class="glossary-top">
            <span class="glossary-en">${esc(g.en)}</span>
            <span class="glossary-ar">${esc(g.ar)}</span>
          </div>
          <p class="glossary-def">${esc(g.def)}</p>
          <div class="glossary-meta">
            <span class="rsl-badge">${esc(g.category)}</span>
            <span>${esc(g.source)}</span>
            <button type="button" class="glossary-rel-btn rsl-dict-deep-btn" data-ai-term="${esc(g.en)}">✨ شرح أعمق بالـ AI</button>
            ${(g.related || []).map((rel) => `<button type="button" class="glossary-rel-btn" data-rel="${esc(rel)}">${esc(rel)}</button>`).join('')}
          </div>
        </div>
      `).join('');
      out.querySelectorAll('[data-rel]').forEach((b) => {
        b.addEventListener('click', () => { inp.value = b.dataset.rel; draw(); aiOut.innerHTML = ''; });
      });
      out.querySelectorAll('[data-ai-term]').forEach((b) => {
        b.addEventListener('click', () => {
          const term = b.dataset.aiTerm;
          inp.value = term;
          renderAiDictResult(aiOut, term, workerUrl, filtered);
          aiOut.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      });
    }

    aiBtn.addEventListener('click', () => {
      const q = (inp.value || '').trim();
      if (!q) { inp.focus(); return; }
      renderAiDictResult(aiOut, q, workerUrl, getFiltered());
    });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const q = (inp.value || '').trim();
        if (q) renderAiDictResult(aiOut, q, workerUrl, getFiltered());
      }
    });
    inp.addEventListener('input', draw);
    draw();
  }

  /* ---- Tab 3: Bookmarks, Notes & Export/Import ---- */
  function renderBookmarksTab(el) {
    const bms = readJSON(KEYS.BOOKMARKS, []);
    const notes = readJSON(KEYS.NOTES, '');
    el.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
        <button type="button" class="dash-chip continue-btn" id="rsl-export-btn">⬇ تصدير بياناتي (JSON)</button>
        <button type="button" class="dash-chip" id="rsl-import-btn">⬆ استيراد بيانات (JSON)</button>
        <input type="file" id="rsl-import-file" accept="application/json,.json" hidden />
      </div>
      <h4 style="margin:6px 0 8px;font-size:0.92rem;">ملاحظاتي الشخصية (تتحفظ تلقائياً):</h4>
      <textarea id="rsl-personal-notes" class="rsl-note-area" placeholder="اكتب هنا ملخص سريع، معادلات مهمة، أو حاجات عايز تراجعها قبل الامتحان...">${esc(typeof notes === 'string' ? notes : '')}</textarea>
      <h4 style="margin:14px 0 8px;font-size:0.92rem;">المحاضرات والملفات المفضلة (${bms.length}):</h4>
      <div class="rsl-result-list">
        ${bms.length ? bms.map((b, i) => `
          <div class="rsl-result-item">
            <div><strong>★ ${esc(b.title)}</strong><small>${esc(b.subjectId || '')}</small></div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="dash-chip" data-bm-open="${i}">فتح</button>
              <button type="button" class="dash-chip" data-bm-del="${i}">حذف</button>
            </div>
          </div>
        `).join('') : '<p style="opacity:0.7;">اضغط زرار ★ جوه عارض الملفات عشان تضيف أي محاضرة هنا.</p>'}
      </div>
    `;
    const ta = el.querySelector('#rsl-personal-notes');
    ta.addEventListener('input', () => { writeJSON(KEYS.NOTES, ta.value); idbSet('notes', ta.value); });

    el.querySelector('#rsl-export-btn').addEventListener('click', () => {
      const allKeys = [...Object.values(KEYS), 'railway_lib_progress_v1', 'rsl_wrong_qs_v1', 'rsl_fc_state_v1', 'rsl_branch_v1'];
      const payload = { version: 1, exportedAt: new Date().toISOString(), data: {} };
      for (const k of allKeys) {
        const raw = localStorage.getItem(k);
        if (raw !== null) {
          try { payload.data[k] = JSON.parse(raw); } catch { payload.data[k] = raw; }
        }
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `railway-library-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    });

    const impFile = el.querySelector('#rsl-import-file');
    el.querySelector('#rsl-import-btn').addEventListener('click', () => impFile.click());
    impFile.addEventListener('change', () => {
      const f = impFile.files && impFile.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          const bag = parsed.data || parsed;
          const allKeys = [...Object.values(KEYS), 'railway_lib_progress_v1', 'rsl_wrong_qs_v1', 'rsl_fc_state_v1', 'rsl_branch_v1'];
          for (const k of allKeys) {
            if (bag[k] !== undefined && bag[k] !== null) {
              if (typeof bag[k] === 'string') localStorage.setItem(k, bag[k]);
              else writeJSON(k, bag[k]);
            }
          }
          alert('تم استيراد بياناتك بنجاح! هتتحدث الصفحة دلوقتي.');
          location.reload();
        } catch {
          alert('ملف النسخة الاحتياطية غير صالح.');
        }
      };
      reader.readAsText(f);
    });

    el.querySelectorAll('[data-bm-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = bms[parseInt(btn.dataset.bmOpen, 10)];
        if (b && typeof window.RSL_OPEN_READER === 'function') {
          closeToolsModal();
          window.RSL_OPEN_READER({ title: b.title, pdfUrl: b.pdfUrl, subjectId: b.subjectId, page: window.RSL_FEATURES.getPosition(b.pdfUrl) });
        }
      });
    });
    el.querySelectorAll('[data-bm-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        bms.splice(parseInt(btn.dataset.bmDel, 10), 1);
        writeJSON(KEYS.BOOKMARKS, bms);
        renderBookmarksTab(el);
        renderDashboard();
      });
    });
  }

  /* ---- Tab 6: Flashcards with Subject Filter (All 7 Subjects) & Spaced Review ---- */
  const FC_STATE_KEY = 'rsl_fc_state_v1';
  let fcSubjectFilter = 'all';

  function getAllFlashcards() {
    const builtIn = (window.FLASHCARDS_DECK || []).map((c) => ({ ...c, builtIn: true }));
    const custom = readJSON(KEYS.FLASHCARDS, []).map((c, i) => ({
      ...c,
      id: c.id || `custom-${i}`,
      subjectId: c.subjectId || 'custom',
      subjectLabel: c.subjectLabel || 'بطاقاتي الخاصة',
      subjectShort: c.subjectShort || 'خاصة',
      tag: c.tag || 'مضافة يدوياً',
      builtIn: false,
      customIdx: i
    }));
    const state = readJSON(FC_STATE_KEY, {});
    return [...builtIn, ...custom].map((c) => ({
      ...c,
      due: c.builtIn ? (state[c.id] || 0) : (c.due || 0)
    }));
  }

  function renderFlashcardsTab(el) {
    const allCards = getAllFlashcards();
    const subjects = window.FLASHCARDS_SUBJECTS || [];
    const customCount = allCards.filter((c) => !c.builtIn).length;

    const filtered = fcSubjectFilter === 'all'
      ? allCards
      : allCards.filter((c) => c.subjectId === fcSubjectFilter);

    const now = Date.now();
    const due = filtered.filter((c) => !c.due || c.due <= now);
    const active = due[fcIndex % Math.max(1, due.length)];

    const pills = [
      { id: 'all', label: `الكل (${allCards.length})` },
      ...subjects.map((s) => ({
        id: s.id,
        label: `${s.short} (${allCards.filter((c) => c.subjectId === s.id).length})`
      })),
      ...(customCount ? [{ id: 'custom', label: `خاصة (${customCount})` }] : [])
    ];

    el.innerHTML = `
      <div class="fc-subject-pills" role="tablist" aria-label="اختر المادة">
        ${pills.map((p) => `
          <button type="button" class="fc-pill ${fcSubjectFilter === p.id ? 'active' : ''}" data-fc-sub="${esc(p.id)}">${esc(p.label)}</button>
        `).join('')}
      </div>

      <p style="font-size:0.8rem;opacity:0.78;margin:6px 0 10px;">
        بطاقات القسم: <b>${filtered.length}</b> • مستحقة للمراجعة الآن: <b>${due.length}</b>
        ${filtered.length && due.length < filtered.length ? ` • <button type="button" class="fc-reset-link" id="fc-reset-sub">إعادة مراجعة الكل</button>` : ''}
      </p>

      ${active ? `
        <div class="fc-card" id="fc-flip">
          <div class="fc-card-meta">
            <span class="rsl-badge">${esc(active.subjectLabel || '')}</span>
            ${active.tag ? `<span class="fc-tag">${esc(active.tag)}</span>` : ''}
          </div>
          <small>${fcShowBack ? 'الإجابة (اضغط لقلب البطاقة)' : 'السؤال / المفهوم (اضغط لإظهار الإجابة)'}</small>
          <div class="fc-card-text" dir="auto">${esc(fcShowBack ? active.back : active.front)}</div>
        </div>
        ${fcShowBack ? `
          <div class="fc-rate-row">
            <button type="button" class="fc-rate-btn again" data-rate="again">صعب (راجع تاني)</button>
            <button type="button" class="fc-rate-btn good" data-rate="good">تمام (بعد يوم)</button>
            <button type="button" class="fc-rate-btn easy" data-rate="easy">سهل (بعد 3 أيام)</button>
          </div>
        ` : ''}
      ` : '<p style="text-align:center;opacity:0.78;padding:18px;">ممتاز! راجعت كل بطاقات المادة دي دلوقتي 🎉 — اختر مادة تانية أو أضف بطاقة جديدة.</p>'}

      <details class="fc-add-wrap">
        <summary>+ أضف بطاقة خاصة بك</summary>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
          <select id="fc-new-sub" class="rsl-search-input" style="margin:0;min-width:160px;flex:0.6;">
            ${subjects.map((s) => `<option value="${esc(s.id)}" ${fcSubjectFilter === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
            <option value="custom" ${fcSubjectFilter === 'custom' ? 'selected' : ''}>بطاقاتي الخاصة</option>
          </select>
          <input type="text" id="fc-front" class="rsl-search-input" style="margin:0;flex:1;min-width:160px;" placeholder="السؤال / المصطلح (الوجه)" />
          <input type="text" id="fc-back" class="rsl-search-input" style="margin:0;flex:1;min-width:160px;" placeholder="الإجابة (الظهر)" />
          <button type="button" class="dash-chip continue-btn" id="fc-add">حفظ البطاقة</button>
        </div>
      </details>

      ${filtered.length ? `
        <details style="margin-top:12px;">
          <summary style="cursor:pointer;font-size:0.84rem;font-weight:700;opacity:0.85;">عرض كل بطاقات القسم (${filtered.length})</summary>
          <div style="margin-top:10px;" class="rsl-result-list">
            ${filtered.map((c) => `
              <div class="rsl-result-item">
                <div>
                  <strong>${esc(c.front)} <span class="rsl-badge">${esc(c.subjectShort || '')}</span></strong>
                  <small>${esc(c.back)}</small>
                </div>
                ${c.builtIn ? '' : `<button type="button" class="dash-chip" data-fc-del="${c.customIdx}">حذف</button>`}
              </div>
            `).join('')}
          </div>
        </details>
      ` : ''}
    `;

    el.querySelectorAll('[data-fc-sub]').forEach((b) => {
      b.addEventListener('click', () => {
        fcSubjectFilter = b.dataset.fcSub;
        fcIndex = 0;
        fcShowBack = false;
        renderFlashcardsTab(el);
      });
    });

    el.querySelector('#fc-reset-sub')?.addEventListener('click', () => {
      const state = readJSON(FC_STATE_KEY, {});
      const custom = readJSON(KEYS.FLASHCARDS, []);
      filtered.forEach((c) => {
        if (c.builtIn) delete state[c.id];
        else if (custom[c.customIdx]) custom[c.customIdx].due = 0;
      });
      writeJSON(FC_STATE_KEY, state);
      writeJSON(KEYS.FLASHCARDS, custom);
      fcIndex = 0;
      fcShowBack = false;
      renderFlashcardsTab(el);
      renderDashboard();
    });

    el.querySelector('#fc-add')?.addEventListener('click', () => {
      const front = (el.querySelector('#fc-front').value || '').trim();
      const back = (el.querySelector('#fc-back').value || '').trim();
      const subId = el.querySelector('#fc-new-sub')?.value || 'custom';
      const subObj = subjects.find((s) => s.id === subId);
      if (!front || !back) return;
      const custom = readJSON(KEYS.FLASHCARDS, []);
      custom.push({
        id: `custom-${Date.now()}`,
        subjectId: subId,
        subjectLabel: subObj ? subObj.label : 'بطاقاتي الخاصة',
        subjectShort: subObj ? subObj.short : 'خاصة',
        front,
        back,
        due: Date.now()
      });
      writeJSON(KEYS.FLASHCARDS, custom);
      fcShowBack = false;
      renderFlashcardsTab(el);
      renderDashboard();
    });

    el.querySelector('#fc-flip')?.addEventListener('click', () => {
      fcShowBack = !fcShowBack;
      renderFlashcardsTab(el);
    });

    el.querySelectorAll('[data-rate]').forEach((b) => {
      b.addEventListener('click', () => {
        const ms = b.dataset.rate === 'again' ? 60 * 1000 : b.dataset.rate === 'good' ? 24 * 3600 * 1000 : 3 * 24 * 3600 * 1000;
        if (active.builtIn) {
          const state = readJSON(FC_STATE_KEY, {});
          state[active.id] = Date.now() + ms;
          writeJSON(FC_STATE_KEY, state);
        } else {
          const custom = readJSON(KEYS.FLASHCARDS, []);
          if (custom[active.customIdx]) custom[active.customIdx].due = Date.now() + ms;
          writeJSON(KEYS.FLASHCARDS, custom);
        }
        fcShowBack = false;
        fcIndex++;
        renderFlashcardsTab(el);
        renderDashboard();
      });
    });

    el.querySelectorAll('[data-fc-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const custom = readJSON(KEYS.FLASHCARDS, []);
        custom.splice(parseInt(b.dataset.fcDel, 10), 1);
        writeJSON(KEYS.FLASHCARDS, custom);
        fcShowBack = false;
        renderFlashcardsTab(el);
        renderDashboard();
      });
    });
  }

  /* ---- Tab 7: Printable Bilingual Formula Cheat Sheet (Stacked Fractions!) ---- */
  function formatFormulaStacked(raw) {
    // Convert plain text equations like "a / b" or "(a + b) / (c)" into real stacked CSS fractions
    const safe = esc(raw || '');
    // Replace common compound parenthesized fractions first, then simple token/token fractions
    let out = safe
      // Replace "(... ) / ( ...)"
      .replace(/\(([^()]{1,42})\)\s*\/\s*\(([^()]{1,42})\)/g,
        '<span class="fcs-frac" dir="ltr"><span class="fcs-num">$1</span><span class="fcs-den">$2</span></span>')
      // Replace "token / ( ... )"
      .replace(/([A-Za-zΑ-Ωα-ωΣΔθμνηαβπ0-9_.²³̄]+)\s*\/\s*\(([^()]{1,36})\)/g,
        '<span class="fcs-frac" dir="ltr"><span class="fcs-num">$1</span><span class="fcs-den">$2</span></span>')
      // Replace "( ... ) / token"
      .replace(/\(([^()]{1,36})\)\s*\/\s*([A-Za-zΑ-Ωα-ωΣΔθμνηαβπ0-9_.²³̄]+)/g,
        '<span class="fcs-frac" dir="ltr"><span class="fcs-num">$1</span><span class="fcs-den">$2</span></span>')
      // Replace "token / token" (avoid URLs or km/h or m/s units!)
      .replace(/(^|[\s=+,·×(])([A-Za-zΑ-Ωα-ωΣΔθμνηαβπ0-9_.²³̄]+)\s*\/\s*([A-Za-zΑ-Ωα-ωΣΔθμνηαβπ0-9_.²³̄]+)(?=$|[\s=+,·×);])/g,
        (full, pre, num, den) => {
          const unitPairs = /^(km\/h|m\/s|N\/m|kg\/m|kcal\/kg|kgf\/s|kcal\/h|cm³\/min|L\/h|m³\/s|km\/h\/s)$/i;
          if (unitPairs.test(`${num}/${den}`)) return full;
          return `${pre}<span class="fcs-frac" dir="ltr"><span class="fcs-num">${num}</span><span class="fcs-den">${den}</span></span>`;
        });
    return out;
  }

  function renderFormulasTab(el) {
    const subjects = window.RSL_GET_VISIBLE_SUBJECTS
      ? window.RSL_GET_VISIBLE_SUBJECTS()
      : ((window.STUDY_DATA && window.STUDY_DATA.subjects) || []);
    const withFormulas = subjects.filter((s) => Array.isArray(s.formulas) && s.formulas.length);
    const totalCards = withFormulas.reduce((acc, s) => acc + s.formulas.length, 0);

    el.innerHTML = `
      <div class="formulas-top-bar">
        <p style="margin:0;font-size:0.86rem;opacity:0.85;">
          <b>${totalCards}</b> كارت قوانين من <b>${withFormulas.length}</b> مواد — بخط واضح، عربي + إنجليزي، وبكسور حقيقية.
        </p>
        <button type="button" class="dash-chip continue-btn" id="rsl-print-formulas">🖨️ طباعة / حفظ PDF</button>
      </div>
      <div class="formulas-cheat-grid" id="rsl-formulas-print-area">
        ${withFormulas.map((s) => `
          <section class="fcs-subject">
            <h4 class="fcs-subj-title" style="border-right-color:${esc(s.color || '#0f8b75')};">
              <span class="fcs-subj-en" dir="ltr">${esc(s.enTitle || s.title)}</span>
              <small>${esc(s.title)}</small>
            </h4>
            ${s.formulas.map((fc) => `
              <div class="fcs-card">
                <div class="fcs-card-head">
                  <div class="fcs-head-titles">
                    ${fc.tag ? `<span class="fcs-en-tag" dir="ltr">${esc(fc.tag)}</span>` : ''}
                    <strong>${esc(fc.title || '')}</strong>
                  </div>
                </div>
                <div class="fcs-items">
                  ${(fc.items || []).map((it) => `
                    <div class="fcs-item">
                      <div class="fcs-label-col">
                        ${it.en ? `<span class="fcs-name-en" dir="ltr">${esc(it.en)}</span>` : ''}
                        <span class="fcs-name-ar">${esc(it.name || '')}</span>
                      </div>
                      <div class="fcs-eq" dir="ltr">${formatFormulaStacked(it.eq || '')}</div>
                    </div>
                  `).join('')}
                </div>
              </div>
            `).join('')}
          </section>
        `).join('') || '<p style="text-align:center;opacity:0.7;">لا توجد قوانين متاحة للشعبة المختارة.</p>'}
      </div>
    `;

    el.querySelector('#rsl-print-formulas')?.addEventListener('click', () => {
      document.body.classList.add('printing-formulas');
      setTimeout(() => {
        window.print();
        setTimeout(() => document.body.classList.remove('printing-formulas'), 400);
      }, 60);
    });
  }

  /* ---- Tab 4: Previous Exam Results ---- */
  function renderHistoryTab(el) {
    const hist = readJSON(KEYS.HISTORY, []);
    el.innerHTML = hist.length ? `
      <div class="rsl-result-list">
        ${hist.map((h) => `
          <div class="rsl-result-item">
            <div>
              <strong>${esc(h.subjectTitle)} — ${esc(h.label || 'كل المنهج')}</strong>
              <small>${new Date(h.ts).toLocaleString('ar-EG')} ${h.timeUsed ? `• الوقت: ${esc(h.timeUsed)}` : ''}</small>
            </div>
            <span class="rsl-badge" style="font-size:0.86rem;">${h.pct}% (${h.correct}/${h.total})</span>
          </div>
        `).join('')}
      </div>
    ` : '<p style="text-align:center;opacity:0.75;padding:20px;">لسه مفيش محاولات مسجلة — حل أي امتحان أو شيت وهيتسجل هنا تلقائي.</p>';
  }

  /* ---- Tab 7: Honest Offline PWA Manager ---- */
  async function renderOfflineTab(el) {
    const swSupported = 'serviceWorker' in navigator && 'caches' in window;
    if (!swSupported) {
      el.innerHTML = '<p>المتصفح ده لا يدعم Service Worker / Cache API.</p>';
      return;
    }
    const cache = await caches.open('rsl-files-v23');
    const cachedKeys = (await cache.keys()).map((r) => r.url);
    const data = window.STUDY_DATA || { subjects: [] };
    const sampleFiles = [];
    for (const s of data.subjects) {
      for (const it of [...(s.headlineDocs || []), ...(s.assignments || [])]) {
        if (it.pdfUrl && !it.externalUrl) {
          const abs = new URL(it.pdfUrl, window.location.href).href;
          sampleFiles.push({ title: it.title, subj: s.enTitle, url: it.pdfUrl, abs, cached: cachedKeys.includes(abs) });
        }
      }
    }

    el.innerHTML = `
      <p style="font-size:0.84rem;opacity:0.8;margin:0 0 12px;">
        <strong>الحالة الفعلية:</strong> واجهة الموقع محفوظة عبر Service Worker (${cachedKeys.length} ملف/صورة محفوظ فعلاً في الذاكرة المؤقتة حالياً).
        الملف غير المحفوظ هنا <strong>لن يعمل أوفلاين</strong> إلا بعد الضغط على «حفظ أوفلاين».
      </p>
      <div class="rsl-result-list">
        ${sampleFiles.map((f, i) => `
          <div class="rsl-result-item">
            <div>
              <strong>${esc(f.title)} ${f.cached ? '<span class="rsl-badge">محفوظ ✓</span>' : ''}</strong>
              <small>${esc(f.subj)}</small>
            </div>
            <button type="button" class="dash-chip ${f.cached ? '' : 'continue-btn'}" data-off-idx="${i}">
              ${f.cached ? 'إزالة' : 'حفظ أوفلاين'}
            </button>
          </div>
        `).join('')}
      </div>
    `;

    el.querySelectorAll('[data-off-idx]').forEach((b) => {
      b.addEventListener('click', async () => {
        const f = sampleFiles[parseInt(b.dataset.offIdx, 10)];
        b.disabled = true;
        b.textContent = '...';
        if (f.cached) {
          await cache.delete(f.abs);
        } else {
          try {
            const res = await fetch(f.url);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            await cache.put(f.abs, res);
          } catch {
            alert('تعذّر تحميل الملف حالياً (تأكد إنه مرفوع على GitHub Pages وإنت متصل بالنت).');
          }
        }
        renderOfflineTab(el);
        updateOfflineCount();
      });
    });
  }

  /* ---------------- Large AI-Powered Spotlight Search Modal ---------------- */
  let spotSubjectFilter = 'all';
  let spotAbort = null;
  let spotDebounce = null;
  let spotCurrentResults = [];
  let spotAiRelatedResults = [];
  const spotAiCache = new Map();

  const SPOT_CHIPS = [
    'زحف القضبان',
    'وصلة التمدد',
    'الرفع الجانبي',
    'المسمار اللي بيمسك القضيب في الفلنكة',
    'اختبار السقوط',
    'مركز الثقل',
    'مضخة الحقن الدوارة'
  ];

  function spotNorm(s) {
    if (window.RSL_ASSISTANT && typeof window.RSL_ASSISTANT.normalize === 'function') {
      return window.RSL_ASSISTANT.normalize(s);
    }
    return String(s || '')
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function findSubjectById(sid) {
    const subs = (window.STUDY_DATA && window.STUDY_DATA.subjects) || [];
    return subs.find((s) => s.id === sid) || null;
  }

  function findStudyItemByPath(pdfPath, sid) {
    const target = String(pdfPath || '').trim().toLowerCase();
    const subs = sid ? [findSubjectById(sid)].filter(Boolean) : ((window.STUDY_DATA && window.STUDY_DATA.subjects) || []);
    for (const s of subs) {
      for (const group of ['headlineDocs', 'lectures', 'assignments']) {
        for (const it of (s[group] || [])) {
          const p = String(it.pdfUrl || '').trim().toLowerCase();
          if (p && (p === target || p.endsWith(target) || target.endsWith(p))) {
            return { item: it, subj: s };
          }
        }
      }
    }
    return null;
  }

  function buildSnippet(text, terms) {
    const raw = String(text || '').replace(/\s+/g, ' ').trim();
    if (!raw) return '';
    const lower = raw.toLowerCase();
    let bestIdx = -1;
    for (const tk of terms) {
      if (!tk || tk.length < 2) continue;
      const idx = lower.indexOf(tk.toLowerCase());
      if (idx >= 0 && (bestIdx < 0 || idx < bestIdx)) bestIdx = idx;
    }
    const start = bestIdx > 55 ? bestIdx - 55 : 0;
    const end = Math.min(raw.length, start + 190);
    let slice = (start > 0 ? '…' : '') + raw.slice(start, end) + (end < raw.length ? '…' : '');
    let html = esc(slice);
    const uniq = [...new Set(terms.filter((t) => t && t.length >= 2))].sort((a, b) => b.length - a.length).slice(0, 6);
    for (const tk of uniq) {
      const safe = tk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      try {
        html = html.replace(new RegExp(`(${safe})`, 'gi'), '<mark>$1</mark>');
      } catch {}
    }
    return html;
  }

  function runLocalSpotlightSearch(query, extraKeywords) {
    const qRaw = String(query || '').trim();
    const qList = [qRaw, ...(extraKeywords || [])].map((x) => String(x || '').trim()).filter(Boolean);
    if (!qList.length) return [];

    const qNorms = qList.map(spotNorm).filter(Boolean);
    const expandedTokens = new Set();
    const displayHighlightTerms = new Set();

    for (const term of qList) {
      term.split(/\s+/).filter((w) => w.length >= 2).forEach((w) => {
        displayHighlightTerms.add(w);
        expandedTokens.add(spotNorm(w));
      });
      if (window.RSL_ASSISTANT && typeof window.RSL_ASSISTANT.expandQuery === 'function') {
        const exp = window.RSL_ASSISTANT.expandQuery(term);
        (exp.tokens || []).forEach((t) => { expandedTokens.add(spotNorm(t)); displayHighlightTerms.add(t); });
        (exp.expandedPhrases || []).forEach((p) => { expandedTokens.add(spotNorm(p)); displayHighlightTerms.add(p); });
        (exp.expandedTokens || []).forEach((t) => { expandedTokens.add(spotNorm(t)); displayHighlightTerms.add(t); });
      }
    }
    const tokenArr = [...expandedTokens].filter((t) => t && t.length >= 2);
    const hlArr = [...displayHighlightTerms];

    const scoreHay = (hay) => {
      const nh = spotNorm(hay);
      if (!nh) return 0;
      let sc = 0;
      for (const qn of qNorms) {
        if (qn.length >= 2 && nh.includes(qn)) sc += 20;
      }
      for (const tk of tokenArr) {
        if (tk.length >= 3 && nh.includes(tk)) sc += 6;
        else if (tk.length === 2 && nh.includes(tk)) sc += 2;
      }
      return sc;
    };

    const results = [];
    const data = window.STUDY_DATA || { subjects: [] };
    const subs = data.subjects || [];

    // 1. Subjects, files, lectures, sheets, formulas & questions
    for (const s of subs) {
      if (spotSubjectFilter !== 'all' && s.id !== spotSubjectFilter) continue;
      const subjLabel = s.enTitle || s.title;

      const sScore = scoreHay(`${s.enTitle || ''} ${s.title || ''} ${s.code || ''}`);
      if (sScore >= 6) {
        results.push({
          score: sScore + 18,
          kind: 'subject',
          badge: 'مادة',
          subjLabel,
          subjId: s.id,
          title: s.enTitle || s.title,
          snippetHtml: esc(s.title || '')
        });
      }

      for (const group of ['headlineDocs', 'lectures', 'assignments']) {
        for (const it of (s[group] || [])) {
          const hay = `${it.title || ''} ${it.ar || ''} ${it.pdfUrl || ''}`;
          const fScore = scoreHay(hay);
          if (fScore >= 6) {
            results.push({
              score: fScore + 12,
              kind: 'file',
              badge: group === 'assignments' ? 'شيت / بنك' : group === 'lectures' ? 'محاضرة' : 'ملف رئيسي',
              subjLabel,
              subjId: s.id,
              title: it.title || '',
              snippetHtml: buildSnippet(it.ar || it.title || '', hlArr),
              item: it,
              page: 1
            });
          }
        }
      }

      for (const fc of (s.formulas || [])) {
        for (const it of (fc.items || [])) {
          const hay = `${fc.title || ''} ${fc.tag || ''} ${it.name || ''} ${it.en || ''} ${it.eq || ''}`;
          const fmScore = scoreHay(hay);
          if (fmScore >= 8) {
            const eqFormatted = window.RSL_UTILS && window.RSL_UTILS.formatRichMath
              ? window.RSL_UTILS.formatRichMath(it.eq || '')
              : esc(it.eq || '');
            results.push({
              score: fmScore + 4,
              kind: 'formula',
              badge: 'قانون',
              subjLabel,
              subjId: s.id,
              title: `${it.en || it.name || fc.title || 'قانون'}`,
              snippetHtml: `${esc(it.name || '')} — <span dir="ltr">${eqFormatted}</span>`
            });
          }
        }
      }

      for (const qq of (s.questions || [])) {
        const hay = `${qq.q || ''} ${qq.idea || ''} ${qq.sheet || ''} ${(qq.opts || []).join(' ')}`;
        const qScore = scoreHay(hay);
        if (qScore >= 10) {
          results.push({
            score: qScore,
            kind: 'question',
            badge: qq.sheet ? `سؤال • ${qq.sheet}` : 'بنك الأسئلة',
            subjLabel,
            subjId: s.id,
            title: qq.q || '',
            snippetHtml: buildSnippet(qq.idea || (qq.opts || []).join(' | '), hlArr)
          });
        }
      }
    }

    // 2. Summaries (window.LECTURE_SUMMARIES)
    const sums = window.LECTURE_SUMMARIES || {};
    for (const [sid, lecs] of Object.entries(sums)) {
      if (spotSubjectFilter !== 'all' && sid !== spotSubjectFilter) continue;
      const sObj = findSubjectById(sid);
      const subjLabel = sObj ? (sObj.enTitle || sObj.title) : sid;
      for (const lec of (lecs || [])) {
        for (const pt of (lec.points || [])) {
          const hay = `${lec.title || ''} ${pt.en || ''} ${pt.ar || ''}`;
          const sc = scoreHay(hay);
          if (sc >= 10) {
            results.push({
              score: sc + 3,
              kind: 'summary',
              badge: `ملخص • ${lec.title || ''}`,
              subjLabel,
              subjId: sid,
              title: pt.ar || pt.en || lec.title || '',
              snippetHtml: buildSnippet(`${pt.en || ''} — ${pt.ar || ''}`, hlArr)
            });
          }
        }
      }
    }

    // 3. Glossary
    if (spotSubjectFilter === 'all') {
      for (const g of (window.RAILWAY_GLOSSARY || [])) {
        const hay = `${g.en || ''} ${g.ar || ''} ${g.def || ''} ${g.category || ''} ${(g.related || []).join(' ')}`;
        const sc = scoreHay(hay);
        if (sc >= 8) {
          results.push({
            score: sc + 2,
            kind: 'term',
            badge: 'قاموس',
            subjLabel: g.category || 'مصطلح هندسي',
            title: `${g.en} — ${g.ar}`,
            snippetHtml: buildSnippet(g.def || '', hlArr),
            term: g.en
          });
        }
      }
    }

    // 4. Full-Text 962-Page Index (window.RSL_DOCS_INDEX)
    if (Array.isArray(window.RSL_DOCS_INDEX)) {
      const seenDocPages = new Set();
      for (const doc of window.RSL_DOCS_INDEX) {
        if (spotSubjectFilter !== 'all' && doc.s !== spotSubjectFilter) continue;
        const sObj = findSubjectById(doc.s);
        const subjLabel = sObj ? (sObj.enTitle || sObj.title) : doc.s;
        let bestPages = [];
        const nameBonus = scoreHay(doc.n || '') > 0 ? 10 : 0;
        for (const [pgNum, pgText] of (doc.g || [])) {
          const pScore = scoreHay(pgText);
          if (pScore >= 8) {
            bestPages.push({ pScore: pScore + nameBonus, pgNum, pgText });
          }
        }
        bestPages.sort((a, b) => b.pScore - a.pScore);
        for (const bp of bestPages.slice(0, 2)) {
          const key = `${doc.p}#${bp.pgNum}`;
          if (seenDocPages.has(key)) continue;
          seenDocPages.add(key);
          const matched = findStudyItemByPath(doc.p, doc.s);
          const itemObj = matched
            ? matched.item
            : { title: doc.n, pdfUrl: doc.p, previewPrefix: null, pageCount: 0 };
          results.push({
            score: bp.pScore + 6,
            kind: 'doc-page',
            badge: `صفحة ${bp.pgNum}`,
            subjLabel,
            subjId: doc.s,
            title: itemObj.title || doc.n,
            snippetHtml: buildSnippet(bp.pgText, hlArr),
            item: itemObj,
            page: bp.pgNum
          });
        }
      }
    }

    results.sort((a, b) => b.score - a.score);
    const dedup = [];
    const seen = new Set();
    for (const r of results) {
      const k = `${r.kind}|${r.subjId || ''}|${spotNorm(r.title).slice(0, 50)}|${r.page || ''}`;
      if (seen.has(k)) continue;
      seen.add(k);
      dedup.push(r);
      if (dedup.length >= 28) break;
    }
    return dedup;
  }

  function renderSpotResultCards(list, storeArray) {
    return list.map((r) => {
      const idx = storeArray.length;
      storeArray.push(r);
      let actionLabel = 'فتح';
      if (r.kind === 'term') actionLabel = 'عرض';
      else if (r.kind === 'subject' || r.kind === 'summary' || r.kind === 'question' || r.kind === 'formula') actionLabel = 'افتح المادة';
      return `
        <div class="rsl-spot-item">
          <div class="rsl-spot-item-main">
            <div class="rsl-spot-item-top">
              <span class="rsl-spot-subj-badge">${esc(r.subjLabel || '')}</span>
              <span class="rsl-spot-kind-badge">${esc(r.badge || '')}</span>
            </div>
            <div class="rsl-spot-item-title" dir="auto">${esc(r.title || '')}</div>
            ${r.snippetHtml ? `<div class="rsl-spot-snippet">${r.snippetHtml}</div>` : ''}
          </div>
          <button type="button" class="dash-chip continue-btn" data-spot-idx="${idx}">${actionLabel}</button>
        </div>
      `;
    }).join('');
  }

  function ensureAiSearchModal() {
    let modal = document.getElementById('rsl-ai-search-modal');
    if (modal) return modal;

    const subs = (window.STUDY_DATA && window.STUDY_DATA.subjects) || [];
    modal = document.createElement('div');
    modal.id = 'rsl-ai-search-modal';
    modal.className = 'rsl-spot-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'البحث الذكي بالذكاء الاصطناعي');
    modal.innerHTML = `
      <div class="rsl-spot-card">
        <div class="rsl-spot-head">
          <span class="rsl-spot-ico" aria-hidden="true">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          </span>
          <input type="search" id="rsl-spot-input" class="rsl-spot-input" placeholder="اكتب أي كلمة أو فكرة فاكِرها من أي مادة… (مثلاً: المسمار اللي بيمسك القضيب، الرفع الجانبي، LWR)" autocomplete="off" />
          <button type="button" id="rsl-spot-clear" class="rsl-spot-clear" title="مسح" hidden>✕</button>
          <button type="button" id="rsl-spot-ai-btn" class="rsl-spot-ai-btn">✨ بحث بالـ AI</button>
          <button type="button" id="rsl-spot-close" class="rsl-spot-close" aria-label="إغلاق">Esc</button>
        </div>
        <div class="rsl-spot-meta">
          <div class="rsl-spot-filters" id="rsl-spot-filters">
            <button type="button" class="rsl-spot-pill active" data-spot-subj="all">كل المواد</button>
            ${subs.map((s) => `<button type="button" class="rsl-spot-pill" data-spot-subj="${esc(s.id)}">${esc(s.enTitle || s.title)}</button>`).join('')}
          </div>
          <span class="rsl-spot-status" id="rsl-spot-status">جاهز للبحث</span>
        </div>
        <div class="rsl-spot-body" id="rsl-spot-body">
          <div id="rsl-spot-ai-area"></div>
          <div id="rsl-spot-results"></div>
        </div>
        <div class="rsl-spot-foot">
          <span>اضغط <kbd>Enter</kbd> أو «بحث بالـ AI» عشان الذكاء الاصطناعي يحددلك المادة والمحاضرة بالظبط</span>
          <span><kbd>Ctrl+K</kbd> فتح سريع • <kbd>Esc</kbd> إغلاق</span>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const inp = modal.querySelector('#rsl-spot-input');
    const clearBtn = modal.querySelector('#rsl-spot-clear');
    const aiBtn = modal.querySelector('#rsl-spot-ai-btn');
    const closeBtn = modal.querySelector('#rsl-spot-close');
    const filters = modal.querySelector('#rsl-spot-filters');
    const body = modal.querySelector('#rsl-spot-body');

    const updateClear = () => { if (clearBtn) clearBtn.hidden = !inp.value; };

    inp.addEventListener('input', () => {
      updateClear();
      clearTimeout(spotDebounce);
      spotDebounce = setTimeout(() => renderSpotlightLocal(), 90);
    });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runSpotlightAiSearch();
      }
    });
    clearBtn.addEventListener('click', () => {
      inp.value = '';
      updateClear();
      modal.querySelector('#rsl-spot-ai-area').innerHTML = '';
      if (spotAbort) { try { spotAbort.abort(); } catch {} spotAbort = null; }
      renderSpotlightLocal();
      inp.focus();
    });
    aiBtn.addEventListener('click', () => runSpotlightAiSearch());
    closeBtn.addEventListener('click', closeAiSearchModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeAiSearchModal();
    });

    filters.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-spot-subj]');
      if (!pill) return;
      spotSubjectFilter = pill.dataset.spotSubj || 'all';
      filters.querySelectorAll('.rsl-spot-pill').forEach((p) => p.classList.toggle('active', p === pill));
      renderSpotlightLocal();
    });

    body.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-spot-chip]');
      if (chip) {
        inp.value = chip.dataset.spotChip;
        updateClear();
        renderSpotlightLocal();
        runSpotlightAiSearch();
        return;
      }
      const kwBtn = e.target.closest('[data-spot-kw]');
      if (kwBtn) {
        inp.value = kwBtn.dataset.spotKw;
        updateClear();
        renderSpotlightLocal();
        return;
      }
      const openBtn = e.target.closest('[data-spot-idx], [data-spot-ai-idx]');
      if (openBtn) {
        const r = openBtn.hasAttribute('data-spot-ai-idx')
          ? spotAiRelatedResults[parseInt(openBtn.dataset.spotAiIdx, 10)]
          : spotCurrentResults[parseInt(openBtn.dataset.spotIdx, 10)];
        if (!r) return;
        closeAiSearchModal();
        if ((r.kind === 'file' || r.kind === 'doc-page') && r.item && typeof window.RSL_OPEN_READER === 'function') {
          const url = r.item.externalUrl || r.item.pdfUrl;
          window.RSL_OPEN_READER({
            title: r.item.title || r.title,
            pdfUrl: url,
            subjectId: r.subjId,
            previewPrefix: r.item.previewPrefix || null,
            pageCount: r.item.pageCount || 0,
            isDrive: Boolean(r.item.externalUrl),
            externalUrl: r.item.externalUrl || '',
            page: r.page || window.RSL_FEATURES.getPosition(url)
          });
        } else if (r.kind === 'term') {
          openToolsModal('glossary');
          setTimeout(() => {
            const ginp = document.getElementById('rsl-gloss-q');
            if (ginp) { ginp.value = r.term; ginp.dispatchEvent(new Event('input')); }
          }, 40);
        } else if (r.subjId) {
          window.location.hash = `#subject/${r.subjId}`;
        }
      }
    });

    return modal;
  }

  function renderSpotlightLocal() {
    const modal = document.getElementById('rsl-ai-search-modal');
    if (!modal) return;
    const inp = modal.querySelector('#rsl-spot-input');
    const out = modal.querySelector('#rsl-spot-results');
    const aiArea = modal.querySelector('#rsl-spot-ai-area');
    const q = (inp.value || '').trim();

    spotCurrentResults = [];

    if (!q) {
      spotAiRelatedResults = [];
      if (aiArea) aiArea.innerHTML = '';
      out.innerHTML = `
        <div class="rsl-spot-empty-guide">
          <h4>ابحث بالمعنى أو بأي كلمة فاكِرها من المنهج</h4>
          <p>دوّر في كل المواد الـ 7، المحاضرات، الشيتات، صفحات الـ PDF، الملخصات، القوانين، وبنك الأسئلة. مش فاكر الاسم بالإنجليزي؟ اكتب وصفها بالعربي واضغط <b>بحث بالـ AI</b>!</p>
          <div class="rsl-spot-chips">
            ${SPOT_CHIPS.map((c) => `<button type="button" class="rsl-spot-chip" data-spot-chip="${esc(c)}">${esc(c)}</button>`).join('')}
          </div>
        </div>
      `;
      return;
    }

    const hits = runLocalSpotlightSearch(q);
    if (!hits.length) {
      out.innerHTML = `
        <div class="rsl-spot-empty-guide">
          <h4>مفيش تطابق حرفي لـ «${esc(q)}»</h4>
          <p>ممكن تكون كاتب وصف أو كلمة قريبة — اضغط <b>✨ بحث بالـ AI</b> عشان يفهم قصدك ويطلعلك المادة والمحاضرة بالظبط.</p>
          <button type="button" class="rsl-spot-ai-btn" data-spot-chip="${esc(q)}">✨ دوّر عليها بالذكاء الاصطناعي</button>
        </div>
      `;
      return;
    }

    const store = [];
    const cardsHtml = renderSpotResultCards(hits, store);
    spotCurrentResults = store;
    out.innerHTML = `
      <div class="rsl-spot-section-title">
        <span>نتائج فورية من المنهج (${hits.length})</span>
        <span>${Array.isArray(window.RSL_DOCS_INDEX) ? 'شامل نص المحاضرات' : 'جاري تحميل نص المحاضرات…'}</span>
      </div>
      <div class="rsl-spot-list" style="margin-top:8px;">${cardsHtml}</div>
    `;
  }

  async function runSpotlightAiSearch() {
    const modal = document.getElementById('rsl-ai-search-modal');
    if (!modal) return;
    const inp = modal.querySelector('#rsl-spot-input');
    const aiArea = modal.querySelector('#rsl-spot-ai-area');
    const aiBtn = modal.querySelector('#rsl-spot-ai-btn');
    const q = (inp.value || '').trim();
    if (!q) { inp.focus(); return; }

    const workerUrl = window.RSL_WORKER_URL || 'https://railway-ai.youssefelsaman2006.workers.dev';
    if (!workerUrl || !navigator.onLine) {
      aiArea.innerHTML = `
        <div class="rsl-spot-ai-box is-warn">
          <div class="rsl-spot-ai-head">⚡ وضع أوفلاين</div>
          <div class="rsl-spot-ai-body">أنت غير متصل بالإنترنت حالياً — البحث الفوري في المواد والملفات المحفوظة شغال تحت، وأول ما تتصل بالنت الذكاء الاصطناعي هيحددلك المادة والمحاضرة بدقة.</div>
        </div>
      `;
      return;
    }

    const cacheKey = `${spotSubjectFilter}|${spotNorm(q)}`;
    if (spotAiCache.has(cacheKey)) {
      renderSpotlightAiCard(aiArea, q, spotAiCache.get(cacheKey));
      return;
    }

    if (spotAbort) { try { spotAbort.abort(); } catch {} }
    spotAbort = new AbortController();
    const myAbort = spotAbort;

    aiBtn.disabled = true;
    aiArea.innerHTML = `
      <div class="rsl-spot-ai-box">
        <div class="rsl-spot-ai-head">✨ جاري البحث الذكي في الـ 7 مواد والمحاضرات…</div>
        <div class="rsl-spot-ai-body">بيدور على «${esc(q)}» وبيحدد المادة والمحاضرة والصفحة المناسبة…</div>
      </div>
    `;

    try {
      if (window.RSL_ASSISTANT && typeof window.RSL_ASSISTANT.ensureDocsIndexLoaded === 'function') {
        await window.RSL_ASSISTANT.ensureDocsIndexLoaded();
      }
      if (myAbort.signal.aborted) return;

      const subs = (window.STUDY_DATA && window.STUDY_DATA.subjects) || [];
      const subjectsRoster = subs.map((s) => `- ${s.enTitle || s.title} (${s.title})`).join('\n');
      const localHits = runLocalSpotlightSearch(q).slice(0, 10);
      const localCtx = localHits.map((h, i) => {
        const plain = h.snippetHtml ? h.snippetHtml.replace(/<[^>]+>/g, '') : '';
        return `[${i + 1}] المادة: ${h.subjLabel} | النوع: ${h.badge} | العنوان: ${h.title}${h.page ? ` | صفحة ${h.page}` : ''}\n${plain}`;
      }).join('\n\n');

      let fullDocCtx = '';
      if (window.RSL_ASSISTANT && typeof window.RSL_ASSISTANT.searchFullDocs === 'function') {
        const dm = window.RSL_ASSISTANT.searchFullDocs(q, spotSubjectFilter);
        fullDocCtx = window.RSL_ASSISTANT.formatFullDocContext(dm).slice(0, 7500);
      }

      const fullContext = `المواد الموجودة في المكتبة:\n${subjectsRoster}\n\nنتائج البحث المحلي:\n${localCtx || '(لا يوجد تطابق حرفي مباشر)'}\n\nمقتطفات من ملفات المحاضرات:\n${fullDocCtx || '(لا يوجد مقتطفات حرفية — اعتمد على فهمك الهندسي لتحديد المادة والمصطلح)'}`;

      const prompt = `أنت محرك بحث ذكي داخل مكتبة تكنولوجيا السكك الحديدية (الفرقة الثالثة).
الطالب بيدوّر عن الكلمة أو الفكرة دي: "${q}"${spotSubjectFilter !== 'all' ? ` (في مادة ${findSubjectById(spotSubjectFilter)?.enTitle || spotSubjectFilter})` : ''}.
مهمتك: رد بالعامية المصرية المختصرة والواضحة جداً بدون أي علامات دولار أو LaTeX في 3 سطور/نقاط مرتبة فقط:
1. المادة: (اسم المادة أو المواد من القائمة الحقيقية فقط)
2. الحاجة اللي بتدوّر عليها: (المصطلح العربي والإنجليزي + شرحها في سطر واحد بسيط)
3. مكانها في المنهج: (اذكر فقط اسم الملف/المحاضرة/الصفحة الموجودة في السياق المرفق، وماتألفش أي اسم ملف أو رقم صفحة مش موجود!)
وفي آخر سطر تماماً اكتب كلمات مفتاحية للبحث داخل الملفات بالشكل ده بالظبط:
KEYWORDS: term1, term2, term3`;

      const resp = await fetch(workerUrl.replace(/\/$/, ''), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: myAbort.signal,
        body: JSON.stringify({ question: prompt, context: fullContext, history: [] })
      });
      const data = await resp.json().catch(() => ({}));
      if (myAbort.signal.aborted) return;

      if (!resp.ok || !data.answer) {
        aiArea.innerHTML = `
          <div class="rsl-spot-ai-box is-warn">
            <div class="rsl-spot-ai-head">⚠️ تعذّر البحث الذكي مؤقتاً</div>
            <div class="rsl-spot-ai-body">${data.error === 'RATE_LIMIT' ? 'في ضغط مؤقت على الخطة المجانية — استنى ثواني وجرّب تاني.' : 'تأكد من الاتصال بالإنترنت أو جرّب تاني بعد شوية.'}</div>
          </div>
        `;
        return;
      }

      const rawAns = String(data.answer || '');
      let keywords = [];
      let cleanAns = rawAns;
      const kwMatch = rawAns.match(/(?:^|\n)\s*\*?\*?KEYWORDS\s*:\*?\*?\s*(.+)$/i);
      if (kwMatch) {
        keywords = kwMatch[1].split(/[,،|]+/).map((k) => k.trim().replace(/^["'`]+|["'`]+$/g, '')).filter((k) => k.length >= 2 && k.length <= 42).slice(0, 5);
        cleanAns = rawAns.slice(0, kwMatch.index).trim();
      }

      const payload = { answer: cleanAns, keywords };
      spotAiCache.set(cacheKey, payload);
      renderSpotlightAiCard(aiArea, q, payload);
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      aiArea.innerHTML = `
        <div class="rsl-spot-ai-box is-warn">
          <div class="rsl-spot-ai-head">⚠️ تعذّر الاتصال بالذكاء الاصطناعي</div>
          <div class="rsl-spot-ai-body">تحقق من الإنترنت وجرّب تضغط «بحث بالـ AI» تاني. النتائج الفورية تحت شغالة.</div>
        </div>
      `;
    } finally {
      if (spotAbort === myAbort) {
        spotAbort = null;
        aiBtn.disabled = false;
      }
    }
  }

  function renderSpotlightAiCard(aiArea, query, payload) {
    const formatted = window.RSL_UTILS && window.RSL_UTILS.formatRichMath
      ? window.RSL_UTILS.formatRichMath(payload.answer || '')
      : esc(payload.answer || '').replace(/\n/g, '<br>');

    const kws = payload.keywords || [];
    let relatedHtml = '';
    spotAiRelatedResults = [];

    if (kws.length) {
      const related = runLocalSpotlightSearch(query, kws);
      // Show top items not already identical to current displayed top local results
      const existingKeys = new Set(spotCurrentResults.map((r) => `${r.kind}|${r.title}|${r.page || ''}`));
      const fresh = related.filter((r) => !existingKeys.has(`${r.kind}|${r.title}|${r.page || ''}`)).slice(0, 6);
      if (fresh.length) {
        const tmp = [];
        const cards = fresh.map((r, i) => {
          tmp.push(r);
          const label = r.kind === 'term' ? 'عرض' : (r.kind === 'file' || r.kind === 'doc-page') ? 'فتح' : 'افتح المادة';
          return `
            <div class="rsl-spot-item">
              <div class="rsl-spot-item-main">
                <div class="rsl-spot-item-top">
                  <span class="rsl-spot-subj-badge">${esc(r.subjLabel || '')}</span>
                  <span class="rsl-spot-kind-badge">${esc(r.badge || '')}</span>
                </div>
                <div class="rsl-spot-item-title" dir="auto">${esc(r.title || '')}</div>
                ${r.snippetHtml ? `<div class="rsl-spot-snippet">${r.snippetHtml}</div>` : ''}
              </div>
              <button type="button" class="dash-chip continue-btn" data-spot-ai-idx="${i}">${label}</button>
            </div>
          `;
        }).join('');
        spotAiRelatedResults = tmp;
        relatedHtml = `
          <div class="rsl-spot-section-title" style="margin-top:12px;">
            <span>🎯 محاضرات وصفحات مرتبطة اكتشفها الذكاء الاصطناعي (${fresh.length})</span>
          </div>
          <div class="rsl-spot-list" style="margin-top:8px;">${cards}</div>
        `;
      }
    }

    aiArea.innerHTML = `
      <div class="rsl-spot-ai-box">
        <div class="rsl-spot-ai-head">
          <span>✨ نتيجة البحث الذكي عن «${esc(query)}»</span>
          <span class="rsl-badge">مدعوم بـ Gemini</span>
        </div>
        <div class="rsl-spot-ai-body">${formatted}</div>
        ${kws.length ? `
          <div class="rsl-spot-ai-kw">
            <span>كلمات بحث مقترحة:</span>
            ${kws.map((k) => `<button type="button" class="rsl-spot-kw-btn" data-spot-kw="${esc(k)}">${esc(k)}</button>`).join('')}
          </div>
        ` : ''}
      </div>
      ${relatedHtml}
    `;
  }

  function openAiSearchModal() {
    const modal = ensureAiSearchModal();
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    const inp = modal.querySelector('#rsl-spot-input');
    const status = modal.querySelector('#rsl-spot-status');
    renderSpotlightLocal();
    setTimeout(() => { inp && inp.focus(); }, 30);

    // Lazy-load 962-page full-text index across all 7 subjects
    if (Array.isArray(window.RSL_DOCS_INDEX)) {
      if (status) status.textContent = 'فهرس 7 مواد جاهز ✓';
    } else if (window.RSL_ASSISTANT && typeof window.RSL_ASSISTANT.ensureDocsIndexLoaded === 'function') {
      if (status) status.textContent = 'جاري تحميل فهرس المحاضرات…';
      window.RSL_ASSISTANT.ensureDocsIndexLoaded().then(() => {
        if (status) status.textContent = Array.isArray(window.RSL_DOCS_INDEX) ? 'فهرس 7 مواد جاهز ✓' : 'بحث محلي سريع';
        if (modal.classList.contains('open') && inp && inp.value.trim()) {
          renderSpotlightLocal();
        }
      });
    } else {
      if (status) status.textContent = 'بحث محلي سريع';
    }
  }

  function closeAiSearchModal() {
    const modal = document.getElementById('rsl-ai-search-modal');
    if (!modal || !modal.classList.contains('open')) return;
    if (spotAbort) { try { spotAbort.abort(); } catch {} spotAbort = null; }
    modal.classList.remove('open');
    if (!document.querySelector('.modal-backdrop.open')) {
      document.body.style.overflow = '';
    }
  }

  /* ---------------- Boot ---------------- */
  document.addEventListener('DOMContentLoaded', () => {
    const themeBtn = document.getElementById('rsl-theme-btn');
    if (themeBtn) {
      applyTheme(document.documentElement.getAttribute('data-theme') || 'light');
      themeBtn.addEventListener('click', () => {
        const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(next);
      });
    }

    document.getElementById('rsl-search-btn')?.addEventListener('click', () => openAiSearchModal());
    document.getElementById('rsl-gloss-btn')?.addEventListener('click', () => openToolsModal('glossary'));
    document.getElementById('rsl-fc-btn')?.addEventListener('click', () => openToolsModal('flashcards'));
    document.getElementById('rsl-formulas-btn')?.addEventListener('click', () => openToolsModal('formulas'));
    document.getElementById('rsl-tools-close')?.addEventListener('click', closeToolsModal);
    document.getElementById('rsl-tools-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'rsl-tools-modal') closeToolsModal();
    });

    // Ctrl+K / Cmd+K shortcut for Large AI Spotlight Search
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openAiSearchModal();
      } else if (e.key === 'Escape') {
        closeAiSearchModal();
        closeToolsModal();
      }
    });

    // Bookmark button inside Reader Modal
    document.getElementById('reader-bookmark')?.addEventListener('click', () => {
      const cur = window.RSL_CURRENT_READER;
      if (!cur || !cur.pdfUrl) return;
      const added = window.RSL_FEATURES.toggleBookmark(cur);
      const b = document.getElementById('reader-bookmark');
      if (b) b.textContent = added ? '★ محفوظ' : '☆ مفضلة';
      renderDashboard();
    });

    // Register Service Worker (GitHub Pages compatible relative path)
    if ('serviceWorker' in navigator && /^https?:$/i.test(window.location.protocol)) {
      navigator.serviceWorker.register('./service-worker.js').catch(() => {});
    }

    renderDashboard();
  });
})();
