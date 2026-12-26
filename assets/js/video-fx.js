/* Railway Study Library — v29 Video-Style Ambient Effects & 3D Book-Opening Swing
 * Zero-risk additive layer: remove its <script> tag from index.html to revert immediately.
 */
(function () {
  'use strict';

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function injectHeroFx() {
    const hero = document.querySelector('.hero');
    if (!hero || hero.querySelector('.vt-papers-layer')) return;

    if (!reduced) {
      const papers = document.createElement('div');
      papers.className = 'vt-papers-layer';
      papers.setAttribute('aria-hidden', 'true');
      papers.innerHTML = [
        'top:10%;right:8%;--rot:-14deg;--dur:9s;--dx:-12px;--dy:16px;',
        'top:22%;left:7%;--rot:12deg;--dur:11s;--dx:14px;--dy:-12px;',
        'bottom:18%;right:14%;--rot:18deg;--dur:10s;--dx:-8px;--dy:-14px;',
        'bottom:22%;left:13%;--rot:-16deg;--dur:12s;--dx:10px;--dy:14px;',
        'top:8%;left:32%;--rot:-6deg;--dur:13s;--dx:10px;--dy:10px;opacity:.22;',
        'bottom:14%;right:36%;--rot:9deg;--dur:10s;--dx:-10px;--dy:-10px;opacity:.22;'
      ].map((s) => `<div class="vt-paper" style="${s}"></div>`).join('');
      hero.insertBefore(papers, hero.firstChild);
    }

    const track = document.createElement('div');
    track.className = 'vt-hero-track';
    track.setAttribute('aria-hidden', 'true');
    track.innerHTML = `
      <div class="vt-hero-ties"></div>
      <div class="vt-hero-rail"></div>
      ${reduced ? '' : `
      <svg class="vt-hero-train" viewBox="0 0 120 18" fill="none">
        <rect x="2" y="3" width="32" height="11" rx="2" fill="#e29d27"/>
        <rect x="38" y="3" width="32" height="11" rx="2" fill="#e29d27" opacity="0.9"/>
        <path d="M74 3h26c6 0 14 4 16 10a1 1 0 0 1-1 1H74V3Z" fill="#e29d27"/>
        <rect x="7" y="6" width="6" height="4" rx="1" fill="#151311"/>
        <rect x="17" y="6" width="6" height="4" rx="1" fill="#151311"/>
        <rect x="43" y="6" width="6" height="4" rx="1" fill="#151311"/>
        <rect x="53" y="6" width="6" height="4" rx="1" fill="#151311"/>
        <rect x="82" y="6" width="12" height="4" rx="1" fill="#151311"/>
        <circle cx="114" cy="11" r="1.8" fill="#fff7d6"/>
      </svg>`}
    `;
    hero.appendChild(track);
  }

  let stage = null;
  let playing = false;

  function ensureStage() {
    if (stage) return stage;
    stage = document.createElement('div');
    stage.className = 'rsl-book-stage';
    stage.id = 'rsl-book-stage';
    stage.setAttribute('aria-hidden', 'true');
    stage.innerHTML = `
      <div class="rsl-b3d" id="rsl-b3d">
        <div class="rsl-b3d-spine"></div>
        <div class="rsl-b3d-page">
          <h4 id="rsl-b3d-pt"></h4>
          <p id="rsl-b3d-pd">المحاضرات • الملخص • الامتحان التفاعلي</p>
        </div>
        <div class="rsl-b3d-cover">
          <div>
            <div class="rsl-b3d-code" id="rsl-b3d-code"></div>
            <div class="rsl-b3d-title" id="rsl-b3d-title"></div>
            <div class="rsl-b3d-en" id="rsl-b3d-en"></div>
          </div>
          <div style="font-size:0.8rem;font-weight:800;opacity:0.9;">جاري فتح الكتاب…</div>
        </div>
        <div class="rsl-b3d-cover-back"></div>
      </div>
    `;
    document.body.appendChild(stage);
    return stage;
  }

  function findSubject(id) {
    const list = (window.STUDY_DATA && window.STUDY_DATA.subjects) || [];
    return list.find((s) => s.id === id) || null;
  }

  // Intercept shelf book clicks in capture phase so the 3D cover-swing always plays cleanly
  function bindBookSwing() {
    document.addEventListener('click', (e) => {
      if (reduced || playing) return;
      const btn = e.target.closest('.book-3d[data-open-subject]');
      if (!btn || btn.dataset.vtBypass === '1') return;

      const id = btn.dataset.openSubject;
      const subj = findSubject(id);
      if (!subj) return;

      e.preventDefault();
      e.stopImmediatePropagation();

      playing = true;
      const st = ensureStage();
      const b3d = st.querySelector('#rsl-b3d');
      b3d.style.setProperty('--vt-bcol', subj.color || '#c62d26');
      b3d.style.setProperty('--vt-bdark', subj.colorDark || '#7f1d1d');
      st.querySelector('#rsl-b3d-code').textContent = (subj.code || '').split('•')[0].trim();
      st.querySelector('#rsl-b3d-title').textContent = subj.title || '';
      st.querySelector('#rsl-b3d-en').textContent = subj.enTitle || '';
      st.querySelector('#rsl-b3d-pt').textContent = subj.title || '';
      st.querySelector('#rsl-b3d-pd').textContent =
        `${(subj.lectures || []).length} محاضرات • ${(subj.questions || []).length} سؤال تفاعلي`;

      st.classList.remove('opening');
      st.classList.add('show');
      void b3d.offsetWidth;
      requestAnimationFrame(() => st.classList.add('opening'));

      setTimeout(() => {
        btn.dataset.vtBypass = '1';
        btn.click();
        delete btn.dataset.vtBypass;
        setTimeout(() => {
          st.classList.remove('show', 'opening');
          playing = false;
        }, 200);
      }, 640);
    }, true);
  }

  function init() {
    injectHeroFx();
    bindBookSwing();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
