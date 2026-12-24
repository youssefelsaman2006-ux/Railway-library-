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

  const KEYS = {
    THEME: 'rsl_theme_v1',
    RECENT: 'rsl_recent_v1',
    BOOKMARKS: 'rsl_bookmarks_v1',
    NOTES: 'rsl_notes_v1',
    POSITIONS: 'rsl_positions_v1',
    FLASHCARDS: 'rsl_flashcards_v1',
    HISTORY: 'rsl_exam_history_v1',
    PROGRESS: 'rsl_progress_v1',
    EXAM_SCORES: 'rsl_exam_scores_v1',
    QUIZ_SCORES: 'rsl_quiz_scores_v1'
  };

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const val = JSON.parse(raw);
      return val == null ? fallback : val;
    } catch { return fallback; }
  }

  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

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
    const prog = readJSON(KEYS.PROGRESS, {});
    let done = 0, total = 0, qTotal = 0;
    for (const s of data.subjects) {
      const items = [...(s.headlineDocs || []), ...(s.lectures || []), ...(s.assignments || [])];
      total += items.length;
      qTotal += (s.questions || []).length;
      const sp = prog[s.id] || {};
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
    const fcDue = readJSON(KEYS.FLASHCARDS, []).filter((c) => !c.due || c.due <= Date.now()).length;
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
      const cache = await caches.open('rsl-files-v2');
      const keys = await cache.keys();
      const shell = await caches.open('rsl-shell-v2');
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

  /* ---- Tab 5: Arabic-English Railway Dictionary ---- */
  function renderGlossaryTab(el) {
    const gloss = window.RAILWAY_GLOSSARY || [];
    el.innerHTML = `
      <input type="search" id="rsl-gloss-q" class="rsl-search-input" placeholder="ابحث بمصطلح إنجليزي أو عربي..." />
      <p style="font-size:0.78rem;opacity:0.72;margin:0 0 10px;">عدد المصطلحات الموثقة من ملفات المنهج: <b>${gloss.length}</b> مصطلح.</p>
      <div id="rsl-gloss-list" class="rsl-result-list"></div>
    `;
    const inp = el.querySelector('#rsl-gloss-q');
    const out = el.querySelector('#rsl-gloss-list');
    function draw() {
      const q = (inp.value || '').trim().toLowerCase();
      const filtered = gloss.filter((g) => !q || `${g.en} ${g.ar} ${g.def} ${g.category} ${(g.related || []).join(' ')}`.toLowerCase().includes(q));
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
            ${(g.related || []).map((rel) => `<button type="button" class="glossary-rel-btn" data-rel="${esc(rel)}">${esc(rel)}</button>`).join('')}
          </div>
        </div>
      `).join('') || `<p style="opacity:0.7;text-align:center;">لا توجد مصطلحات مطابقة.</p>`;
      out.querySelectorAll('[data-rel]').forEach((b) => {
        b.addEventListener('click', () => { inp.value = b.dataset.rel; draw(); });
      });
    }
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
      const payload = { version: 1, exportedAt: new Date().toISOString(), data: {} };
      for (const k of Object.values(KEYS)) payload.data[k] = readJSON(k, null);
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
          for (const k of Object.values(KEYS)) {
            if (bag[k] !== undefined && bag[k] !== null) writeJSON(k, bag[k]);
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

  /* ---- Tab 6: Flashcards with Simple Spaced Review ---- */
  function renderFlashcardsTab(el) {
    const cards = readJSON(KEYS.FLASHCARDS, []);
    const due = cards.map((c, idx) => ({ ...c, idx })).filter((c) => !c.due || c.due <= Date.now());
    const active = due[fcIndex % Math.max(1, due.length)];

    el.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        <input type="text" id="fc-front" class="rsl-search-input" style="margin:0;flex:1;min-width:160px;" placeholder="السؤال / المصطلح (الوجه)" />
        <input type="text" id="fc-back" class="rsl-search-input" style="margin:0;flex:1;min-width:160px;" placeholder="الإجابة (الظهر)" />
        <button type="button" class="dash-chip continue-btn" id="fc-add">+ إضافة بطاقة</button>
      </div>
      <p style="font-size:0.8rem;opacity:0.75;margin:0 0 10px;">إجمالي البطاقات: <b>${cards.length}</b> • مستحقة للمراجعة الآن: <b>${due.length}</b></p>
      ${active ? `
        <div class="fc-card" id="fc-flip">
          <small>${fcShowBack ? 'الإجابة (اضغط لقلب البطاقة)' : 'السؤال (اضغط لإظهار الإجابة)'}</small>
          <div>${esc(fcShowBack ? active.back : active.front)}</div>
        </div>
        ${fcShowBack ? `
          <div class="fc-rate-row">
            <button type="button" class="fc-rate-btn again" data-rate="again">صعب (راجع تاني)</button>
            <button type="button" class="fc-rate-btn good" data-rate="good">تمام (بعد يوم)</button>
            <button type="button" class="fc-rate-btn easy" data-rate="easy">سهل (بعد 3 أيام)</button>
          </div>
        ` : ''}
      ` : '<p style="text-align:center;opacity:0.75;padding:18px;">مفيش بطاقات مستحقة دلوقتي 🎉 — أضف بطاقاتك الخاصة أو راجعها بعدين.</p>'}
      ${cards.length ? `
        <div style="margin-top:16px;" class="rsl-result-list">
          ${cards.map((c, i) => `
            <div class="rsl-result-item">
              <div><strong>${esc(c.front)}</strong><small>${esc(c.back)}</small></div>
              <button type="button" class="dash-chip" data-fc-del="${i}">حذف</button>
            </div>
          `).join('')}
        </div>
      ` : ''}
    `;

    el.querySelector('#fc-add').addEventListener('click', () => {
      const front = (el.querySelector('#fc-front').value || '').trim();
      const back = (el.querySelector('#fc-back').value || '').trim();
      if (!front || !back) return;
      cards.push({ front, back, due: Date.now() });
      writeJSON(KEYS.FLASHCARDS, cards);
      fcShowBack = false;
      renderFlashcardsTab(el);
      renderDashboard();
    });
    el.querySelector('#fc-flip')?.addEventListener('click', () => { fcShowBack = !fcShowBack; renderFlashcardsTab(el); });
    el.querySelectorAll('[data-rate]').forEach((b) => {
      b.addEventListener('click', () => {
        const ms = b.dataset.rate === 'again' ? 60 * 1000 : b.dataset.rate === 'good' ? 24 * 3600 * 1000 : 3 * 24 * 3600 * 1000;
        cards[active.idx].due = Date.now() + ms;
        writeJSON(KEYS.FLASHCARDS, cards);
        fcShowBack = false;
        fcIndex++;
        renderFlashcardsTab(el);
        renderDashboard();
      });
    });
    el.querySelectorAll('[data-fc-del]').forEach((b) => {
      b.addEventListener('click', () => {
        cards.splice(parseInt(b.dataset.fcDel, 10), 1);
        writeJSON(KEYS.FLASHCARDS, cards);
        fcShowBack = false;
        renderFlashcardsTab(el);
        renderDashboard();
      });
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
    const cache = await caches.open('rsl-files-v2');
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
