/* =====================================================================
 * Railway Academy — Complete Interactive Educational Suite (Offline + Sync)
 * Zero fake numbers • Zero paid APIs • Zero duplication of data.js
 * Reuses: STUDY_DATA (618 Qs, 13 formula cards), RAILWAY_GLOSSARY (32),
 *         FLASHCARDS_DECK (99), RSL_UTILS, and existing Firebase sync.
 * Local images stored ONLY in rsl_academy_images_local_v1 (never synced
 * to Firestore, protecting the 1 MiB document size limit).
 * ===================================================================== */
(function () {
  'use strict';

  const U = window.RSL_UTILS || {
    KEYS: { ACADEMY: 'rsl_academy_v1' },
    esc: (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    readJSON: (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fb; } catch { return fb; } },
    writeJSON: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
    fmtTimer: (sec) => `${String(Math.floor(Math.max(0, sec) / 60)).padStart(2, '0')}:${String(Math.max(0, sec) % 60).padStart(2, '0')}`
  };

  const STORE_KEY = (U.KEYS && U.KEYS.ACADEMY) || 'rsl_academy_v1';
  const LOCAL_IMG_KEY = 'rsl_academy_images_local_v1'; // NOT synced to Firestore!
  const esc = U.esc;

  // Hollow-stroke SVG icons matching the main black topbar
  const ICO = {
    home: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>`,
    exam: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
    occ: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-4.5-4.5L5 21"/></svg>`,
    fault: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18.5A2 2 0 0 0 3.5 21h17a2 2 0 0 0 1.7-2.5L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>`,
    seq: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>`,
    vocab: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v16a1.5 1.5 0 0 0-1.5-1.5H4.5A2.5 2.5 0 0 1 2 17Z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v16a1.5 1.5 0 0 1 1.5-1.5h6A2.5 2.5 0 0 0 22 17Z"/></svg>`,
    formula: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20 20 3v17Z"/><path d="M13 20v-7h7"/></svg>`,
    planner: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
    cap: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 10-10-5L2 10l10 5 10-5Z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>`
  };

  function defaultState() {
    return {
      v: 1,
      examAttempts: [],       // { ts, subj, total, score, pct }
      weakStats: {},          // { "subj::sheet": { wrong, seen } }
      faultsDone: {},         // { id: { ok, ts } }
      seqDone: {},            // { id: { ok, score, ts } }
      formulasDone: {},       // { id: { ok, ts } }
      occStats: {},           // { deckId: { ok, bad, ts } }
      vocabStatus: {},        // { enTerm: 'know' | 'dont' }
      planner: [],            // { id, subject, topic, examDate, priority, estHours, understanding, done, note }
      recent: [],             // { ts, label, tool }
      activityDays: [],       // ['YYYY-MM-DD']
      studySeconds: 0,
      dailyDoneDate: ''
    };
  }

  function loadState() {
    const raw = U.readJSON(STORE_KEY, null);
    if (!raw || typeof raw !== 'object') return defaultState();
    return Object.assign(defaultState(), raw);
  }

  function saveState(st) {
    // Keep synced payload strictly compact (< 25 KB) for Firestore safety
    if (st.examAttempts.length > 40) st.examAttempts = st.examAttempts.slice(-40);
    if (st.recent.length > 20) st.recent = st.recent.slice(-20);
    if (st.activityDays.length > 180) st.activityDays = st.activityDays.slice(-180);
    U.writeJSON(STORE_KEY, st);
    try { localStorage.setItem('rsl_last_local_change', String(Date.now())); } catch {}
    window.dispatchEvent(new CustomEvent('rsl:academy-updated'));
  }

  function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function logActivity(st, label, tool) {
    const td = todayISO();
    if (!st.activityDays.includes(td)) st.activityDays.push(td);
    st.recent.unshift({ ts: Date.now(), label, tool });
    if (st.recent.length > 12) st.recent = st.recent.slice(0, 12);
  }

  function calcStreak(days) {
    if (!Array.isArray(days) || !days.length) return 0;
    const set = new Set(days);
    let streak = 0;
    const d = new Date();
    while (true) {
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (set.has(iso)) {
        streak++;
        d.setDate(d.getDate() - 1);
      } else if (streak === 0) {
        d.setDate(d.getDate() - 1);
        const yIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        if (!set.has(yIso)) break;
      } else {
        break;
      }
    }
    return streak;
  }

  function calcOverallProgress(st) {
    const ad = window.ACADEMY_DATA || {};
    const glossLen = (window.RAILWAY_GLOSSARY || []).length || 32;
    const faultsTotal = (ad.faultScenarios || []).filter((x) => !x.awaitingSource).length || 1;
    const seqTotal = (ad.sequences || []).length || 1;
    const fmTotal = (ad.formulaDrills || []).length || 1;
    const occTotal = (ad.occlusionDecks || []).length || 1;

    const pExam = st.examAttempts.length > 0 ? Math.min(1, st.examAttempts.length / 5) : 0;
    const pVocab = Object.values(st.vocabStatus).filter((v) => v === 'know').length / glossLen;
    const pFault = Object.values(st.faultsDone).filter((v) => v.ok).length / faultsTotal;
    const pSeq = Object.values(st.seqDone).filter((v) => v.ok).length / seqTotal;
    const pFm = Object.values(st.formulasDone).filter((v) => v.ok).length / fmTotal;
    const pOcc = Object.keys(st.occStats).length / occTotal;

    const avg = (pExam + Math.min(1, pVocab) + Math.min(1, pFault) + Math.min(1, pSeq) + Math.min(1, pFm) + Math.min(1, pOcc)) / 6;
    return Math.round(avg * 100);
  }

  function getWeakTopics(st) {
    return Object.entries(st.weakStats || {})
      .filter(([, v]) => v && v.wrong > 0)
      .sort((a, b) => (b[1].wrong / Math.max(1, b[1].seen)) - (a[1].wrong / Math.max(1, a[1].seen)) || b[1].wrong - a[1].wrong)
      .slice(0, 5);
  }

  function getAllQuestions(subjectFilter) {
    const subjs = (window.STUDY_DATA && window.STUDY_DATA.subjects) || [];
    const out = [];
    for (const s of subjs) {
      if (subjectFilter && subjectFilter !== 'all' && s.id !== subjectFilter) continue;
      for (const q of (s.questions || [])) {
        out.push(Object.assign({ subjectId: s.id, subjectTitle: s.title }, q));
      }
    }
    return out;
  }

  // Deterministic Daily Challenge question from the real 618-Q bank
  function getDailyQuestion() {
    const all = getAllQuestions('all');
    if (!all.length) return null;
    const td = todayISO().replace(/-/g, '');
    const idx = parseInt(td, 10) % all.length;
    return all[idx];
  }

  // Runtime state
  let currentTab = 'dashboard';
  let activeExam = null;
  let examTimerId = null;
  let sessionTimerId = null;

  function stopExamTimer() {
    if (examTimerId) { clearInterval(examTimerId); examTimerId = null; }
  }

  function startStudySessionClock() {
    if (sessionTimerId) return;
    sessionTimerId = setInterval(() => {
      const root = document.getElementById('view-academy');
      if (!root || root.hidden) return;
      const st = loadState();
      st.studySeconds = (st.studySeconds || 0) + 15;
      U.writeJSON(STORE_KEY, st);
    }, 15000);
  }

  function openAcademy(tab) {
    currentTab = tab || 'dashboard';
    const root = document.getElementById('view-academy');
    const home = document.getElementById('view-home');
    const subj = document.getElementById('view-subject');
    if (!root) return;
    if (home) home.classList.add('is-hidden');
    if (subj) subj.classList.remove('active');
    root.hidden = false;
    window.scrollTo({ top: 0, behavior: 'auto' });
    const targetHash = currentTab === 'dashboard' ? '#academy' : `#academy/${currentTab}`;
    if (location.hash !== targetHash) history.replaceState(null, '', targetHash);
    startStudySessionClock();
    render();
  }

  function closeAcademy() {
    stopExamTimer();
    const root = document.getElementById('view-academy');
    const home = document.getElementById('view-home');
    if (root) root.hidden = true;
    if (home) home.classList.remove('is-hidden');
    if (location.hash.startsWith('#academy')) history.replaceState(null, '', '#');
  }

  function shellHTML(content) {
    const tabs = [
      ['dashboard', 'الرئيسية'],
      ['exam', 'الامتحان'],
      ['occlusion', 'إخفاء الصور'],
      ['faults', 'الأعطال'],
      ['sequence', 'الترتيب'],
      ['vocab', 'المصطلحات'],
      ['formulas', 'القوانين'],
      ['planner', 'الخطة']
    ];
    return `
      <div class="aca-wrap">
        <div class="aca-topbar aca-no-print">
          <div class="aca-brand">
            <span class="aca-brand-ico">${ICO.cap}</span>
            <span>Railway Academy</span>
          </div>
          <div class="aca-nav-row">
            <button type="button" class="aca-nav-btn is-back" id="aca-back-home">${ICO.home}<span>المكتبة</span></button>
            ${tabs.map(([id, label]) => `<button type="button" class="aca-nav-btn ${currentTab === id ? 'active' : ''}" data-aca-tab="${id}">${label}</button>`).join('')}
          </div>
        </div>
        ${content}
      </div>
    `;
  }

  function render() {
    const root = document.getElementById('view-academy');
    if (!root) return;
    if (currentTab !== 'exam') stopExamTimer();

    if (currentTab === 'dashboard') renderDashboard(root);
    else if (currentTab === 'exam') renderExam(root);
    else if (currentTab === 'occlusion') renderOcclusion(root);
    else if (currentTab === 'faults') renderFaults(root);
    else if (currentTab === 'sequence') renderSequence(root);
    else if (currentTab === 'vocab') renderVocab(root);
    else if (currentTab === 'formulas') renderFormulas(root);
    else if (currentTab === 'planner') renderPlanner(root);

    root.querySelector('#aca-back-home')?.addEventListener('click', closeAcademy);
    root.querySelectorAll('[data-aca-tab]').forEach((b) => {
      b.addEventListener('click', () => openAcademy(b.dataset.acaTab));
    });
  }

  // ==================== 1. DASHBOARD ====================
  function renderDashboard(root) {
    const st = loadState();
    const pct = calcOverallProgress(st);
    const streak = calcStreak(st.activityDays);
    const totalQs = getAllQuestions('all').length;
    const mins = Math.round((st.studySeconds || 0) / 60);
    const weak = getWeakTopics(st);
    const daily = getDailyQuestion();
    const ad = window.ACADEMY_DATA || {};

    const tools = [
      { id: 'exam', ico: ICO.exam, col: '#138a5e', soft: 'rgba(19,138,94,0.14)', title: 'Exam Simulator', desc: 'امتحان تفاعلي شامل بمؤقت، تصحيح تلقائي، شرح كل إجابة، وتحديد نقاط الضعف.', meta: `${totalQs} سؤال حقيقي • ${st.examAttempts.length} محاولة` },
      { id: 'occlusion', ico: ICO.occ, col: '#2060e8', soft: 'rgba(32,96,232,0.14)', title: 'Image Occlusion', desc: 'اختبر نفسك على مخططات تعليمية مع إمكانية رفع صورتك وإضافة مربعات إخفاء وحفظها محلياً.', meta: `${(ad.occlusionDecks || []).length} مخططات + رفع صور` },
      { id: 'faults', ico: ICO.fault, col: '#c62d26', soft: 'rgba(198,45,38,0.14)', title: 'Fault Diagnosis', desc: 'سيناريوهات تشخيص أعطال موثّقة بمصادرها وأرقام صفحاتها من المحاضرات والشيتات.', meta: `${(ad.faultScenarios || []).filter(x => !x.awaitingSource).length} سيناريوهات موثّقة` },
      { id: 'sequence', ico: ICO.seq, col: '#d9910e', soft: 'rgba(217,145,14,0.14)', title: 'Process Sequencing', desc: 'رتّب خطوات الدورات الهندسية بالسحب والإفلات أو بأزرار الأسهم للموبايل والكيبورد.', meta: `${(ad.sequences || []).length} إجراءات معتمدة` },
      { id: 'vocab', ico: ICO.vocab, col: '#7a36d6', soft: 'rgba(122,54,214,0.14)', title: 'Terminology Trainer', desc: 'تدريب مصطلحات السكك الحديدية بالإنجليزي والعربي مع نطق المتصفح وبطاقات مراجعة.', meta: `${(window.RAILWAY_GLOSSARY || []).length} مصطلح موثّق` },
      { id: 'formulas', ico: ICO.formula, col: '#0b7a94', soft: 'rgba(11,122,148,0.14)', title: 'Formula Trainer', desc: 'أكمل الرمز الناقص في القوانين الفعلية للمنهج مع شرح كل رمز والوحدات.', meta: `${(ad.formulaDrills || []).length} تدريبات قوانين` },
      { id: 'planner', ico: ICO.planner, col: '#334155', soft: 'rgba(51,65,85,0.14)', title: 'Smart Study Planner', desc: 'خطة مذاكرة وملاحظات شخصية واقتراحات مراجعة بقواعد جدولة واضحة بدون أي AI مدفوع.', meta: `${st.planner.length} موضوع في الخطة` }
    ];

    root.innerHTML = shellHTML(`
      <div class="aca-hero">
        <div>
          <h2>أهلاً بيك في Railway Academy</h2>
          <p>تدريب عملي تفاعلي مبني 100% على ملفات محاضراتك وشيتاتك — بدون أرقام وهمية وبدون أي اشتراكات مدفوعة، وشغّال أوفلاين بالكامل.</p>
        </div>
        <div class="aca-hero-badge">🔥 Study Streak: ${streak} يوم</div>
      </div>

      <div class="aca-kpi-grid">
        <div class="aca-card aca-kpi" style="--k-col:#138a5e">
          <div class="aca-kpi-lbl">نسبة التقدّم الفعلي</div>
          <div class="aca-kpi-val">${pct}%</div>
          <div class="aca-prog" style="margin-top:6px;"><span style="width:${pct}%"></span></div>
        </div>
        <div class="aca-card aca-kpi" style="--k-col:#e29d27">
          <div class="aca-kpi-lbl">محاولات الامتحانات</div>
          <div class="aca-kpi-val">${st.examAttempts.length}</div>
          <div class="aca-kpi-sub">${st.examAttempts.length ? `آخر نتيجة: ${st.examAttempts[st.examAttempts.length - 1].pct}%` : 'لسه ما بدأتش امتحان'}</div>
        </div>
        <div class="aca-card aca-kpi" style="--k-col:#2060e8">
          <div class="aca-kpi-lbl">مصطلحات أتقنتها</div>
          <div class="aca-kpi-val">${Object.values(st.vocabStatus).filter(v => v === 'know').length} / ${(window.RAILWAY_GLOSSARY || []).length}</div>
          <div class="aca-kpi-sub">حسب زر «أعرفه»</div>
        </div>
        <div class="aca-card aca-kpi" style="--k-col:#7a36d6">
          <div class="aca-kpi-lbl">وقت المذاكرة بالأكاديمية</div>
          <div class="aca-kpi-val">${mins} د</div>
          <div class="aca-kpi-sub">توقيت جلساتك الفعلية</div>
        </div>
      </div>

      <div class="aca-tools-grid">
        ${tools.map(t => `
          <button type="button" class="aca-card aca-tool-card" data-aca-tab="${t.id}" style="--t-col:${t.col};--t-soft:${t.soft}">
            <div class="aca-tool-ico">${t.ico}</div>
            <h3>${t.title}</h3>
            <p>${t.desc}</p>
            <span class="aca-tool-meta">${t.meta}</span>
          </button>
        `).join('')}
      </div>

      <div class="aca-two-col">
        <div class="aca-card">
          <h3 style="margin-bottom:10px;font-weight:900;">🎯 تحدّي اليوم (Daily Challenge)</h3>
          ${daily ? `
            <span class="aca-badge">${esc(daily.subjectTitle)} • ${esc(daily.sheet)}</span>
            <p style="margin:10px 0;font-weight:800;direction:auto;">${esc(daily.q)}</p>
            <div id="aca-daily-opts">
              ${(daily.options || []).map((o, idx) => `<button type="button" class="aca-opt" data-daily-i="${idx}">${esc(o)}</button>`).join('')}
            </div>
            <div id="aca-daily-res" style="margin-top:8px;font-size:0.84rem;"></div>
          ` : '<p>لا توجد أسئلة محمّلة.</p>'}
        </div>

        <div class="aca-card">
          <h3 style="margin-bottom:10px;font-weight:900;">📌 نقاط الضعف والنشاط الأخير</h3>
          <div style="margin-bottom:14px;">
            <strong style="font-size:0.82rem;">أضعف الموضوعات (من أخطائك الفعلية):</strong>
            ${weak.length ? weak.map(([k, v]) => `
              <div style="display:flex;justify-content:space-between;font-size:0.8rem;padding:5px 0;border-bottom:1px solid rgba(15,23,42,0.08);">
                <span>${esc(k.replace('::', ' • '))}</span>
                <span style="color:#dc2626;font-weight:800;">${v.wrong} خطأ / ${v.seen}</span>
              </div>
            `).join('') : '<p style="font-size:0.8rem;opacity:0.7;margin-top:4px;">لا توجد أخطاء مسجلة بعد — ابدأ امتحاناً لتظهر هنا تلقائياً.</p>'}
          </div>
          <div>
            <strong style="font-size:0.82rem;">آخر الأنشطة:</strong>
            ${st.recent.length ? st.recent.slice(0, 4).map(r => `<div style="font-size:0.78rem;padding:3px 0;opacity:0.82;">• ${esc(r.label)}</div>`).join('') : '<p style="font-size:0.8rem;opacity:0.7;margin-top:4px;">لسه مفيش نشاط مسجل.</p>'}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;" class="aca-no-print">
            <button type="button" class="aca-btn aca-btn-ghost aca-btn-sm" id="aca-export-btn">تصدير التقدّم (JSON)</button>
            <button type="button" class="aca-btn aca-btn-ghost aca-btn-sm" onclick="window.print()">طباعة الملخص</button>
          </div>
        </div>
      </div>
    `);

    // Daily challenge click
    root.querySelectorAll('[data-daily-i]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pick = parseInt(btn.dataset.dailyI, 10);
        const ok = pick === daily.ans;
        root.querySelectorAll('[data-daily-i]').forEach((b, i) => {
          b.disabled = true;
          if (i === daily.ans) b.classList.add('correct');
          else if (i === pick && !ok) b.classList.add('wrong');
        });
        const cur = loadState();
        cur.dailyDoneDate = todayISO();
        const wk = `${daily.subjectId}::${daily.sheet}`;
        cur.weakStats[wk] = cur.weakStats[wk] || { wrong: 0, seen: 0 };
        cur.weakStats[wk].seen++;
        if (!ok) cur.weakStats[wk].wrong++;
        logActivity(cur, `${ok ? 'إجابة صحيحة' : 'مراجعة'} في تحدي اليوم`, 'dashboard');
        saveState(cur);
        root.querySelector('#aca-daily-res').innerHTML = `<strong>${ok ? '✅ إجابة صحيحة!' : '❌ محتاج مراجعة.'}</strong> ${esc(daily.idea || '')}`;
      });
    });

    root.querySelector('#aca-export-btn')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(loadState(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `railway-academy-progress-${todayISO()}.json`;
      a.click();
    });
  }

  // ==================== 2. EXAM SIMULATOR (ALL 618 REAL QUESTIONS) ====================
  function renderExam(root) {
    if (!activeExam) {
      const subjs = (window.STUDY_DATA && window.STUDY_DATA.subjects) || [];
      root.innerHTML = shellHTML(`
        <div class="aca-card" style="max-width:700px;margin:0 auto;">
          <h2 style="font-weight:900;margin-bottom:6px;">📝 Exam Simulator (محاكي الامتحانات)</h2>
          <p style="font-size:0.86rem;opacity:0.78;margin-bottom:16px;">يسحب أسئلة عشوائية مباشرة من نفس بنك الـ <strong>${getAllQuestions('all').length} سؤالاً</strong> الموثّقة في الموقع (MCQ + صح/خطأ) بدون أي تكرار.</p>
          <div style="display:grid;gap:12px;">
            <label style="font-weight:800;font-size:0.84rem;">المادة:
              <select class="aca-select" id="aca-ex-subj" style="margin-top:4px;">
                <option value="all">امتحان شامل لكل المواد (${getAllQuestions('all').length} سؤال)</option>
                ${subjs.map(s => `<option value="${esc(s.id)}">${esc(s.title)} (${(s.questions || []).length} سؤال)</option>`).join('')}
              </select>
            </label>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <label style="font-weight:800;font-size:0.84rem;">عدد الأسئلة:
                <input type="number" min="5" max="100" value="15" class="aca-input" id="aca-ex-count" style="margin-top:4px;" />
              </label>
              <label style="font-weight:800;font-size:0.84rem;">المدة (دقائق):
                <input type="number" min="2" max="120" value="15" class="aca-input" id="aca-ex-mins" style="margin-top:4px;" />
              </label>
            </div>
            <button type="button" class="aca-btn aca-btn-primary" id="aca-ex-start">ابدأ الامتحان الآن</button>
          </div>
        </div>
      `);
      root.querySelector('#aca-ex-start')?.addEventListener('click', () => {
        const subjId = root.querySelector('#aca-ex-subj').value;
        const count = Math.max(5, Math.min(100, parseInt(root.querySelector('#aca-ex-count').value, 10) || 15));
        const mins = Math.max(2, Math.min(120, parseInt(root.querySelector('#aca-ex-mins').value, 10) || 15));
        const pool = getAllQuestions(subjId).slice();
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        activeExam = {
          subjId,
          qs: pool.slice(0, Math.min(count, pool.length)),
          answers: {},
          idx: 0,
          secsLeft: mins * 60,
          done: false
        };
        stopExamTimer();
        examTimerId = setInterval(() => {
          if (!activeExam || activeExam.done) { stopExamTimer(); return; }
          activeExam.secsLeft -= 1;
          const el = document.getElementById('aca-ex-timer');
          if (el) el.textContent = U.fmtTimer(activeExam.secsLeft);
          if (activeExam.secsLeft <= 0) finishExam(root);
        }, 1000);
        renderExam(root);
      });
      return;
    }

    if (activeExam.done) {
      const qs = activeExam.qs;
      let score = 0;
      const reviewHTML = qs.map((q, i) => {
        const pick = activeExam.answers[i];
        const ok = pick === q.ans;
        if (ok) score++;
        return `
          <div class="aca-card" style="margin-bottom:10px;border-inline-start:4px solid ${ok ? '#138a5e' : '#dc2626'};">
            <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <span class="aca-badge">${esc(q.subjectTitle)} • ${esc(q.sheet)}</span>
              <strong style="color:${ok ? '#138a5e' : '#dc2626'};">${ok ? '✓ صحيح' : '✗ خطأ'}</strong>
            </div>
            <p style="font-weight:800;margin-bottom:6px;direction:auto;">${i + 1}. ${esc(q.q)}</p>
            <div style="font-size:0.84rem;">إجابتك: <strong>${pick != null ? esc(q.options[pick]) : 'لم تُجب'}</strong> • الصحيحة: <strong style="color:#138a5e;">${esc(q.options[q.ans])}</strong></div>
            ${q.idea ? `<div class="aca-src">${esc(q.idea)}</div>` : ''}
          </div>
        `;
      }).join('');
      const pct = Math.round((score / Math.max(1, qs.length)) * 100);
      root.innerHTML = shellHTML(`
        <div class="aca-hero">
          <div>
            <h2>النتيجة: ${score} / ${qs.length} (${pct}%)</h2>
            <p>${pct >= 80 ? 'ممتاز! راجع الأخطاء القليلة بالأسفل.' : 'راجع الموضوعات اللي فيها أخطاء وجرّب إعادة الامتحان.'}</p>
          </div>
          <div style="display:flex;gap:8px;" class="aca-no-print">
            <button type="button" class="aca-btn aca-btn-amber" id="aca-ex-new">امتحان جديد</button>
            <button type="button" class="aca-btn aca-btn-ghost" style="color:#fff;border-color:rgba(255,255,255,0.3);" onclick="window.print()">طباعة المراجعة</button>
          </div>
        </div>
        ${reviewHTML}
      `);
      root.querySelector('#aca-ex-new')?.addEventListener('click', () => { activeExam = null; renderExam(root); });
      return;
    }

    const q = activeExam.qs[activeExam.idx];
    const picked = activeExam.answers[activeExam.idx];
    root.innerHTML = shellHTML(`
      <div class="aca-card" style="max-width:780px;margin:0 auto;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;">
          <span class="aca-badge">سؤال ${activeExam.idx + 1} / ${activeExam.qs.length} • ${esc(q.subjectTitle)}</span>
          <strong id="aca-ex-timer" style="font-size:1rem;direction:ltr;color:#e29d27;">${U.fmtTimer(activeExam.secsLeft)}</strong>
        </div>
        <div class="aca-prog" style="margin-bottom:16px;"><span style="width:${Math.round(((activeExam.idx + 1) / activeExam.qs.length) * 100)}%"></span></div>
        <p style="font-size:1rem;font-weight:800;margin-bottom:14px;direction:auto;">${esc(q.q)}</p>
        <div>
          ${(q.options || []).map((o, i) => `
            <button type="button" class="aca-opt ${picked === i ? 'selected' : ''}" data-ex-opt="${i}">${esc(o)}</button>
          `).join('')}
        </div>
        <div style="display:flex;justify-content:space-between;gap:8px;margin-top:16px;flex-wrap:wrap;">
          <button type="button" class="aca-btn aca-btn-ghost" id="aca-ex-prev" ${activeExam.idx === 0 ? 'disabled' : ''}>السابق</button>
          <div style="display:flex;gap:8px;">
            ${activeExam.idx < activeExam.qs.length - 1
              ? `<button type="button" class="aca-btn aca-btn-primary" id="aca-ex-next">التالي</button>`
              : `<button type="button" class="aca-btn aca-btn-amber" id="aca-ex-finish">إنهاء وتصحيح</button>`}
          </div>
        </div>
      </div>
    `);
    root.querySelectorAll('[data-ex-opt]').forEach((b) => {
      b.addEventListener('click', () => {
        activeExam.answers[activeExam.idx] = parseInt(b.dataset.exOpt, 10);
        renderExam(root);
      });
    });
    root.querySelector('#aca-ex-prev')?.addEventListener('click', () => { activeExam.idx--; renderExam(root); });
    root.querySelector('#aca-ex-next')?.addEventListener('click', () => { activeExam.idx++; renderExam(root); });
    root.querySelector('#aca-ex-finish')?.addEventListener('click', () => finishExam(root));
  }

  function finishExam(root) {
    stopExamTimer();
    if (!activeExam || activeExam.done) return;
    activeExam.done = true;
    const st = loadState();
    let score = 0;
    activeExam.qs.forEach((q, i) => {
      const ok = activeExam.answers[i] === q.ans;
      if (ok) score++;
      const wk = `${q.subjectId}::${q.sheet}`;
      st.weakStats[wk] = st.weakStats[wk] || { wrong: 0, seen: 0 };
      st.weakStats[wk].seen++;
      if (!ok) st.weakStats[wk].wrong++;
    });
    const pct = Math.round((score / Math.max(1, activeExam.qs.length)) * 100);
    st.examAttempts.push({ ts: Date.now(), subj: activeExam.subjId, total: activeExam.qs.length, score, pct });
    logActivity(st, `امتحان ${activeExam.subjId === 'all' ? 'شامل' : activeExam.subjId}: ${score}/${activeExam.qs.length} (${pct}%)`, 'exam');
    saveState(st);
    renderExam(root);
  }

  // ==================== 3. IMAGE OCCLUSION (Educational Illustrations + Local Custom Upload) ====================
  let occDeckIdx = 0;
  let occRevealed = new Set();
  let occCreateMode = false;
  let draftCustomImg = null;
  let draftMasks = [];

  function loadCustomDecks() { return U.readJSON(LOCAL_IMG_KEY, []); }
  function saveCustomDecks(arr) { return U.writeJSON(LOCAL_IMG_KEY, arr); }

  function renderOcclusion(root) {
    const builtIn = (window.ACADEMY_DATA && window.ACADEMY_DATA.occlusionDecks) || [];
    const custom = loadCustomDecks();
    const allDecks = [...builtIn, ...custom];
    if (occDeckIdx >= allDecks.length) occDeckIdx = 0;
    const deck = allDecks[occDeckIdx];

    if (occCreateMode) {
      root.innerHTML = shellHTML(`
        <div class="aca-card" style="max-width:820px;margin:0 auto;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <h2 style="font-weight:900;">➕ إنشاء تمرين إخفاء صورة (محلياً على جهازك)</h2>
            <button type="button" class="aca-btn aca-btn-ghost aca-btn-sm" id="occ-cancel-create">رجوع</button>
          </div>
          <p style="font-size:0.8rem;opacity:0.78;margin-bottom:12px;">الصور المرفوعة تُحفظ محلياً في جهازك فقط (لا تُرفع لـ Firestore حتى لا تمتلئ مساحة المزامنة).</p>
          <input class="aca-input" id="occ-new-title" placeholder="اسم التمرين (مثلاً: مخطط المحاور)" style="margin-bottom:10px;" />
          <input type="file" accept="image/*" id="occ-new-file" style="margin-bottom:12px;" />
          <div id="occ-draft-area">
            ${draftCustomImg ? `
              <p style="font-size:0.8rem;margin-bottom:6px;">اضغط في أي مكان على الصورة لإضافة مربع إخفاء (ثم اكتب اسمه):</p>
              <div class="aca-occ-stage" id="occ-draft-stage">
                <img src="${draftCustomImg}" alt="custom" />
                ${draftMasks.map((m, i) => `<div class="aca-occ-mask" style="left:${m.x}%;top:${m.y}%;width:${m.w}%;height:${m.h}%;">${esc(m.label)}</div>`).join('')}
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
                <button type="button" class="aca-btn aca-btn-primary" id="occ-save-custom">حفظ التمرين</button>
                <button type="button" class="aca-btn aca-btn-danger" id="occ-clear-masks">مسح المربعات (${draftMasks.length})</button>
              </div>
            ` : ''}
          </div>
        </div>
      `);
      root.querySelector('#occ-cancel-create')?.addEventListener('click', () => { occCreateMode = false; renderOcclusion(root); });
      root.querySelector('#occ-new-file')?.addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          const img = new Image();
          img.onload = () => {
            const maxW = 900;
            const s = img.width > maxW ? maxW / img.width : 1;
            const c = document.createElement('canvas');
            c.width = Math.round(img.width * s);
            c.height = Math.round(img.height * s);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            draftCustomImg = c.toDataURL('image/jpeg', 0.78);
            draftMasks = [];
            renderOcclusion(root);
          };
          img.src = r.result;
        };
        r.readAsDataURL(f);
      });
      root.querySelector('#occ-draft-stage')?.addEventListener('click', (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = Math.max(0, Math.min(82, Math.round(((e.clientX - rect.left) / rect.width) * 100 - 8)));
        const y = Math.max(0, Math.min(86, Math.round(((e.clientY - rect.top) / rect.height) * 100 - 6)));
        const label = window.prompt('اكتب الإجابة التي ستظهر عند كشف هذا المربع:');
        if (label && label.trim()) {
          draftMasks.push({ id: 'cm' + Date.now(), x, y, w: 18, h: 12, label: label.trim() });
          renderOcclusion(root);
        }
      });
      root.querySelector('#occ-clear-masks')?.addEventListener('click', () => { draftMasks = []; renderOcclusion(root); });
      root.querySelector('#occ-save-custom')?.addEventListener('click', () => {
        const title = (root.querySelector('#occ-new-title').value || '').trim() || 'تمرين صورة مخصّص';
        if (!draftCustomImg || !draftMasks.length) return alert('ارفع صورة وأضف مربع إخفاء واحد على الأقل.');
        const arr = loadCustomDecks();
        arr.push({ id: 'custom-' + Date.now(), title, badge: 'Custom Local Image', source: 'صورة مرفوعة محلياً من جهازك', img: draftCustomImg, masks: draftMasks });
        saveCustomDecks(arr);
        occDeckIdx = allDecks.length;
        occCreateMode = false;
        draftCustomImg = null;
        draftMasks = [];
        occRevealed = new Set();
        renderOcclusion(root);
      });
      return;
    }

    const st = loadState();
    const stat = st.occStats[deck.id] || { ok: 0, bad: 0 };
    root.innerHTML = shellHTML(`
      <div class="aca-card">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
          <div>
            <h2 style="font-weight:900;">${esc(deck.title)}</h2>
            <span class="aca-badge">${esc(deck.badge)}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <select class="aca-select" id="occ-pick" style="width:auto;">
              ${allDecks.map((d, i) => `<option value="${i}" ${i === occDeckIdx ? 'selected' : ''}>${esc(d.title)}</option>`).join('')}
            </select>
            <button type="button" class="aca-btn aca-btn-amber aca-btn-sm" id="occ-create-btn">+ أضف صورتك</button>
          </div>
        </div>
        <div class="aca-occ-stage">
          ${deck.svg ? deck.svg : `<img src="${deck.img}" alt="${esc(deck.title)}" />`}
          ${(deck.masks || []).map((m) => `
            <button type="button" class="aca-occ-mask ${occRevealed.has(m.id) ? 'revealed' : ''}" data-mask="${esc(m.id)}"
              style="left:${m.x}%;top:${m.y}%;width:${m.w}%;height:${m.h}%;">
              ${occRevealed.has(m.id) ? esc(m.label) : '؟ اكشف'}
            </button>
          `).join('')}
        </div>
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="aca-btn aca-btn-ghost aca-btn-sm" id="occ-show-all">Show All (اكشف الكل)</button>
            <button type="button" class="aca-btn aca-btn-ghost aca-btn-sm" id="occ-hide-all">إخفاء الكل</button>
            <button type="button" class="aca-btn aca-btn-primary aca-btn-sm" id="occ-mark-ok">✓ تقييم: صح</button>
            <button type="button" class="aca-btn aca-btn-danger aca-btn-sm" id="occ-mark-bad">✗ تقييم: خطأ</button>
          </div>
          <span style="font-size:0.8rem;font-weight:800;">نتيجتك: ✓ ${stat.ok} | ✗ ${stat.bad}</span>
        </div>
        <div class="aca-src">المصدر: ${esc(deck.source)}</div>
      </div>
    `);
    root.querySelector('#occ-pick')?.addEventListener('change', (e) => { occDeckIdx = parseInt(e.target.value, 10); occRevealed = new Set(); renderOcclusion(root); });
    root.querySelector('#occ-create-btn')?.addEventListener('click', () => { occCreateMode = true; renderOcclusion(root); });
    root.querySelectorAll('[data-mask]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.mask;
        if (occRevealed.has(id)) occRevealed.delete(id); else occRevealed.add(id);
        renderOcclusion(root);
      });
    });
    root.querySelector('#occ-show-all')?.addEventListener('click', () => { (deck.masks || []).forEach(m => occRevealed.add(m.id)); renderOcclusion(root); });
    root.querySelector('#occ-hide-all')?.addEventListener('click', () => { occRevealed = new Set(); renderOcclusion(root); });
    const recordOcc = (isOk) => {
      const cur = loadState();
      cur.occStats[deck.id] = cur.occStats[deck.id] || { ok: 0, bad: 0 };
      if (isOk) cur.occStats[deck.id].ok++; else cur.occStats[deck.id].bad++;
      logActivity(cur, `تقييم Image Occlusion (${deck.title})`, 'occlusion');
      saveState(cur);
      renderOcclusion(root);
    };
    root.querySelector('#occ-mark-ok')?.addEventListener('click', () => recordOcc(true));
    root.querySelector('#occ-mark-bad')?.addEventListener('click', () => recordOcc(false));
  }

  // ==================== 4. FAULT DIAGNOSIS CHALLENGE ====================
  let faultIdx = 0;
  function renderFaults(root) {
    const list = (window.ACADEMY_DATA && window.ACADEMY_DATA.faultScenarios) || [];
    const sc = list[faultIdx];
    const st = loadState();
    const done = st.faultsDone[sc.id];

    root.innerHTML = shellHTML(`
      <div class="aca-card" style="max-width:820px;margin:0 auto;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;">
          <h2 style="font-weight:900;">🔧 Fault Diagnosis Challenge</h2>
          <select class="aca-select" id="fd-pick" style="width:auto;">
            ${list.map((x, i) => `<option value="${i}" ${i === faultIdx ? 'selected' : ''}>${i + 1}. ${esc(x.title)}${x.awaitingSource ? ' (بانتظار مصدر)' : ''}</option>`).join('')}
          </select>
        </div>
        <span class="aca-badge">${esc(sc.enTitle)}</span>
        <p style="margin:10px 0;font-weight:700;">${esc(sc.situation)}</p>
        <div style="background:rgba(220,38,38,0.07);border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:0.84rem;">
          <strong>الأعراض الملاحظة:</strong>
          <ul style="margin:4px 18px 0;">${sc.symptoms.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
        </div>
        ${sc.awaitingSource ? `
          <div class="aca-src">⚠️ ${esc(sc.explanation)}</div>
        ` : `
          <strong style="display:block;font-size:0.86rem;margin-bottom:8px;">اختر القرار التشخيصي الصحيح:</strong>
          ${sc.options.map((o, i) => `<button type="button" class="aca-opt" data-fd-opt="${i}">${esc(o)}</button>`).join('')}
          <div id="fd-res" style="margin-top:10px;font-size:0.85rem;">
            ${done ? `<div class="aca-src"><strong>${done.ok ? '✅ تم الحل بنجاح.' : 'تمت المراجعة.'}</strong> ${esc(sc.explanation)}<br/><strong>المصدر:</strong> ${esc(sc.source)}</div>` : ''}
          </div>
        `}
      </div>
    `);
    root.querySelector('#fd-pick')?.addEventListener('change', (e) => { faultIdx = parseInt(e.target.value, 10); renderFaults(root); });
    root.querySelectorAll('[data-fd-opt]').forEach((b) => {
      b.addEventListener('click', () => {
        const pick = parseInt(b.dataset.fdOpt, 10);
        const ok = pick === sc.correct;
        root.querySelectorAll('[data-fd-opt]').forEach((x, i) => {
          x.disabled = true;
          if (i === sc.correct) x.classList.add('correct');
          else if (i === pick && !ok) x.classList.add('wrong');
        });
        const cur = loadState();
        cur.faultsDone[sc.id] = { ok, ts: Date.now() };
        logActivity(cur, `تشخيص عطل: ${sc.title}`, 'faults');
        saveState(cur);
        root.querySelector('#fd-res').innerHTML = `
          <div class="aca-src">
            <strong>${ok ? '✅ تشخيص صحيح!' : '❌ ليس الأدق — انظر الإجابة المظللة بالأخضر.'}</strong><br/>
            ${esc(sc.explanation)}<br/>
            <strong>خطوات الفحص:</strong> ${sc.inspectionSteps.map(esc).join(' • ')}<br/>
            <strong>المصدر:</strong> ${esc(sc.source)}
          </div>`;
      });
    });
  }

  // ==================== 5. PROCESS SEQUENCING (Drag & Drop + Accessible Arrows) ====================
  let seqIdx = 0;
  let seqOrder = [];
  let seqChecked = null;

  function initSeqOrder() {
    const list = (window.ACADEMY_DATA && window.ACADEMY_DATA.sequences) || [];
    const sc = list[seqIdx];
    seqOrder = (sc ? sc.steps : []).slice();
    for (let i = seqOrder.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [seqOrder[i], seqOrder[j]] = [seqOrder[j], seqOrder[i]];
    }
    seqChecked = null;
  }

  function renderSequence(root) {
    const list = (window.ACADEMY_DATA && window.ACADEMY_DATA.sequences) || [];
    const sc = list[seqIdx];
    if (!seqOrder.length) initSeqOrder();

    root.innerHTML = shellHTML(`
      <div class="aca-card" style="max-width:800px;margin:0 auto;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
          <h2 style="font-weight:900;">↕️ Process Sequencing</h2>
          <select class="aca-select" id="sq-pick" style="width:auto;">
            ${list.map((x, i) => `<option value="${i}" ${i === seqIdx ? 'selected' : ''}>${i + 1}. ${esc(x.title)}</option>`).join('')}
          </select>
        </div>
        <p style="font-size:0.84rem;opacity:0.78;margin-bottom:12px;">رتّب الخطوات من الأول للأخير بالسحب والإفلات أو بأزرار الأسهم (▲ / ▼) للموبايل والكيبورد.</p>
        <div class="aca-seq-list" id="sq-list">
          ${seqOrder.map((step, i) => {
            const cls = seqChecked ? (step.id === sc.steps[i].id ? 'ok' : 'bad') : '';
            return `
              <div class="aca-seq-item ${cls}" draggable="true" data-sq-i="${i}">
                <span class="aca-seq-num">${i + 1}</span>
                <span style="flex:1;font-size:0.86rem;font-weight:700;">${esc(step.text)}</span>
                <div class="aca-seq-arrows">
                  <button type="button" class="aca-btn aca-btn-ghost aca-btn-sm" data-mv-up="${i}" aria-label="لأعلى" ${i === 0 ? 'disabled' : ''}>▲</button>
                  <button type="button" class="aca-btn aca-btn-ghost aca-btn-sm" data-mv-dn="${i}" aria-label="لأسفل" ${i === seqOrder.length - 1 ? 'disabled' : ''}>▼</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="aca-btn aca-btn-primary" id="sq-check">Check Answer (تحقق)</button>
          <button type="button" class="aca-btn aca-btn-ghost" id="sq-show">Show Correct Order</button>
          <button type="button" class="aca-btn aca-btn-ghost" id="sq-shuffle">إعادة خلط</button>
        </div>
        ${seqChecked ? `<div class="aca-src"><strong>النتيجة: ${seqChecked.okCount} / ${sc.steps.length}</strong> — ${esc(sc.explanation)}<br/><strong>المصدر:</strong> ${esc(sc.source)}</div>` : ''}
      </div>
    `);

    root.querySelector('#sq-pick')?.addEventListener('change', (e) => { seqIdx = parseInt(e.target.value, 10); initSeqOrder(); renderSequence(root); });
    root.querySelectorAll('[data-mv-up]').forEach(b => b.addEventListener('click', () => {
      const i = parseInt(b.dataset.mvUp, 10);
      if (i > 0) { [seqOrder[i - 1], seqOrder[i]] = [seqOrder[i], seqOrder[i - 1]]; seqChecked = null; renderSequence(root); }
    }));
    root.querySelectorAll('[data-mv-dn]').forEach(b => b.addEventListener('click', () => {
      const i = parseInt(b.dataset.mvDn, 10);
      if (i < seqOrder.length - 1) { [seqOrder[i], seqOrder[i + 1]] = [seqOrder[i + 1], seqOrder[i]]; seqChecked = null; renderSequence(root); }
    }));

    // HTML5 Drag & Drop
    let dragFrom = null;
    root.querySelectorAll('.aca-seq-item').forEach((el) => {
      el.addEventListener('dragstart', () => { dragFrom = parseInt(el.dataset.sqI, 10); el.classList.add('dragging'); });
      el.addEventListener('dragend', () => el.classList.remove('dragging'));
      el.addEventListener('dragover', (e) => e.preventDefault());
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        const to = parseInt(el.dataset.sqI, 10);
        if (dragFrom == null || dragFrom === to) return;
        const [moved] = seqOrder.splice(dragFrom, 1);
        seqOrder.splice(to, 0, moved);
        seqChecked = null;
        renderSequence(root);
      });
    });

    root.querySelector('#sq-check')?.addEventListener('click', () => {
      let okCount = 0;
      seqOrder.forEach((s, i) => { if (s.id === sc.steps[i].id) okCount++; });
      seqChecked = { okCount };
      const cur = loadState();
      cur.seqDone[sc.id] = { ok: okCount === sc.steps.length, score: `${okCount}/${sc.steps.length}`, ts: Date.now() };
      logActivity(cur, `ترتيب خطوات (${sc.title}): ${okCount}/${sc.steps.length}`, 'sequence');
      saveState(cur);
      renderSequence(root);
    });
    root.querySelector('#sq-show')?.addEventListener('click', () => {
      seqOrder = sc.steps.slice();
      seqChecked = { okCount: sc.steps.length };
      renderSequence(root);
    });
    root.querySelector('#sq-shuffle')?.addEventListener('click', () => { initSeqOrder(); renderSequence(root); });
  }

  // ==================== 6. TERMINOLOGY TRAINER (Reuses RAILWAY_GLOSSARY + Speech) ====================
  let vocabIdx = 0;
  let vocabFlipped = false;
  let vocabQuery = '';
  let vocabCat = 'all';

  function renderVocab(root) {
    const all = window.RAILWAY_GLOSSARY || [];
    const cats = ['all', ...new Set(all.map(t => t.category).filter(Boolean))];
    const filtered = all.filter((t) => {
      const okCat = vocabCat === 'all' || t.category === vocabCat;
      const q = vocabQuery.trim().toLowerCase();
      const okQ = !q || t.en.toLowerCase().includes(q) || t.ar.toLowerCase().includes(q) || (t.def || '').toLowerCase().includes(q);
      return okCat && okQ;
    });
    if (vocabIdx >= filtered.length) vocabIdx = 0;
    const item = filtered[vocabIdx];
    const st = loadState();
    const status = item ? st.vocabStatus[item.en] : '';

    root.innerHTML = shellHTML(`
      <div class="aca-card" style="max-width:780px;margin:0 auto;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;">
          <h2 style="font-weight:900;">📘 Railway Terminology Trainer</h2>
          <span class="aca-badge">${Object.values(st.vocabStatus).filter(v => v === 'know').length} / ${all.length} متقن</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr auto;gap:8px;margin-bottom:14px;">
          <input class="aca-input" id="vc-search" placeholder="ابحث بمصطلح إنجليزي أو عربي..." value="${esc(vocabQuery)}" />
          <select class="aca-select" id="vc-cat" style="width:auto;">
            ${cats.map(c => `<option value="${esc(c)}" ${c === vocabCat ? 'selected' : ''}>${c === 'all' ? 'كل التصنيفات' : esc(c)}</option>`).join('')}
          </select>
        </div>
        ${item ? `
          <div class="aca-fc-box" id="vc-card">
            <span class="aca-badge" style="margin-bottom:8px;">${esc(item.category || 'Railway')} • ${vocabIdx + 1}/${filtered.length}</span>
            <div style="font-size:1.55rem;font-weight:900;direction:ltr;">${esc(item.en)}</div>
            ${vocabFlipped ? `
              <div style="font-size:1.15rem;font-weight:800;color:#f6d58e;margin-top:8px;">${esc(item.ar)}</div>
              <p style="font-size:0.86rem;opacity:0.88;margin-top:8px;direction:ltr;max-width:520px;">${esc(item.def || '')}</p>
            ` : '<p style="font-size:0.82rem;opacity:0.7;margin-top:10px;">اضغط على البطاقة لإظهار المعنى والتعريف</p>'}
          </div>
          <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;">
            <button type="button" class="aca-btn aca-btn-ghost" id="vc-speak">🔊 نطق</button>
            <button type="button" class="aca-btn aca-btn-primary" id="vc-know">✓ أعرفه ${status === 'know' ? '(معلّم)' : ''}</button>
            <button type="button" class="aca-btn aca-btn-danger" id="vc-dont">✗ لا أعرفه</button>
            <button type="button" class="aca-btn aca-btn-ghost" id="vc-next">التالي ←</button>
            <button type="button" class="aca-btn aca-btn-amber" id="vc-rand">عشوائي</button>
          </div>
        ` : '<p style="text-align:center;opacity:0.7;">لا توجد مصطلحات مطابقة للبحث.</p>'}
      </div>
    `);

    root.querySelector('#vc-search')?.addEventListener('input', (e) => { vocabQuery = e.target.value; vocabIdx = 0; renderVocab(root); });
    root.querySelector('#vc-cat')?.addEventListener('change', (e) => { vocabCat = e.target.value; vocabIdx = 0; renderVocab(root); });
    root.querySelector('#vc-card')?.addEventListener('click', () => { vocabFlipped = !vocabFlipped; renderVocab(root); });
    root.querySelector('#vc-speak')?.addEventListener('click', () => {
      if (item && 'speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(item.en);
        u.lang = 'en-US';
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
      }
    });
    const setStatus = (val) => {
      const cur = loadState();
      cur.vocabStatus[item.en] = val;
      logActivity(cur, `مراجعة مصطلح: ${item.en}`, 'vocab');
      saveState(cur);
      vocabFlipped = false;
      vocabIdx = (vocabIdx + 1) % Math.max(1, filtered.length);
      renderVocab(root);
    };
    root.querySelector('#vc-know')?.addEventListener('click', () => setStatus('know'));
    root.querySelector('#vc-dont')?.addEventListener('click', () => setStatus('dont'));
    root.querySelector('#vc-next')?.addEventListener('click', () => { vocabFlipped = false; vocabIdx = (vocabIdx + 1) % Math.max(1, filtered.length); renderVocab(root); });
    root.querySelector('#vc-rand')?.addEventListener('click', () => { vocabFlipped = false; vocabIdx = Math.floor(Math.random() * filtered.length); renderVocab(root); });
  }

  // ==================== 7. FORMULA TRAINER ====================
  let fmIdx = 0;
  function renderFormulas(root) {
    const drills = (window.ACADEMY_DATA && window.ACADEMY_DATA.formulaDrills) || [];
    const f = drills[fmIdx];
    const st = loadState();
    root.innerHTML = shellHTML(`
      <div class="aca-card" style="max-width:780px;margin:0 auto;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;">
          <h2 style="font-weight:900;">📐 Formula Trainer</h2>
          <select class="aca-select" id="fm-pick" style="width:auto;">
            ${drills.map((x, i) => `<option value="${i}" ${i === fmIdx ? 'selected' : ''}>${i + 1}. ${esc(x.title)} ${st.formulasDone[x.id]?.ok ? '✓' : ''}</option>`).join('')}
          </select>
        </div>
        <div style="text-align:center;font-size:1.5rem;font-weight:900;direction:ltr;padding:22px;border-radius:14px;background:rgba(15,23,42,0.05);margin-bottom:14px;">
          ${esc(f.prompt)}
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;">
          ${f.choices.map((c) => `<button type="button" class="aca-opt" style="text-align:center;direction:ltr;" data-fm-ch="${esc(c)}">${esc(c)}</button>`).join('')}
        </div>
        <div id="fm-res" style="margin-top:10px;"></div>
      </div>
    `);
    root.querySelector('#fm-pick')?.addEventListener('change', (e) => { fmIdx = parseInt(e.target.value, 10); renderFormulas(root); });
    root.querySelectorAll('[data-fm-ch]').forEach((b) => {
      b.addEventListener('click', () => {
        const ok = b.dataset.fmCh === f.answer;
        root.querySelectorAll('[data-fm-ch]').forEach((x) => {
          x.disabled = true;
          if (x.dataset.fmCh === f.answer) x.classList.add('correct');
          else if (x === b && !ok) x.classList.add('wrong');
        });
        const cur = loadState();
        cur.formulasDone[f.id] = { ok, ts: Date.now() };
        logActivity(cur, `تدريب قانون: ${f.title}`, 'formulas');
        saveState(cur);
        root.querySelector('#fm-res').innerHTML = `<div class="aca-src"><strong>${ok ? '✅ صحيح!' : '❌ الرمز الصحيح هو: ' + esc(f.answer)}</strong><br/>${esc(f.symbols)}<br/><strong>الوحدة:</strong> ${esc(f.unit)} • <strong>المصدر:</strong> ${esc(f.source)}</div>`;
      });
    });
  }

  // ==================== 8. SMART STUDY PLANNER (Transparent Rules, No Fake AI) ====================
  function renderPlanner(root) {
    const st = loadState();
    const today = Date.now();
    // Transparent priority score: closer exam + lower understanding + high priority
    const ranked = st.planner
      .filter((t) => !t.done)
      .slice()
      .sort((a, b) => {
        const da = a.examDate ? Math.max(0, (new Date(a.examDate).getTime() - today) / 86400000) : 60;
        const db = b.examDate ? Math.max(0, (new Date(b.examDate).getTime() - today) / 86400000) : 60;
        const pa = (a.priority === 'high' ? 3 : a.priority === 'med' ? 2 : 1) + (6 - (a.understanding || 3)) + (da < 5 ? 4 : da < 10 ? 2 : 0);
        const pb = (b.priority === 'high' ? 3 : b.priority === 'med' ? 2 : 1) + (6 - (b.understanding || 3)) + (db < 5 ? 4 : db < 10 ? 2 : 0);
        return pb - pa;
      });

    root.innerHTML = shellHTML(`
      <div class="aca-card" style="margin-bottom:14px;">
        <h2 style="font-weight:900;margin-bottom:6px;">📅 Smart Study Planner</h2>
        <p style="font-size:0.82rem;opacity:0.78;margin-bottom:12px;">اقتراحات المراجعة محسوبة بقواعد واضحة: (الأولوية + قرب موعد الامتحان + انخفاض مستوى الفهم).</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-bottom:10px;">
          <input class="aca-input" id="pl-subj" placeholder="المادة (مثلاً: Diesel)" />
          <input class="aca-input" id="pl-topic" placeholder="الموضوع (مثلاً: Pumps)" />
          <input class="aca-input" id="pl-date" type="date" />
          <select class="aca-select" id="pl-prio">
            <option value="high">أولوية عالية</option>
            <option value="med" selected>أولوية متوسطة</option>
            <option value="low">أولوية منخفضة</option>
          </select>
          <input class="aca-input" id="pl-hrs" type="number" step="0.5" min="0.5" value="1" placeholder="الساعات" />
          <button type="button" class="aca-btn aca-btn-primary" id="pl-add">+ إضافة للخطة</button>
        </div>
      </div>

      ${ranked.length ? `
        <div class="aca-card" style="margin-bottom:14px;border-inline-start:4px solid #e29d27;">
          <h3 style="font-weight:900;margin-bottom:6px;">⭐ الأولوية المقترحة الآن</h3>
          <div style="font-size:0.88rem;">ابدأ بـ <strong>${esc(ranked[0].subject)} — ${esc(ranked[0].topic)}</strong> (${esc(ranked[0].estHours)} ساعة • فهم ${ranked[0].understanding}/5${ranked[0].examDate ? ' • امتحان ' + esc(ranked[0].examDate) : ''}).</div>
        </div>
      ` : ''}

      <div class="aca-card">
        <h3 style="font-weight:900;margin-bottom:10px;">موضوعات الخطة (${st.planner.length})</h3>
        ${st.planner.length ? st.planner.map((t, i) => `
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:10px 0;border-bottom:1px solid rgba(15,23,42,0.08);">
            <div>
              <label style="font-weight:800;cursor:pointer;">
                <input type="checkbox" data-pl-done="${i}" ${t.done ? 'checked' : ''} />
                <span style="${t.done ? 'text-decoration:line-through;opacity:0.6;' : ''}">${esc(t.subject)} — ${esc(t.topic)}</span>
              </label>
              <div style="font-size:0.75rem;opacity:0.74;">${esc(t.estHours)} ساعة • فهم: ${t.understanding}/5 ${t.examDate ? '• امتحان: ' + esc(t.examDate) : ''}</div>
              ${t.note ? `<div style="font-size:0.76rem;color:#138a5e;">ملاحظة: ${esc(t.note)}</div>` : ''}
            </div>
            <div style="display:flex;gap:4px;">
              <button type="button" class="aca-btn aca-btn-ghost aca-btn-sm" data-pl-note="${i}">ملاحظة</button>
              <button type="button" class="aca-btn aca-btn-danger aca-btn-sm" data-pl-del="${i}">حذف</button>
            </div>
          </div>
        `).join('') : '<p style="font-size:0.84rem;opacity:0.7;">أضف أول موضوع عشان تبدأ تنظيم مذاكرتك.</p>'}
      </div>
    `);

    root.querySelector('#pl-add')?.addEventListener('click', () => {
      const subject = root.querySelector('#pl-subj').value.trim();
      const topic = root.querySelector('#pl-topic').value.trim();
      if (!subject || !topic) return alert('اكتب اسم المادة والموضوع.');
      const cur = loadState();
      cur.planner.push({
        id: 'pl-' + Date.now(),
        subject, topic,
        examDate: root.querySelector('#pl-date').value,
        priority: root.querySelector('#pl-prio').value,
        estHours: parseFloat(root.querySelector('#pl-hrs').value) || 1,
        understanding: 3, done: false, note: ''
      });
      logActivity(cur, `إضافة موضوع للخطة: ${subject} — ${topic}`, 'planner');
      saveState(cur);
      renderPlanner(root);
    });
    root.querySelectorAll('[data-pl-done]').forEach(cb => cb.addEventListener('change', () => {
      const cur = loadState();
      cur.planner[parseInt(cb.dataset.plDone, 10)].done = cb.checked;
      saveState(cur);
      renderPlanner(root);
    }));
    root.querySelectorAll('[data-pl-note]').forEach(b => b.addEventListener('click', () => {
      const idx = parseInt(b.dataset.plNote, 10);
      const cur = loadState();
      const txt = window.prompt('ملاحظة شخصية للموضوع:', cur.planner[idx].note || '');
      if (txt != null) { cur.planner[idx].note = txt.trim(); saveState(cur); renderPlanner(root); }
    }));
    root.querySelectorAll('[data-pl-del]').forEach(b => b.addEventListener('click', () => {
      const cur = loadState();
      cur.planner.splice(parseInt(b.dataset.plDel, 10), 1);
      saveState(cur);
      renderPlanner(root);
    }));
  }

  function handleHashRoute() {
    const h = location.hash || '';
    if (h === '#academy') openAcademy('dashboard');
    else if (h.startsWith('#academy/')) openAcademy(h.slice('#academy/'.length));
  }

  function mount() {
    document.getElementById('rsl-academy-btn')?.addEventListener('click', () => openAcademy('dashboard'));
    window.addEventListener('hashchange', handleHashRoute);
    handleHashRoute();
  }

  window.RSL_ACADEMY = { open: openAcademy, close: closeAcademy };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
