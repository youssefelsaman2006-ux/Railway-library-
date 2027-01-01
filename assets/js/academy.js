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
  const fmtMath = (s) => (window.RSL_UTILS && window.RSL_UTILS.formatRichMath) ? window.RSL_UTILS.formatRichMath(s) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const EN_SUBJECT = {
    'applied-mechanics': 'Applied Mechanics',
    'modernization': 'Modernization of Railways',
    'modern-welded': 'Modern Welded Rail',
    'testing-track': 'Testing of Track',
    'assembly-testing': 'Assembly & Testing',
    'english-2': 'English 2',
    'diesel-injection': 'Diesel Injection',
    'rolling-stock': 'Rolling Stock',
    'custom': 'My Uploaded Diagrams'
  };
  function enSubjName(id, fallback) {
    return EN_SUBJECT[id] || fallback || id || '';
  }
  function getFullGlossary() {
    const base = window.RAILWAY_GLOSSARY || [];
    const extra = (window.ACADEMY_DATA && window.ACADEMY_DATA.extraGlossary) || [];
    const seen = new Set(base.map(t => String(t.en || '').toLowerCase().trim()));
    return [...base, ...extra.filter(t => !seen.has(String(t.en || '').toLowerCase().trim()))];
  }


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

  // Smart Daily Challenge: always picks from the nearest upcoming exam's subject,
  // and automatically advances to the next subject as soon as each exam finishes.
  function getDailyQuestion() {
    const subjs = (window.STUDY_DATA && window.STUDY_DATA.subjects) || [];
    const now = Date.now();
    const upcoming = subjs
      .filter(s => s.examDate && (s.questions || []).length > 0 && new Date(s.examDate).getTime() >= now)
      .sort((a, b) => new Date(a.examDate).getTime() - new Date(b.examDate).getTime());
    const pool = upcoming.length ? getAllQuestions(upcoming[0].id) : getAllQuestions('all');
    if (!pool.length) return null;
    const td = todayISO().replace(/-/g, '');
    const idx = parseInt(td, 10) % pool.length;
    return pool[idx];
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
    window.goatcounter?.count?.({ path: 'academy-' + (tab || 'home'), title: 'Academy: ' + (tab || 'home'), event: true });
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
      ['essay', 'الأسئلة المقالي'],
      ['planner', 'الخطة']
    ];
    const primaryIds = new Set(['dashboard', 'exam', 'formulas']);
    const secondaryTabs = tabs.filter(([id]) => !primaryIds.has(id));
    const moreActive = secondaryTabs.some(([id]) => id === currentTab);
    return `
      <div class="aca-wrap">
        <div class="aca-topbar aca-no-print">
          <div class="aca-brand">
            <span class="aca-brand-ico">${ICO.cap}</span>
            <span>Railway Academy</span>
          </div>
          <div class="aca-nav-row">
            <button type="button" class="aca-nav-btn is-back" id="aca-back-home">${ICO.home}<span>المكتبة</span></button>
            ${tabs.map(([id, label]) => `<button type="button" class="aca-nav-btn ${primaryIds.has(id) ? '' : 'is-secondary-tab'} ${currentTab === id ? 'active' : ''}" data-aca-tab="${id}">${label}</button>`).join('')}
            <div class="aca-more-wrap">
              <button type="button" class="aca-nav-btn ${moreActive ? 'active' : ''}" id="aca-more-btn" aria-haspopup="menu" aria-expanded="false">المزيد ▾</button>
              <div class="aca-more-menu" id="aca-more-menu" role="menu">
                ${secondaryTabs.map(([id, label]) => `<button type="button" role="menuitem" class="aca-nav-btn ${currentTab === id ? 'active' : ''}" data-aca-tab="${id}">${label}</button>`).join('')}
              </div>
            </div>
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
    else if (currentTab === 'essay') renderEssay(root);
    else if (currentTab === 'planner') renderPlanner(root);

    // #aca-more-btn is handled via permanent event delegation in mount()
    // Nav & tab clicks are handled via permanent event delegation in mount()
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
      { id: 'vocab', ico: ICO.vocab, col: '#7a36d6', soft: 'rgba(122,54,214,0.14)', title: 'Terminology Trainer', desc: 'تدريب مصطلحات السكك الحديدية بالإنجليزي والعربي مع نطق المتصفح وبطاقات مراجعة.', meta: `${getFullGlossary().length} مصطلح موثّق` },
      { id: 'formulas', ico: ICO.formula, col: '#0b7a94', soft: 'rgba(11,122,148,0.14)', title: 'Formula Trainer', desc: 'أكمل الرمز الناقص في القوانين الفعلية للمنهج مع شرح كل رمز والوحدات.', meta: `${(ad.formulaDrills || []).length} تدريبات قوانين` },
      { id: 'essay', ico: ICO.exam, col: '#b45309', soft: 'rgba(180,83,9,0.14)', title: 'Essay & Problems', desc: 'أسئلة مقالي ومسائل مرسومة (مع رفع صورة حلك بخط اليد وتصحيح ذكي بالـ AI).', meta: `${(ad.essayQuestions || []).length} سؤال/مسألة موثّقة` },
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
          <div class="aca-kpi-val">${Object.values(st.vocabStatus).filter(v => v === 'know').length} / ${getFullGlossary().length}</div>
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

  // ==================== 2. EXAM SIMULATOR (ALL 618 REAL QUESTIONS + JUMP PILLS) ====================
  function renderExam(root) {
    if (!activeExam) {
      const subjs = (window.STUDY_DATA && window.STUDY_DATA.subjects) || [];
      root.innerHTML = shellHTML(`
        <div class="aca-card" style="max-width:700px;margin:0 auto;">
          <h2 style="font-weight:900;margin-bottom:6px;">📝 Exam Simulator</h2>
          <p style="font-size:0.86rem;opacity:0.78;margin-bottom:16px;">يسحب أسئلة عشوائية مباشرة من نفس بنك الـ <strong>${getAllQuestions('all').length} سؤالاً</strong> الموثّقة في الموقع (MCQ + True/False) بدون أي تكرار.</p>
          <div style="display:grid;gap:12px;">
            <label style="font-weight:800;font-size:0.84rem;">Subject:
              <select class="aca-select" id="aca-ex-subj" style="margin-top:4px;">
                <option value="all">All Subjects (${getAllQuestions('all').length} Qs)</option>
                ${subjs.map(s => `<option value="${esc(s.id)}">${esc(enSubjName(s.id, s.title))} (${(s.questions || []).length} Qs)</option>`).join('')}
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
            <div style="font-weight:800;font-size:0.84rem;">وضع الحل:
              <div class="ex-mode-row">
                <label class="ex-mode-lbl"><input type="radio" name="aca-ex-mode" value="instant" checked /> تدريب (يُظهر صح/غلط فوراً)</label>
                <label class="ex-mode-lbl"><input type="radio" name="aca-ex-mode" value="exam" /> امتحان (النتيجة في الآخر)</label>
              </div>
            </div>
            <button type="button" class="aca-btn aca-btn-primary" id="aca-ex-start">ابدأ الآن</button>
          </div>
        </div>
      `);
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
              <span class="aca-badge">${esc(enSubjName(q.subjectId, q.subjectTitle))} • ${esc(q.sheet)}</span>
              <strong style="color:${ok ? '#138a5e' : '#dc2626'};">${ok ? '✓ صحيح' : '✗ خطأ'}</strong>
            </div>
            <p style="font-weight:800;margin-bottom:6px;direction:auto;">${i + 1}. ${esc(q.q)}</p>
            <div style="font-size:0.84rem;">إجابتك: <strong>${pick != null ? esc(q.options[pick]) : 'لم تُجب'}</strong> • الصحيحة: <strong style="color:#138a5e;">${esc(q.options[q.ans])}</strong></div>
            ${q.idea ? `<div class="aca-source-note" style="margin-top:6px;">${esc(q.idea)}</div>` : ''}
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
      return;
    }

    const q = activeExam.qs[activeExam.idx];
    const picked = activeExam.answers[activeExam.idx];
    const answeredCount = Object.keys(activeExam.answers).length;
    root.innerHTML = shellHTML(`
      <div class="aca-card" style="max-width:820px;margin:0 auto;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
          <span class="aca-badge">Q ${activeExam.idx + 1} / ${activeExam.qs.length} • ${esc(enSubjName(q.subjectId, q.subjectTitle))} • Answered: ${answeredCount}</span>
          <strong id="aca-ex-timer" style="font-size:1rem;direction:ltr;color:#e29d27;">${U.fmtTimer(activeExam.secsLeft)}</strong>
        </div>
        <div class="aca-prog" style="margin-bottom:12px;"><span style="width:${Math.round((answeredCount / Math.max(1, activeExam.qs.length)) * 100)}%"></span></div>
        <div class="ex-jump-row">
          ${activeExam.qs.map((_, i) => `<button type="button" class="ex-jump-btn ${i === activeExam.idx ? 'is-cur' : (activeExam.answers[i] != null ? 'is-ans' : '')}" data-ex-jump="${i}">${i + 1}</button>`).join('')}
        </div>
        <p style="font-size:1rem;font-weight:800;margin-bottom:14px;direction:auto;line-height:1.55;">${esc(q.q)}</p>
        <div>
          ${(q.options || []).map((o, i) => {
            let cls = '';
            if (picked != null) {
              if (activeExam.mode === 'instant') {
                if (i === q.ans) cls = 'correct';
                else if (i === picked) cls = 'wrong';
              } else if (i === picked) {
                cls = 'selected';
              }
            }
            return `<button type="button" class="aca-opt ${cls}" data-ex-opt="${i}" style="direction:auto;text-align:start;">${esc(o)}</button>`;
          }).join('')}
        </div>
        ${(picked != null && activeExam.mode === 'instant') ? `
          <div style="margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid ${picked === q.ans ? '#138a5e' : '#c62d26'};background:${picked === q.ans ? 'rgba(19,138,94,0.1)' : 'rgba(198,45,38,0.09)'};font-size:0.84rem;font-weight:700;">
            ${picked === q.ans ? '✅ إجابة صحيحة!' : `❌ إجابة غير صحيحة — الصحيح: ${esc(q.options[q.ans])}`}
            ${q.idea ? `<div style="margin-top:4px;font-weight:500;opacity:0.9;">${esc(q.idea)}</div>` : ''}
          </div>
        ` : (picked != null ? `<div style="margin-top:8px;font-size:0.8rem;font-weight:700;color:#b45309;">✓ تم تسجيل اختيارك لهذا السؤال — النتيجة النهائية عند الضغط على «إنهاء وتصحيح».</div>` : '')}
        <div style="display:flex;justify-content:space-between;gap:8px;margin-top:16px;flex-wrap:wrap;">
          <button type="button" class="aca-btn aca-btn-ghost" id="aca-ex-prev" ${activeExam.idx === 0 ? 'disabled' : ''}>السابق</button>
          <div style="display:flex;gap:8px;">
            <button type="button" class="aca-btn aca-btn-ghost" id="aca-ex-new">إلغاء</button>
            ${activeExam.idx < activeExam.qs.length - 1
              ? `<button type="button" class="aca-btn aca-btn-primary" id="aca-ex-next">التالي ←</button>`
              : `<button type="button" class="aca-btn aca-btn-amber" id="aca-ex-finish">إنهاء وتصحيح</button>`}
          </div>
        </div>
      </div>
    `);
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
    logActivity(st, `امتحان ${activeExam.subjId === 'all' ? 'شامل' : enSubjName(activeExam.subjId)}: ${score}/${activeExam.qs.length} (${pct}%)`, 'exam');
    saveState(st);
    renderExam(root);
  }

  // ==================== 3. PRO IMAGE OCCLUSION STUDIO (REAL LECTURE DIAGRAMS) ====================
  const AI_WORKER_URL = 'https://railway-ai.youssefelsaman2006.workers.dev';
  let occSubjectFilter = 'all';
  let occDeckId = null;
  let occCreateMode = false;
  let draftCustomImg = null;
  let draftPins = [];
  let occTyped = {};      // { [deckId]: { [maskId]: string } }
  let occEval = {};       // { [deckId]: { mode: 'offline'|'ai', score, total, items: { [maskId]: { status:'ok'|'near'|'bad', msg } } } }
  let occFocusId = null;
  let occShowAnswers = false;
  let occAiBusy = false;

  function loadCustomDecks() { return U.readJSON(LOCAL_IMG_KEY, []); }
  function saveCustomDecks(arr) { return U.writeJSON(LOCAL_IMG_KEY, arr); }

  function normAns(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[\u064B-\u0652]/g, '')
      .replace(/[^a-z0-9\u0600-\u06FF\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    const dp = Array.from({ length: m + 1 }, (_, i) => [i]);
    for (let j = 1; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j - 1], dp[i][j - 1], dp[i - 1][j]);
      }
    }
    return dp[m][n];
  }

  function gradeItemOffline(rawInput, mask) {
    const inp = normAns(rawInput);
    const correctDisplay = mask.ar ? `${mask.label} (${mask.ar})` : mask.label;
    if (!inp) return { status: 'bad', msg: `لم تكتب إجابة — الصحيح: ${correctDisplay}` };
    const cands = [mask.label, mask.ar || '', ...(mask.aliases || [])].map(normAns).filter(Boolean);
    for (const c of cands) {
      if (inp === c) return { status: 'ok', msg: `✅ صح! (${correctDisplay})` };
    }
    // Check substring or typo tolerance (Levenshtein)
    let bestD = 999, bestL = 1;
    for (const c of cands) {
      const d = lev(inp, c);
      if (d < bestD) { bestD = d; bestL = Math.max(inp.length, c.length); }
      if (c.length >= 4 && (inp.includes(c) || c.includes(inp))) {
        return { status: 'near', msg: `🟡 قريب جداً / صح جزئياً — الأصح تكتب: ${correctDisplay}` };
      }
    }
    const sim = 1 - bestD / bestL;
    if ((bestD <= 2 && bestL >= 4) || sim >= 0.72) {
      return { status: 'near', msg: `🟡 صح مع خطأ إملائي بسيط — كان المفروض تكتب: ${correctDisplay}` };
    }
    return { status: 'bad', msg: `❌ غلط — الإجابة الصحيحة: ${correctDisplay}` };
  }

  function evalDeckOffline(deck) {
    const answers = occTyped[deck.id] || {};
    const items = {};
    let score = 0;
    const masks = deck.masks || [];
    masks.forEach(m => {
      const r = gradeItemOffline(answers[m.id] || '', m);
      items[m.id] = r;
      if (r.status === 'ok' || r.status === 'near') score++;
    });
    occEval[deck.id] = { mode: 'offline', score, total: masks.length, items };
    const cur = loadState();
    cur.occStats[deck.id] = cur.occStats[deck.id] || { ok: 0, bad: 0 };
    cur.occStats[deck.id].ok += score;
    cur.occStats[deck.id].bad += (masks.length - score);
    logActivity(cur, `تقييم رسمة (${deck.title}): ${score}/${masks.length}`, 'occlusion');
    saveState(cur);
  }

  async function evalDeckWithAI(deck, root) {
    const answers = occTyped[deck.id] || {};
    const masks = deck.masks || [];
    occAiBusy = true;
    renderOcclusion(root);
    try {
      const itemsPrompt = masks.map((m, i) => {
        const stu = (answers[m.id] || '').trim() || '(فارغ)';
        return `${i + 1}. Expected: "${m.label}"${m.ar ? ` / "${m.ar}"` : ''} | Student typed: "${stu}"`;
      }).join('\n');
      const prompt = [
        'أنت أستاذ هندسة سكك حديدية تصحح اختبار أسماء مكونات على رسمة.',
        'قيّم كل رقم من الإجابات التالية بدقة (اقبل الإجابة بالعربي أو الإنجليزي، وتسامح مع خطأ حرف/حرفين إملائي واكتب كان المفروض يكتب إيه).',
        'أرجع JSON فقط بهذا الشكل بدون أي كلام إضافي أو markdown:',
        '{"results":[{"num":1,"status":"ok|near|bad","msg":"ملاحظة قصيرة بالعربي"}]}',
        'القائمة:',
        itemsPrompt
      ].join('\n');

      const res = await fetch(AI_WORKER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: prompt, context: `Diagram source: ${deck.source || deck.title}` })
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const raw = String(data.answer || data.text || data.reply || '').trim();
      const mJson = raw.match(/\{[\s\S]*\}/);
      if (!mJson) throw new Error('No JSON in AI reply');
      const parsed = JSON.parse(mJson[0]);
      if (!Array.isArray(parsed.results)) throw new Error('Invalid AI results');

      const items = {};
      let score = 0;
      masks.forEach((m, idx) => {
        const found = parsed.results.find(r => Number(r.num) === (m.num || idx + 1)) || parsed.results[idx];
        if (found && ['ok', 'near', 'bad'].includes(found.status)) {
          items[m.id] = { status: found.status, msg: String(found.msg || '') };
          if (found.status === 'ok' || found.status === 'near') score++;
        } else {
          const fb = gradeItemOffline(answers[m.id] || '', m);
          items[m.id] = fb;
          if (fb.status === 'ok' || fb.status === 'near') score++;
        }
      });
      occEval[deck.id] = { mode: 'ai', score, total: masks.length, items };
      const cur = loadState();
      cur.occStats[deck.id] = cur.occStats[deck.id] || { ok: 0, bad: 0 };
      cur.occStats[deck.id].ok += score;
      cur.occStats[deck.id].bad += (masks.length - score);
      logActivity(cur, `تقييم ذكي بالـ AI لرسمة (${deck.title}): ${score}/${masks.length}`, 'occlusion');
      saveState(cur);
    } catch (err) {
      evalDeckOffline(deck);
      if (occEval[deck.id]) occEval[deck.id].fallbackNote = 'تعذّر الاتصال بالـ AI حالياً (أو أوفلاين)، فتم التقييم الذكي المحلي بنجاح.';
    } finally {
      occAiBusy = false;
      renderOcclusion(root);
    }
  }

  function getOcclusionSubjects(allDecks) {
    const base = (window.STUDY_DATA && window.STUDY_DATA.subjects) || [];
    const counts = {};
    allDecks.forEach(d => { const k = d.subjectId || 'custom'; counts[k] = (counts[k] || 0) + 1; });
    const list = [{ id: 'all', title: 'كل المواد', count: allDecks.length }];
    base.forEach(s => { list.push({ id: s.id, title: enSubjName(s.id, s.title), count: counts[s.id] || 0 }); });
    if (counts.custom) list.push({ id: 'custom', title: 'رسوماتي المرفوعة', count: counts.custom });
    return list;
  }

  function renderOcclusion(root) {
    const builtIn = (window.ACADEMY_DATA && window.ACADEMY_DATA.occlusionDecks) || [];
    const custom = loadCustomDecks();
    const allDecks = [...builtIn, ...custom];

    if (occCreateMode) {
      root.innerHTML = shellHTML(`
        <div class="aca-card" style="max-width:860px;margin:0 auto;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
            <h2 style="font-weight:900;">➕ رفع صورة رسمة ووضع أسهم مرقّمة</h2>
            <button type="button" class="aca-btn aca-btn-ghost aca-btn-sm" id="occ-cancel-create">رجوع للاستوديو</button>
          </div>
          <p style="font-size:0.8rem;opacity:0.8;margin-bottom:12px;">ارفع أي صورة من المحاضرة أو ملف الدكتور واضغط مكان كل مكون لوضع رقم سهم (بدون تغطية الجزء نفسه). الصور تُحفظ محلياً في جهازك فقط.</p>
          <div style="display:grid;grid-template-columns:1fr 200px;gap:8px;margin-bottom:10px;">
            <input class="aca-input" id="occ-new-title" placeholder="اسم الرسمة (مثلاً: مخطط البوجي أو الفلنكة)" />
            <select class="aca-select" id="occ-new-subj">
              <option value="custom">رسوماتي المرفوعة</option>
              ${((window.STUDY_DATA && window.STUDY_DATA.subjects) || []).map(s => `<option value="${esc(s.id)}">${esc(enSubjName(s.id, s.title))}</option>`).join('')}
            </select>
          </div>
          <input type="file" accept="image/*" id="occ-new-file" style="margin-bottom:12px;" />
          <div id="occ-draft-area">
            ${draftCustomImg ? `
              <p style="font-size:0.78rem;margin-bottom:6px;">اضغط على الصورة لوضع دبوس مرقّم (<strong>${draftPins.length}</strong> أسهم مضافة):</p>
              <div class="occ-img-stage" id="occ-draft-stage" style="cursor:crosshair;">
                <img src="${draftCustomImg}" alt="custom diagram" />
                ${draftPins.map(p => `<span class="occ-pin is-focus" style="left:${p.pinX}%;top:${p.pinY}%;" title="${esc(p.label)}">${p.num}</span>`).join('')}
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
                ${draftPins.map((p, i) => `<span class="aca-badge">${p.num}: ${esc(p.label)} <button type="button" data-del-pin="${i}" style="border:0;background:none;color:inherit;cursor:pointer;font-weight:900;">×</button></span>`).join('')}
              </div>
              <div class="occ-actions">
                <button type="button" class="aca-btn aca-btn-primary" id="occ-save-custom">حفظ التمرين محلياً</button>
                <button type="button" class="aca-btn aca-btn-ghost" id="occ-clear-masks">مسح الدبابيس</button>
              </div>
            ` : '<div style="padding:28px;text-align:center;opacity:0.65;border:1px dashed rgba(128,128,128,0.4);border-radius:12px;">اختر صورة من جهازك أو لقطة شاشة من المحاضرة للبدء</div>'}
          </div>
        </div>
      `);
      root.querySelector('#occ-cancel-create')?.addEventListener('click', () => { occCreateMode = false; renderOcclusion(root); });
      root.querySelector('#occ-new-file')?.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const r = new FileReader();
        r.onload = () => { draftCustomImg = r.result; draftPins = []; renderOcclusion(root); };
        r.readAsDataURL(file);
      });
      root.querySelector('#occ-draft-stage')?.addEventListener('click', (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const pinX = Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(1));
        const pinY = Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(1));
        const lbl = window.prompt('اكتب الاسم الصحيح لهذا المكون (إنجليزي أو عربي):');
        if (lbl && lbl.trim()) {
          draftPins.push({ id: 'cp-' + Date.now(), num: draftPins.length + 1, pinX, pinY, label: lbl.trim(), ar: '', aliases: [lbl.trim()] });
          renderOcclusion(root);
        }
      });
      root.querySelectorAll('[data-del-pin]').forEach(b => b.addEventListener('click', () => {
        draftPins.splice(parseInt(b.dataset.delPin, 10), 1);
        draftPins.forEach((p, i) => { p.num = i + 1; });
        renderOcclusion(root);
      }));
      root.querySelector('#occ-clear-masks')?.addEventListener('click', () => { draftPins = []; renderOcclusion(root); });
      root.querySelector('#occ-save-custom')?.addEventListener('click', () => {
        const title = (root.querySelector('#occ-new-title').value || '').trim() || 'رسمة مخصصة';
        const subjId = root.querySelector('#occ-new-subj').value || 'custom';
        if (!draftCustomImg || !draftPins.length) { window.alert('ارفع صورة وأضف دبوساً واحداً على الأقل.'); return; }
        const list = loadCustomDecks();
        const newId = 'custom-' + Date.now();
        list.push({ id: newId, subjectId: subjId, subjectLabel: 'مرفوع محلياً', title, badge: 'Custom Local • محفوظ على جهازك', source: 'صورة مرفوعة محلياً', imgSrc: draftCustomImg, mode: 'pins', hideExistingPins: false, masks: draftPins });
        saveCustomDecks(list);
        occCreateMode = false; draftCustomImg = null; draftPins = [];
        occSubjectFilter = 'all'; occDeckId = newId;
        renderOcclusion(root);
      });
      return;
    }

    const subjects = getOcclusionSubjects(allDecks);
    const filtered = occSubjectFilter === 'all' ? allDecks : allDecks.filter(d => (d.subjectId || 'custom') === occSubjectFilter);
    let deck = filtered.find(d => d.id === occDeckId) || filtered[0] || null;
    if (deck) occDeckId = deck.id;

    const answers = deck ? (occTyped[deck.id] || {}) : {};
    const evalRes = deck ? occEval[deck.id] : null;

    root.innerHTML = shellHTML(`
      <div class="occ-studio">
        <aside class="occ-sidebar aca-card" style="padding:12px;">
          <div style="font-size:0.78rem;font-weight:900;opacity:0.72;margin-bottom:4px;padding:0 4px;">اختر المادة</div>
          ${subjects.map(s => `
            <button type="button" class="occ-subj-btn ${occSubjectFilter === s.id ? 'active' : ''}" data-occ-subj="${esc(s.id)}">
              <span>${esc(s.title)}</span>
              <span class="occ-subj-cnt">${s.count}</span>
            </button>
          `).join('')}
          <button type="button" class="aca-btn aca-btn-primary aca-btn-sm" id="occ-create-btn" style="margin-top:8px;width:100%;">+ رفع رسمة جديدة</button>
        </aside>

        <div class="aca-card">
          ${!deck ? `
            <div style="text-align:center;padding:34px 16px;">
              <h3 style="font-weight:900;margin-bottom:8px;">لا توجد رسومات مستخرجة لهذه المادة بعد</h3>
              <p style="font-size:0.84rem;opacity:0.78;margin-bottom:14px;">ارفع أي رسمة من محاضرات المادة (أو ابعت ملف الدكتور لإضافتها مباشرةً في التحديث القادم).</p>
              <button type="button" class="aca-btn aca-btn-primary" id="occ-create-empty">+ رفع صورة رسمة لهذه المادة</button>
            </div>
          ` : `
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;">
              <div>
                <h2 style="font-weight:900;font-size:1.1rem;">🖼️ ${esc(deck.title)}</h2>
                <span class="aca-badge">${esc(deck.badge || 'رسم محاضرة أصلي')}</span>
              </div>
              <select class="aca-select" id="occ-pick" style="max-width:290px;">
                ${filtered.map(d => `<option value="${esc(d.id)}" ${d.id === deck.id ? 'selected' : ''}>${esc(d.title)}</option>`).join('')}
              </select>
            </div>

            <div class="aca-source-note" style="margin-bottom:12px;">📌 المصدر: <strong>${esc(deck.source || '')}</strong>${deck.note ? ` — ${esc(deck.note)}` : ''}</div>

            <div class="occ-img-stage">
              <img src="${esc(deck.imgSrc)}" alt="${esc(deck.title)}" />
              ${!deck.hideExistingPins ? (deck.masks || []).map((m, i) => {
                const it = evalRes && evalRes.items ? evalRes.items[m.id] : null;
                const cls = it ? (it.status === 'ok' ? 'is-ok' : it.status === 'near' ? 'is-near' : 'is-bad') : (occFocusId === m.id ? 'is-focus' : '');
                return `<button type="button" class="occ-pin ${cls}" data-pin-focus="${esc(m.id)}" style="left:${m.pinX}%;top:${m.pinY}%;" title="اكتب اسم المكون رقم ${m.num || i + 1}">${m.num || i + 1}</button>`;
              }).join('') : ''}
            </div>

            <div style="font-size:0.82rem;font-weight:800;margin-bottom:4px;">اكتب اسم كل مكون أمام رقمه (إنجليزي أو عربي):</div>
            <div class="occ-inputs-grid">
              ${(deck.masks || []).map((m, i) => {
                const it = evalRes && evalRes.items ? evalRes.items[m.id] : null;
                const rowCls = it ? (it.status === 'ok' ? 'is-ok' : it.status === 'near' ? 'is-near' : 'is-bad') : '';
                const val = answers[m.id] || '';
                return `
                  <div class="occ-q-row ${rowCls}" data-qrow="${esc(m.id)}">
                    <div class="occ-q-head">
                      <span class="occ-q-num">${m.num || i + 1}</span>
                      <span>العنصر رقم ${m.num || i + 1}</span>
                    </div>
                    <input type="text" class="occ-q-input" dir="auto" data-occ-inp="${esc(m.id)}" value="${esc(val)}" placeholder="اكتب اسم المكون..." />
                    ${it ? `<div class="occ-q-fb">${esc(it.msg)}</div>` : (occShowAnswers ? `<div class="occ-q-fb"><strong>الإجابة:</strong> ${esc(m.label)}${m.ar ? ` (${esc(m.ar)})` : ''}</div>` : '')}
                  </div>
                `;
              }).join('')}
            </div>

            <div class="occ-actions">
              <button type="button" class="aca-btn aca-btn-primary" id="occ-eval-offline">تقييم إجاباتي (فوري أوفلاين)</button>
              <button type="button" class="aca-btn es-ai-btn" id="occ-eval-ai" ${occAiBusy ? 'disabled' : ''}>${occAiBusy ? 'جاري التقييم بالـ AI...' : 'تقييم ذكي بالـ AI ✨'}</button>
              <button type="button" class="aca-btn aca-btn-ghost" id="occ-toggle-ans">${occShowAnswers ? 'إخفاء الإجابات' : 'إظهار الإجابات النموذجية'}</button>
              <button type="button" class="aca-btn aca-btn-ghost" id="occ-reset-quiz">مسح وإعادة المحاولة</button>
            </div>

            ${evalRes ? `
              <div class="occ-score-banner">
                نتيجتك: <strong>${evalRes.score} / ${evalRes.total}</strong> (${Math.round((evalRes.score / Math.max(1, evalRes.total)) * 100)}%)
                — طريقة التصحيح: <strong>${evalRes.mode === 'ai' ? 'ذكاء اصطناعي (AI)' : 'تصحيح فوري ذكي أوفلاين'}</strong>
                ${evalRes.fallbackNote ? `<div style="font-size:0.78rem;margin-top:4px;font-weight:600;opacity:0.9;">${esc(evalRes.fallbackNote)}</div>` : ''}
              </div>
            ` : ''}
          `}
        </div>
      </div>
    `);

    // Subject sidebar
    root.querySelectorAll('[data-occ-subj]').forEach(b => b.addEventListener('click', () => {
      occSubjectFilter = b.dataset.occSubj;
      occDeckId = null;
      occShowAnswers = false;
      renderOcclusion(root);
    }));
    root.querySelector('#occ-create-btn')?.addEventListener('click', () => { occCreateMode = true; renderOcclusion(root); });
    root.querySelector('#occ-create-empty')?.addEventListener('click', () => { occCreateMode = true; renderOcclusion(root); });

    if (!deck) return;

    root.querySelector('#occ-pick')?.addEventListener('change', (e) => {
      occDeckId = e.target.value;
      occShowAnswers = false;
      renderOcclusion(root);
    });
    root.querySelectorAll('[data-pin-focus]').forEach(p => p.addEventListener('click', () => {
      occFocusId = p.dataset.pinFocus;
      const inp = root.querySelector(`[data-occ-inp="${occFocusId}"]`);
      if (inp) { inp.focus(); inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    }));
    root.querySelectorAll('[data-occ-inp]').forEach(inp => inp.addEventListener('input', () => {
      occTyped[deck.id] = occTyped[deck.id] || {};
      occTyped[deck.id][inp.dataset.occInp] = inp.value;
    }));
    root.querySelector('#occ-eval-offline')?.addEventListener('click', () => {
      evalDeckOffline(deck);
      renderOcclusion(root);
    });
    root.querySelector('#occ-eval-ai')?.addEventListener('click', () => {
      evalDeckWithAI(deck, root);
    });
    root.querySelector('#occ-toggle-ans')?.addEventListener('click', () => {
      occShowAnswers = !occShowAnswers;
      renderOcclusion(root);
    });
    root.querySelector('#occ-reset-quiz')?.addEventListener('click', () => {
      occTyped[deck.id] = {};
      delete occEval[deck.id];
      occShowAnswers = false;
      renderOcclusion(root);
    });
  }

  // ==================== 4. FAULT DIAGNOSIS CHALLENGE (By Subject, Source-Cited Only) ====================
  let faultSubjFilter = 'all';
  let faultId = null;
  function renderFaults(root) {
    const all = ((window.ACADEMY_DATA && window.ACADEMY_DATA.faultScenarios) || []).filter(x => !x.awaitingSource);
    const subjIds = [...new Set(all.map(x => x.subjectId))];
    const counts = {};
    all.forEach(x => { counts[x.subjectId] = (counts[x.subjectId] || 0) + 1; });
    const filtered = faultSubjFilter === 'all' ? all : all.filter(x => x.subjectId === faultSubjFilter);
    const sc = filtered.find(x => x.id === faultId) || filtered[0];
    if (sc) faultId = sc.id;
    const st = loadState();
    const done = sc ? st.faultsDone[sc.id] : null;

    root.innerHTML = shellHTML(`
      <div class="occ-studio">
        <aside class="occ-sidebar aca-card" style="padding:12px;">
          <div style="font-size:0.78rem;font-weight:900;opacity:0.72;margin-bottom:4px;padding:0 4px;">Subject</div>
          <button type="button" class="occ-subj-btn ${faultSubjFilter === 'all' ? 'active' : ''}" data-fd-subj="all">
            <span>All Subjects</span><span class="occ-subj-cnt">${all.length}</span>
          </button>
          ${subjIds.map(sid => `
            <button type="button" class="occ-subj-btn ${faultSubjFilter === sid ? 'active' : ''}" data-fd-subj="${esc(sid)}">
              <span>${esc(enSubjName(sid))}</span><span class="occ-subj-cnt">${counts[sid] || 0}</span>
            </button>
          `).join('')}
        </aside>

        <div class="aca-card">
          ${!sc ? '<p>لا توجد سيناريوهات لهذه المادة.</p>' : `
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
              <div>
                <span class="aca-badge">${esc(sc.category || enSubjName(sc.subjectId))}</span> <span class="aca-badge ${sc.scope === 'industry' ? 'aca-badge-ind' : ''}">${sc.scope === 'industry' ? 'General Railway • معرفة عامة' : 'Syllabus • المنهج'}</span>
                <h2 style="font-weight:900;margin-top:6px;">⚠️ ${esc(sc.title)}</h2>
                <div style="font-size:0.8rem;opacity:0.75;direction:ltr;text-align:right;">${esc(sc.enTitle || '')}</div>
              </div>
              <select class="aca-select" id="fd-pick" style="max-width:270px;">
                ${filtered.map(s => `<option value="${esc(s.id)}" ${s.id === sc.id ? 'selected' : ''}>${esc(s.title)}</option>`).join('')}
              </select>
            </div>
            <p style="font-size:0.9rem;line-height:1.65;margin-bottom:12px;">${esc(sc.situation)}</p>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-bottom:14px;">
              <div style="padding:10px 12px;border-radius:12px;background:rgba(198,45,38,0.08);border:1px solid rgba(198,45,38,0.22);">
                <strong style="font-size:0.8rem;">الأعراض الملاحَظة:</strong>
                <ul style="margin:6px 16px 0 0;font-size:0.82rem;line-height:1.6;">${(sc.symptoms || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
              </div>
              <div style="padding:10px 12px;border-radius:12px;background:rgba(217,145,14,0.08);border:1px solid rgba(217,145,14,0.22);">
                <strong style="font-size:0.8rem;">الأسباب المحتملة (من المصدر):</strong>
                <ul style="margin:6px 16px 0 0;font-size:0.82rem;line-height:1.6;">${(sc.causes || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
              </div>
            </div>
            <strong style="font-size:0.86rem;">اختر التشخيص / الإجراء الصحيح:</strong>
            <div id="fd-opts" style="margin-top:8px;">
              ${(sc.options || []).map((o, i) => `<button type="button" class="aca-opt" data-fd-i="${i}">${esc(o)}</button>`).join('')}
            </div>
            <div id="fd-res" style="margin-top:12px;">${done ? `<div class="aca-source-note">تم حل هذا السيناريو مسبقاً (${done.ok ? '✅ صحيح' : '🔄 للمراجعة'}) • المصدر: ${esc(sc.source)}</div>` : ''}</div>
            <div class="aca-source-note" style="margin-top:10px;">📌 المصدر الموثّق: <strong>${esc(sc.source)}</strong></div>
          `}
        </div>
      </div>
    `);

    root.querySelectorAll('[data-fd-subj]').forEach(b => b.addEventListener('click', () => {
      faultSubjFilter = b.dataset.fdSubj; faultId = null; renderFaults(root);
    }));
    if (!sc) return;
    root.querySelector('#fd-pick')?.addEventListener('change', (e) => { faultId = e.target.value; renderFaults(root); });
    root.querySelectorAll('[data-fd-i]').forEach(btn => btn.addEventListener('click', () => {
      const pick = parseInt(btn.dataset.fdI, 10);
      const ok = pick === sc.correct;
      root.querySelectorAll('[data-fd-i]').forEach((b, i) => {
        b.disabled = true;
        if (i === sc.correct) b.classList.add('correct');
        else if (i === pick && !ok) b.classList.add('wrong');
      });
      const cur = loadState();
      cur.faultsDone[sc.id] = { ok, at: Date.now() };
      logActivity(cur, `${ok ? 'تشخيص صحيح' : 'مراجعة عطل'}: ${sc.title}`, 'faults');
      saveState(cur);
      root.querySelector('#fd-res').innerHTML = `
        <div style="padding:12px;border-radius:12px;border:1px solid ${ok ? '#138a5e' : '#c62d26'};background:${ok ? 'rgba(19,138,94,0.1)' : 'rgba(198,45,38,0.1)'};font-size:0.84rem;line-height:1.6;">
          <strong>${ok ? '✅ تشخيص دقيق!' : '❌ يحتاج مراجعة.'}</strong> ${esc(sc.explanation)}
          <div style="margin-top:6px;"><strong>خطوات الفحص من المصدر:</strong> ${(sc.inspectionSteps || []).join(' ← ')}</div>
        </div>`;
    }));
  }

  // ==================== 5. PROCESS SEQUENCING (By Subject, Drag & Drop + Mobile Arrows) ====================
  let seqSubjFilter = 'all';
  let seqId = null;
  let seqOrder = [];
  let seqChecked = null;
  let dragIdx = null;

  function initSeqOrderFor(seq) {
    if (!seq) { seqOrder = []; return; }
    seqOrder = (seq.steps || []).map((t, i) => ({ orig: i, text: t }));
    for (let i = seqOrder.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [seqOrder[i], seqOrder[j]] = [seqOrder[j], seqOrder[i]];
    }
    seqChecked = null;
  }

  function renderSequence(root) {
    const all = (window.ACADEMY_DATA && window.ACADEMY_DATA.sequences) || [];
    const subjIds = [...new Set(all.map(x => x.subjectId))];
    const counts = {};
    all.forEach(x => { counts[x.subjectId] = (counts[x.subjectId] || 0) + 1; });
    const filtered = seqSubjFilter === 'all' ? all : all.filter(x => x.subjectId === seqSubjFilter);
    const seq = filtered.find(x => x.id === seqId) || filtered[0];
    if (seq && (seq.id !== seqId || seqOrder.length !== (seq.steps || []).length)) {
      seqId = seq.id;
      initSeqOrderFor(seq);
    }

    root.innerHTML = shellHTML(`
      <div class="occ-studio">
        <aside class="occ-sidebar aca-card" style="padding:12px;">
          <div style="font-size:0.78rem;font-weight:900;opacity:0.72;margin-bottom:4px;padding:0 4px;">Subject</div>
          <button type="button" class="occ-subj-btn ${seqSubjFilter === 'all' ? 'active' : ''}" data-sq-subj="all">
            <span>All Subjects</span><span class="occ-subj-cnt">${all.length}</span>
          </button>
          ${subjIds.map(sid => `
            <button type="button" class="occ-subj-btn ${seqSubjFilter === sid ? 'active' : ''}" data-sq-subj="${esc(sid)}">
              <span>${esc(enSubjName(sid))}</span><span class="occ-subj-cnt">${counts[sid] || 0}</span>
            </button>
          `).join('')}
        </aside>

        <div class="aca-card">
          ${!seq ? '<p>لا توجد تمارين ترتيب لهذه المادة.</p>' : `
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;">
              <div>
                <span class="aca-badge">${esc(enSubjName(seq.subjectId))}</span>
                <h2 style="font-weight:900;margin-top:6px;">🔢 ${esc(seq.title)}</h2>
              </div>
              <select class="aca-select" id="sq-pick" style="max-width:270px;">
                ${filtered.map(s => `<option value="${esc(s.id)}" ${s.id === seq.id ? 'selected' : ''}>${esc(s.title)}</option>`).join('')}
              </select>
            </div>
            <p style="font-size:0.82rem;opacity:0.8;margin-bottom:12px;">اسحب الخطوات للترتيب الصحيح أو استخدم أسهم ↑ / ↓.</p>
            <div id="sq-list">
              ${seqOrder.map((item, idx) => {
                const stCls = seqChecked ? (item.orig === idx ? 'ok' : 'bad') : '';
                return `
                  <div class="aca-seq-item ${stCls}" draggable="true" data-sq-idx="${idx}">
                    <span class="aca-seq-num">${idx + 1}</span>
                    <span class="aca-seq-txt">${esc(item.text)}</span>
                    <div class="aca-seq-arrows">
                      <button type="button" class="aca-btn aca-btn-ghost aca-btn-sm" data-sq-up="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
                      <button type="button" class="aca-btn aca-btn-ghost aca-btn-sm" data-sq-dn="${idx}" ${idx === seqOrder.length - 1 ? 'disabled' : ''}>↓</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;">
              <button type="button" class="aca-btn aca-btn-primary" id="sq-check">تحقق من الترتيب</button>
              <button type="button" class="aca-btn aca-btn-accent" id="sq-show-ans">إظهار الترتيب الصحيح</button>
              <button type="button" class="aca-btn aca-btn-ghost" id="sq-shuffle">بعثرة من جديد</button>
            </div>
            ${seqChecked ? `<div style="margin-top:12px;font-weight:800;color:${seqChecked.ok === seqChecked.total ? '#138a5e' : '#c62d26'};">${seqChecked.ok === seqChecked.total ? '✅ ترتيب مثالي! كل الخطوات صح.' : `نتيجتك: ${seqChecked.ok} / ${seqChecked.total} في مكانها الصحيح — الخطوات الحمراء محتاجة تعديل.`}</div>` : ''}
            <div class="aca-source-note" style="margin-top:10px;">📌 المصدر: <strong>${esc(seq.source)}</strong></div>
          `}
        </div>
      </div>
    `);

    root.querySelectorAll('[data-sq-subj]').forEach(b => b.addEventListener('click', () => {
      seqSubjFilter = b.dataset.sqSubj; seqId = null; renderSequence(root);
    }));
    if (!seq) return;
    root.querySelector('#sq-pick')?.addEventListener('change', (e) => { seqId = e.target.value; renderSequence(root); });
    root.querySelectorAll('[data-sq-up]').forEach(b => b.addEventListener('click', () => {
      const i = parseInt(b.dataset.sqUp, 10);
      if (i > 0) { [seqOrder[i - 1], seqOrder[i]] = [seqOrder[i], seqOrder[i - 1]]; seqChecked = null; renderSequence(root); }
    }));
    root.querySelectorAll('[data-sq-dn]').forEach(b => b.addEventListener('click', () => {
      const i = parseInt(b.dataset.sqDn, 10);
      if (i < seqOrder.length - 1) { [seqOrder[i], seqOrder[i + 1]] = [seqOrder[i + 1], seqOrder[i]]; seqChecked = null; renderSequence(root); }
    }));
    root.querySelectorAll('.aca-seq-item').forEach(el => {
      el.addEventListener('dragstart', () => { dragIdx = parseInt(el.dataset.sqIdx, 10); });
      el.addEventListener('dragover', (e) => e.preventDefault());
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        const to = parseInt(el.dataset.sqIdx, 10);
        if (dragIdx === null || dragIdx === to) return;
        const [moved] = seqOrder.splice(dragIdx, 1);
        seqOrder.splice(to, 0, moved);
        dragIdx = null; seqChecked = null;
        renderSequence(root);
      });
    });
    root.querySelector('#sq-check')?.addEventListener('click', () => {
      const ok = seqOrder.filter((it, i) => it.orig === i).length;
      seqChecked = { ok, total: seqOrder.length };
      const cur = loadState();
      cur.seqDone[seq.id] = { ok, total: seqOrder.length, at: Date.now() };
      logActivity(cur, `تمرين ترتيب (${seq.title}): ${ok}/${seqOrder.length}`, 'sequence');
      saveState(cur);
      renderSequence(root);
    });
    root.querySelector('#sq-show-ans')?.addEventListener('click', () => {
      seqOrder = (seq.steps || []).map((t, i) => ({ orig: i, text: t }));
      seqChecked = { ok: seqOrder.length, total: seqOrder.length };
      renderSequence(root);
    });
    root.querySelector('#sq-shuffle')?.addEventListener('click', () => { initSeqOrderFor(seq); renderSequence(root); });
  }

  // ==================== 6. TERMINOLOGY TRAINER (Expanded 62+ Verified Terms) ====================
  let vocabCat = 'all';
  let vocabQuery = '';
  let vocabIdx = 0;
  let vocabFlipped = false;

  function renderVocab(root) {
    const terms = getFullGlossary();
    const cats = ['all', ...new Set(terms.map(t => t.category).filter(Boolean))];
    const filtered = terms.filter(t => {
      if (vocabCat !== 'all' && t.category !== vocabCat) return false;
      if (vocabQuery) {
        const q = vocabQuery.toLowerCase();
        return (`${t.en} ${t.ar} ${t.def}`).toLowerCase().includes(q);
      }
      return true;
    });
    if (vocabIdx >= filtered.length) vocabIdx = 0;
    const item = filtered[vocabIdx];
    const st = loadState();

    root.innerHTML = shellHTML(`
      <div class="aca-card" style="max-width:780px;margin:0 auto;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
          <h2 style="font-weight:900;">📖 Terminology Trainer (${terms.length} Terms)</h2>
          <span class="aca-badge">${filtered.length} matching term</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 220px;gap:8px;margin-bottom:14px;">
          <input class="aca-input" id="vc-search" placeholder="Search English or Arabic term..." value="${esc(vocabQuery)}" />
          <select class="aca-select" id="vc-cat">
            ${cats.map(c => `<option value="${esc(c)}" ${c === vocabCat ? 'selected' : ''}>${c === 'all' ? 'All Categories / Subjects' : esc(c)}</option>`).join('')}
          </select>
        </div>
        ${item ? `
          <div id="vc-card" style="padding:26px 20px;border-radius:16px;border:1px solid rgba(226,157,39,0.4);background:rgba(226,157,39,0.06);text-align:center;cursor:pointer;">
            <span class="aca-badge" style="margin-bottom:10px;">${esc(item.category || 'Railway')}</span>
            <h3 style="font-size:1.45rem;font-weight:900;direction:ltr;">${esc(item.en)}</h3>
            ${vocabFlipped ? `
              <div style="margin-top:14px;font-size:1.15rem;font-weight:800;color:#b45309;">${esc(item.ar)}</div>
              <p style="margin-top:8px;font-size:0.88rem;line-height:1.65;max-width:560px;margin-inline:auto;">${esc(item.def)}</p>
              ${item.related ? `<div style="margin-top:6px;font-size:0.75rem;opacity:0.7;">Source/Related: ${esc(item.related)}</div>` : ''}
            ` : `<p style="margin-top:12px;font-size:0.82rem;opacity:0.7;">اضغط على البطاقة لإظهار المعنى العربي والتعريف</p>`}
          </div>
          <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:14px;">
            <button type="button" class="aca-btn aca-btn-ghost" id="vc-speak">🔊 Pronounce</button>
            <button type="button" class="aca-btn aca-btn-primary" id="vc-know">أعرفه ✅</button>
            <button type="button" class="aca-btn aca-btn-accent" id="vc-rev">مراجعة 🔄</button>
            <button type="button" class="aca-btn aca-btn-ghost" id="vc-next">التالي ←</button>
            <button type="button" class="aca-btn aca-btn-ghost" id="vc-rand">عشوائي</button>
          </div>
          <div style="text-align:center;margin-top:10px;font-size:0.78rem;opacity:0.75;">
            الحالة: <strong>${st.vocabStatus[item.en] === 'know' ? 'أتقنته ✅' : st.vocabStatus[item.en] === 'review' ? 'للمراجعة 🔄' : 'جديد'}</strong> • ${vocabIdx + 1} / ${filtered.length}
          </div>
        ` : '<p>لا توجد مصطلحات مطابقة للبحث.</p>'}
      </div>
    `);

    root.querySelector('#vc-search')?.addEventListener('input', (e) => { vocabQuery = e.target.value; vocabIdx = 0; renderVocab(root); });
    root.querySelector('#vc-cat')?.addEventListener('change', (e) => { vocabCat = e.target.value; vocabIdx = 0; renderVocab(root); });
    root.querySelector('#vc-card')?.addEventListener('click', () => { vocabFlipped = !vocabFlipped; renderVocab(root); });
    root.querySelector('#vc-speak')?.addEventListener('click', () => {
      if (!item || !('speechSynthesis' in window)) return;
      const u = new SpeechSynthesisUtterance(item.en);
      u.lang = 'en-US';
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    });
    const setV = (status) => {
      if (!item) return;
      const cur = loadState();
      cur.vocabStatus[item.en] = status;
      logActivity(cur, `مراجعة مصطلح: ${item.en}`, 'vocab');
      saveState(cur);
      vocabFlipped = false;
      vocabIdx = (vocabIdx + 1) % Math.max(1, filtered.length);
      renderVocab(root);
    };
    root.querySelector('#vc-know')?.addEventListener('click', () => setV('know'));
    root.querySelector('#vc-rev')?.addEventListener('click', () => setV('review'));
    root.querySelector('#vc-next')?.addEventListener('click', () => { vocabFlipped = false; vocabIdx = (vocabIdx + 1) % Math.max(1, filtered.length); renderVocab(root); });
    root.querySelector('#vc-rand')?.addEventListener('click', () => { vocabFlipped = false; vocabIdx = Math.floor(Math.random() * filtered.length); renderVocab(root); });
  }

  // ==================== 7. FORMULA TRAINER (All Syllabus Formulas by Subject + Quiz) ====================
  let fmSubjFilter = 'all';
  let fmIdx = 0;
  function renderFormulas(root) {
    const subs = (window.STUDY_DATA && window.STUDY_DATA.subjects) || [];
    const drills = (window.ACADEMY_DATA && window.ACADEMY_DATA.formulaDrills) || [];

    const allCards = [];
    subs.forEach(s => {
      (s.formulas || []).forEach(c => {
        allCards.push({ subjectId: s.id, tag: c.tag || '', title: c.title || '', items: c.items || [] });
      });
    });
    allCards.push({
      subjectId: 'assembly-testing',
      tag: 'Question bank2 p.12',
      title: 'Fastening Clip Forces & Grade Compensation',
      items: ['Fh = Ft × (B / A)', 'Fc = Ft × (1 + B / A)', 'Allowable Gradient = Ruling Gradient − (0.04% × D°) [B.G.]']
    });
    allCards.push({
      subjectId: 'diesel-injection',
      tag: 'Tutorial Sheet 02',
      title: 'Fuel Filter Pressure Drop & Feed Pump Flow',
      items: ['ΔP₂ = ΔP₁ × (Q₂ / Q₁)', 'Qth = Vd × N  (cm³/min → ÷1000 ×60 = L/h)']
    });

    const subjList = ['all', ...new Set([...allCards.map(c => c.subjectId), ...drills.map(d => d.subjectId)])];
    const cardsShown = fmSubjFilter === 'all' ? allCards : allCards.filter(c => c.subjectId === fmSubjFilter);
    const drillsShown = fmSubjFilter === 'all' ? drills : drills.filter(d => d.subjectId === fmSubjFilter);
    if (fmIdx >= drillsShown.length) fmIdx = 0;
    const f = drillsShown[fmIdx];

    root.innerHTML = shellHTML(`
      <div class="occ-studio">
        <aside class="occ-sidebar aca-card" style="padding:12px;">
          <div style="font-size:0.78rem;font-weight:900;opacity:0.72;margin-bottom:4px;padding:0 4px;">Subject</div>
          ${subjList.map(sid => `
            <button type="button" class="occ-subj-btn ${fmSubjFilter === sid ? 'active' : ''}" data-fm-subj="${esc(sid)}">
              <span>${sid === 'all' ? 'All Subjects' : esc(enSubjName(sid))}</span>
              <span class="occ-subj-cnt">${sid === 'all' ? allCards.length : allCards.filter(c => c.subjectId === sid).length}</span>
            </button>
          `).join('')}
        </aside>

        <div style="display:flex;flex-direction:column;gap:14px;">
          ${f ? `
            <div class="aca-card">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;">
                <h2 style="font-weight:900;font-size:1.08rem;">∫ Formula Quiz (${esc(enSubjName(f.subjectId))})</h2>
                <select class="aca-select" id="fm-pick" style="max-width:260px;">
                  ${drillsShown.map((x, i) => `<option value="${i}" ${i === fmIdx ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}
                </select>
              </div>
              <div style="text-align:center;padding:18px;border-radius:14px;background:#171412;color:#f6c453;font-size:1.25rem;font-weight:900;direction:ltr;margin-bottom:10px;">${fmtMath(f.formula || f.prompt || "")}</div>
              <p style="font-size:0.84rem;opacity:0.84;margin-bottom:10px;">تلميح: ${esc(f.missingHint || f.symbols || "اختر أو اكتب الجزء الناقص في القانون")}</p>
              <div class="fm-blank-row">
                <input type="text" class="aca-input fm-blank-inp" id="fm-blank-inp" placeholder="اكتب الجزء الناقص هنا [ ? ] لاختبار نفسك..." />
                <button type="button" class="aca-btn aca-btn-primary" id="fm-blank-check">تحقق</button>
              </div>
              <div style="font-size:0.78rem;opacity:0.7;margin-bottom:6px;">أو اختر من الاختيارات:</div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
                ${(f.choices || []).map(ch => `<button type="button" class="aca-opt" data-fm-ch="${esc(ch)}" style="direction:ltr;text-align:center;font-weight:800;">${fmtMath(ch)}</button>`).join('')}
              </div>
              <div id="fm-res" style="margin-top:10px;font-size:0.84rem;"></div>
              <div class="aca-source-note" style="margin-top:10px;">📌 ${esc(f.units || f.unit || "راجع وحدات القياس في الشرح")} • المصدر: <strong>${esc(f.source)}</strong></div>
            </div>
          ` : ''}

          <div class="aca-card">
            <h3 style="font-weight:900;margin-bottom:4px;">📋 All Syllabus Formulas (${cardsShown.length} Cards)</h3>
            <p style="font-size:0.8rem;opacity:0.76;">مراجعة شاملة لكل قوانين المنهج مرتبة حسب المادة.</p>
            <div class="fm-ref-grid">
              ${cardsShown.map(c => `
                <div class="fm-ref-card">
                  <span class="aca-badge" style="margin-bottom:6px;">${esc(enSubjName(c.subjectId))}</span>
                  <div style="font-weight:900;font-size:0.88rem;margin-bottom:6px;">${esc(c.title)}</div>
                  ${(c.items || []).map(it => `<div class="fm-ref-item">${fmtMath(typeof it === 'string' ? it : (it.eq || it.formula || JSON.stringify(it)))}</div>`).join('')}
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `);

    root.querySelectorAll('[data-fm-subj]').forEach(b => b.addEventListener('click', () => {
      fmSubjFilter = b.dataset.fmSubj; fmIdx = 0; renderFormulas(root);
    }));
    root.querySelector('#fm-pick')?.addEventListener('change', (e) => { fmIdx = parseInt(e.target.value, 10); renderFormulas(root); });
    root.querySelector('#fm-blank-check')?.addEventListener('click', () => {
      if (!f) return;
      const raw = (root.querySelector('#fm-blank-inp').value || '').toLowerCase().replace(/[\s×*·_()]/g, '');
      const clean = (x) => String(x || '').toLowerCase().replace(/[\s×*·_()]/g, '');
      const cands = [f.answer, ...(f.aliases || [])].map(clean);
      const ok = raw && cands.some(c => raw === c || (c.length >= 2 && raw.includes(c)));
      const cur = loadState();
      if (!cur.formulasDone) cur.formulasDone = {};
      cur.formulasDone[f.id] = { ok, at: Date.now() };
      logActivity(cur, `${ok ? 'إتقان قانون كتابةً' : 'مراجعة قانون'}: ${f.title}`, 'formulas');
      saveState(cur);
      root.querySelector('#fm-res').innerHTML = ok
        ? `<strong>✅ برافو! إجابتك صح:</strong> <span dir="ltr">${esc(f.answer)}</span>`
        : `<strong>❌ الصحيح هو:</strong> <span dir="ltr">${esc(f.answer)}</span>`;
    });
    root.querySelectorAll('[data-fm-ch]').forEach(btn => btn.addEventListener('click', () => {
      if (!f) return;
      const pick = btn.dataset.fmCh;
      const ok = pick === f.answer;
      root.querySelectorAll('[data-fm-ch]').forEach(b => {
        b.disabled = true;
        if (b.dataset.fmCh === f.answer) b.classList.add('correct');
        else if (b.dataset.fmCh === pick && !ok) b.classList.add('wrong');
      });
      const cur = loadState();
      if (!cur.formulasDone) cur.formulasDone = {};
      cur.formulasDone[f.id] = { ok, at: Date.now() };
      logActivity(cur, `${ok ? 'إتقان قانون' : 'مراجعة قانون'}: ${f.title}`, 'formulas');
      saveState(cur);
      root.querySelector('#fm-res').innerHTML = ok ? '<strong>✅ ممتاز! الإجابة صحيحة.</strong>' : `<strong>❌ الإجابة الصحيحة:</strong> <span dir="ltr">${esc(f.answer)}</span>`;
    }));
  }

  // ==================== 7B. ESSAY QUESTIONS & WORKED PROBLEMS (With Photo Upload + AI Grading) ====================
  let esSubjFilter = 'all';
  let esId = null;
  let esTyped = {};
  let esPhoto = {};
  let esShowModel = {};
  let esAiResult = {};
  let esAiBusy = false;

  async function gradeEssayWithAI(q, root) {
    const text = (esTyped[q.id] || '').trim();
    const photo = esPhoto[q.id] || null;
    if (!text && !photo) {
      window.alert('اكتب إجابتك الأول أو ارفع صورة حلك في الورقة قبل التقييم.');
      return;
    }
    esAiBusy = true;
    renderEssay(root);
    try {
      const prompt = [
        `أنت أستاذ هندسة سكك حديدية تدقق تصحيح سؤال في مادة (${enSubjName(q.subjectId)}).`,
        'قواعد صارمة للتصحيح (تسري على جميع المواد):',
        '1. التزم حرفياً بـ "الإجابة النموذجية ومعيار التصحيح الموثق" أدناه، وراجع كل خطوة وتعويض رقمي وإشارة ووحدة بدقة شديدة — لا تخترع أسماء قوانين أو معلومات غير موجودة في الإجابة النموذجية.',
        '2. لو الطالب رفع صورة حل مكتوب بخط اليد: اقرأ كل رقم وكل معادلة بعناية (انتبه لاحتمال تبديل مكان القيم في البسط أو المقام أو الإشارات أو أخطاء الآلة الحاسبة)، وقارن خطواته خطوة بخطوة بالحل النموذجي.',
        '3. لا تعتبر التقريب الأدق خطأ أبداً! مثلاً إذا كان الناتج الموثق 94.22 وكتب الطالب 94.217، فإجابته صحيحة وممتازة وأدق من التقريب.',
        '4. إذا كان حله صحيحاً بالكامل أو يحمل نفس المعنى الهندسي الصحيح فاعطه الدرجة الكاملة بوضوح ولا تختلق أخطاء.',
        '5. ممنوع تماماً استخدام رموز الماركداون مثل النجوم (*) أو (**) أو الهاشتاج (#) أو علامات الكود (`) أو رمز ($). اكتب عناوين عادية ونظيفة فقط.',
        '6. عند كتابة أي كسر أو قسمة في المعادلات، اكتبه بصيغة [كسر: البسط | المقام] ليظهر للطالب ككسر حقيقي بسط على مقام.',
        `السؤال (${q.sheet || 'General'} - ${q.qLabel || ''}): ${q.prompt}`,
        `الإجابة النموذجية الموثقة (المرجع الأساسي للتصحيح):\n${q.modelAnswer}`,
        q.rubric ? `معيار التصحيح الإضافي:\n${q.rubric}` : '',
        text ? `إجابة الطالب المكتوبة:\n${text}` : 'الطالب رفع صورة لحله المكتوب بخط اليد.',
        'أعطِ التقييم بهذا التنسيق البسيط وبدون أي نجوم أو هاشتاج:\nالتقدير: X من 10\nاللي صح في إجابتك:\n- ...\nاللي محتاج تعديل (إن وجد فعلاً):\n- ...\nنصيحة سريعة:'
      ].filter(Boolean).join('\n\n');

      const res = await fetch(AI_WORKER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: prompt,
          context: `Subject: ${enSubjName(q.subjectId)} | Source: ${q.source || ''}`,
          history: [],
          image: photo ? { mimeType: photo.mimeType, data: photo.data } : undefined
        })
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const reply = String(data.answer || data.text || data.reply || '').trim();
      if (!reply) throw new Error('Empty AI reply');
      esAiResult[q.id] = reply;
      const cur = loadState();
      logActivity(cur, `تقييم سؤال مقالي بالـ AI: ${q.title}`, 'essay');
      saveState(cur);
    } catch (err) {
      esAiResult[q.id] = 'تعذّر الاتصال بخدمة التقييم بالـ AI حالياً (أو أوفلاين). يمكنك مقارنة حلك فوراً بالإجابة النموذجية بالأسفل.';
      esShowModel[q.id] = true;
    } finally {
      esAiBusy = false;
      renderEssay(root);
    }
  }

  let esSheetFilter = 'all';

  function renderEssay(root) {
    const all = (window.ACADEMY_DATA && window.ACADEMY_DATA.essayQuestions) || [];
    const subjIds = [...new Set(all.map(x => x.subjectId))];
    const counts = {};
    all.forEach(x => { counts[x.subjectId] = (counts[x.subjectId] || 0) + 1; });

    // Default to first subject if 'all' clicked first time so sheet tree is immediately clear
    if (!subjIds.includes(esSubjFilter)) esSubjFilter = subjIds[0] || 'all';
    const subjQs = all.filter(x => x.subjectId === esSubjFilter);
    const sheets = [...new Set(subjQs.map(x => x.sheet || 'General'))];
    if (esSheetFilter !== 'all' && !sheets.includes(esSheetFilter)) esSheetFilter = sheets[0] || 'all';

    const filtered = esSheetFilter === 'all' ? subjQs : subjQs.filter(x => (x.sheet || 'General') === esSheetFilter);
    const q = filtered.find(x => x.id === esId) || filtered[0];
    if (q) esId = q.id;
    const photo = q ? esPhoto[q.id] : null;

    root.innerHTML = shellHTML(`
      <div class="occ-studio">
        <aside class="occ-sidebar aca-card" style="padding:12px;">
          <div style="font-size:0.78rem;font-weight:900;opacity:0.72;margin-bottom:6px;padding:0 4px;">Subject → Sheet</div>
          ${subjIds.map(sid => {
            const isOpen = esSubjFilter === sid;
            const sSheets = isOpen ? [...new Set(all.filter(x => x.subjectId === sid).map(x => x.sheet || 'General'))] : [];
            return `
              <button type="button" class="occ-subj-btn ${isOpen ? 'active' : ''}" data-es-subj="${esc(sid)}">
                <span>${esc(enSubjName(sid))}</span><span class="occ-subj-cnt">${counts[sid] || 0}</span>
              </button>
              ${isOpen ? `
                <div class="es-sheet-group">
                  ${sSheets.map(sh => {
                    const shCnt = all.filter(x => x.subjectId === sid && (x.sheet || 'General') === sh).length;
                    return `<button type="button" class="es-sheet-btn ${esSheetFilter === sh ? 'active' : ''}" data-es-sheet="${esc(sh)}"><span>${esc(sh)}</span><span>${shCnt}</span></button>`;
                  }).join('')}
                </div>
              ` : ''}
            `;
          }).join('')}
        </aside>

        <div class="aca-card">
          ${!q ? '<p>لا توجد أسئلة مقالي لهذه المادة بعد.</p>' : `
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
              <span class="aca-badge">${esc(enSubjName(q.subjectId))} • ${esc(q.sheet || 'General')} • ${esc(q.qLabel || '')}</span>
            </div>

            <div class="es-q-pills">
              ${filtered.map((x, i) => `<button type="button" class="es-q-pill ${x.id === q.id ? 'active' : ''}" data-es-qid="${esc(x.id)}">${esc(x.qLabel || ('Question ' + (i + 1)))}</button>`).join('')}
            </div>

            <p style="font-size:0.98rem;font-weight:700;line-height:1.7;margin-bottom:12px;direction:auto;">${fmtMath(q.prompt)}</p>
            ${q.imgSrc ? `<div class="es-img-box"><img src="${esc(q.imgSrc)}" alt="problem figure" /></div>` : ''}

            <label style="font-size:0.82rem;font-weight:800;display:block;margin:12px 0 6px;">اكتب إجابتك / خطوات الحل:</label>
            <textarea class="es-textarea" id="es-ans-txt" dir="auto" placeholder="اكتب فكرة الإجابة أو خطوات الحل (عربي أو إنجليزي)...">${esc(esTyped[q.id] || '')}</textarea>

            <div class="es-upload-bar">
              <strong class="es-upload-label">أو أضف صورة حلك بخط اليد (من ورقة):</strong>
              <div class="es-upload-actions">
                <input type="file" accept="image/*" capture="environment" id="es-cam-inp" hidden />
                <label for="es-cam-inp" class="es-media-btn es-cam-btn" title="افتح الكاميرا وصوّر الحل مباشرة">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/>
                    <circle cx="12" cy="13" r="3.5"/>
                  </svg>
                  <span>صوّر بالكاميرا</span>
                </label>
                <input type="file" accept="image/*" id="es-photo-inp" hidden />
                <label for="es-photo-inp" class="es-media-btn es-file-btn" title="اختر صورة من المعرض أو الملفات">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="3"/>
                    <circle cx="8.5" cy="8.5" r="1.5"/>
                    <path d="m21 15-5-5L5 21"/>
                  </svg>
                  <span>ارفع صورة</span>
                </label>
                ${photo ? `<button type="button" class="aca-btn aca-btn-ghost aca-btn-sm" id="es-photo-clear">إزالة الصورة</button>` : ''}
              </div>
            </div>
            ${photo ? `<img class="es-photo-prev" src="${photo.dataUrl}" alt="handwritten solution" />` : ''}

            <div class="occ-actions">
              <button type="button" class="aca-btn es-ai-btn" id="es-ai-grade" ${esAiBusy ? 'disabled' : ''}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.8L20 10.7l-5.8 1.9L12 18.5l-1.9-5.9L4 10.7l6.1-1.9L12 3z"/><path d="M19 3v4M21 5h-4"/></svg><span>${esAiBusy ? 'جاري تصحيح إجابتك بالـ AI...' : 'تقييم ذكي بالـ AI'}</span></button>
              <button type="button" class="aca-btn aca-btn-ghost" id="es-toggle-model">${esShowModel[q.id] ? 'إخفاء الإجابة النموذجية' : 'إظهار الإجابة النموذجية'}</button>
            </div>

            ${esAiResult[q.id] ? `<div class="es-ai-box"><strong>🤖 تقييم الـ AI:</strong>\n${fmtMath(esAiResult[q.id])}</div>` : ''}
            ${esShowModel[q.id] ? `<div class="es-model-box"><strong>✅ الإجابة النموذجية:</strong>\n${fmtMath(q.modelAnswer)}</div>` : ''}
          `}
        </div>
      </div>
    `);

    root.querySelectorAll('[data-es-subj]').forEach(b => b.addEventListener('click', () => {
      esSubjFilter = b.dataset.esSubj;
      const firstSheets = [...new Set(all.filter(x => x.subjectId === esSubjFilter).map(x => x.sheet || 'General'))];
      esSheetFilter = firstSheets[0] || 'all';
      esId = null;
      renderEssay(root);
    }));
    root.querySelectorAll('[data-es-sheet]').forEach(b => b.addEventListener('click', () => {
      esSheetFilter = b.dataset.esSheet;
      esId = null;
      renderEssay(root);
    }));
    root.querySelectorAll('[data-es-qid]').forEach(b => b.addEventListener('click', () => {
      esId = b.dataset.esQid;
      renderEssay(root);
    }));
    if (!q) return;
    root.querySelector('#es-ans-txt')?.addEventListener('input', (e) => { esTyped[q.id] = e.target.value; });
    const handleEsPhoto = (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const r = new FileReader();
      r.onload = () => {
        const dataUrl = String(r.result || '');
        const b64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
        esPhoto[q.id] = { dataUrl, mimeType: file.type || 'image/jpeg', data: b64 };
        renderEssay(root);
      };
      r.readAsDataURL(file);
    };
    root.querySelector('#es-cam-inp')?.addEventListener('change', handleEsPhoto);
    root.querySelector('#es-photo-inp')?.addEventListener('change', handleEsPhoto);
    root.querySelector('#es-photo-clear')?.addEventListener('click', () => { delete esPhoto[q.id]; renderEssay(root); });
    root.querySelector('#es-ai-grade')?.addEventListener('click', () => gradeEssayWithAI(q, root));
    root.querySelector('#es-toggle-model')?.addEventListener('click', () => { esShowModel[q.id] = !esShowModel[q.id]; renderEssay(root); });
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
    // Permanent event delegation on #view-academy so sub-view re-renders NEVER break nav buttons
    const root = document.getElementById('view-academy');
    if (root && !root.dataset.acaDelegated) {
      root.dataset.acaDelegated = '1';
      root.addEventListener('click', (e) => {
        const moreToggle = e.target.closest('#aca-more-btn');
        if (moreToggle) {
          e.preventDefault();
          e.stopPropagation();
          const menu = root.querySelector('#aca-more-menu');
          if (menu) {
            const willOpen = !menu.classList.contains('open');
            menu.classList.toggle('open', willOpen);
            moreToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
          }
          return;
        }
        // Close mobile "المزيد" menu on any click outside it
        const openMenu = root.querySelector('#aca-more-menu.open');
        if (openMenu && !openMenu.contains(e.target)) {
          openMenu.classList.remove('open');
          const mb = root.querySelector('#aca-more-btn');
          if (mb) mb.setAttribute('aria-expanded', 'false');
        }
        const back = e.target.closest('#aca-back-home');
        if (back) { e.preventDefault(); closeAcademy(); return; }
        const tabBtn = e.target.closest('[data-aca-tab]');
        if (e.target.closest('#aca-ex-start')) {
          const subjEl = root.querySelector('#aca-ex-subj');
          const countEl = root.querySelector('#aca-ex-count');
          const minsEl = root.querySelector('#aca-ex-mins');
          const subjId = subjEl ? subjEl.value : 'all';
          const count = Math.max(5, Math.min(100, parseInt((countEl && countEl.value) || '15', 10) || 15));
          const mins = Math.max(2, Math.min(120, parseInt((minsEl && minsEl.value) || '15', 10) || 15));
          const pool = getAllQuestions(subjId).slice();
          if (!pool.length) { window.alert('لا توجد أسئلة متاحة لهذه المادة.'); return; }
          for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
          }
          const modeEl = root.querySelector('input[name="aca-ex-mode"]:checked');
          const mode = (modeEl && modeEl.value) || 'instant';
          activeExam = { subjId, mode, qs: pool.slice(0, Math.min(count, pool.length)), answers: {}, idx: 0, secsLeft: mins * 60, done: false };
          stopExamTimer();
          examTimerId = setInterval(() => {
            if (!activeExam || activeExam.done) { stopExamTimer(); return; }
            activeExam.secsLeft -= 1;
            const el = document.getElementById('aca-ex-timer');
            if (el) el.textContent = U.fmtTimer(activeExam.secsLeft);
            if (activeExam.secsLeft <= 0) finishExam(root);
          }, 1000);
          renderExam(root);
          return;
        }
        const exOpt = e.target.closest('[data-ex-opt]');
        if (exOpt && activeExam && !activeExam.done) {
          activeExam.answers[activeExam.idx] = parseInt(exOpt.dataset.exOpt, 10);
          renderExam(root);
          return;
        }
        const exJump = e.target.closest('[data-ex-jump]');
        if (exJump && activeExam && !activeExam.done) {
          activeExam.idx = parseInt(exJump.dataset.exJump, 10);
          renderExam(root);
          return;
        }
        if (e.target.closest('#aca-ex-prev') && activeExam && activeExam.idx > 0) { activeExam.idx--; renderExam(root); return; }
        if (e.target.closest('#aca-ex-next') && activeExam && activeExam.idx < activeExam.qs.length - 1) { activeExam.idx++; renderExam(root); return; }
        if (e.target.closest('#aca-ex-finish') && activeExam) { finishExam(root); return; }
        if (e.target.closest('#aca-ex-new')) { stopExamTimer(); activeExam = null; renderExam(root); return; }
        if (tabBtn && tabBtn.dataset.acaTab) {
          e.preventDefault();
          root.querySelector('#aca-more-menu')?.classList.remove('open');
          openAcademy(tabBtn.dataset.acaTab);
        }
      });
    }
    window.addEventListener('hashchange', handleHashRoute);
    handleHashRoute();
  }

  window.RSL_ACADEMY = { open: openAcademy, close: closeAcademy };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();