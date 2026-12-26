/* Railway Study Library — Subtle Railway Hero Ambient Track (Zero duplicate overlays) */
(function () {
  'use strict';
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function injectTrack() {
    const hero = document.querySelector('.hero');
    if (!hero || hero.querySelector('.vt-hero-track')) return;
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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectTrack);
  } else {
    injectTrack();
  }
})();
