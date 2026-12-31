/* =====================================================================
   مكتبة السكك الحديدية — Railway Engineering 3D Study Library
   100% Offline-ready Vanilla JS + localStorage + IndexedDB
   ===================================================================== */
(function () {
  'use strict';

  const DATA = window.STUDY_DATA || { meta: {}, subjects: [] };
  const STORE_KEY = 'railway_lib_progress_v1';
  const IDB_NAME = 'railway_library_db_v1';
  const IDB_STORE = 'user_pdfs';

  const state = {
    currentSubjectId: null,
    activePreviewIdx: 0,
    progress: loadProgress(),
    localFiles: [],
    reader: {
      title: '',
      pdfUrl: '',
      downloadName: '',
      previewPrefix: null,
      pageCount: 0,
      page: 1,
      mode: 'img',
      zoom: 100,
      blobUrl: null
    },
    exam: {
      subject: null,
      phase: 'setup',
      filter: 'all',
      count: 15,
      instant: true,
      pool: [],
      index: 0,
      answers: {},
      score: 0
    },
    bank: {
      subject: null,
      filter: 'all',
      query: '',
      revealAll: false
    },
    uploadTargetSubject: null,
    countdownTimer: null
  };

  /* ---------------- Utilities ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg, ms) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), ms || 2400);
  }

  function loadProgress() {
    try {
      let raw = null; try { raw = localStorage.getItem(STORE_KEY); } catch (_) {}
      const main = raw ? JSON.parse(raw) : {};
      let legRaw = null; try { legRaw = localStorage.getItem('rsl_progress_v1'); } catch (_) {}
      const leg = legRaw ? JSON.parse(legRaw) : null;
      if (leg && typeof leg === 'object' && !Array.isArray(leg)) {
        const out = { ...main };
        for (const sid of Object.keys(leg)) {
          if (leg[sid] && typeof leg[sid] === 'object') {
            out[sid] = { ...(leg[sid]), ...(out[sid] || {}) };
          }
        }
        return out;
      }
      return (main && typeof main === 'object' && !Array.isArray(main)) ? main : {};
    } catch (_) {
      return {};
    }
  }

  function saveProgress() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state.progress)); } catch (_) {}
  }

  function isDone(subjectId, itemId) {
    return Boolean(state.progress[subjectId] && state.progress[subjectId][itemId]);
  }

  function toggleDone(subjectId, itemId) {
    if (!state.progress[subjectId]) state.progress[subjectId] = {};
    state.progress[subjectId][itemId] = !state.progress[subjectId][itemId];
    saveProgress();
    return state.progress[subjectId][itemId];
  }

  function getSubject(id) {
    return DATA.subjects.find(s => s.id === id) || null;
  }

  function fmtBytes(bytes) {
    if (!bytes) return 'PDF';
    if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    return Math.max(1, Math.round(bytes / 1024)) + ' KB';
  }

  function getSubjectLocalFiles(subjectId) {
    return state.localFiles.filter(f => f.subjectId === subjectId);
  }

  function calcProgress(subject) {
    const builtIn = [
      ...(subject.headlineDocs || []).map(d => d.id),
      ...(subject.lectures || []).map(l => l.id),
      ...(subject.assignments || []).map(a => a.id)
    ];
    const custom = getSubjectLocalFiles(subject.id).map(f => f.id);
    const allIds = builtIn.concat(custom);
    const total = allIds.length;
    if (!total) return { done: 0, total: 0, pct: 0 };
    const done = allIds.filter(id => isDone(subject.id, id)).length;
    return { done, total, pct: Math.round((done / total) * 100) };
  }

  /* ---------------- IndexedDB Local PDF Storage ---------------- */
  function openDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('No IndexedDB'));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGetAll() {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const store = tx.objectStore(IDB_STORE);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return [];
    }
  }

  async function idbPut(record) {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbDelete(id) {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function handleAddLocalFiles(subjectId, fileList) {
    const files = Array.from(fileList || []).filter(f =>
      f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
    );
    if (!files.length) {
      showToast('من فضلك اختار ملفات PDF فقط');
      return;
    }
    let added = 0;
    for (const file of files) {
      const rec = {
        id: 'local_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        subjectId,
        name: file.name,
        size: file.size,
        addedAt: Date.now(),
        blob: file
      };
      try {
        await idbPut(rec);
        state.localFiles.push(rec);
        added++;
      } catch (err) {
        showToast('تعذّر حفظ الملف على المتصفح (تحقق من المساحة)');
      }
    }
    if (added > 0) {
      showToast(`تمت إضافة ${added} ملف PDF وحفظه أوفلاين ✓`);
      renderShelf();
      if (state.currentSubjectId === subjectId) {
        renderSubjectView(getSubject(subjectId));
      }
    }
  }

  async function handleDeleteLocalFile(fileId) {
    const rec = state.localFiles.find(f => f.id === fileId);
    if (!rec) return;
    if (!confirm(`حذف الملف "${rec.name}" من المكتبة المحلية؟`)) return;
    try {
      await idbDelete(fileId);
      state.localFiles = state.localFiles.filter(f => f.id !== fileId);
      if (state.progress[rec.subjectId]) {
        delete state.progress[rec.subjectId][fileId];
        saveProgress();
      }
      showToast('تم حذف الملف');
      renderShelf();
      if (state.currentSubjectId === rec.subjectId) {
        renderSubjectView(getSubject(rec.subjectId));
      }
    } catch (_) {
      showToast('حدث خطأ أثناء الحذف');
    }
  }

  /* ---------------- Subject Vector Illustrations ---------------- */
  function getSubjectSVG(type) {
    const icons = {
      mechanics: `
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="60" cy="60" r="46" stroke-dasharray="5 6" opacity="0.4"/>
          <line x1="20" y1="86" x2="100" y2="86" stroke-width="4.5"/>
          <polygon points="60,64 49,86 71,86" fill="currentColor" fill-opacity="0.22"/>
          <line x1="22" y1="54" x2="98" y2="66" stroke-width="4.5"/>
          <line x1="30" y1="26" x2="30" y2="52" stroke-width="3.6"/>
          <polyline points="23,44 30,53 37,44"/>
          <circle cx="92" cy="54" r="9" fill="currentColor" fill-opacity="0.18"/>
          <path d="M56 32 A22 22 0 0 1 78 44" stroke-dasharray="3 3"/>
          <polyline points="71,44 79,45 77,37"/>
          <text x="60" y="106" text-anchor="middle" fill="currentColor" stroke="none" font-size="13" font-weight="800" font-family="sans-serif">ΣM = 0</text>
        </svg>`,
      modernization: `
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="12" y1="24" x2="108" y2="24" stroke-width="2.5" opacity="0.75"/>
          <path d="M36 24 L46 42 L58 24 M46 42 L46 50" stroke-width="2.6"/>
          <path d="M18 82 L28 54 Q33 48 48 48 L92 48 Q103 48 106 60 L108 82 Z" fill="currentColor" fill-opacity="0.16" stroke-width="3.4"/>
          <rect x="34" y="57" width="16" height="12" rx="2.5" fill="currentColor" fill-opacity="0.32"/>
          <rect x="56" y="57" width="16" height="12" rx="2.5" fill="currentColor" fill-opacity="0.32"/>
          <rect x="78" y="57" width="16" height="12" rx="2.5" fill="currentColor" fill-opacity="0.32"/>
          <circle cx="38" cy="86" r="6" fill="currentColor" fill-opacity="0.3"/>
          <circle cx="88" cy="86" r="6" fill="currentColor" fill-opacity="0.3"/>
          <line x1="10" y1="95" x2="110" y2="95" stroke-width="3.6"/>
          <path d="M14 40 L26 40 M18 33 L28 33" stroke-width="2.4" opacity="0.7"/>
        </svg>`,
      welded: `
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M16 96 L48 22 M104 96 L72 22" stroke-width="4.2"/>
          <line x1="22" y1="84" x2="98" y2="84" stroke-width="3.2" opacity="0.75"/>
          <line x1="29" y1="68" x2="91" y2="68" stroke-width="3.2" opacity="0.75"/>
          <line x1="36" y1="52" x2="84" y2="52" stroke-width="3.2" opacity="0.75"/>
          <line x1="43" y1="36" x2="77" y2="36" stroke-width="3.2" opacity="0.75"/>
          <circle cx="60" cy="68" r="14" stroke-dasharray="4 3" fill="currentColor" fill-opacity="0.16"/>
          <path d="M60 56 L63 64 L71 64 L65 69 L67 76 L60 72 L53 76 L55 69 L49 64 L57 64 Z" fill="currentColor" fill-opacity="0.82" stroke="none"/>
        </svg>`,
      testing: `
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="16" y="24" width="88" height="58" rx="8" fill="currentColor" fill-opacity="0.14"/>
          <polyline points="24,56 38,56 45,38 53,72 62,32 70,64 78,56 96,56" stroke-width="3.6"/>
          <line x1="24" y1="96" x2="96" y2="96" stroke-width="4"/>
          <path d="M40 82 L40 96 M80 82 L80 96" stroke-width="3"/>
          <circle cx="92" cy="36" r="4" fill="currentColor"/>
        </svg>`,
      assembly: `
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="16" y1="96" x2="54" y2="20" stroke-width="4"/>
          <line x1="46" y1="96" x2="72" y2="20" stroke-width="4"/>
          <path d="M46 96 Q68 62 104 38" stroke-width="3.8"/>
          <path d="M22 96 Q54 68 96 52" stroke-width="3.2" stroke-dasharray="6 4"/>
          <circle cx="62" cy="68" r="10" fill="currentColor" fill-opacity="0.22"/>
          <rect x="28" y="84" width="38" height="8" rx="2" opacity="0.65"/>
        </svg>`,
      english: `
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 30 Q40 22 60 32 Q80 22 100 30 L100 88 Q80 80 60 90 Q40 80 20 88 Z" fill="currentColor" fill-opacity="0.16"/>
          <line x1="60" y1="32" x2="60" y2="90" stroke-width="2.8"/>
          <line x1="30" y1="46" x2="50" y2="44" stroke-width="2.6"/>
          <line x1="30" y1="58" x2="50" y2="56" stroke-width="2.6"/>
          <line x1="30" y1="70" x2="46" y2="68" stroke-width="2.6"/>
          <text x="80" y="64" text-anchor="middle" fill="currentColor" stroke="none" font-size="22" font-weight="900" font-family="sans-serif">Aa</text>
        </svg>`
    };
    return icons[type] || icons.mechanics;
  }

  /* ---------------- Hero Floating Papers ---------------- */
  function buildPapersField() {
    const field = $('#papers-field');
    if (!field) return;
    const sheets = [
      { top: '6%',  left: '4%',  w: 156, h: 204, rot: -16, op: 0.48, blur: 0.4, acc: 'rgba(214,53,40,0.55)', label: 'ΣH = 0, ΣV = 0', depth: 1.2 },
      { top: '12%', left: '20%', w: 122, h: 162, rot: 11,  op: 0.28, blur: 1.8, acc: 'rgba(15,139,117,0.55)', label: 'v = √(T/μ)', depth: 0.7 },
      { top: '8%',  left: '72%', w: 138, h: 182, rot: -9,  op: 0.34, blur: 1.2, acc: 'rgba(30,111,217,0.52)', label: 'P = A·E·α·ΔT', depth: 0.9 },
      { top: '5%',  left: '86%', w: 164, h: 214, rot: 18,  op: 0.50, blur: 0.2, acc: 'rgba(217,144,24,0.56)', label: '1 kgf = 9.81 N', depth: 1.3 },
      { top: '42%', left: '2%',  w: 168, h: 216, rot: 12,  op: 0.42, blur: 0.5, acc: 'rgba(123,63,184,0.52)', label: 'M = F × d⊥', depth: 1.0 },
      { top: '48%', left: '84%', w: 152, h: 200, rot: -14, op: 0.44, blur: 0.5, acc: 'rgba(15,139,117,0.58)', label: 'h = 11.8 V²/R', depth: 1.1 },
      { top: '74%', left: '12%', w: 144, h: 190, rot: -11, op: 0.36, blur: 1.0, acc: 'rgba(214,53,40,0.50)', label: 'ȳ = 4r / 3π', depth: 0.8 },
      { top: '76%', left: '70%', w: 148, h: 194, rot: 9,   op: 0.36, blur: 0.9, acc: 'rgba(30,111,217,0.52)', label: 'Fa = 277.8 Me α', depth: 0.85 },
      { top: '68%', left: '30%', w: 112, h: 150, rot: 22,  op: 0.18, blur: 2.2, acc: 'rgba(217,144,24,0.48)', label: 'Lami Theorem', depth: 0.5 },
      { top: '22%', left: '62%', w: 108, h: 144, rot: -22, op: 0.16, blur: 2.4, acc: 'rgba(123,63,184,0.46)', label: '4M4T • EMU', depth: 0.5 }
    ];
    field.innerHTML = sheets.map(s => `
      <div class="paper-sheet" data-depth="${s.depth}" data-rot="${s.rot}"
           style="top:${s.top};left:${s.left};--pw:${s.w}px;--ph:${s.h}px;--rot:${s.rot}deg;--op:${s.op};--blur:${s.blur}px;--p-acc:${s.acc}">
        <div class="pl title"></div>
        <div class="pl accent"></div>
        <div class="pl med"></div>
        <div class="pl"></div>
        <div class="pl short"></div>
        <div class="pdiag">${esc(s.label)}</div>
        <div class="pl" style="margin-top:10px"></div>
        <div class="pl med"></div>
      </div>
    `).join('');

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      let raf = null;
      window.addEventListener('pointermove', (e) => {
        if ($('#view-home').classList.contains('is-hidden')) return;
        const nx = (e.clientX / window.innerWidth) - 0.5;
        const ny = (e.clientY / window.innerHeight) - 0.5;
        if (raf) return;
        raf = requestAnimationFrame(() => {
          $$('.paper-sheet', field).forEach(el => {
            const d = parseFloat(el.dataset.depth || '1');
            const rot = parseFloat(el.dataset.rot || '0');
            el.style.transform = `translate3d(${(-nx * 26 * d).toFixed(1)}px, ${(-ny * 18 * d).toFixed(1)}px, 0) rotate(${(rot + nx * 2.5).toFixed(2)}deg)`;
          });
          raf = null;
        });
      }, { passive: true });
    }
  }

  const EXAM_SCORES_KEY = 'rsl_exam_scores_v1';
  function loadExamScores() {
    try { return JSON.parse(localStorage.getItem(EXAM_SCORES_KEY) || '{}') || {}; }
    catch { return {}; }
  }
  const QUIZ_SCORES_KEY = 'rsl_quiz_scores_v1';

  function loadQuizScores() {
    try { const v = JSON.parse(localStorage.getItem(QUIZ_SCORES_KEY) || '{}'); return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; } catch { return {}; }
  }

  function saveQuizScore(subjectId, sheetKey, correct, total) {
    if (!total || sheetKey === 'all') return;
    const all = loadQuizScores();
    const k = `${subjectId}::${sheetKey}`;
    const pct = Math.round((correct / total) * 100);
    const prev = all[k];
    all[k] = {
      correct, total, pct,
      best: prev ? Math.max(prev.best || 0, pct) : pct,
      attempts: prev ? (prev.attempts || 0) + 1 : 1,
      ts: Date.now()
    };
    try { localStorage.setItem(QUIZ_SCORES_KEY, JSON.stringify(all)); } catch {}
  }

  function filterQuestions(allQs, filterKey) {
    if (!filterKey || filterKey === 'all') return allQs;
    if (filterKey.startsWith('__prefix:')) {
      const pref = filterKey.slice('__prefix:'.length);
      return allQs.filter(q => (q.sheet || '').startsWith(pref));
    }
    return allQs.filter(q => q.sheet === filterKey);
  }

  function filterDisplayLabel(filterKey) {
    if (!filterKey || filterKey === 'all') return 'كل المنهج';
    if (filterKey.startsWith('__prefix:')) return filterKey.slice('__prefix:'.length) + ' (الكل)';
    return filterKey;
  }

  function saveExamScore(subjectId, correct, total) {
    if (!subjectId || !total) return;
    const pct = Math.round((correct / total) * 100);
    const all = loadExamScores();
    const prev = all[subjectId] || { bestPct: 0, attempts: 0 };
    all[subjectId] = {
      lastPct: pct,
      bestPct: Math.max(prev.bestPct || 0, pct),
      lastCorrect: correct,
      lastTotal: total,
      attempts: (prev.attempts || 0) + 1,
      updatedAt: new Date().toISOString()
    };
    try { localStorage.setItem(EXAM_SCORES_KEY, JSON.stringify(all)); } catch {}
    renderEvalPanel();
  }
  function renderEvalPanel() {
    const panel = $('#eval-panel');
    if (!panel) return;
    const scores = loadExamScores();
    const visSubjs = getVisibleSubjects();
    const totalSubj = visSubjs.length;
    const testedSubj = visSubjs.filter(s => scores[s.id]).length;
    const avgBest = testedSubj
      ? Math.round(visSubjs.reduce((acc, s) => acc + (scores[s.id]?.bestPct || 0), 0) / testedSubj)
      : 0;

    const cards = visSubjs.map(s => {
      const prog = calcProgress(s);
      const sc = scores[s.id];
      const qLen = (s.questions || []).length;
      let statusCls = 'none', statusText = 'لسه ما امتحنتش';
      if (sc) {
        if (sc.bestPct >= 85) { statusCls = 'high'; statusText = 'جاهز 💪'; }
        else if (sc.bestPct >= 65) { statusCls = 'mid'; statusText = 'كويس — راجع الغلط'; }
        else { statusCls = 'low'; statusText = 'محتاج مراجعة ⚡'; }
      }
      return `
        <div class="eval-card" style="--ec:${s.color}">
          <div class="eval-card-top">
            <div class="eval-card-names">
              <strong>${esc(s.enTitle)}</strong>
              <small>${esc(s.title)}</small>
            </div>
            <span class="eval-badge eval-badge-${statusCls}">${statusText}</span>
          </div>
          <div class="eval-metrics">
            <div class="eval-metric">
              <span>أعلى درجة</span>
              <b class="tabular">${sc ? sc.bestPct + '%' : '—'}</b>
            </div>
            <div class="eval-metric">
              <span>المحاولات</span>
              <b class="tabular">${sc ? sc.attempts : 0}</b>
            </div>
            <div class="eval-metric">
              <span>المذاكرة</span>
              <b class="tabular">${prog.pct}%</b>
            </div>
          </div>
          <div class="eval-bar"><span style="width:${sc ? sc.bestPct : 0}%"></span></div>
          <div class="eval-actions">
            ${qLen ? `<button type="button" class="eval-btn" data-eval-exam="${esc(s.id)}">ابدأ الامتحان (${qLen} سؤال) ←</button>` : ''}
            <button type="button" class="eval-btn ghost" data-eval-open="${esc(s.id)}">افتح المادة</button>
          </div>
        </div>
      `;
    }).join('');

    panel.innerHTML = `
      <div class="eval-head">
        <div>
          <h3>تقييم مستواك (${totalSubj} مواد)</h3>
          <span>كل امتحان تحلّه درجتك بتتحفظ تلقائيًا على جهازك وتقدر تعيد الأسئلة الغلط بس</span>
        </div>
        <div class="eval-summary-pills tabular">
          <span>اختبرت: <b>${testedSubj} / ${totalSubj}</b></span>
          <span>متوسط أعلى درجاتك: <b>${testedSubj ? avgBest + '%' : '—'}</b></span>
        </div>
      </div>
      <div class="eval-grid">${cards}</div>
    `;

    $$('[data-eval-open]', panel).forEach(b => b.addEventListener('click', () => openSubject(b.dataset.evalOpen)));
    $$('[data-eval-exam]', panel).forEach(b => b.addEventListener('click', () => {
      const s = DATA.subjects.find(x => x.id === b.dataset.evalExam);
      if (s) openExamModal(s);
    }));
  }


  /* ---------------- Branch Filter (Electrical / Mechanical / All) ---------------- */
  const BRANCH_KEY = 'rsl_branch_v1';
  const WRONG_KEY = 'rsl_wrong_qs_v1';
  const NOTIF_KEY = 'rsl_exam_notif_v1';

  function getBranch() {
    try {
      const v = localStorage.getItem(BRANCH_KEY) || 'all';
      if (v === 'electric') return 'electrical';
      if (v === 'diesel') return 'mechanical';
      return v;
    } catch { return 'all'; }
  }
  function setBranch(b) {
    try { localStorage.setItem(BRANCH_KEY, b); } catch {}
    window.RSL_BRANCH = b;
  }
  window.RSL_BRANCH = getBranch();

  function isSubjectInBranch(subjectId, branch) {
    const b = branch || getBranch();
    if (b === 'electrical') return subjectId !== 'diesel-injection';
    if (b === 'mechanical') return subjectId !== 'modernization';
    return true;
  }
  function getVisibleSubjects() {
    return (DATA.subjects || []).filter((s) => isSubjectInBranch(s.id));
  }
  function getVisibleSchedule() {
    return (DATA.meta.examSchedule || []).filter((ex) => isSubjectInBranch(ex.subjectId));
  }
  window.RSL_GET_VISIBLE_SUBJECTS = getVisibleSubjects;

  function updateTopbarCount() {
    const el = $('#topbar-subj-count');
    if (el) {
      const n = getVisibleSubjects().length;
      el.textContent = `الـ ${n} مواد`;
    }
  }

  function renderBranchBar() {
    const bar = $('#branch-filter-bar');
    if (!bar) return;
    const b = getBranch();
    bar.innerHTML = `
      <button type="button" class="branch-pill ${b === 'all' ? 'active' : ''}" data-branch="all">الكل (7)</button>
      <button type="button" class="branch-pill ${b === 'electrical' ? 'active' : ''}" data-branch="electrical">⚡ شعبة كهرباء (6)</button>
      <button type="button" class="branch-pill ${b === 'mechanical' ? 'active' : ''}" data-branch="mechanical">⚙️ شعبة ميكانيكا (6)</button>
    `;
    bar.querySelectorAll('[data-branch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setBranch(btn.dataset.branch);
        updateTopbarCount();
        renderBranchBar();
        renderShelf();
        startCountdown();
        renderEvalPanel();
      });
    });
  }

  /* ---------------- Persistent Wrong Answers per Subject ---------------- */
  function loadWrongMap() {
    try { return JSON.parse(localStorage.getItem(WRONG_KEY) || '{}') || {}; } catch { return {}; }
  }
  function saveWrongMap(map) {
    try { localStorage.setItem(WRONG_KEY, JSON.stringify(map)); } catch {}
  }
  function getWrongKeys(subjectId) {
    const m = loadWrongMap();
    return Array.isArray(m[subjectId]) ? m[subjectId] : [];
  }
  function qStableKey(q) {
    return String(q.q || '').trim().slice(0, 120);
  }
  function recordExamMistakes(subjectId, pool, answers) {
    const map = loadWrongMap();
    const set = new Set(Array.isArray(map[subjectId]) ? map[subjectId] : []);
    pool.forEach((q, idx) => {
      const k = qStableKey(q);
      if (!k) return;
      if (answers[idx] === q.ans) set.delete(k);
      else set.add(k);
    });
    map[subjectId] = Array.from(set);
    saveWrongMap(map);
  }

  /* ---------------- Exam Notifications & .ics Calendar Export ---------------- */
  function pad2(n) { return String(n).padStart(2, '0'); }
  function toIcsUtc(iso) {
    const d = new Date(iso);
    return d.getUTCFullYear() + pad2(d.getUTCMonth()+1) + pad2(d.getUTCDate()) + 'T' +
           pad2(d.getUTCHours()) + pad2(d.getUTCMinutes()) + '00Z';
  }
  function downloadExamIcs() {
    const sched = getVisibleSchedule();
    if (!sched.length) return;
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Railway Study Library//Exams//AR',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:امتحانات السكك الحديدية - ترم أول 2026/2027'
    ];
    const nowStamp = toIcsUtc(new Date().toISOString());
    sched.forEach((ex, i) => {
      const summary = `${ex.title} (${ex.ar})`;
      lines.push(
        'BEGIN:VEVENT',
        `UID:rsl-exam-${ex.subjectId}-${i}@railway-library`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${toIcsUtc(ex.start)}`,
        `DTEND:${toIcsUtc(ex.end || ex.start)}`,
        `SUMMARY:${summary}`,
        `LOCATION:${ex.hall || ''}`,
        `DESCRIPTION:امتحان الفاينل - ${ex.title} - ${ex.timeLabel} - ${ex.hall}`,
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:تذكير: غداً امتحان ${ex.title}`,
        'TRIGGER:-P1D',
        'END:VALARM',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:تذكير: امتحان ${ex.title} بعد ساعتين!`,
        'TRIGGER:-PT2H',
        'END:VALARM',
        'END:VEVENT'
      );
    });
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `railway-exams-${getBranch()}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('تم تحميل جدول الامتحانات (.ics) — افتحه ليضيف تذكيرات على تليفونك 📅');
  }

  function sendLocalNotification(title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const opts = {
      body,
      icon: 'apple-touch-icon.png',
      badge: 'favicon-32.png',
      dir: 'rtl',
      lang: 'ar',
      tag: 'rsl-exam-reminder'
    };
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready.then((reg) => {
        if (reg && reg.showNotification) reg.showNotification(title, opts);
        else new Notification(title, opts);
      }).catch(() => { try { new Notification(title, opts); } catch {} });
    } else {
      try { new Notification(title, opts); } catch {}
    }
  }

  function checkUpcomingExamAlert() {
    try {
      if (localStorage.getItem(NOTIF_KEY) !== '1') return;
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const now = Date.now();
      const next = getVisibleSchedule()
        .map((ex) => ({ ex, startMs: new Date(ex.start).getTime() }))
        .filter((o) => o.startMs > now)
        .sort((a, b) => a.startMs - b.startMs)[0];
      if (!next) return;
      const diffHours = (next.startMs - now) / (3600 * 1000);
      const stampKey = `rsl_notif_sent_${next.ex.subjectId}_${new Date().toDateString()}`;
      if (diffHours <= 48 && !localStorage.getItem(stampKey)) {
        localStorage.setItem(stampKey, '1');
        const whenTxt = diffHours <= 24
          ? `بعد حوالي ${Math.max(1, Math.round(diffHours))} ساعة`
          : `يوم ${next.ex.day} ${next.ex.dateLabel}`;
        sendLocalNotification(
          `⏰ تذكير امتحان: ${next.ex.title}`,
          `${whenTxt} • ${next.ex.timeLabel} • ${next.ex.hall}`
        );
      }
    } catch {}
  }

  async function enableExamNotifications() {
    if (!('Notification' in window)) {
      showToast('متصفحك لا يدعم الإشعارات — حمّل ملف التقويم (.ics) كبديل مضمون');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      try { localStorage.setItem(NOTIF_KEY, '1'); } catch {}
      showToast('تم تفعيل إشعارات الامتحانات 🔔');
      const next = getVisibleSchedule()
        .map((ex) => ({ ex, startMs: new Date(ex.start).getTime() }))
        .filter((o) => o.startMs > Date.now())
        .sort((a, b) => a.startMs - b.startMs)[0];
      sendLocalNotification(
        '✅ إشعارات مكتبة السكك الحديدية مفعّلة',
        next ? `الامتحان الجاي: ${next.ex.title} (${next.ex.day} ${next.ex.dateLabel})` : 'كل التوفيق في امتحاناتك!'
      );
      renderExamSchedule();
    } else {
      showToast('لم يتم السماح بالإشعارات — تقدر تحمّل ملف التقويم (.ics) بدلاً منها');
    }
  }

  /* ---------------- Countdown Timer (Auto-Advancing Exam Schedule) ---------------- */
  function renderExamSchedule() {
    const panel = $('#exam-schedule-panel');
    const sched = getVisibleSchedule();
    if (!panel || !sched.length) return;
    const now = Date.now();
    let nextAssigned = false;

    const rows = sched.map(ex => {
      const startMs = new Date(ex.start).getTime();
      const endMs = new Date(ex.end || ex.start).getTime();
      let stateCls = 'upcoming';
      let stateLabel = 'قادم';
      if (now >= endMs) {
        stateCls = 'done';
        stateLabel = 'خلص ✓';
      } else if (now >= startMs && now < endMs) {
        stateCls = 'live';
        stateLabel = 'شغّال الآن';
        nextAssigned = true;
      } else if (!nextAssigned) {
        stateCls = 'next';
        stateLabel = 'القادم';
        nextAssigned = true;
      }
      return `
        <tr class="es-row es-${stateCls}" data-open-subj="${esc(ex.subjectId)}" tabindex="0" role="button">
          <td class="es-status"><span class="es-badge es-badge-${stateCls}">${stateLabel}</span></td>
          <td class="es-subj"><strong class="es-en-main">${esc(ex.title)}</strong><small class="es-ar-sub">${esc(ex.ar)}</small></td>
          <td class="es-date tabular">${esc(ex.day)} ${esc(ex.dateLabel)}</td>
          <td class="es-time tabular">${esc(ex.timeLabel)}</td>
          <td class="es-hall">${esc(ex.hall)}</td>
        </tr>
      `;
    }).join('');

    panel.innerHTML = `
      <div class="es-head">
        <h3>جدول امتحانات الفاينل — برنامج السكك الحديدية</h3>
        <span>العداد فوق بيتحوّل تلقائيًا للامتحان اللي بعده أول ما كل امتحان يخلص</span>
        <div class="es-actions-row">
          <button type="button" class="dash-chip ${localStorage.getItem(NOTIF_KEY) === '1' && ('Notification' in window) && Notification.permission === 'granted' ? 'continue-btn' : ''}" id="btn-exam-notif">
            ${localStorage.getItem(NOTIF_KEY) === '1' && ('Notification' in window) && Notification.permission === 'granted' ? '🔔 الإشعارات مفعّلة' : '🔔 فعّل إشعارات الامتحانات'}
          </button>
          <button type="button" class="dash-chip" id="btn-exam-ics">📅 أضف الجدول للتقويم (.ics)</button>
        </div>
      </div>
      <div class="es-table-wrap">
        <table class="es-table">
          <thead>
            <tr>
              <th>الحالة</th>
              <th>المادة</th>
              <th>اليوم والتاريخ</th>
              <th>الموعد</th>
              <th>القاعات</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;

    panel.querySelector('#btn-exam-notif')?.addEventListener('click', (e) => { e.stopPropagation(); enableExamNotifications(); });
    panel.querySelector('#btn-exam-ics')?.addEventListener('click', (e) => { e.stopPropagation(); downloadExamIcs(); });
    panel.querySelectorAll('[data-open-subj]').forEach(tr => {
      const go = () => openSubject(tr.dataset.openSubj);
      tr.addEventListener('click', go);
      tr.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
      });
    });
  }

  function startCountdown() {
    const labelEl = $('#cd-label');
    const unitsEl = $('#cd-units');
    if (!unitsEl) return;

    const sched = getVisibleSchedule().slice().sort(
      (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()
    );
    let lastActiveKey = null;

    function tick() {
      const now = Date.now();
      let active = null;
      let mode = 'upcoming';

      if (sched.length) {
        for (const ex of sched) {
          const sMs = new Date(ex.start).getTime();
          const eMs = new Date(ex.end || ex.start).getTime();
          if (now >= sMs && now < eMs) {
            active = ex;
            mode = 'live';
            break;
          }
          if (now < sMs) {
            active = ex;
            mode = 'upcoming';
            break;
          }
        }
        if (!active) mode = 'finished';
      } else {
        active = {
          title: DATA.meta.examLabel || 'الفاينل',
          day: '', dateLabel: '', timeLabel: '',
          start: DATA.meta.examTarget || '2026-12-28T13:00:00+02:00',
          end: DATA.meta.examTarget || '2026-12-28T15:00:00+02:00'
        };
      }

      const activeKey = active ? `${active.subjectId || active.title}:${mode}` : 'finished';
      if (activeKey !== lastActiveKey) {
        lastActiveKey = activeKey;
        renderExamSchedule();
      }

      if (mode === 'finished') {
        if (labelEl) labelEl.textContent = 'انتهت كل امتحانات الفاينل';
        unitsEl.innerHTML = `<span class="cd-box">مبروك الإجازة يا هندسة! 🎉</span>`;
        if (state.countdownTimer) clearInterval(state.countdownTimer);
        return;
      }

      if (mode === 'live') {
        const diff = new Date(active.end).getTime() - now;
        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        const pad = n => String(n).padStart(2, '0');
        if (labelEl) labelEl.textContent = `شغّال الآن: ${active.title || active.ar} (${active.timeLabel})`;
        unitsEl.innerHTML = `
          <span class="cd-box">باقي</span>
          <span class="cd-box">${pad(h)}<small>س</small></span>
          <span class="cd-box">${pad(m)}<small>د</small></span>
          <span class="cd-box">${pad(s)}<small>ث</small></span>
        `;
        return;
      }

      const diff = new Date(active.start).getTime() - now;
      if (labelEl) {
        const meta = active.dateLabel ? ` • ${active.day} ${active.dateLabel} (${active.timeLabel})` : '';
        labelEl.textContent = `${active.title || active.ar}${meta}`;
      }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      const pad = n => String(n).padStart(2, '0');
      unitsEl.innerHTML = `
        <span class="cd-box">${d}<small>يوم</small></span>
        <span class="cd-box">${pad(h)}<small>س</small></span>
        <span class="cd-box">${pad(m)}<small>د</small></span>
        <span class="cd-box">${pad(s)}<small>ث</small></span>
      `;
    }

    renderExamSchedule();
    tick();
    if (state.countdownTimer) clearInterval(state.countdownTimer);
    state.countdownTimer = setInterval(tick, 1000);
  }

  /* ---------------- 3D Bookshelf ---------------- */
  function buildBookMarkup(subj) {
    const prog = calcProgress(subj);
    const localCount = getSubjectLocalFiles(subj.id).length;
    const isReady = subj.status === 'ready' || subj.status === 'drive' || localCount > 0;
    const badgeText = localCount > 0 && subj.status === 'soon'
      ? `${localCount} ملف مضاف ✓`
      : subj.badge;
    const progMini = prog.total > 0 ? `${prog.done}/${prog.total}` : (subj.questions.length ? `${subj.questions.length} سؤال` : '');

    return `
      <button type="button" class="book-3d" data-open-subject="${esc(subj.id)}"
              style="--b-color:${subj.color};--b-dark:${subj.colorDark}"
              aria-label="افتح مادة ${esc(subj.title)}">
        <div class="book-back"></div>
        <div class="book-pages-top"></div>
        <div class="book-pages-side"></div>
        <div class="book-spine"><span>${esc(subj.enTitle)}</span></div>
        <div class="book-front">
          <div class="book-cover-head">
            <div class="book-cover-title en-primary">${esc(subj.enTitle)}</div>
            <div class="book-cover-en ar-sub">${esc(subj.title)}</div>
          </div>
          <div class="book-cover-art">${getSubjectSVG(subj.iconType)}</div>
          <div class="book-cover-foot">
            <span class="book-badge ${isReady ? 'ready' : ''}">${esc(badgeText)}</span>
            ${progMini ? `<span class="book-progress-mini tabular">${esc(progMini)}</span>` : ''}
          </div>
        </div>
      </button>
    `;
  }

  const SHORT_SHELF_LABELS = {
    'applied-mechanics': 'Mechanics',
    'modernization': 'Modernization ⚡',
    'diesel-injection': 'Diesel ⚙️',
    'modern-welded': 'Modern & Welded',
    'testing-track': 'Testing Track',
    'assembly-testing': 'Assembly',
    'english-2': 'English 2'
  };

  let shelfActiveIdx = 0;

  function renderShelf() {
    const car = $('#books-carousel');
    const dots = $('#shelf-dots');
    if (!car) return;
    const vis = getVisibleSubjects();
    if (shelfActiveIdx >= vis.length) shelfActiveIdx = 0;
    car.innerHTML = vis.map(subj => `
      <div class="book-slot" role="listitem" data-slot="${esc(subj.id)}">
        ${buildBookMarkup(subj)}
      </div>
    `).join('');

    if (dots) {
      dots.innerHTML = vis.map((subj, idx) => `
        <button type="button" class="shelf-pill-btn ${idx === shelfActiveIdx ? 'active' : ''}"
                data-dot-idx="${idx}" aria-label="الانتقال إلى ${esc(subj.title)}">${esc(SHORT_SHELF_LABELS[subj.id] || subj.enTitle || subj.title)}</button>
      `).join('');
    }
    updateTopbarCount();
    renderBranchBar();
  }

  function bindShelfControls() {
    const car = $('#books-carousel');
    if (!car) return;

    function syncActivePill(idx) {
      const pills = $$('#shelf-dots .shelf-pill-btn');
      if (!pills.length) return;
      shelfActiveIdx = Math.max(0, Math.min(pills.length - 1, idx));
      pills.forEach((p, i) => p.classList.toggle('active', i === shelfActiveIdx));
    }

    function focusIndex(idx) {
      const slots = $$('.book-slot', car);
      if (!slots.length) return;
      const target = Math.max(0, Math.min(slots.length - 1, idx));
      syncActivePill(target);
      slots[target].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    function detectCenteredIndex() {
      const slots = $$('.book-slot', car);
      if (!slots.length) return 0;
      const cRect = car.getBoundingClientRect();
      const mid = cRect.left + cRect.width / 2;
      let bestIdx = 0, bestDist = Infinity;
      slots.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        const d = Math.abs((r.left + r.width / 2) - mid);
        if (d < bestDist) { bestDist = d; bestIdx = i; }
      });
      return bestIdx;
    }

    $('#shelf-next')?.addEventListener('click', () => focusIndex(shelfActiveIdx + 1));
    $('#shelf-prev')?.addEventListener('click', () => focusIndex(shelfActiveIdx - 1));
    $('#shelf-dots')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-dot-idx]');
      if (btn) focusIndex(parseInt(btn.dataset.dotIdx, 10));
    });

    // Smooth single-flick mouse wheel / trackpad stepping
    let wheelLock = false;
    car.addEventListener('wheel', (e) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 12) return;
      // Only intercept horizontal wheel or shift+wheel or gentle hover wheel inside carousel
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
        e.preventDefault();
        if (wheelLock) return;
        wheelLock = true;
        const step = delta > 0 ? 1 : -1;
        focusIndex(shelfActiveIdx + step);
        setTimeout(() => { wheelLock = false; }, 260);
      }
    }, { passive: false });

    // Keyboard Left/Right arrows on home view
    window.addEventListener('keydown', (e) => {
      if (state.currentSubjectId) return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if ($('#rsl-tools-modal')?.classList.contains('open')) return;
      if (e.key === 'ArrowLeft') focusIndex(shelfActiveIdx + 1);
      else if (e.key === 'ArrowRight') focusIndex(shelfActiveIdx - 1);
    });

    // Sync active pill smoothly while dragging/scrolling
    let scrollRaf = null;
    car.addEventListener('scroll', () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = null;
        syncActivePill(detectCenteredIndex());
      });
    }, { passive: true });

    // Pointer drag-to-scroll
    let isDown = false, startX = 0, startScroll = 0, moved = false;
    car.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) {
        moved = false;
        startX = e.clientX;
        return;
      }
      isDown = true;
      moved = false;
      startX = e.clientX;
      startScroll = car.scrollLeft;
      car.classList.add('dragging');
    });
    window.addEventListener('pointermove', (e) => {
      if (!isDown) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) moved = true;
      car.scrollLeft = startScroll - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!isDown) return;
      isDown = false;
      car.classList.remove('dragging');
      // Snap softly to nearest centered book
      focusIndex(detectCenteredIndex());
    });

    car.addEventListener('click', (e) => {
      if (moved) { moved = false; return; }
      const btn = e.target.closest('[data-open-subject]');
      if (btn) openSubject(btn.dataset.openSubject, true);
    });
  }

  /* ---------------- Subject Navigation & Transition ---------------- */
  function openSubject(subjectId, animate) {
    const subj = getSubject(subjectId);
    if (!subj) return;

    const go = () => {
      state.currentSubjectId = subjectId;
      state.activePreviewIdx = 0;
      $('#view-home').classList.add('is-hidden');
      renderSubjectView(subj);
      $('#view-subject').classList.add('active');
      window.scrollTo({ top: 0, behavior: 'auto' });
      if (location.hash !== '#subject/' + subjectId) {
        history.replaceState(null, '', '#subject/' + subjectId);
        window.goatcounter?.count?.({ path: 'subject-' + subjectId, title: subjectId, event: true });
      }
    };

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (animate && !reduced) {
      const ov = $('#book-transition');
      ov.innerHTML = buildBookMarkup(subj);
      const bookEl = ov.querySelector('.book-3d');
      if (bookEl) {
        const inside = document.createElement('div');
        inside.className = 'book-inside-page';
        const lecN = (subj.lectures || []).length;
        const asgN = (subj.assignments || []).length;
        const qN = (subj.questions || []).length;
        inside.innerHTML = `
          <div class="bip-code">${esc((subj.code || '').split('•')[0].trim())}</div>
          <div class="bip-title">${esc(subj.title)}</div>
          <div class="bip-en">${esc(subj.enTitle)}</div>
          <div class="bip-stats">
            ${lecN ? `<span>📑 ${lecN} محاضرة</span>` : ''}
            ${asgN ? `<span>📝 ${asgN} شيت/ملف</span>` : ''}
            ${qN ? `<span>🎯 ${qN} سؤال</span>` : ''}
          </div>
          <div class="bip-hint">جاري فتح محتوى المادة…</div>
        `;
        bookEl.insertBefore(inside, bookEl.querySelector('.book-front'));
      }
      ov.classList.remove('opening');
      ov.classList.add('active');
      if (bookEl) void bookEl.offsetWidth;
      requestAnimationFrame(() => ov.classList.add('opening'));
      setTimeout(() => {
        go();
        setTimeout(() => {
          ov.classList.remove('active', 'opening');
          ov.innerHTML = '';
        }, 180);
      }, 760);
    } else {
      go();
    }
  }

  function backToShelf() {
    state.currentSubjectId = null;
    $('#view-subject').classList.remove('active');
    $('#view-home').classList.remove('is-hidden');
    renderShelf();
    history.replaceState(null, '', '#shelf');
    setTimeout(() => {
      $('#shelf')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  }

  /* ---------------- Subject View Rendering ---------------- */
  function renderPreviewHTML(subj) {
    const localFiles = getSubjectLocalFiles(subj.id);
    if (subj.id === 'applied-mechanics') {
      const doc = subj.headlineDocs[state.activePreviewIdx] || subj.headlineDocs[0];
      const imgSrc = `${doc.previewPrefix}_p1.jpg`;
      return `
        <div class="preview-card" data-open-doc="${esc(doc.id)}" role="button" tabindex="0" aria-label="معاينة ${esc(doc.title)}">
          <img src="${imgSrc}" alt="${esc(doc.title)}" loading="eager" />
          <div class="preview-overlay">
            <div class="play-pill" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            </div>
            <div class="preview-caption">
              <span>${esc(doc.title)}</span>
              <span class="sub tabular">${doc.pageCount} صفحات • افتح القارئ</span>
            </div>
          </div>
        </div>
        <div class="preview-tabs">
          ${subj.headlineDocs.map((d, i) => `
            <button type="button" class="preview-tab ${i === state.activePreviewIdx ? 'active' : ''}" data-preview-tab="${i}">
              ${esc(d.title)}
            </button>
          `).join('')}
        </div>
      `;
    }
    if (subj.id === 'modernization') {
      return `
        <div class="preview-card" data-start-exam="1" role="button" tabindex="0" aria-label="ابدأ امتحان تحديث السكك الحديدية">
          <div class="svg-preview-box">
            <div style="font-size:0.78rem;font-weight:700;opacity:0.75;margin-bottom:8px;">RAL551 • Final Exam Readiness</div>
            <div style="font-size:1.45rem;font-weight:900;margin-bottom:12px;">أهم 4 محاور في الفاينل</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:0.82rem;direction:ltr;text-align:left;">
              <div style="background:rgba(255,255,255,0.12);padding:8px 10px;border-radius:8px;"><b>Electric Traction</b><br/>Group 1 vs 2 • 4QS</div>
              <div style="background:rgba(255,255,255,0.12);padding:8px 10px;border-radius:8px;"><b>Train Movement</b><br/>Fa = 277.8 Me α</div>
              <div style="background:rgba(255,255,255,0.12);padding:8px 10px;border-radius:8px;"><b>Catenary & EMU</b><br/>v = √(T/μ) • 4M4T</div>
              <div style="background:rgba(255,255,255,0.12);padding:8px 10px;border-radius:8px;"><b>Track Geometry</b><br/>h = 11.8 V² / R</div>
            </div>
          </div>
          <div class="preview-overlay" style="background:linear-gradient(180deg,transparent 48%,rgba(7,35,30,0.88) 100%)">
            <div class="preview-caption">
              <span>امتحان تفاعلي من 30 سؤال مصحح</span>
              <span class="sub">اضغط للبدء فورًا ←</span>
            </div>
          </div>
        </div>
      `;
    }
    const totalDriveItems = (subj.headlineDocs || []).length + (subj.lectures || []).length + (subj.assignments || []).length;
    if (subj.driveFolder && totalDriveItems > 0) {
      return `
        <a class="preview-card" href="${esc(subj.driveFolder)}" target="_blank" rel="noopener" style="display:block;" aria-label="افتح مجلد ${esc(subj.title)} على Google Drive">
          <div style="width:100%;height:100%;background:linear-gradient(145deg,${subj.colorDark} 0%,${subj.color} 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;padding:24px;text-align:center;">
            <div style="width:74px;height:74px;margin-bottom:10px;opacity:0.92;">${getSubjectSVG(subj.iconType)}</div>
            <div style="font-size:1.25rem;font-weight:900;margin-bottom:8px;">${totalDriveItems} ملف جاهز جوه الموقع</div>
            <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;font-size:0.8rem;font-weight:700;">
              ${(subj.headlineDocs || []).length ? `<span style="background:rgba(255,255,255,0.18);padding:4px 10px;border-radius:99px;">${subj.headlineDocs.length} ملخص/أساسي</span>` : ''}
              ${(subj.lectures || []).length ? `<span style="background:rgba(255,255,255,0.18);padding:4px 10px;border-radius:99px;">${subj.lectures.length} محاضرة</span>` : ''}
              ${(subj.assignments || []).length ? `<span style="background:rgba(255,255,255,0.18);padding:4px 10px;border-radius:99px;">${subj.assignments.length} شيت/ملف</span>` : ''}
            </div>
            <div style="margin-top:14px;font-size:0.84rem;opacity:0.9;text-decoration:underline;">ملفات أوفلاين + مجلد Drive ↗</div>
          </div>
        </a>
      `;
    }
    return `
      <div class="preview-card" data-trigger-upload="${esc(subj.id)}" role="button" tabindex="0" aria-label="أضف ملفات المادة">
        <div style="width:100%;height:100%;background:linear-gradient(145deg,${subj.colorDark} 0%,${subj.color} 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;padding:24px;text-align:center;">
          <div style="width:84px;height:84px;margin-bottom:10px;opacity:0.92;">${getSubjectSVG(subj.iconType)}</div>
          <div style="font-size:1.15rem;font-weight:900;margin-bottom:4px;">${localFiles.length ? `مضاف ${localFiles.length} ملف PDF` : 'ارفَع ملفات المادة هنا'}</div>
          <div style="font-size:0.84rem;opacity:0.82;">تتحفظ أوفلاين على جهازك وتفتح جوه القارئ مباشرة</div>
        </div>
      </div>
    `;
  }

  function toDrivePreviewUrl(url) {
    if (!url) return '';
    const m = url.match(/\/file\/d\/([^/?#]+)/);
    if (m && m[1]) return `https://drive.google.com/file/d/${m[1]}/preview`;
    return url;
  }

  function renderHeadlineCard(doc) {
    const isExt = Boolean(doc.externalUrl);
    if (isExt) {
      return `
        <button type="button" class="hl-card" data-open-doc="${esc(doc.id)}">
          <div class="hl-card-main">
            <span class="hl-icon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
            </span>
            <div>
              <div class="hl-title-row">
                <span class="hl-title">${esc(doc.title)}</span>
                ${doc.badge ? `<span class="hl-badge">${esc(doc.badge)}</span>` : ''}
              </div>
              <div class="hl-meta">${esc(doc.meta)}</div>
            </div>
          </div>
          <span class="hl-arrow">معاينة ←</span>
        </button>
      `;
    }
    return `
      <button type="button" class="hl-card" data-open-doc="${esc(doc.id)}">
        <div class="hl-card-main">
          <span class="hl-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          </span>
          <div>
            <div class="hl-title-row">
              <span class="hl-title">${esc(doc.title)}</span>
              ${doc.badge ? `<span class="hl-badge">${esc(doc.badge)}</span>` : ''}
            </div>
            <div class="hl-meta">${esc(doc.meta)}</div>
          </div>
        </div>
        <span class="hl-arrow">افتح ←</span>
      </button>${doc.quizSheet ? `<button type="button" class="btn-row quiz-btn hl-quiz-btn" data-open-quiz-sheet="${esc(doc.quizSheet)}">اختبار تفاعلي ←</button>` : ''}
    `;
  }

  function renderDocRow(subj, item, kind) {
    const done = isDone(subj.id, item.id);
    const isExt = Boolean(item.externalUrl);
    const thumbHtml = item.thumb
      ? `<img src="${esc(item.thumb)}" alt="${esc(item.title)}" loading="lazy" />`
      : `<span>${esc(item.num || 'PDF')}</span>`;

    const metaBits = [];
    if (item.pages) metaBits.push(`${item.pages} صفحة`);
    if (item.size) metaBits.push(item.size);

    let actions = '';
    if (kind === 'local') {
      actions = `
        <button type="button" class="btn-row primary" data-open-local="${esc(item.id)}">افتح</button>
        <button type="button" class="btn-row danger" data-delete-local="${esc(item.id)}">حذف</button>
      `;
    } else if (isExt) {
      actions = `
        <button type="button" class="btn-row primary" data-open-item="${esc(item.id)}">افتح</button>
        <a class="btn-row outline icon-only" href="${esc(item.externalUrl)}" target="_blank" rel="noopener" title="فتح في نافذة جديدة">↗</a>
      `;
    } else {
      const qScores = item.quizSheet ? loadQuizScores() : {};
      const qsInfo = item.quizSheet ? qScores[`${subj.id}::${item.quizSheet}`] : null;
      const qBadge = qsInfo ? ` (${qsInfo.pct}%)` : '';
      actions = `
        ${item.quizSheet ? `<button type="button" class="btn-row quiz-btn" data-open-quiz-sheet="${esc(item.quizSheet)}">اختبار تفاعلي${qBadge} ←</button>` : ''}
        <button type="button" class="btn-row primary" data-open-item="${esc(item.id)}">افتح PDF</button>
        ${item.solvedPage ? `<button type="button" class="btn-row outline" data-open-solved-page="${item.solvedPage}">عرض الحل (ص ${item.solvedPage})</button>` : ''}
        <a class="btn-row outline icon-only" href="${esc(item.pdfUrl)}" download title="تحميل الملف">↓</a>
      `;
    }

    return `
      <div class="doc-row ${done ? 'done' : ''}">
        <button type="button" class="doc-check ${done ? 'checked' : ''}"
                data-toggle-done="${esc(item.id)}" aria-label="تحديد كمذاكر" aria-pressed="${done}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        </button>
        <div class="doc-thumb">${thumbHtml}</div>
        <div class="doc-info">
          <span class="doc-title">${esc(item.title || item.name)}</span>
          ${item.ar ? `<div class="doc-ar">${esc(item.ar)}</div>` : ''}
          ${metaBits.length ? `<div class="doc-meta-inline tabular">${metaBits.map(m => `<span>${esc(m)}</span>`).join('<span>•</span>')}</div>` : ''}
        </div>
        <div class="doc-actions">${actions}</div>
      </div>
    `;
  }

  function renderSubjectView(subj) {
    const root = $('#view-subject');
    root.style.setProperty('--accent', subj.color);
    root.style.setProperty('--accent-dark', subj.colorDark);
    root.style.setProperty('--accent-soft', subj.colorSoft);

    const prog = calcProgress(subj);
    const localFiles = getSubjectLocalFiles(subj.id);

    const visForPills = getVisibleSubjects();
    const otherBranchSubj = (DATA.subjects || []).find((s) => !isSubjectInBranch(s.id));
    const switcherPills = visForPills.map(s => `
      <button type="button" class="nav-pill ${s.id === subj.id ? 'active' : ''}"
              data-switch-subj="${esc(s.id)}" style="--p-col:${s.color}">
        <span class="dot"></span>
        <span class="pill-en">${esc(s.enTitle)}</span>
      </button>
    `).join('') + (otherBranchSubj ? `
      <button type="button" class="nav-pill ${subj.id === otherBranchSubj.id ? 'active' : ''}"
              data-switch-subj="${esc(otherBranchSubj.id)}" style="--p-col:${otherBranchSubj.color};opacity:0.82;border-style:dashed;"
              title="تصفح مادة الشعبة التانية للاطلاع">
        <span class="dot"></span>
        <span class="pill-en">${esc(otherBranchSubj.enTitle)} (شعبة أخرى)</span>
      </button>
    ` : '');

    const headlineHtml = (subj.headlineDocs || []).length
      ? `<div class="headline-docs">${subj.headlineDocs.map(renderHeadlineCard).join('')}</div>`
      : '';

    const lecturesHtml = (subj.lectures || []).length ? `
      <section class="subj-section">
        <div class="subj-sec-head">
          <h2 class="subj-sec-title">المحاضرات</h2>
          <span class="subj-sec-count tabular">${subj.lectures.length} ملف</span>
        </div>
        <div class="doc-list">
          ${subj.lectures.map(l => renderDocRow(subj, l, 'lecture')).join('')}
        </div>
      </section>
    ` : '';

    const assignmentsHtml = (subj.assignments || []).length ? `
      <section class="subj-section">
        <div class="subj-sec-head">
          <h2 class="subj-sec-title">الشيتات والتطبيقات</h2>
          <span class="subj-sec-count tabular">${subj.assignments.length} شيت</span>
        </div>
        <div class="doc-list">
          ${subj.assignments.map(a => renderDocRow(subj, a, 'assignment')).join('')}
        </div>
      </section>
    ` : '';

    const localHtml = localFiles.length ? `
      <section class="subj-section">
        <div class="subj-sec-head">
          <h2 class="subj-sec-title">ملفاتك المضافة (أوفلاين)</h2>
          <span class="subj-sec-count tabular">${localFiles.length} ملف</span>
        </div>
        <div class="doc-list">
          ${localFiles.map(f => renderDocRow(subj, { id: f.id, title: f.name, size: fmtBytes(f.size), num: 'PDF' }, 'local')).join('')}
        </div>
      </section>
    ` : '';

    const formulasHtml = (subj.formulas || []).length ? `
      <section class="subj-section">
        <div class="subj-sec-head">
          <h2 class="subj-sec-title">ملخص القوانين السريع</h2>
          <span class="subj-sec-count tabular">${subj.formulas.length} مجموعات</span>
        </div>
        <div class="formulas-grid">
          ${subj.formulas.map(fc => `
            <article class="formula-card">
              <div class="formula-tag">${esc(fc.tag)}</div>
              <h3 class="formula-title">${esc(fc.title)}</h3>
              ${fc.items.map(it => `
                <div class="formula-row">
                  <span class="formula-label">${esc(it.label)}</span>
                  <span class="formula-eq">${esc(it.eq)}</span>
                </div>
              `).join('')}
            </article>
          `).join('')}
        </div>
      </section>
    ` : '';

    const examHtml = (subj.questions || []).length ? `
      <section class="exam-banner">
        <div class="exam-banner-info">
          <h3>امتحان <span dir="ltr">${esc(subj.enTitle)}</span></h3>
          <p>بنك أسئلة تفاعلي من <strong class="tabular">${subj.questions.length}</strong> سؤال اختيار من متعدد وصح/غلط مع فكرة الحل لكل سؤال ومراجعة الأخطاء.</p>
        </div>
        <div class="exam-banner-actions">
          <button type="button" class="btn-exam-start" data-start-exam="1">ابدأ الامتحان ←</button>
          <button type="button" class="btn-exam-bank" data-open-bank="1">كل الأسئلة (${subj.questions.length})</button>
        </div>
      </section>
    ` : '';

    const driveNote = subj.driveFolder
      ? `<a class="drive-folder-link" href="${esc(subj.driveFolder)}" target="_blank" rel="noopener">افتح مجلد المادة الكامل على Google Drive ↗</a>`
      : '';

    const uploadHtml = `
      <section class="subj-section">
        <div class="subj-sec-head">
          <h2 class="subj-sec-title">${localFiles.length ? 'أضف ملفات PDF إضافية' : 'إضافة ملفات المادة أوفلاين'}</h2>
          <span class="subj-sec-count">IndexedDB</span>
        </div>
        <div class="dropzone-card" id="dropzone-area" data-trigger-upload="${esc(subj.id)}" role="button" tabindex="0">
          <div class="dropzone-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          </div>
          <h4>اسحب ملفات PDF هنا أو اضغط للاختيار</h4>
          <p>الملفات بتتحفظ محليًا على جهازك وتشتغل حتى بدون إنترنت — وتقدر تفتحها جوه القارئ أو تحذفها في أي وقت.</p>
          <span class="btn-row primary">اختار ملفات PDF</span>
        </div>
        ${driveNote}
      </section>
    `;

    const lecSums = (window.LECTURE_SUMMARIES && window.LECTURE_SUMMARIES[subj.id]) || [];
    const RSP_COLORS = ['#D82070', '#2060E8', '#009068', '#D87000', '#7838E8', '#0890B0'];
    const fmtRspText = (raw) => {
      // Escape HTML, silently render inline fractions & highlight key units/terms cleanly
      let s = esc(raw || '');
      // Silent stacked fractions (skip common unit pairs like km/h, m/s)
      s = s.replace(/(^|[\s=+,·×(])([A-Za-zΑ-Ωα-ωΣΔθμνηαβπ0-9_.²³̄]+)\s*\/\s*([A-Za-zΑ-Ωα-ωΣΔθμνηαβπ0-9_.²³̄]+)(?=$|[\s=+,·×);,])/g,
        (full, pre, num, den) => {
          if (/^(km\/h|m\/s|N\/m|kg\/m|kcal\/kg|kgf\/s|kcal\/h|cm³\/min|L\/h|m³\/s|km\/h\/s|mm\/s|C\/G|A\/C|D\/C)$/i.test(`${num}/${den}`)) return full;
          if (/^[A-Za-z]{2,}$/.test(num) && /^[A-Za-z]{2,}$/.test(den)) return full;
          return `${pre}<span class="fcs-frac rsp-frac" dir="ltr"><span class="fcs-num">${num}</span><span class="fcs-den">${den}</span></span>`;
        });
      // Highlight key symbols/equations or bold **...** if present
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong class="rsp-k">$1</strong>');
      return s;
    };

    const summariesHtml = lecSums.length ? `
      <section class="summaries-section rsp-section" aria-label="ملخص المحاضرات">
        <div class="section-head">
          <h2>ملخص المحاضرات (محاضرة محاضرة)</h2>
          <span class="count-badge tabular">${lecSums.length} محاضرات</span>
        </div>
        <div class="summaries-list">
          ${lecSums.map((lec, idx) => {
            const col = RSP_COLORS[idx % RSP_COLORS.length];
            return `
            <details class="sum-card rsp-card" style="--rsp-col:${col};"${idx === 0 ? ' open' : ''}>
              <summary class="rsp-header">
                <div class="rsp-h-ar" dir="rtl">
                  <span class="rsp-num">${esc(lec.num)}</span>
                  <span class="rsp-ar-title">${esc(lec.arTitle)}</span>
                </div>
                <div class="rsp-h-en" dir="ltr">
                  <span class="rsp-en-title">${esc(lec.title)}</span>
                  <span class="sum-caret" aria-hidden="true">▼</span>
                </div>
              </summary>
              <div class="sum-body rsp-body">
                ${(lec.points || []).map(pt => `
                  <div class="sum-point rsp-bullet">
                    <div class="sum-en rsp-en-line" dir="ltr">${fmtRspText(pt.en)}</div>
                    <div class="sum-ar rsp-ar-line" dir="rtl">${fmtRspText(pt.ar)}</div>
                  </div>
                `).join('')}
              </div>
            </details>`;
          }).join('')}
        </div>
      </section>
    ` : '';

    root.innerHTML = `
      <div class="subject-watermark" aria-hidden="true">${getSubjectSVG(subj.iconType)}</div>

      <nav class="subject-nav" aria-label="التنقل بين المواد">
        <div class="subject-nav-inner">
          <button type="button" class="btn-back" id="btn-back-shelf">
            <span aria-hidden="true">→</span>
            <span>الرجوع للكتب</span>
          </button>
          <div class="nav-switcher">${switcherPills}</div>
        </div>
      </nav>

      <main class="subject-container">
        <header class="subject-hero">
          <div>
            <div class="subject-code-tag">
              <span>${esc(subj.code)}</span>
              <span>•</span>
              <span>${esc(subj.badge)}</span>
            </div>
            <h1 class="subject-title en-primary">${esc(subj.enTitle)}</h1>
            <div class="subject-en-sub ar-sub">${esc(subj.title)}</div>
            <p class="subject-desc">${esc(subj.subtitle)}</p>

            ${prog.total > 0 ? `
              <div class="progress-bar-wrap">
                <div class="progress-meta">
                  <span>تقدم المذاكرة</span>
                  <span class="tabular">${prog.done} من ${prog.total} (${prog.pct}%)</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${prog.pct}%"></div>
                </div>
              </div>
            ` : ''}

            ${headlineHtml}
          </div>

          <div class="preview-showcase">
            ${renderPreviewHTML(subj)}
          </div>
        </header>

        ${lecturesHtml}
        ${assignmentsHtml}
        ${localHtml}
        ${formulasHtml}
        ${summariesHtml}
        ${examHtml}
        ${uploadHtml}
      </main>
    `;

    bindSubjectEvents(subj);
  }

  function bindSubjectEvents(subj) {
    $('#btn-back-shelf')?.addEventListener('click', backToShelf);

    $$('[data-switch-subj]').forEach(btn => {
      btn.addEventListener('click', () => openSubject(btn.dataset.switchSubj, false));
    });

    $$('[data-preview-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activePreviewIdx = parseInt(btn.dataset.previewTab, 10);
        const show = $('.preview-showcase');
        if (show) {
          show.innerHTML = renderPreviewHTML(subj);
          bindSubjectPreviewClicks(subj);
        }
      });
    });
    bindSubjectPreviewClicks(subj);

    $$('[data-open-doc]').forEach(btn => {
      btn.addEventListener('click', () => {
        const doc = (subj.headlineDocs || []).find(d => d.id === btn.dataset.openDoc);
        if (doc) {
          if (doc.externalUrl) {
            openReader({ title: doc.title, pdfUrl: toDrivePreviewUrl(doc.externalUrl), externalUrl: doc.externalUrl, isDrive: true, page: 1 });
          } else {
            openReader({ title: doc.title, pdfUrl: doc.pdfUrl, previewPrefix: doc.previewPrefix, pageCount: doc.pageCount, page: 1 });
          }
        }
      });
    });

    $$('[data-open-item]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = [...(subj.lectures || []), ...(subj.assignments || [])].find(x => x.id === btn.dataset.openItem);
        if (item) {
          if (item.externalUrl) {
            openReader({ title: item.title, pdfUrl: toDrivePreviewUrl(item.externalUrl), externalUrl: item.externalUrl, isDrive: true, page: 1 });
          } else {
            openReader({ title: item.title, pdfUrl: item.pdfUrl, previewPrefix: null, pageCount: item.pages || 0, page: 1 });
          }
        }
      });
    });

    $$('[data-open-solved-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        const solvedDoc = (subj.headlineDocs || []).find(d => d.id === 'am-solved');
        const p = parseInt(btn.dataset.openSolvedPage, 10) || 1;
        if (solvedDoc) openReader({ title: solvedDoc.title, pdfUrl: solvedDoc.pdfUrl, previewPrefix: solvedDoc.previewPrefix, pageCount: solvedDoc.pageCount, page: p });
      });
    });

    $$('[data-open-local]').forEach(btn => {
      btn.addEventListener('click', () => {
        const rec = state.localFiles.find(f => f.id === btn.dataset.openLocal);
        if (!rec) return;
        const url = URL.createObjectURL(rec.blob);
        openReader({ title: rec.name, pdfUrl: url, downloadName: rec.name, previewPrefix: null, pageCount: 0, page: 1, isBlob: true });
      });
    });

    $$('[data-delete-local]').forEach(btn => {
      btn.addEventListener('click', () => handleDeleteLocalFile(btn.dataset.deleteLocal));
    });

    $$('[data-toggle-done]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nowDone = toggleDone(subj.id, btn.dataset.toggleDone);
        renderSubjectView(subj);
        renderEvalPanel();
        showToast(nowDone ? 'علمنا عليها ✓ كمذاكرة' : 'تم إلغاء التحديد');
      });
    });

    $$('[data-start-exam]').forEach(btn => {
      btn.addEventListener('click', () => openExamModal(subj));
    });

    $$('[data-open-quiz-sheet]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openExamModal(subj, btn.dataset.openQuizSheet);
      });
    });

    $$('[data-open-bank]').forEach(btn => {
      btn.addEventListener('click', () => openBankModal(subj));
    });

    $$('[data-trigger-upload]').forEach(el => {
      el.addEventListener('click', () => {
        state.uploadTargetSubject = el.dataset.triggerUpload;
        const inp = $('#local-file-input');
        inp.value = '';
        inp.click();
      });
    });

    const dz = $('#dropzone-area');
    if (dz) {
      dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
      dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
      dz.addEventListener('drop', (e) => {
        e.preventDefault();
        dz.classList.remove('dragover');
        if (e.dataTransfer && e.dataTransfer.files) {
          handleAddLocalFiles(subj.id, e.dataTransfer.files);
        }
      });
    }
  }

  function bindSubjectPreviewClicks(subj) {
    const pc = $('.preview-card');
    if (!pc) return;
    pc.addEventListener('click', () => {
      if (pc.dataset.openDoc) {
        const doc = (subj.headlineDocs || []).find(d => d.id === pc.dataset.openDoc);
        if (doc) openReader({ title: doc.title, pdfUrl: doc.pdfUrl, previewPrefix: doc.previewPrefix, pageCount: doc.pageCount, page: 1 });
      } else if (pc.dataset.startExam) {
        openExamModal(subj);
      } else if (pc.dataset.triggerUpload) {
        state.uploadTargetSubject = pc.dataset.triggerUpload;
        const inp = $('#local-file-input');
        inp.value = '';
        inp.click();
      }
    });
  }

  /* ---------------- Dual-Mode Reader Modal ---------------- */
  function openReader(opts) {
    if (state.reader.blobUrl) {
      URL.revokeObjectURL(state.reader.blobUrl);
      state.reader.blobUrl = null;
    }
    const hasImgs = Boolean(opts.previewPrefix && opts.pageCount > 0);
    state.reader = {
      title: opts.title || 'ملف PDF',
      pdfUrl: opts.pdfUrl,
      downloadName: opts.downloadName || '',
      previewPrefix: hasImgs ? opts.previewPrefix : null,
      pageCount: opts.pageCount || 0,
      page: Math.max(1, opts.page || 1),
      mode: hasImgs ? 'img' : 'pdf',
      zoom: 100,
      isDrive: Boolean(opts.isDrive),
      externalUrl: opts.externalUrl || '',
      blobUrl: opts.isBlob ? opts.pdfUrl : null
    };
    window.RSL_CURRENT_READER = state.reader;
    if (window.RSL_FEATURES && !opts.isBlob) {
      window.RSL_FEATURES.recordOpen(state.reader);
      const bmBtn = document.getElementById('reader-bookmark');
      if (bmBtn) bmBtn.textContent = window.RSL_FEATURES.isBookmarked(state.reader.pdfUrl) ? '★ محفوظ' : '☆ مفضلة';
    }
    $('#reader-modal').classList.add('open');
    document.body.style.overflow = 'hidden';
    renderReader();
  }

  window.RSL_OPEN_READER = openReader;
  window.RSL_RENDER_EVAL = renderEvalPanel;
  window.RSL_REFRESH_PROGRESS = function () {
    state.progress = loadProgress();
    window.RSL_BRANCH = getBranch();
    updateTopbarCount();
    renderBranchBar();
    renderShelf();
    startCountdown();
    renderEvalPanel();
    if (state.currentSubjectId) {
      const subj = getSubject(state.currentSubjectId);
      if (subj) renderSubjectView(subj);
    }
  };
  window.addEventListener('rsl-branch-changed', () => window.RSL_REFRESH_PROGRESS());
  window.addEventListener('rsl-sync-updated', () => window.RSL_REFRESH_PROGRESS());
  function closeReader() {
    $('#reader-modal').classList.remove('open');
    document.body.style.overflow = '';
    if (state.reader.blobUrl) {
      URL.revokeObjectURL(state.reader.blobUrl);
      state.reader.blobUrl = null;
    }
    $('#reader-body').innerHTML = '';
    $('#reader-thumbs').innerHTML = '';
  }

  function renderReader() {
    const r = state.reader;
    $('#reader-title').textContent = r.title;
    const dl = $('#reader-download');
    if (r.isDrive && r.externalUrl) {
      dl.href = r.externalUrl;
      dl.setAttribute('target', '_blank');
      dl.setAttribute('rel', 'noopener');
      dl.removeAttribute('download');
      dl.textContent = 'فتح خارجي ↗';
    } else {
      dl.href = r.pdfUrl;
      dl.removeAttribute('target');
      dl.textContent = 'تحميل ↓';
      if (r.downloadName) dl.setAttribute('download', r.downloadName);
      else dl.setAttribute('download', '');
    }

    const imgBtn = $('#reader-mode-img');
    const pdfBtn = $('#reader-mode-pdf');
    imgBtn.style.display = r.previewPrefix ? 'inline-flex' : 'none';
    imgBtn.classList.toggle('active', r.mode === 'img');
    pdfBtn.classList.toggle('active', r.mode === 'pdf');

    $('#reader-zoom-val').textContent = r.zoom + '%';
    const zoomShow = r.mode === 'img' ? 'inline-flex' : 'none';
    $('#reader-zoom-out').style.display = zoomShow;
    $('#reader-zoom-in').style.display = zoomShow;
    $('#reader-zoom-val').style.display = zoomShow;

    const badge = $('#reader-page-badge');
    const body = $('#reader-body');
    const thumbs = $('#reader-thumbs');

    if (r.mode === 'img' && r.previewPrefix) {
      badge.textContent = `${r.page} / ${r.pageCount}`;
      if (window.RSL_FEATURES && r.pdfUrl) window.RSL_FEATURES.savePosition(r.pdfUrl, r.page);
      body.innerHTML = `
        <div class="reader-img-wrap">
          <img class="reader-page-img" style="--rz:${r.zoom}" src="${r.previewPrefix}_p${r.page}.jpg" alt="${esc(r.title)} صفحة ${r.page}" />
          <div class="reader-pager">
            <button type="button" class="r-btn" id="rp-prev" ${r.page <= 1 ? 'disabled style="opacity:0.4"' : ''}>→ السابقة</button>
            <span class="reader-page-badge tabular">${r.page} / ${r.pageCount}</span>
            <button type="button" class="r-btn" id="rp-next" ${r.page >= r.pageCount ? 'disabled style="opacity:0.4"' : ''}>التالية ←</button>
          </div>
        </div>
      `;
      thumbs.style.display = 'flex';
      thumbs.innerHTML = Array.from({ length: r.pageCount }, (_, i) => {
        const p = i + 1;
        return `<button type="button" class="r-thumb ${p === r.page ? 'active' : ''}" data-jump-page="${p}" title="صفحة ${p}">
          <img src="${r.previewPrefix}_p${p}.jpg" alt="ص ${p}" loading="lazy" />
        </button>`;
      }).join('');
      thumbs.classList.toggle('centered', r.pageCount <= 12);

      $('#rp-prev')?.addEventListener('click', () => { if (r.page > 1) { r.page--; renderReader(); body.scrollTop = 0; } });
      $('#rp-next')?.addEventListener('click', () => { if (r.page < r.pageCount) { r.page++; renderReader(); body.scrollTop = 0; } });
      $$('[data-jump-page]', thumbs).forEach(tb => {
        tb.addEventListener('click', () => { r.page = parseInt(tb.dataset.jumpPage, 10); renderReader(); body.scrollTop = 0; });
      });
    } else {
      const cleanUrl = (r.pdfUrl || '').split('#')[0].split('?')[0].toLowerCase();
      const isImgFile = /\.(jpe?g|png|webp|gif)$/.test(cleanUrl);
      const isHtmlFile = /\.html?$/.test(cleanUrl);
      const isPptFile = /\.(pptx?|docx?|xlsx?)$/.test(cleanUrl);
      const isPdfFile = /\.pdf$/.test(cleanUrl);
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') || window.innerWidth <= 900;
      const isHttp = /^https?:$/i.test(window.location.protocol);

      thumbs.style.display = 'none';
      if (isImgFile) {
        badge.textContent = 'صورة';
        body.innerHTML = `<div class="reader-img-wrap"><img class="reader-page-img" style="--rz:${r.zoom}" src="${esc(r.pdfUrl)}" alt="${esc(r.title)}" /></div>`;
      } else if (r.isDrive) {
        badge.textContent = 'Drive';
        body.innerHTML = `<iframe class="reader-iframe" src="${esc(r.pdfUrl)}" title="${esc(r.title)}" allow="autoplay" allowfullscreen></iframe>`;
      } else if (isHtmlFile) {
        badge.textContent = 'HTML';
        body.innerHTML = `<iframe class="reader-iframe" src="${esc(r.pdfUrl)}" title="${esc(r.title)}"></iframe>`;
      } else if ((isPdfFile || isPptFile) && isHttp && !r.blobUrl && !r.forceNative && (isMobile || isPptFile || r.useGview)) {
        const absUrl = new URL(r.pdfUrl, window.location.href).href;
        const gviewUrl = `https://docs.google.com/gview?url=${encodeURIComponent(absUrl)}&embedded=true`;
        badge.textContent = isPptFile ? 'Slides' : 'PDF';
        body.innerHTML = `
          <div style="display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;padding:8px 10px;background:#f4f5f7;border-bottom:1px solid rgba(0,0,0,0.08);font-size:0.84rem;">
            <a href="${esc(r.pdfUrl)}" target="_blank" rel="noopener" style="padding:5px 12px;border-radius:999px;background:#1a1a1c;color:#fff;text-decoration:none;font-weight:700;">افتح الملف مباشرة ↗</a>
            ${isPdfFile ? `<button type="button" id="r-try-native" style="padding:5px 12px;border-radius:999px;border:1px solid rgba(0,0,0,0.18);background:#fff;color:#1a1a1c;cursor:pointer;font-weight:700;">العارض المباشر</button>` : ''}
            <a href="${esc(r.pdfUrl)}" download style="padding:5px 12px;border-radius:999px;border:1px solid rgba(0,0,0,0.18);background:#fff;color:#1a1a1c;text-decoration:none;font-weight:700;">تحميل ↓</a>
          </div>
          <iframe class="reader-iframe" src="${esc(gviewUrl)}" title="${esc(r.title)}" allowfullscreen></iframe>
        `;
        $('#r-try-native')?.addEventListener('click', () => {
          r.forceNative = true;
          r.useGview = false;
          renderReader();
        });
      } else {
        badge.textContent = r.pageCount ? `${r.pageCount} صفحة` : 'PDF';
        const src = r.pdfUrl + (r.blobUrl ? '' : `#page=${r.page}`);
        body.innerHTML = `
          <div style="display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;padding:8px 10px;background:#f4f5f7;border-bottom:1px solid rgba(0,0,0,0.08);font-size:0.84rem;">
            <a href="${esc(r.pdfUrl)}" target="_blank" rel="noopener" style="padding:5px 12px;border-radius:999px;background:#1a1a1c;color:#fff;text-decoration:none;font-weight:700;">افتح في تاب جديد ↗</a>
            ${isHttp && isPdfFile ? `<button type="button" id="r-try-gview" style="padding:5px 12px;border-radius:999px;border:1px solid rgba(0,0,0,0.18);background:#fff;color:#1a1a1c;cursor:pointer;font-weight:700;">عرض بـ Google Viewer</button>` : ''}
            <a href="${esc(r.pdfUrl)}" download style="padding:5px 12px;border-radius:999px;border:1px solid rgba(0,0,0,0.18);background:#fff;color:#1a1a1c;text-decoration:none;font-weight:700;">تحميل ↓</a>
          </div>
          <iframe class="reader-iframe" src="${esc(src)}" title="${esc(r.title)}"></iframe>
        `;
        $('#r-try-gview')?.addEventListener('click', () => {
          r.forceNative = false;
          r.useGview = true;
          renderReader();
        });
      }
    }
  }

  /* ---------------- Interactive Exam Engine ---------------- */
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  let examTimerHandle = null;
  function stopExamTimer() {
    if (examTimerHandle) { clearInterval(examTimerHandle); examTimerHandle = null; }
  }
  function fmtTimer(sec) {
    const s = Math.max(0, sec | 0);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }


  /* ---------------- AI Explanation Clarifier (Arabic, cached) ---------------- */
  const AI_IDEA_CACHE_KEY = 'rsl_ai_ideas_v1';
  const AI_IDEA_AUTO_KEY = 'rsl_ai_idea_auto_v1';
  function loadAiIdeaCache() {
    try { return JSON.parse(localStorage.getItem(AI_IDEA_CACHE_KEY) || '{}') || {}; } catch { return {}; }
  }
  function saveAiIdeaCache(map) {
    try { localStorage.setItem(AI_IDEA_CACHE_KEY, JSON.stringify(map)); } catch {}
  }
  function isAutoAiIdeaEnabled() {
    try { return localStorage.getItem(AI_IDEA_AUTO_KEY) === '1'; } catch { return false; }
  }
  function setAutoAiIdeaEnabled(on) {
    try { localStorage.setItem(AI_IDEA_AUTO_KEY, on ? '1' : '0'); } catch {}
  }
  function aiIdeaKey(subjId, q) {
    return `${subjId || 'gen'}::${q.sheet || ''}::${(q.q || '').slice(0, 80)}`;
  }
  function fmtIdeaHtml(text) {
    const raw = String(text || '').trim();
    if (!raw) return '';
    if (window.RSL_UTILS && typeof window.RSL_UTILS.formatRichMath === 'function') {
      return window.RSL_UTILS.formatRichMath(raw);
    }
    return esc(raw).replace(/\n/g, '<br>');
  }
  function buildIdeaBlockHtml(subjId, q) {
    const key = aiIdeaKey(subjId, q);
    const cache = loadAiIdeaCache();
    const aiText = cache[key] || '';
    const workerReady = Boolean(window.RSL_WORKER_URL);
    return `
      <div class="q-idea" data-ai-idea-box="${esc(key)}">
        <div class="q-idea-head" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
          <strong>${aiText ? 'فكرة الحل (موضّحة بالعربي بالـ AI):' : 'فكرة الحل:'}</strong>
          ${workerReady ? `<button type="button" class="q-ai-btn" data-ai-explain="${esc(key)}" style="border:1px solid currentColor;background:transparent;color:inherit;border-radius:999px;padding:3px 10px;font-size:0.76rem;font-family:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:4px;opacity:0.88;">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z"/></svg>
            <span>${aiText ? 'إعادة الصياغة' : 'وضّح بالعربي بالـ AI'}</span>
          </button>` : ''}
        </div>
        <div class="q-idea-body" data-ai-idea-body="${esc(key)}">${fmtIdeaHtml(aiText || q.idea || '')}</div>
      </div>
    `;
  }
  async function requestAiIdea(subj, q, btnEl, bodyEl, boxEl) {
    const workerUrl = (window.RSL_WORKER_URL || '').replace(/\/$/, '');
    if (!workerUrl) return;
    const key = aiIdeaKey(subj.id, q);
    const cache = loadAiIdeaCache();
    const ansText = (q.options && q.options[q.ans] !== undefined) ? q.options[q.ans] : '';
    if (btnEl) { btnEl.disabled = true; btnEl.querySelector('span').textContent = 'جاري التوضيح…'; }
    if (bodyEl) { bodyEl.innerHTML = `<span style="opacity:0.72;">جاري صياغة فكرة الحل بالعربي البسيط بالـ AI…</span>`; }
    try {
      const prompt = [
        'اشرح فكرة الحل لهذا السؤال الهندسي باللهجة المصرية البسيطة والمختصرة (سطرين لـ 4 سطور بالكتير).',
        'شروط صارمة: لا تكتب أي علامات * أو ** أو # أو ` أو $ نهائيًا. لو فيه كسر اكتب [كسر: البسط | المقام].',
        `المادة: ${subj.enTitle || subj.id}`,
        `السؤال: ${q.q}`,
        `الاختيارات: ${(q.options || []).map((o, i) => ['A','B','C','D'][i] + ') ' + o).join(' | ')}`,
        `الإجابة الصحيحة: ${ansText}`,
        `الشرح المرجعي: ${q.idea || 'غير متوفر'}`
      ].join('\n');
      const resp = await fetch(workerUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: prompt, context: `Quiz Explanation Enhancer — ${subj.enTitle || subj.id}. Reply in clean Egyptian Arabic with zero Markdown symbols.` })
      });
      const j = await resp.json().catch(() => ({}));
      const answer = (j.answer || '').replace(/[\*#`\$]+/g, '').trim();
      if (!resp.ok || !answer) throw new Error(j.error || 'تعذّر الاتصال بالـ AI');
      cache[key] = answer;
      saveAiIdeaCache(cache);
      if (boxEl) { const s = boxEl.querySelector('strong'); if (s) s.textContent = 'فكرة الحل (موضّحة بالعربي بالـ AI):'; }
      if (bodyEl) bodyEl.innerHTML = fmtIdeaHtml(answer);
      if (btnEl) { btnEl.disabled = false; btnEl.querySelector('span').textContent = 'إعادة الصياغة'; }
    } catch (err) {
      if (bodyEl) bodyEl.innerHTML = fmtIdeaHtml(q.idea || '') + `<div style="margin-top:6px;font-size:0.78rem;color:#b91c1c;">تعذّر التوضيح حاليًا (${esc(err.message || 'خطأ شبكة')}).</div>`;
      if (btnEl) { btnEl.disabled = false; btnEl.querySelector('span').textContent = 'وضّح بالعربي بالـ AI'; }
    }
  }
  function bindAiIdeaButtons(container, subj, questionsList) {
    if (!container) return;
    const byKey = {};
    (questionsList || []).forEach(q => { byKey[aiIdeaKey(subj.id, q)] = q; });
    container.querySelectorAll('[data-ai-explain]').forEach(btn => {
      btn.addEventListener('click', () => {
        const q = byKey[btn.dataset.aiExplain];
        if (!q) return;
        const box = btn.closest('[data-ai-idea-box]');
        requestAiIdea(subj, q, btn, box ? box.querySelector('[data-ai-idea-body]') : null, box);
      });
    });
  }

  function openExamModal(subj, defaultFilter = 'all') {
    const qs = subj.questions || [];
    if (!qs.length) return;
    const targetSubset = filterQuestions(qs, defaultFilter);
    const activeFilter = (defaultFilter && targetSubset.length) ? defaultFilter : 'all';
    const activeLen = filterQuestions(qs, activeFilter).length;
    state.exam = {
      subject: subj,
      phase: 'setup',
      filter: activeFilter,
      count: activeFilter !== 'all' ? activeLen : Math.min(15, activeLen),
      instant: true,
      qType: 'all',
      timerMin: 0,
      timeLeft: 0,
      startedAt: 0,
      pool: [],
      index: 0,
      answers: {},
      score: 0
    };
    stopExamTimer();
    const modal = $('#exam-modal');
    modal.style.setProperty('--accent', subj.color);
    modal.style.setProperty('--accent-dark', subj.colorDark);
    modal.style.setProperty('--accent-soft', subj.colorSoft);
    $('#exam-modal-title').textContent = activeFilter !== 'all'
      ? `${subj.enTitle} — ${filterDisplayLabel(activeFilter)}`
      : `امتحان ${subj.enTitle}`;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    renderExam();
  }

  function closeExamModal() {
    stopExamTimer();
    $('#exam-modal').classList.remove('open');
    document.body.style.overflow = '';
  }

  function renderExam() {
    const ex = state.exam;
    const body = $('#exam-modal-body');
    const allQs = ex.subject.questions || [];
    const uniqueSheets = Array.from(new Set(allQs.map(q => q.sheet)));
    const hasExamBankPrefix = uniqueSheets.some(s => (s || '').startsWith('Exam Bank'));
    const savedWrongCnt = allQs.filter((q) => getWrongKeys(ex.subject.id).includes(qStableKey(q))).length;
    const sheets = ['all', ...(savedWrongCnt ? ['__wrong__'] : []), ...(hasExamBankPrefix ? ['__prefix:Exam Bank'] : []), ...uniqueSheets];
    const qScores = loadQuizScores();

    if (ex.phase === 'setup') {
      const wrongSet = new Set(getWrongKeys(ex.subject.id));
    const filteredQs = ex.filter === '__wrong__'
      ? allQs.filter((q) => wrongSet.has(qStableKey(q)))
      : filterQuestions(allQs, ex.filter);
      const filteredLen = filteredQs.length;
      const counts = [10, 15, 25, 50, filteredLen].filter((v, i, a) => v <= filteredLen && a.indexOf(v) === i);
      if (!counts.includes(filteredLen)) counts.push(filteredLen);
      const effectiveCount = Math.min(ex.count, filteredLen);

      body.innerHTML = `
        <div class="setup-group">
          <span class="setup-label">اختار بنك الأسئلة أو الشيت:</span>
          <div class="chip-row">
            ${sheets.map(sh => {
              const cnt = sh === '__wrong__' ? savedWrongCnt : filterQuestions(allQs, sh).length;
              const sc = sh !== 'all' ? qScores[`${ex.subject.id}::${sh}`] : null;
              const lbl = sh === 'all' ? `كل المنهج (${cnt})` : sh === '__wrong__' ? `🎯 أخطائي المحفوظة (${cnt})` : `${filterDisplayLabel(sh)} (${cnt})${sc ? ` • ${sc.best}%` : ''}`;
              return `<button type="button" class="chip-opt ${ex.filter === sh ? 'active' : ''}" data-ex-filter="${esc(sh)}">${esc(lbl)}</button>`;
            }).join('')}
          </div>
        </div>
        <div class="setup-group">
          <span class="setup-label">عدد الأسئلة (المتاح: <span class="tabular">${filteredLen}</span>):</span>
          <div class="chip-row">
            ${counts.sort((a, b) => a - b).map(c => `<button type="button" class="chip-opt tabular ${effectiveCount === c ? 'active' : ''}" data-ex-count="${c}">${c === filteredLen ? `الكل (${c})` : c}</button>`).join('')}
          </div>
        </div>
        <div class="setup-group">
          <span class="setup-label">نظام التصحيح:</span>
          <div class="chip-row">
            <button type="button" class="chip-opt ${ex.instant ? 'active' : ''}" data-ex-mode="instant">تصحيح فوري + فكرة الحل</button>
            <button type="button" class="chip-opt ${!ex.instant ? 'active' : ''}" data-ex-mode="final">تصحيح في نهاية الامتحان</button>
          </div>
        </div>
        <div class="setup-group">
          <span class="setup-label">نوع الأسئلة:</span>
          <div class="chip-row">
            <button type="button" class="chip-opt ${ex.qType === 'all' ? 'active' : ''}" data-ex-qtype="all">الكل</button>
            <button type="button" class="chip-opt ${ex.qType === 'mcq' ? 'active' : ''}" data-ex-qtype="mcq">اختيار من متعدد (MCQ)</button>
            <button type="button" class="chip-opt ${ex.qType === 'tf' ? 'active' : ''}" data-ex-qtype="tf">صح وخطأ (T/F)</button>
          </div>
        </div>
        <div class="setup-group">
          <span class="setup-label">مؤقت الامتحان (اختياري):</span>
          <div class="chip-row">
            ${[0, 10, 20, 30, 45].map(m => `<button type="button" class="chip-opt tabular ${ex.timerMin === m ? 'active' : ''}" data-ex-timer="${m}">${m === 0 ? 'بدون وقت' : m + ' دقيقة'}</button>`).join('')}
          </div>
        </div>
        <div style="margin-top:26px;display:flex;justify-content:flex-end;">
          <button type="button" class="btn-exam-start" id="ex-begin">ابدأ الامتحان الآن ←</button>
        </div>
      `;

      $$('[data-ex-filter]', body).forEach(b => b.addEventListener('click', () => {
        ex.filter = b.dataset.exFilter;
        const fl = filterQuestions(allQs, ex.filter).length;
        ex.count = ex.filter !== 'all' ? fl : Math.min(ex.count, fl);
        renderExam();
      }));
      $$('[data-ex-count]', body).forEach(b => b.addEventListener('click', () => { ex.count = parseInt(b.dataset.exCount, 10); renderExam(); }));
      $$('[data-ex-mode]', body).forEach(b => b.addEventListener('click', () => { ex.instant = b.dataset.exMode === 'instant'; renderExam(); }));
      $$('[data-ex-qtype]', body).forEach(b => b.addEventListener('click', () => { ex.qType = b.dataset.exQtype; renderExam(); }));
      $$('[data-ex-timer]', body).forEach(b => b.addEventListener('click', () => { ex.timerMin = parseInt(b.dataset.exTimer, 10) || 0; renderExam(); }));
      $('#ex-begin')?.addEventListener('click', () => {
        let subset = filterQuestions(allQs, ex.filter);
        if (ex.qType && ex.qType !== 'all') {
          const typed = subset.filter(q => (q.type || 'mcq') === ex.qType);
          if (typed.length) subset = typed;
        }
        ex.pool = shuffle(subset).slice(0, Math.min(ex.count, subset.length));
        ex.index = 0;
        ex.answers = {};
        ex._savedScore = false;
        ex._historySaved = false;
        ex.startedAt = Date.now();
        stopExamTimer();
        if (ex.timerMin > 0) {
          ex.timeLeft = ex.timerMin * 60;
          examTimerHandle = setInterval(() => {
            if (!state.exam || state.exam.phase !== 'running') { stopExamTimer(); return; }
            state.exam.timeLeft--;
            const tp = document.getElementById('ex-timer-val');
            if (tp) tp.textContent = fmtTimer(state.exam.timeLeft);
            if (state.exam.timeLeft <= 0) {
              stopExamTimer();
              state.exam._savedScore = false; state.exam._historySaved = false; state.exam.phase = 'results';
              renderExam();
            }
          }, 1000);
        } else {
          ex.timeLeft = 0;
        }
        ex.phase = 'running';
        renderExam();
      });
      return;
    }

    if (ex.phase === 'running') {
      const q = ex.pool[ex.index];
      const chosen = ex.answers[ex.index];
      const hasChosen = chosen !== undefined;
      const pct = Math.round(((ex.index + 1) / ex.pool.length) * 100);
      const letters = ['A', 'B', 'C', 'D'];

      body.innerHTML = `
        ${ex.timerMin > 0 ? `<div class="exam-timer-pill tabular">⏱ الوقت المتبقي: <span id="ex-timer-val">${fmtTimer(ex.timeLeft)}</span></div>` : ''}
        <div class="q-status-bar">
          <span class="tabular">سؤال ${ex.index + 1} من ${ex.pool.length}</span>
          <span>${Object.keys(ex.answers).length} إجابة مسجلة</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div class="q-card">
          <span class="q-sheet-pill">${esc(q.sheet)}</span>
          <div class="q-text">${esc(q.q)}</div>
          <div class="q-options">
            ${q.options.map((opt, oi) => {
              let cls = 'q-opt';
              if (hasChosen && ex.instant) {
                if (oi === q.ans) cls += ' correct';
                else if (oi === chosen) cls += ' wrong';
              } else if (hasChosen && chosen === oi) {
                cls += ' correct';
              }
              return `<button type="button" class="${cls}" data-ex-pick="${oi}" ${hasChosen && ex.instant ? 'disabled' : ''}>
                <span class="letter">${letters[oi] || oi + 1}</span>
                <span>${esc(opt)}</span>
              </button>`;
            }).join('')}
          </div>
          ${(hasChosen && ex.instant) ? buildIdeaBlockHtml(ex.subject.id, q) : ''}
        </div>
        <div class="q-nav-foot">
          <button type="button" class="btn-row outline" id="ex-prev" ${ex.index === 0 ? 'disabled style="opacity:0.4"' : ''}>→ السابق</button>
          <button type="button" class="btn-row outline" id="ex-restart">إلغاء وتغيير الإعدادات</button>
          <button type="button" class="btn-exam-start" id="ex-next" style="padding:9px 22px;font-size:0.9rem;">
            ${ex.index === ex.pool.length - 1 ? 'إنهاء وعرض النتيجة ✓' : 'التالي ←'}
          </button>
        </div>
      `;

      $$('[data-ex-pick]', body).forEach(b => b.addEventListener('click', () => {
        ex.answers[ex.index] = parseInt(b.dataset.exPick, 10);
        renderExam();
      }));
      if (hasChosen && ex.instant) bindAiIdeaButtons(body, ex.subject, [q]);
      $('#ex-prev')?.addEventListener('click', () => { if (ex.index > 0) { ex.index--; renderExam(); } });
      $('#ex-restart')?.addEventListener('click', () => { ex.phase = 'setup'; renderExam(); });
      $('#ex-next')?.addEventListener('click', () => {
        if (ex.index < ex.pool.length - 1) { ex.index++; renderExam(); }
        else { ex._savedScore = false; ex._historySaved = false; ex.phase = 'results'; renderExam(); }
      });
      return;
    }

    // Results Phase
    let correct = 0;
    const missed = [];
    ex.pool.forEach((q, idx) => {
      if (ex.answers[idx] === q.ans) correct++;
      else missed.push({ q, chosen: ex.answers[idx], idx });
    });
    const pct = Math.round((correct / ex.pool.length) * 100);
    const topicStats = {};
    ex.pool.forEach((q, idx) => {
      const k = q.sheet || 'عام';
      if (!topicStats[k]) topicStats[k] = { ok: 0, total: 0 };
      topicStats[k].total++;
      if (ex.answers[idx] === q.ans) topicStats[k].ok++;
    });
    stopExamTimer();
    if (!ex._savedScore) {
      ex._savedScore = true;
      saveExamScore(ex.subject.id, correct, ex.pool.length);
      recordExamMistakes(ex.subject.id, ex.pool, ex.answers);
      saveQuizScore(ex.subject.id, ex.filter, correct, ex.pool.length);
      const usedSec = ex.startedAt ? Math.round((Date.now() - ex.startedAt) / 1000) : 0;
      if (window.RSL_FEATURES && !ex._historySaved) {
        ex._historySaved = true;
        window.RSL_FEATURES.recordExamHistory({
          subjectId: ex.subject.id,
          subjectTitle: ex.subject.enTitle,
          label: ex.filter === 'all' ? 'كل المنهج' : filterDisplayLabel(ex.filter),
          correct, total: ex.pool.length, pct,
          timeUsed: usedSec ? fmtTimer(usedSec) : ''
        });
      }
    }
    const circ = 2 * Math.PI * 56;
    const offset = circ - (pct / 100) * circ;
    const msg = pct >= 85 ? 'ممتاز يا هندسة! جاهز للفاينل 💪' : pct >= 65 ? 'شغل حلو — راجع الأسئلة الغلط بس' : 'لسه قدامك فرصة — راجع الملخص وعيد المحاولة';

    body.innerHTML = `
      <div class="score-hero">
        <div class="score-ring">
          <svg viewBox="0 0 130 130">
            <circle cx="65" cy="65" r="56" fill="none" stroke="rgba(26,26,28,0.10)" stroke-width="11"/>
            <circle cx="65" cy="65" r="56" fill="none" stroke="${pct >= 65 ? '#138a5e' : '#d63528'}"
                    stroke-width="11" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${offset}"/>
          </svg>
          <div class="score-val tabular">${pct}%<small>${correct} / ${ex.pool.length}</small></div>
        </div>
        <h4 style="font-size:1.3rem;font-weight:900;margin-bottom:4px;">${msg}</h4>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px;">
          ${missed.length ? `<button type="button" class="btn-exam-start" id="ex-retry-missed">أعد الأسئلة الغلط فقط (${missed.length})</button>` : ''}
          <button type="button" class="btn-exam-bank" id="ex-new">امتحان جديد</button>
        </div>
      </div>
      ${Object.keys(topicStats || {}).length ? `
        <div class="topic-breakdown">
          <h4 style="font-size:0.92rem;font-weight:900;margin:0 0 8px;">📊 الأداء حسب الموضوع / الشيت:</h4>
          ${Object.entries(topicStats).map(([k, v]) => `
            <div class="topic-row">
              <span>${esc(k)}</span>
              <strong class="tabular">${Math.round((v.ok / v.total) * 100)}% (${v.ok}/${v.total})</strong>
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${missed.length ? `
        <h4 style="font-size:1rem;font-weight:900;margin-bottom:12px;">مراجعة الأسئلة غير الصحيحة / المتروكة:</h4>
        ${missed.map(m => `
          <div class="bank-item">
            <span class="q-sheet-pill">${esc(m.q.sheet)}</span>
            <div class="q-text">${esc(m.q.q)}</div>
            <div style="font-size:0.86rem;color:#8c1e15;margin-bottom:4px;">إجابتك: <b class="ltr">${m.chosen !== undefined ? esc(m.q.options[m.chosen]) : 'بدون إجابة'}</b></div>
            <div style="font-size:0.86rem;color:#0b5c3e;margin-bottom:6px;">الإجابة الصح: <b class="ltr">${esc(m.q.options[m.q.ans])}</b></div>
            ${buildIdeaBlockHtml(ex.subject.id, m.q)}
          </div>
        `).join('')}
      ` : ''}
    `;

    bindAiIdeaButtons(body, ex.subject, missed.map(m => m.q));
    $('#ex-retry-missed')?.addEventListener('click', () => {
      ex.pool = shuffle(missed.map(m => m.q));
      ex.index = 0;
      ex.answers = {};
      ex.phase = 'running';
      renderExam();
    });
    $('#ex-new')?.addEventListener('click', () => { ex.phase = 'setup'; renderExam(); });
  }

  /* ---------------- Question Bank Modal ---------------- */
  function openBankModal(subj) {
    state.bank = { subject: subj, filter: 'all', query: '', revealAll: false };
    const modal = $('#bank-modal');
    modal.style.setProperty('--accent', subj.color);
    modal.style.setProperty('--accent-dark', subj.colorDark);
    modal.style.setProperty('--accent-soft', subj.colorSoft);
    $('#bank-modal-title').textContent = `بنك أسئلة ${subj.enTitle} (${(subj.questions || []).length})`;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    renderBank();
  }

  function closeBankModal() {
    $('#bank-modal').classList.remove('open');
    document.body.style.overflow = '';
  }

  function renderBank() {
    const bk = state.bank;
    const body = $('#bank-modal-body');
    const allQs = bk.subject.questions || [];
    const sheets = ['all', ...Array.from(new Set(allQs.map(q => q.sheet)))];
    const qLower = bk.query.trim().toLowerCase();

    const filtered = allQs.filter(q => {
      if (bk.filter !== 'all' && q.sheet !== bk.filter) return false;
      if (!qLower) return true;
      return q.q.toLowerCase().includes(qLower) || (q.idea || '').toLowerCase().includes(qLower);
    });

    const preserveSearch = $('#bk-search');
    const cursorPos = preserveSearch ? preserveSearch.selectionStart : null;

    body.innerHTML = `
      <div class="bank-toolbar">
        <div class="bank-search-row">
          <input type="search" id="bk-search" class="bank-search" placeholder="ابحث جوه الأسئلة أو الشرح..." value="${esc(bk.query)}" />
          <button type="button" class="btn-row ${bk.revealAll ? 'primary' : 'outline'}" id="bk-toggle-ans">
            ${bk.revealAll ? 'إخفاء كل الإجابات' : 'إظهار كل الإجابات'}
          </button>
        </div>
        <div class="chip-row">
          ${sheets.map(sh => `<button type="button" class="chip-opt ${bk.filter === sh ? 'active' : ''}" data-bk-filter="${esc(sh)}">${sh === 'all' ? `الكل (${allQs.length})` : esc(sh)}</button>`).join('')}
        </div>
      </div>
      <div style="font-size:0.82rem;color:var(--ink-muted);margin-bottom:12px;" class="tabular">المعروض: ${filtered.length} سؤال</div>
      ${filtered.length ? filtered.map((q, i) => `
        <div class="bank-item">
          <span class="q-sheet-pill">${esc(q.sheet)} • #${i + 1}</span>
          <div class="q-text">${esc(q.q)}</div>
          <div class="bank-opts">
            ${q.options.map((opt, oi) => `<div class="bank-opt ${bk.revealAll && oi === q.ans ? 'ans-revealed' : ''}">${['A','B','C','D'][oi] || oi+1}) ${esc(opt)}</div>`).join('')}
          </div>
          ${bk.revealAll ? buildIdeaBlockHtml(bk.subject.id, q) : ''}
        </div>
      `).join('') : `<div style="text-align:center;padding:30px;color:var(--ink-muted);">لا توجد أسئلة مطابقة لبحثك.</div>`}
    `;

    if (bk.revealAll) bindAiIdeaButtons(body, bk.subject, filtered);
    const sInput = $('#bk-search', body);
    if (cursorPos !== null && sInput) { sInput.focus(); sInput.setSelectionRange(cursorPos, cursorPos); }
    sInput?.addEventListener('input', (e) => { bk.query = e.target.value; renderBank(); });
    $('#bk-toggle-ans', body)?.addEventListener('click', () => { bk.revealAll = !bk.revealAll; renderBank(); });
    $$('[data-bk-filter]', body).forEach(b => b.addEventListener('click', () => { bk.filter = b.dataset.bkFilter; renderBank(); }));
  }

  /* ---------------- Global Init & Events ---------------- */
  async function init() {
    buildPapersField();
    updateTopbarCount();
    startCountdown();
    renderEvalPanel();
    state.localFiles = await idbGetAll();
    renderShelf();
    setTimeout(checkUpcomingExamAlert, 1800);
    bindShelfControls();

    // Topbar scroll tint
    window.addEventListener('scroll', () => {
      $('#home-topbar')?.classList.toggle('scrolled', window.scrollY > 40);
    }, { passive: true });

    $('#btn-quick-am')?.addEventListener('click', () => openSubject('applied-mechanics', true));

    // Reader controls
    $('#reader-close')?.addEventListener('click', closeReader);
    $('#reader-mode-img')?.addEventListener('click', () => { state.reader.mode = 'img'; renderReader(); });
    $('#reader-mode-pdf')?.addEventListener('click', () => { state.reader.mode = 'pdf'; renderReader(); });
    $('#reader-zoom-in')?.addEventListener('click', () => { state.reader.zoom = Math.min(220, state.reader.zoom + 20); renderReader(); });
    $('#reader-zoom-out')?.addEventListener('click', () => { state.reader.zoom = Math.max(60, state.reader.zoom - 20); renderReader(); });

    // Modal close buttons & backdrop clicks
    $('#exam-close')?.addEventListener('click', closeExamModal);
    $('#bank-close')?.addEventListener('click', closeBankModal);
    ['#reader-modal', '#exam-modal', '#bank-modal'].forEach(sel => {
      $(sel)?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) {
          if (sel === '#reader-modal') closeReader();
          if (sel === '#exam-modal') closeExamModal();
          if (sel === '#bank-modal') closeBankModal();
        }
      });
    });

    // Local PDF input handler
    $('#local-file-input')?.addEventListener('change', (e) => {
      if (state.uploadTargetSubject && e.target.files && e.target.files.length) {
        handleAddLocalFiles(state.uploadTargetSubject, e.target.files);
      }
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if ($('#reader-modal').classList.contains('open')) closeReader();
        else if ($('#exam-modal').classList.contains('open')) closeExamModal();
        else if ($('#bank-modal').classList.contains('open')) closeBankModal();
      } else if ($('#reader-modal').classList.contains('open') && state.reader.mode === 'img') {
        if (e.key === 'ArrowLeft' && state.reader.page < state.reader.pageCount) { state.reader.page++; renderReader(); }
        if (e.key === 'ArrowRight' && state.reader.page > 1) { state.reader.page--; renderReader(); }
      }
    });

    // Hash routing on initial load
    if (location.hash.startsWith('#subject/')) {
      const sid = location.hash.slice('#subject/'.length);
      if (getSubject(sid)) openSubject(sid, false);
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  /* ================= AUTO UPDATE BANNER (SW + Ctrl+Shift+R Tip) ================= */
  (function initUpdateBanner() {
    const SEEN_KEY = 'rsl_update_tip_seen_v1';
    let shown = false;
    let reloading = false;

    function injectStyles() {
      if (document.getElementById('rsl-upd-style')) return;
      const st = document.createElement('style');
      st.id = 'rsl-upd-style';
      st.textContent = `
        #rsl-upd-banner {
          position: fixed;
          left: 50%;
          bottom: 20px;
          transform: translateX(-50%) translateY(16px);
          z-index: 9999;
          width: min(520px, calc(100vw - 24px));
          background: rgba(20, 20, 22, 0.96);
          color: #f6f4ef;
          border: 1px solid rgba(226, 163, 58, 0.45);
          border-radius: 16px;
          padding: 12px 14px;
          box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45);
          backdrop-filter: blur(10px);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          direction: rtl;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.25s ease, transform 0.25s ease;
          font-family: var(--font-main, 'IBM Plex Sans', 'Lyon Arabic Display', sans-serif);
        }
        #rsl-upd-banner.show {
          opacity: 1;
          transform: translateX(-50%) translateY(0);
          pointer-events: auto;
        }
        #rsl-upd-banner .upd-text {
          font-size: 0.84rem;
          line-height: 1.5;
          flex: 1;
        }
        #rsl-upd-banner .upd-title {
          font-weight: 800;
          color: #e2a33a;
          display: block;
          margin-bottom: 2px;
        }
        #rsl-upd-banner .upd-kbd {
          display: inline-block;
          direction: ltr;
          font-size: 0.75rem;
          font-weight: 700;
          padding: 1px 6px;
          border-radius: 6px;
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.18);
          color: #fff;
        }
        #rsl-upd-banner .upd-actions {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }
        #rsl-upd-banner .upd-btn {
          border: 0;
          border-radius: 10px;
          padding: 8px 12px;
          background: #e2a33a;
          color: #161412;
          font-weight: 800;
          font-size: 0.8rem;
          cursor: pointer;
          white-space: nowrap;
        }
        #rsl-upd-banner .upd-btn:hover { background: #eeb34f; }
        #rsl-upd-banner .upd-close {
          border: 0;
          background: transparent;
          color: rgba(246, 244, 239, 0.65);
          font-size: 1.15rem;
          line-height: 1;
          padding: 4px 6px;
          cursor: pointer;
        }
        #rsl-upd-banner .upd-close:hover { color: #fff; }
        @media (max-width: 600px) {
          #rsl-upd-banner {
            bottom: 76px;
            flex-direction: column;
            align-items: stretch;
            text-align: right;
            gap: 8px;
          }
          #rsl-upd-banner .upd-actions {
            justify-content: flex-end;
          }
        }
      `;
      document.head.appendChild(st);
    }

    async function hardRefresh(waitingWorker) {
      if (reloading) return;
      reloading = true;
      try {
        if (waitingWorker) {
          waitingWorker.postMessage({ type: 'SKIP_WAITING' });
        }
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(
            keys.filter((k) => k.startsWith('rsl-shell-')).map((k) => caches.delete(k))
          );
        }
      } catch {}
      const url = new URL(location.href);
      url.searchParams.set('v', String(Date.now()));
      location.replace(url.toString());
    }

    function showBanner(opts) {
      if (shown) return;
      shown = true;
      injectStyles();
      const { isNewSw = false, waitingWorker = null, version = '' } = opts || {};
      const el = document.createElement('div');
      el.id = 'rsl-upd-banner';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      const title = isNewSw
        ? 'في تحديث جديد للموقع!'
        : 'الموقع بيتحدّث باستمرار';
      const body = isNewSw
        ? 'اضغط <strong>تحديث الآن</strong> عشان يوصلك آخر التعديلات (أو <span class="upd-kbd">Ctrl+Shift+R</span> على الكمبيوتر / اسحب لتحت على التليفون).'
        : 'لو لاحظت أي حاجة قديمة، اعمل <span class="upd-kbd">Ctrl+Shift+R</span> على الكمبيوتر أو اسحب الصفحة لتحت على التليفون عشان تجيب آخر تحديث.';
      el.innerHTML = `
        <div class="upd-text">
          <span class="upd-title">${title}</span>
          <span>${body}</span>
        </div>
        <div class="upd-actions">
          <button type="button" class="upd-btn" id="rsl-upd-now">تحديث الآن ↻</button>
          <button type="button" class="upd-close" id="rsl-upd-close" aria-label="إغلاق">×</button>
        </div>
      `;
      document.body.appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));

      el.querySelector('#rsl-upd-now').addEventListener('click', () => {
        if (version) { try { localStorage.setItem(SEEN_KEY, version); } catch {} }
        hardRefresh(waitingWorker);
      });
      el.querySelector('#rsl-upd-close').addEventListener('click', () => {
        if (version) { try { localStorage.setItem(SEEN_KEY, version); } catch {} }
        el.classList.remove('show');
        setTimeout(() => el.remove(), 260);
      });
    }

    function watchServiceWorker() {
      if (!('serviceWorker' in navigator)) return;

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloading) return;
        showBanner({ isNewSw: true });
      });

      const attachReg = (reg) => {
        if (!reg) return;
        if (reg.waiting && navigator.serviceWorker.controller) {
          showBanner({ isNewSw: true, waitingWorker: reg.waiting });
        }
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              showBanner({ isNewSw: true, waitingWorker: nw });
            }
          });
        });
        // Periodically check for updates when online or when user returns to tab
        const ping = () => { if (navigator.onLine) reg.update().catch(() => {}); };
        setInterval(ping, 5 * 60 * 1000);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') ping();
        });
      };

      navigator.serviceWorker.getRegistration().then((reg) => {
        if (reg) {
          attachReg(reg);
          reg.update().catch(() => {});
        }
      }).catch(() => {});

      // Clean ?v=... cache-buster query param silently after reload
      if (location.search.includes('v=')) {
        try {
          const u = new URL(location.href);
          u.searchParams.delete('v');
          history.replaceState(null, '', u.pathname + u.search + u.hash);
        } catch {}
      }

      // Also check service-worker.js version string once per session for returning users
      if (navigator.onLine) {
        fetch('service-worker.js?t=' + Date.now(), { cache: 'no-store' })
          .then((r) => (r.ok ? r.text() : ''))
          .then((txt) => {
            const m = txt.match(/rsl-shell-(v\d+)/);
            if (!m) return;
            const ver = m[1];
            const prev = (() => { try { return localStorage.getItem(SEEN_KEY) || ''; } catch { return ''; } })();
            if (!prev) {
              // First visit after adding banner: record current version silently
              try { localStorage.setItem(SEEN_KEY, ver); } catch {}
            } else if (prev !== ver) {
              showBanner({ isNewSw: true, version: ver });
            }
          })
          .catch(() => {});
      }
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', watchServiceWorker);
    } else {
      watchServiceWorker();
    }
  })();



  /* ================= v57: ZERO-SERVER REPORT ERROR + PWA INSTALL ================= */
  (function initReportAndInstall() {
    const REPORT_EMAIL = 'youssefelsaman2006@gmail.com';

    // ---------- A. "ثبّت التطبيق" (PWA Install Button) ----------
    let deferredPrompt = null;
    const isStandalone = () =>
      window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

    function createInstallBtn() {
      if (isStandalone() || document.getElementById('rsl-install-btn')) return;
      const host = document.querySelector('#home-topbar .topbar-actions') || document.querySelector('#home-topbar');
      if (!host) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'rsl-install-btn';
      btn.className = 'tool-pill tool-icon-only rsl-install-btn';
      btn.title = 'ثبّت التطبيق';
      btn.setAttribute('aria-label', 'ثبّت التطبيق على جهازك');
      btn.innerHTML = `<svg class="tb-ico" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0-4-4m4 4 4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>`;
      btn.addEventListener('click', async () => {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          try { await deferredPrompt.userChoice; } catch {}
          deferredPrompt = null;
          if (isStandalone()) btn.remove();
        } else {
          showInstallGuideModal();
        }
      });
      host.prepend(btn);
    }

    function showInstallGuideModal() {
      document.getElementById('rsl-inst-modal')?.remove();
      const m = document.createElement('div');
      m.id = 'rsl-inst-modal';
      m.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,0.62);display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl;';
      m.innerHTML = `
        <div style="background:#1c1a18;color:#f6f4ef;border:1px solid rgba(226,163,58,0.45);border-radius:16px;padding:18px;max-width:380px;width:100%;font-family:var(--font-main,sans-serif);box-shadow:0 18px 40px rgba(0,0,0,0.5);">
          <div style="font-weight:900;font-size:1.05rem;color:#e2a33a;margin-bottom:8px;">ثبّت مكتبة السكك الحديدية</div>
          <p style="font-size:0.86rem;line-height:1.65;margin:0 0 10px;">
            <strong>على iPhone (Safari):</strong> اضغط زرار <strong>المشاركة ⬆</strong> تحت ← اختار <strong>Add to Home Screen</strong>.<br/>
            <strong>على Android (Chrome/Brave):</strong> افتح القائمة <strong>⋮</strong> فوق ← اختار <strong>Install app</strong> أو <strong>Add to Home screen</strong>.
          </p>
          <button type="button" id="rsl-inst-close" style="width:100%;border:0;border-radius:10px;padding:9px;background:#e2a33a;color:#161412;font-weight:800;cursor:pointer;">تمام</button>
        </div>`;
      document.body.appendChild(m);
      m.addEventListener('click', (e) => { if (e.target === m || e.target.id === 'rsl-inst-close') m.remove(); });
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      createInstallBtn();
    });
    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      document.getElementById('rsl-install-btn')?.remove();
    });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', createInstallBtn);
    else createInstallBtn();

    // ---------- C. Home Mobile "المزيد ▾" Dropdown (body-portal, bulletproof) ----------
    function initHomeMoreMenu() {
      const host = document.querySelector('#home-topbar .topbar-actions');
      if (!host || document.getElementById('rsl-home-more-btn')) return;

      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.id = 'rsl-home-more-btn';
      moreBtn.className = 'tool-pill home-more-btn';
      moreBtn.setAttribute('aria-expanded', 'false');
      moreBtn.setAttribute('aria-haspopup', 'menu');
      moreBtn.innerHTML = '<span>المزيد</span><span aria-hidden="true" style="font-size:0.75em;margin-inline-start:2px;">▾</span>';

      // Insert right after Search button so mobile shows: [بحث] [المزيد ▾] [صورة الحساب]
      const searchBtn = document.getElementById('rsl-search-btn');
      if (searchBtn && searchBtn.parentNode === host) {
        searchBtn.insertAdjacentElement('afterend', moreBtn);
      } else {
        host.appendChild(moreBtn);
      }

      // Mount dropdown menu on document.body so NO parent overflow/z-index/backdrop-filter can ever clip it
      const menu = document.createElement('div');
      menu.id = 'rsl-home-more-menu';
      menu.className = 'home-more-menu';
      menu.setAttribute('role', 'menu');
      menu.innerHTML = `
        <button type="button" class="tool-pill" data-home-proxy="rsl-gloss-btn" role="menuitem">القاموس</button>
        <button type="button" class="tool-pill" data-home-proxy="rsl-fc-btn" role="menuitem">Flashcards</button>
        <button type="button" class="tool-pill" data-home-hash="#academy" role="menuitem">الأكاديمية (Academy)</button>
        <button type="button" class="tool-pill" data-home-proxy="rsl-formulas-btn" role="menuitem">القوانين</button>
        <button type="button" class="tool-pill" data-home-shelf="1" role="menuitem">تصفّح المواد ↓</button>
        <button type="button" class="tool-pill" data-home-proxy="rsl-theme-btn" role="menuitem">تغيير المظهر</button>
        <button type="button" class="tool-pill" data-home-proxy="rsl-install-btn" role="menuitem">ثبّت التطبيق</button>
      `;
      document.body.appendChild(menu);

      const closeMenu = () => {
        menu.classList.remove('open');
        moreBtn.setAttribute('aria-expanded', 'false');
      };

      const positionMenu = () => {
        const rect = moreBtn.getBoundingClientRect();
        const menuW = Math.min(200, window.innerWidth - 24);
        menu.style.width = menuW + 'px';
        menu.style.top = Math.round(rect.bottom + 8) + 'px';
        // Keep strictly inside viewport horizontally
        let leftPos = rect.left;
        if (leftPos + menuW > window.innerWidth - 12) leftPos = window.innerWidth - menuW - 12;
        if (leftPos < 12) leftPos = 12;
        menu.style.left = Math.round(leftPos) + 'px';
      };

      moreBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const willOpen = !menu.classList.contains('open');
        if (willOpen) {
          positionMenu();
          menu.classList.add('open');
          moreBtn.setAttribute('aria-expanded', 'true');
        } else {
          closeMenu();
        }
      });

      menu.querySelectorAll('[data-home-proxy]').forEach((pb) => {
        pb.addEventListener('click', (e) => {
          e.stopPropagation();
          closeMenu();
          const targetId = pb.getAttribute('data-home-proxy');
          const orig = document.getElementById(targetId);
          if (orig) orig.click();
        });
      });

      menu.querySelectorAll('[data-home-hash]').forEach((hb) => {
        hb.addEventListener('click', (e) => {
          e.stopPropagation();
          closeMenu();
          const h = hb.getAttribute('data-home-hash');
          if (h) location.hash = h;
        });
      });

      menu.querySelector('[data-home-shelf]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        closeMenu();
        const shelfEl = document.getElementById('shelf');
        if (shelfEl) shelfEl.scrollIntoView({ behavior: 'smooth' });
        else location.hash = '#shelf';
      });

      document.addEventListener('click', (e) => {
        if (!menu.contains(e.target) && e.target !== moreBtn && !moreBtn.contains(e.target)) closeMenu();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeMenu();
      });
      window.addEventListener('resize', () => { if (menu.classList.contains('open')) positionMenu(); });
      window.addEventListener('scroll', () => { if (menu.classList.contains('open')) closeMenu(); }, { passive: true });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initHomeMoreMenu);
    else initHomeMoreMenu();


    // ---------- B. "بلّغ عن غلطة" (Zero-Server Report Button on Questions & Summaries) ----------
    function openReportModal(subjectLabel, itemLabel) {
      document.getElementById('rsl-rep-modal')?.remove();
      const baseMsg = `بلاغ عن غلطة في مكتبة السكك الحديدية\nالمادة: ${subjectLabel}\nالمكان / السؤال: ${itemLabel}\nالرابط: ${location.href}\nالوصف: `;
      const m = document.createElement('div');
      m.id = 'rsl-rep-modal';
      m.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,0.62);display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl;';
      m.innerHTML = `
        <div style="background:#1c1a18;color:#f6f4ef;border:1px solid rgba(226,163,58,0.45);border-radius:16px;padding:18px;max-width:440px;width:100%;font-family:var(--font-main,sans-serif);box-shadow:0 18px 40px rgba(0,0,0,0.5);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="color:#e2a33a;font-size:1rem;">بلّغ عن غلطة</strong>
            <button type="button" id="rsl-rep-x" style="border:0;background:none;color:#aaa;font-size:1.2rem;cursor:pointer;">×</button>
          </div>
          <div style="font-size:0.78rem;opacity:0.78;margin-bottom:6px;">الرسالة جاهزة باسم المادة ورقم السؤال — اكتب الغلطة وانسخها أو ابعتها واتساب:</div>
          <textarea id="rsl-rep-txt" rows="5" style="width:100%;box-sizing:border-box;border-radius:10px;border:1px solid rgba(255,255,255,0.18);background:#121110;color:#fff;padding:10px;font-size:0.84rem;resize:vertical;font-family:inherit;">${baseMsg.replace(/</g, '&lt;')}</textarea>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;">
            <button type="button" id="rsl-rep-copy" style="flex:1;border:0;border-radius:10px;padding:9px;background:#e2a33a;color:#161412;font-weight:800;cursor:pointer;">نسخ الرسالة</button>
            <a id="rsl-rep-wa" target="_blank" rel="noopener" style="flex:1;text-align:center;text-decoration:none;border-radius:10px;padding:9px;background:#1f8f53;color:#fff;font-weight:800;">واتساب</a>
            ${REPORT_EMAIL ? `<a id="rsl-rep-mail" style="flex:1;text-align:center;text-decoration:none;border-radius:10px;padding:9px;background:#3a3a40;color:#fff;font-weight:800;">إيميل</a>` : ''}
          </div>
        </div>`;
      document.body.appendChild(m);
      const ta = m.querySelector('#rsl-rep-txt');
      const syncLinks = () => {
        const enc = encodeURIComponent(ta.value);
        m.querySelector('#rsl-rep-wa').href = `https://wa.me/?text=${enc}`;
        const mail = m.querySelector('#rsl-rep-mail');
        if (mail) mail.href = `mailto:${REPORT_EMAIL}?subject=${encodeURIComponent('بلاغ غلطة: ' + subjectLabel)}&body=${enc}`;
      };
      syncLinks();
      ta.addEventListener('input', syncLinks);
      m.querySelector('#rsl-rep-copy').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(ta.value); m.querySelector('#rsl-rep-copy').textContent = 'اتنسخت ✓'; } catch { ta.select(); document.execCommand('copy'); }
      });
      m.addEventListener('click', (e) => { if (e.target === m || e.target.id === 'rsl-rep-x') m.remove(); });
    }

    function injectReportButtons() {
      const subjEl = document.querySelector('.subject-title-en, .subject-hero-title, h1');
      const defaultSubj = (location.hash.startsWith('#subject/') ? location.hash.slice(9) : (subjEl?.textContent || 'المكتبة')).trim();

      // Attach inside quiz ideas / questions / summaries (idempotent)
      const targets = document.querySelectorAll('.q-card, .q-idea, .bank-item, .summary-card, .lec-summary-card, .fm-ref-card, .sum-card');
      targets.forEach((el, idx) => {
        if (el.dataset.rslRepAdded) return;
        el.dataset.rslRepAdded = '1';
        const qHead = el.querySelector('.q-text, .q-title, h3, h4, .summary-title, .lec-title, strong');
        const label = (qHead?.textContent || `عنصر #${idx + 1}`).trim().slice(0, 65);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rsl-report-btn';
        btn.innerHTML = '⚑ بلّغ عن غلطة';
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          openReportModal(defaultSubj, label);
        });
        el.appendChild(btn);
      });
    }

    const obs = new MutationObserver(() => {
      clearTimeout(window.__rslRepT);
      window.__rslRepT = setTimeout(injectReportButtons, 180);
    });
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', () => {
      injectReportButtons();
      obs.observe(document.body, { childList: true, subtree: true });
    });
  })();

})();