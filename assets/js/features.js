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
    if (btn) btn.textContent = t === 'dark' ? '☀️ فاتح' : '🌙 داكن';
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
    openToolsModal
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

    document.getElementById('rsl-search-btn')?.addEventListener('click', () => openToolsModal('search'));
    document.getElementById('rsl-gloss-btn')?.addEventListener('click', () => openToolsModal('glossary'));
    document.getElementById('rsl-fc-btn')?.addEventListener('click', () => openToolsModal('flashcards'));
    document.getElementById('rsl-formulas-btn')?.addEventListener('click', () => openToolsModal('formulas'));
    document.getElementById('rsl-tools-close')?.addEventListener('click', closeToolsModal);
    document.getElementById('rsl-tools-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'rsl-tools-modal') closeToolsModal();
    });

    // Ctrl+K / Cmd+K shortcut for Advanced Search
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openToolsModal('search');
      } else if (e.key === 'Escape') {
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
