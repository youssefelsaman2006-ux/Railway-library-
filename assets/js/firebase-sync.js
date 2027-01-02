/* Railway Study Library — Real-Time Cloud Sync & Modern Sign-In (Firebase Spark Plan, $0)
 * Syncs progress, academy, quizzes, notes, flashcards, AND AI Assistant chats in real time
 * across PC and mobile using Firestore onSnapshot + smart per-chat merging.
 * Compatible with GitHub Pages (zero backend required).
 */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  onSnapshot
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyC8nMbFQ1QqiOoHnEuQLV3biqXPAHO-ZsQ",
  authDomain: "railway-liberary.firebaseapp.com",
  projectId: "railway-liberary",
  storageBucket: "railway-liberary.firebasestorage.app",
  messagingSenderId: "450819594218",
  appId: "1:450819594218:web:d6ba979f03ff933d428493",
  measurementId: "G-Y6NTBH0N73"
};

const SYNC_KEYS = [
  'rsl_theme_v1',
  'rsl_progress_v1',
  'railway_lib_progress_v1',
  'rsl_exam_scores_v1',
  'rsl_quiz_scores_v1',
  'rsl_exam_history_v1',
  'rsl_bookmarks_v1',
  'rsl_notes_v1',
  'rsl_positions_v1',
  'rsl_flashcards_v1',
  'rsl_fc_state_v1',
  'rsl_wrong_qs_v1',
  'rsl_recent_v1',
  'rsl_branch_v1',
  'rsl_academy_v1',
  'rsl_ai_chats_v1',
  'rsl_ai_deleted_chats_v1',
  'rsl_ai_ideas_v1',
  'rsl_ai_idea_auto_v1'
];

const LAST_TS_KEY = 'rsl_last_local_change';
const SYNC_OWNER_KEY = 'rsl_sync_owner_uid_v1';
const USER_DATA_KEYS = SYNC_KEYS.filter((k) => k !== 'rsl_theme_v1' && k !== 'rsl_branch_v1');

function clearLocalSyncBag() {
  isApplyingRemote = true;
  try {
    for (const k of USER_DATA_KEYS) {
      try { localStorage.removeItem(k); } catch {}
    }
    try { localStorage.removeItem(SYNC_OWNER_KEY); } catch {}
    try { localStorage.removeItem(LAST_TS_KEY); } catch {}
  } finally {
    isApplyingRemote = false;
  }
  lastPushedHash = '';
}
const MAX_CHATS = 30;
const MAX_SYNC_MSG_LEN = 24;

let app, auth, db;
let currentUser = null;
let unsubSnapshot = null;
let pushTimer = null;
let isApplyingRemote = false;
let lastPushedHash = '';
let lastSyncTime = 0;

function safeParse(raw) {
  if (raw === null || raw === undefined) return undefined;
  try { return JSON.parse(raw); } catch { return raw; }
}

function readLocalBag() {
  const bag = {};
  for (const k of SYNC_KEYS) {
    try {
      const raw = localStorage.getItem(k);
      if (raw !== null) {
        const val = safeParse(raw);
        if (val !== undefined) bag[k] = val;
      }
    } catch {}
  }
  return bag;
}

function hasData(bag) {
  return Object.keys(bag || {}).some((k) => {
    const v = bag[k];
    if (Array.isArray(v)) return v.length > 0;
    if (v && typeof v === 'object') return Object.keys(v).length > 0;
    return Boolean(v);
  });
}

function mergeObjectsDeep(a, b) {
  const out = Object.assign({}, a || {});
  if (!b || typeof b !== 'object') return out;
  for (const k of Object.keys(b)) {
    const va = out[k];
    const vb = b[k];
    if (vb === undefined || vb === null) continue;
    if (va && vb && typeof va === 'object' && typeof vb === 'object' && !Array.isArray(va) && !Array.isArray(vb)) {
      out[k] = mergeObjectsDeep(va, vb);
    } else if (typeof va === 'boolean' && typeof vb === 'boolean') {
      out[k] = va || vb;
    } else {
      out[k] = vb;
    }
  }
  return out;
}

function mergeAiChats(localChats, remoteChats, localDel, remoteDel) {
  const deleted = {};
  const addDel = (map) => {
    if (!map || typeof map !== 'object') return;
    for (const [id, ts] of Object.entries(map)) {
      const n = Number(ts) || 0;
      if (!deleted[id] || n > deleted[id]) deleted[id] = n;
    }
  };
  addDel(localDel);
  addDel(remoteDel);

  const byId = new Map();
  const ingest = (list) => {
    if (!Array.isArray(list)) return;
    for (const c of list) {
      if (!c || !c.id) continue;
      const upd = Number(c.updatedAt) || Number(c.createdAt) || 0;
      if (deleted[c.id] && deleted[c.id] >= upd) continue;
      const prev = byId.get(c.id);
      if (!prev) {
        byId.set(c.id, Object.assign({}, c, {
          messages: Array.isArray(c.messages) ? c.messages.slice(-MAX_SYNC_MSG_LEN) : []
        }));
      } else {
        const prevUpd = Number(prev.updatedAt) || Number(prev.createdAt) || 0;
        const prevLen = Array.isArray(prev.messages) ? prev.messages.length : 0;
        const curLen = Array.isArray(c.messages) ? c.messages.length : 0;
        if (upd > prevUpd || (upd === prevUpd && curLen > prevLen)) {
          byId.set(c.id, Object.assign({}, c, {
            messages: Array.isArray(c.messages) ? c.messages.slice(-MAX_SYNC_MSG_LEN) : []
          }));
        }
      }
    }
  };
  ingest(localChats);
  ingest(remoteChats);

  const merged = Array.from(byId.values())
    .sort((x, y) => (Number(y.updatedAt) || 0) - (Number(x.updatedAt) || 0))
    .slice(0, MAX_CHATS);

  // Keep only recent deletion tombstones (30 days)
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const cleanDel = {};
  for (const [id, ts] of Object.entries(deleted)) {
    if (ts >= cutoff) cleanDel[id] = ts;
  }
  return { chats: merged, deleted: cleanDel };
}

function mergeBags(localBag, remoteBag) {
  const L = localBag || {};
  const R = remoteBag || {};
  const out = {};

  for (const k of SYNC_KEYS) {
    if (k === 'rsl_ai_chats_v1' || k === 'rsl_ai_deleted_chats_v1') continue;
    const lv = L[k];
    const rv = R[k];
    if (lv === undefined && rv === undefined) continue;
    if (rv === undefined) { out[k] = lv; continue; }
    if (lv === undefined) { out[k] = rv; continue; }

    if (k === 'rsl_academy_v1' || k === 'rsl_progress_v1' || k === 'railway_lib_progress_v1' ||
        k === 'rsl_ai_ideas_v1' || k === 'rsl_positions_v1' || k === 'rsl_fc_state_v1') {
      out[k] = mergeObjectsDeep(lv, rv);
      // Merge formulasDone if array exists
      if (k === 'rsl_academy_v1' && (Array.isArray(lv.formulasDone) || Array.isArray(rv.formulasDone))) {
        out[k].formulasDone = Array.from(new Set([...(lv.formulasDone || []), ...(rv.formulasDone || [])]));
      }
    } else if (k === 'rsl_flashcards_v1' || k === 'rsl_bookmarks_v1' || k === 'rsl_wrong_qs_v1') {
      if (Array.isArray(lv) && Array.isArray(rv)) {
        const seen = new Set();
        const combined = [];
        for (const item of [...rv, ...lv]) {
          const sig = typeof item === 'string' ? item : JSON.stringify(item && item.id ? item.id : item);
          if (!seen.has(sig)) { seen.add(sig); combined.push(item); }
        }
        out[k] = combined;
      } else {
        out[k] = rv;
      }
    } else if (k === 'rsl_notes_v1') {
      const lEmpty = !lv || (typeof lv === 'object' && Object.keys(lv).length === 0);
      const rEmpty = !rv || (typeof rv === 'object' && Object.keys(rv).length === 0);
      if (lEmpty && !rEmpty) out[k] = rv;
      else if (rEmpty && !lEmpty) out[k] = lv;
      else out[k] = mergeObjectsDeep(lv, rv);
    } else if (k === 'rsl_exam_scores_v1' || k === 'rsl_quiz_scores_v1') {
      const merged = Object.assign({}, lv || {});
      for (const [sk, sv] of Object.entries(rv || {})) {
        const prev = merged[sk];
        if (!prev || (Number(sv && sv.best) || 0) >= (Number(prev && prev.best) || 0)) {
          merged[sk] = sv;
        }
      }
      out[k] = merged;
    } else if (k === 'rsl_exam_history_v1' || k === 'rsl_recent_v1') {
      if (Array.isArray(lv) && Array.isArray(rv)) {
        const seen = new Set();
        out[k] = [...rv, ...lv].filter((it) => {
          const sig = JSON.stringify(it);
          if (seen.has(sig)) return false;
          seen.add(sig);
          return true;
        }).slice(0, 60);
      } else {
        out[k] = rv;
      }
    } else {
      out[k] = rv;
    }
  }

  // Keep rsl_progress_v1 and railway_lib_progress_v1 synced together
  if (out.rsl_progress_v1 || out.railway_lib_progress_v1) {
    const unified = mergeObjectsDeep(out.railway_lib_progress_v1 || {}, out.rsl_progress_v1 || {});
    out.rsl_progress_v1 = unified;
    out.railway_lib_progress_v1 = unified;
  }

  // Smart per-chat merge for AI Assistant
  const chatRes = mergeAiChats(
    L.rsl_ai_chats_v1,
    R.rsl_ai_chats_v1,
    L.rsl_ai_deleted_chats_v1,
    R.rsl_ai_deleted_chats_v1
  );
  if (chatRes.chats.length || Object.keys(chatRes.deleted).length) {
    out.rsl_ai_chats_v1 = chatRes.chats;
    out.rsl_ai_deleted_chats_v1 = chatRes.deleted;
  }

  return out;
}

function writeLocalBag(bag) {
  if (!bag || typeof bag !== 'object') return false;
  let changed = false;
  isApplyingRemote = true;
  try {
    for (const k of SYNC_KEYS) {
      if (bag[k] === undefined || bag[k] === null) continue;
      const nextVal = typeof bag[k] === 'string' ? bag[k] : JSON.stringify(bag[k]);
      const prevVal = localStorage.getItem(k);
      if (prevVal !== nextVal) {
        localStorage.setItem(k, nextVal);
        changed = true;
      }
    }
    if (bag.rsl_theme_v1 === 'dark' || bag.rsl_theme_v1 === 'light') {
      document.documentElement.setAttribute('data-theme', bag.rsl_theme_v1);
    }
  } catch {}
  finally {
    isApplyingRemote = false;
  }
  return changed;
}

function notifyUiUpdated(keys) {
  try {
    window.dispatchEvent(new CustomEvent('rsl-sync-updated', { detail: { keys: keys || SYNC_KEYS, ts: Date.now() } }));
  } catch {}
  if (window.RSL_FEATURES && typeof window.RSL_FEATURES.renderDashboard === 'function') {
    try { window.RSL_FEATURES.renderDashboard(); } catch {}
  }
}

function bagHash(bag) {
  try { return JSON.stringify(bag); } catch { return String(Date.now()); }
}


const BRANCH_KEY = 'rsl_branch_v1';
function getStoredBranch() {
  try {
    const v = localStorage.getItem(BRANCH_KEY) || 'all';
    if (v === 'electric') return 'electrical';
    if (v === 'diesel') return 'mechanical';
    return (v === 'electrical' || v === 'mechanical' || v === 'all') ? v : 'all';
  } catch { return 'all'; }
}
function setStoredBranch(val) {
  const clean = val === 'mechanical' || val === 'diesel' ? 'mechanical' : (val === 'all' ? 'all' : 'electrical');
  try { localStorage.setItem(BRANCH_KEY, clean); } catch {}
  try { window.dispatchEvent(new CustomEvent('rsl-branch-changed', { detail: { branch: clean } })); } catch {}
  schedulePush(150);
}

function buildAuthChipInner(user) {
  if (!user) {
    return {
      cls: 'signed-out',
      title: 'تسجيل الدخول لحفظ تقدمك بين الأجهزة',
      html: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 14.5-4 16 0"/></svg><span class="rsl-auth-inline-label">الدخول</span>`
    };
  }
  const label = (user.displayName || (user.email ? user.email.split('@')[0] : 'حسابي')).split(' ')[0];
  const initial = (label[0] || 'U').toUpperCase();
  const pic = user.photoURL
    ? `<img src="${user.photoURL}" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover;" />`
    : initial;
  return {
    cls: '',
    title: `مسجّل دخول بـ: ${user.email || label} — اضغط لإدارة الحساب`,
    html: `<span class="rsl-auth-inline-pic">${pic}<span class="rsl-auth-dot"></span></span><span class="rsl-auth-inline-label">${label}</span>`
  };
}

function mountInlineChip(container, chipId, isLightSurface) {
  if (!container) return null;
  let btn = container.querySelector('#' + chipId);
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = chipId;
    btn.className = 'rsl-auth-inline' + (isLightSurface ? ' on-light' : '');
    btn.setAttribute('aria-label', 'حسابك وتسجيل الدخول');
    btn.addEventListener('click', () => openAuthModal());
    container.appendChild(btn);
  }
  return btn;
}

function syncInlineAuthChips(user) {
  injectAuthStyles();
  // Remove any legacy fixed FAB if present
  const oldFixed = document.getElementById('rsl-auth-avatar-fab');
  if (oldFixed && oldFixed.parentNode) oldFixed.parentNode.removeChild(oldFixed);

  const info = buildAuthChipInner(user);

  // 1) Home topbar: inline next to "الـ 5 مواد" / "داكن" / "بحث"
  const homeActions = document.querySelector('#home-topbar .topbar-actions');
  if (homeActions) {
    const b = mountInlineChip(homeActions, 'rsl-auth-chip-home', false);
    if (b) {
      b.className = 'rsl-auth-inline ' + info.cls;
      b.title = info.title;
      b.innerHTML = info.html;
    }
  }

  // 2) Subject view topbar: inline inside whichever topbar header exists in #view-subject
  const subjRoot = document.getElementById('view-subject');
  if (subjRoot) {
    const subjBar = subjRoot.querySelector('.subject-nav-inner, .subject-topbar, .subj-topbar, .sv-topbar, header .topbar-actions, header, .sv-head');
    if (subjBar) {
      const target = subjBar.querySelector('.topbar-actions, .subj-actions, .sv-actions') || subjBar;
      const b = mountInlineChip(target, 'rsl-auth-chip-subj', true);
      if (b) {
        b.className = 'rsl-auth-inline on-light ' + info.cls;
        b.title = info.title;
        b.innerHTML = info.html;
      }
    }
  }
}

function updateAuthFab(user) {
  syncInlineAuthChips(user);
}

function updateAuthButton(user, statusText) {
  updateAuthFab(user);
  const btn = document.getElementById('rsl-auth-btn');
  if (!btn) return;
  if (statusText) {
    btn.textContent = statusText;
    btn.disabled = true;
    return;
  }
  btn.disabled = false;
  if (user) {
    const shortName = (user.displayName || (user.email ? user.email.split('@')[0] : 'حسابي')).split(' ')[0];
    btn.textContent = `☁️ ${shortName}`;
    btn.title = `متزامن لحظيًا بحساب: ${user.email || ''} — اضغط لإدارة الحساب أو المزامنة`;
  } else {
    btn.textContent = 'تسجيل دخول لحفظ تقدمك';
    btn.title = 'تسجيل الدخول بـ Google أو الإيميل لحفظ ومزامنة تقدمك ومحادثاتك بين كل الأجهزة';
  }
}

function fmtSyncTime(ts) {
  if (!ts) return '—';
  const diff = Math.round((Date.now() - ts) / 1000);
  if (diff < 10) return 'الآن';
  if (diff < 60) return `منذ ${diff} ث`;
  return new Date(ts).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}

/* ---------------- Firestore Push & Real-Time onSnapshot ---------------- */
async function pushNow(userOverride, bagOverride) {
  const user = userOverride || currentUser;
  if (!db || !user || isApplyingRemote) return;
  const bag = bagOverride || readLocalBag();
  if (!hasData(bag)) return;
  const hash = bagHash(bag);
  if (!bagOverride && hash === lastPushedHash) return;

  // Guard Firestore 1MB doc limit by trimming oldest chat messages only if huge
  let payload = bag;
  try {
    if (new Blob([JSON.stringify(bag)]).size > 850000 && Array.isArray(bag.rsl_ai_chats_v1)) {
      payload = Object.assign({}, bag, {
        rsl_ai_chats_v1: bag.rsl_ai_chats_v1.slice(0, 15).map((c) => Object.assign({}, c, {
          messages: Array.isArray(c.messages) ? c.messages.slice(-14) : []
        }))
      });
    }
  } catch {}

  try {
    const ref = doc(db, 'users', user.uid);
    const now = Date.now();
    await setDoc(ref, {
      data: payload,
      updatedAt: now,
      email: user.email || '',
      displayName: user.displayName || ''
    }, { merge: true });
    lastPushedHash = bagHash(payload);
    lastSyncTime = now;
    try { localStorage.setItem(LAST_TS_KEY, String(now)); } catch {}
    refreshAccountStatusLine();
  } catch (err) {
    console.warn('[RSL Sync] push error:', err && err.message ? err.message : err);
  }
}

function schedulePush(delay = 350) {
  if (!currentUser || isApplyingRemote) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => pushNow(currentUser), delay);
}

function attachRealtimeListener(user) {
  if (unsubSnapshot) {
    try { unsubSnapshot(); } catch {}
    unsubSnapshot = null;
  }
  if (!db || !user) return;
  // P0: Prevent previous user's cached local data from ever merging into a new account
  try {
    const prevOwner = localStorage.getItem(SYNC_OWNER_KEY);
    if (prevOwner && prevOwner !== user.uid) {
      clearLocalSyncBag();
      notifyUiUpdated(USER_DATA_KEYS);
    }
    localStorage.setItem(SYNC_OWNER_KEY, user.uid);
  } catch {}
  const ref = doc(db, 'users', user.uid);
  unsubSnapshot = onSnapshot(ref, (snap) => {
    if (!snap.exists()) {
      pushNow(user);
      return;
    }
    const remote = snap.data() || {};
    const remoteBag = remote.data || {};
    const localBag = readLocalBag();
    const merged = mergeBags(localBag, remoteBag);
    const changed = writeLocalBag(merged);
    lastSyncTime = Date.now();
    refreshAccountStatusLine();

    if (changed) {
      notifyUiUpdated(SYNC_KEYS);
    }

    // If local had newer chats or progress not yet in cloud, push the merged state right back
    const rHash = bagHash(remoteBag);
    const mHash = bagHash(merged);
    lastPushedHash = rHash;
    if (mHash !== rHash) {
      schedulePush(250);
    }
  }, (err) => {
    console.warn('[RSL Sync] snapshot error:', err && err.message ? err.message : err);
  });
}

async function pullOnceNow() {
  if (!db || !currentUser) return;
  try {
    const snap = await getDoc(doc(db, 'users', currentUser.uid));
    const localBag = readLocalBag();
    if (snap.exists()) {
      const remoteBag = (snap.data() || {}).data || {};
      const merged = mergeBags(localBag, remoteBag);
      const changed = writeLocalBag(merged);
      lastSyncTime = Date.now();
      if (changed) notifyUiUpdated(SYNC_KEYS);
      if (bagHash(merged) !== bagHash(remoteBag)) await pushNow(currentUser, merged);
    } else {
      await pushNow(currentUser, localBag);
    }
    refreshAccountStatusLine();
  } catch (err) {
    console.warn('[RSL Sync] pullOnce error:', err && err.message ? err.message : err);
  }
}

/* ---------------- Hook localStorage.setItem for Instant Auto-Sync ---------------- */
(function hookLocalStorage() {
  const origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    origSet.call(this, key, value);
    if (this === window.localStorage && !isApplyingRemote && SYNC_KEYS.includes(key)) {
      try { origSet.call(this, LAST_TS_KEY, String(Date.now())); } catch {}
      schedulePush(key === 'rsl_ai_chats_v1' || key === 'rsl_ai_deleted_chats_v1' ? 200 : 700);
    }
  };
})();

window.addEventListener('rsl-ai-chats-changed', () => {
  if (!isApplyingRemote) schedulePush(150);
});
window.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && currentUser) pullOnceNow();
});
window.addEventListener('focus', () => {
  if (currentUser) pullOnceNow();
});
window.addEventListener('online', () => {
  if (currentUser) pullOnceNow();
});

/* ---------------- Modern Sign-In & Account Modal UI ---------------- */
function injectAuthStyles() {
  if (document.getElementById('rsl-auth-modal-css')) return;
  const st = document.createElement('style');
  st.id = 'rsl-auth-modal-css';
  st.textContent = `
    .rsl-auth-overlay {
      position: fixed; inset: 0; z-index: 99999;
      background: rgba(10, 12, 16, 0.62); backdrop-filter: blur(8px);
      display: none; align-items: center; justify-content: center; padding: 16px;
      direction: rtl; font-family: inherit;
    }
    .rsl-auth-overlay.open { display: flex; }
    .rsl-auth-card {
      width: 100%; max-width: 410px;
      background: var(--surface, #ffffff); color: var(--ink, #141619);
      border: 1px solid var(--border, rgba(20,22,25,0.12));
      border-radius: 22px; padding: 24px 22px 20px;
      box-shadow: 0 24px 64px rgba(0,0,0,0.28);
      position: relative; animation: rslAuthPop 0.18s ease-out;
    }
    [data-theme="dark"] .rsl-auth-card {
      background: #17191f; color: #f1f3f5;
      border-color: rgba(255,255,255,0.12);
    }
    @keyframes rslAuthPop {
      from { opacity: 0; transform: translateY(10px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .rsl-auth-close {
      position: absolute; top: 14px; left: 14px;
      width: 32px; height: 32px; border-radius: 50%;
      border: 1px solid rgba(128,128,128,0.25); background: transparent;
      color: inherit; font-size: 18px; cursor: pointer;
      display: inline-flex; align-items: center; justify-content: center;
    }
    .rsl-auth-title { margin: 0 0 4px; font-size: 1.22rem; font-weight: 700; }
    .rsl-auth-sub { margin: 0 0 18px; font-size: 0.85rem; opacity: 0.72; line-height: 1.5; }
    .rsl-auth-google {
      width: 100%; padding: 11px 14px; border-radius: 12px;
      border: 1px solid rgba(128,128,128,0.28);
      background: #fff; color: #1f2328; font-family: inherit;
      font-size: 0.92rem; font-weight: 600; cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 10px;
      transition: transform 0.12s ease, box-shadow 0.12s ease;
    }
    [data-theme="dark"] .rsl-auth-google { background: #232732; color: #f5f7fa; border-color: rgba(255,255,255,0.16); }
    .rsl-auth-google:hover { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(0,0,0,0.08); }
    .rsl-auth-divider {
      display: flex; align-items: center; gap: 10px; margin: 16px 0;
      font-size: 0.78rem; opacity: 0.6;
    }
    .rsl-auth-divider::before, .rsl-auth-divider::after {
      content: ''; flex: 1; height: 1px; background: currentColor; opacity: 0.25;
    }
    .rsl-auth-tabs {
      display: grid; grid-template-columns: 1fr 1fr; gap: 6px;
      padding: 4px; border-radius: 11px; margin-bottom: 12px;
      background: rgba(128,128,128,0.12);
    }
    .rsl-auth-tab {
      border: 0; background: transparent; color: inherit;
      padding: 7px; border-radius: 8px; font-family: inherit;
      font-size: 0.84rem; font-weight: 600; cursor: pointer; opacity: 0.7;
    }
    .rsl-auth-tab.active { background: var(--surface, #fff); opacity: 1; box-shadow: 0 2px 6px rgba(0,0,0,0.08); }
    [data-theme="dark"] .rsl-auth-tab.active { background: #2c3140; }
    .rsl-auth-input {
      width: 100%; box-sizing: border-box; margin-bottom: 9px;
      padding: 10px 12px; border-radius: 10px; font-family: inherit; font-size: 0.9rem;
      border: 1px solid rgba(128,128,128,0.3); background: transparent; color: inherit;
      direction: ltr; text-align: left;
    }
    .rsl-auth-submit {
      width: 100%; padding: 11px; border-radius: 12px; border: 0;
      background: #141619; color: #fff; font-family: inherit;
      font-size: 0.92rem; font-weight: 700; cursor: pointer; margin-top: 4px;
    }
    [data-theme="dark"] .rsl-auth-submit { background: #f1f3f5; color: #141619; }
    .rsl-auth-link {
      background: transparent; border: 0; color: inherit; opacity: 0.72;
      font-family: inherit; font-size: 0.79rem; cursor: pointer;
      text-decoration: underline; padding: 6px 0 0; display: block; margin-inline: auto;
    }
    .rsl-auth-msg {
      margin-top: 10px; padding: 8px 10px; border-radius: 9px;
      font-size: 0.81rem; line-height: 1.5; display: none;
    }
    .rsl-auth-msg.err { display: block; background: rgba(220,38,38,0.12); color: #b91c1c; }
    [data-theme="dark"] .rsl-auth-msg.err { color: #fca5a5; }
    .rsl-auth-msg.ok { display: block; background: rgba(22,163,74,0.13); color: #15803d; }
    [data-theme="dark"] .rsl-auth-msg.ok { color: #86efac; }
    .rsl-acct-box {
      display: flex; flex-direction: column; gap: 10px;
      padding: 12px; border-radius: 14px; background: rgba(128,128,128,0.08);
      font-size: 0.86rem; margin-bottom: 14px;
    }
    .rsl-acct-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .rsl-acct-btn {
      padding: 10px; border-radius: 11px; border: 1px solid rgba(128,128,128,0.28);
      background: transparent; color: inherit; font-family: inherit;
      font-size: 0.86rem; font-weight: 600; cursor: pointer;
    }
    .rsl-acct-btn.danger { color: #dc2626; border-color: rgba(220,38,38,0.35); }

    .rsl-auth-inline {
      height: 36px; border-radius: 999px; flex-shrink: 0;
      border: 1px solid rgba(255,255,255,0.22);
      background: rgba(255,255,255,0.1); color: inherit;
      display: inline-flex; align-items: center; gap: 7px;
      padding: 0 11px 0 4px; cursor: pointer;
      font-family: inherit; font-size: 0.8rem; font-weight: 600;
      white-space: nowrap; transition: background 0.14s ease, border-color 0.14s ease;
    }
    .rsl-auth-inline:hover { background: rgba(255,255,255,0.18); border-color: rgba(255,255,255,0.42); }
    .rsl-auth-inline.signed-out { padding: 0 12px; gap: 6px; }
    .rsl-auth-inline.on-light {
      border-color: rgba(20,22,25,0.18);
      background: rgba(20,22,25,0.06);
      color: #141619;
    }
    [data-theme="dark"] .rsl-auth-inline.on-light {
      border-color: rgba(255,255,255,0.2);
      background: rgba(255,255,255,0.1);
      color: #f5f7fa;
    }
    .rsl-auth-inline-pic {
      width: 26px; height: 26px; border-radius: 50%;
      object-fit: cover; background: #2d3340; color: #fff;
      display: inline-flex; align-items: center; justify-content: center;
      font-size: 0.78rem; font-weight: 700; position: relative; flex-shrink: 0;
    }
    .rsl-auth-dot {
      width: 8px; height: 8px; border-radius: 50%;
      background: #22c55e; border: 2px solid #12141a;
      position: absolute; bottom: -1px; right: -1px;
    }
    .rsl-acct-head {
      display: flex; align-items: center; gap: 12px; margin-bottom: 14px;
    }
    .rsl-acct-big-pic {
      width: 46px; height: 46px; border-radius: 50%;
      object-fit: cover; background: #1f2937; color: #fff;
      display: inline-flex; align-items: center; justify-content: center;
      font-size: 1.2rem; font-weight: 700; flex-shrink: 0;
    }
    .rsl-acct-switch {
      width: 100%; margin-top: 8px; padding: 9px; border-radius: 11px;
      border: 1px dashed rgba(128,128,128,0.4); background: transparent;
      color: inherit; font-family: inherit; font-size: 0.82rem; font-weight: 600;
      cursor: pointer; opacity: 0.85;
    }
    .rsl-acct-switch:hover { opacity: 1; }
    .rsl-branch-picker { margin: 12px 0 14px; }
    .rsl-branch-label { display: block; font-size: 0.8rem; font-weight: 600; opacity: 0.78; margin-bottom: 6px; }
    .rsl-branch-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .rsl-branch-opt {
      padding: 9px 10px; border-radius: 11px;
      border: 1px solid rgba(128,128,128,0.28);
      background: transparent; color: inherit; font-family: inherit;
      font-size: 0.83rem; font-weight: 600; cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 6px;
      transition: all 0.14s ease;
    }
    .rsl-branch-opt.active {
      border-color: #d97706; background: rgba(217,119,6,0.14); color: #b45309;
    }
    [data-theme="dark"] .rsl-branch-opt.active {
      border-color: #f59e0b; background: rgba(245,158,11,0.18); color: #fcd34d;
    }
    @media (max-width: 640px) {
      .rsl-auth-inline { height: 32px; font-size: 0.74rem; padding: 0 8px 0 3px; }
      .rsl-auth-inline-pic { width: 24px; height: 24px; font-size: 0.72rem; }
      .rsl-auth-inline-label { display: none; }
    }

  `;
  document.head.appendChild(st);
}

let authModalMode = 'login'; // 'login' | 'signup'

function setAuthMsg(text, kind) {
  const el = document.getElementById('rsl-auth-msg');
  if (!el) return;
  if (!text) { el.style.display = 'none'; el.className = 'rsl-auth-msg'; return; }
  el.textContent = text;
  el.className = `rsl-auth-msg ${kind || 'err'}`;
  el.style.display = 'block';
}

function mapAuthError(err) {
  const code = (err && err.code) || '';
  if (code.includes('operation-not-allowed')) {
    return 'خيار الإيميل وكلمة السر محتاج يتفعّل مرة واحدة من Firebase Console ← Authentication ← Sign-in method ← Email/Password ← Enable.';
  }
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
    return 'الإيميل أو كلمة السر غير صحيحة.';
  }
  if (code.includes('email-already-in-use')) {
    return 'الإيميل ده مسجّل قبل كده — اختار «تسجيل دخول».';
  }
  if (code.includes('weak-password')) {
    return 'كلمة السر لازم تكون 6 حروف أو أرقام على الأقل.';
  }
  if (code.includes('invalid-email')) {
    return 'اكتب إيميل صحيح.';
  }
  if (code.includes('popup-closed-by-user')) {
    return 'تم إلغاء نافذة تسجيل الدخول.';
  }
  return (err && err.message) || 'حصل خطأ أثناء تسجيل الدخول، جرب تاني.';
}

function refreshAccountStatusLine() {
  const st = document.getElementById('rsl-acct-sync-status');
  if (st) st.textContent = `آخر مزامنة: ${fmtSyncTime(lastSyncTime)} (فورية بين كل أجهزتك)`;
}


function buildBranchPickerHtml() {
  const b = getStoredBranch();
  return `
    <div class="rsl-branch-picker">
      <span class="rsl-branch-label">شعبتك الدراسية (بتفلتر جدول الفاينل والعداد):</span>
      <div class="rsl-branch-row" style="grid-template-columns:1fr 1fr 1fr;">
        <button type="button" class="rsl-branch-opt ${b === 'electrical' ? 'active' : ''}" data-rsl-branch="electrical">⚡ كهرباء</button>
        <button type="button" class="rsl-branch-opt ${b === 'mechanical' ? 'active' : ''}" data-rsl-branch="mechanical">⚙️ ميكانيكا</button>
        <button type="button" class="rsl-branch-opt ${b === 'all' ? 'active' : ''}" data-rsl-branch="all">الكل</button>
      </div>
    </div>
  `;
}

function buildModalInner() {
  if (currentUser) {
    const disp = currentUser.displayName || (currentUser.email ? currentUser.email.split('@')[0] : 'طالب السكك الحديدية');
    const init = (disp[0] || 'U').toUpperCase();
    const picHtml = currentUser.photoURL
      ? `<img class="rsl-acct-big-pic" src="${currentUser.photoURL}" alt="" />`
      : `<div class="rsl-acct-big-pic">${init}</div>`;
    return `
      <button type="button" class="rsl-auth-close" id="rsl-auth-close" aria-label="إغلاق">×</button>
      <div class="rsl-acct-head">
        ${picHtml}
        <div style="min-width:0;">
          <h3 class="rsl-auth-title" style="margin:0;">${disp}</h3>
          <div style="font-size:0.8rem;opacity:0.74;direction:ltr;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${currentUser.email || '—'}</div>
        </div>
      </div>
      <div class="rsl-acct-box">
        <div>كل تقدمك، علاماتك، ومحادثات المساعد الذكي متزامنة لحظيًا بين الموبايل والكمبيوتر.</div>
        <div id="rsl-acct-sync-status" style="color:#16a34a;font-weight:600;">آخر مزامنة: ${fmtSyncTime(lastSyncTime)} (فورية بين كل أجهزتك)</div>
      </div>
      ${buildBranchPickerHtml()}
      <div class="rsl-acct-actions">
        <button type="button" class="rsl-acct-btn" id="rsl-sync-now-btn">مزامنة الآن ↻</button>
        <button type="button" class="rsl-acct-btn danger" id="rsl-signout-btn">تسجيل خروج</button>
      </div>
      <button type="button" class="rsl-acct-switch" id="rsl-switch-acct-btn">تسجيل خروج والدخول بحساب آخر ⇄</button>
      <div class="rsl-auth-msg" id="rsl-auth-msg"></div>
    `;
  }
  return `
    <button type="button" class="rsl-auth-close" id="rsl-auth-close" aria-label="إغلاق">×</button>
    <h3 class="rsl-auth-title">تسجيل دخول لحفظ تقدمك</h3>
    <p class="rsl-auth-sub">سجّل دخولك عشان تلاقي تقدمك ومحادثات المساعد الذكي شغالة لحظيًا على الموبايل والكمبيوتر زي Gemini بالظبط.</p>
    ${buildBranchPickerHtml()}
    <button type="button" class="rsl-auth-google" id="rsl-google-btn">
      <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.9 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.1-11.3-7.6l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.6l6.2 5.2C37 39.1 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>
      <span>المتابعة بحساب Google</span>
    </button>
    <div class="rsl-auth-divider">أو باستخدام الإيميل</div>
    <div class="rsl-auth-tabs">
      <button type="button" class="rsl-auth-tab ${authModalMode === 'login' ? 'active' : ''}" data-auth-tab="login">تسجيل دخول</button>
      <button type="button" class="rsl-auth-tab ${authModalMode === 'signup' ? 'active' : ''}" data-auth-tab="signup">حساب جديد</button>
    </div>
    <form id="rsl-email-form">
      ${authModalMode === 'signup' ? `<input class="rsl-auth-input" id="rsl-auth-name" type="text" placeholder="الاسم (اختياري)" style="direction:rtl;text-align:right;" />` : ''}
      <input class="rsl-auth-input" id="rsl-auth-email" type="email" placeholder="example@gmail.com" required autocomplete="email" />
      <input class="rsl-auth-input" id="rsl-auth-pass" type="password" placeholder="كلمة السر (6 أحرف على الأقل)" required minlength="6" autocomplete="${authModalMode === 'signup' ? 'new-password' : 'current-password'}" />
      <button type="submit" class="rsl-auth-submit">${authModalMode === 'signup' ? 'إنشاء حساب وحفظ التقدم' : 'دخول'}</button>
    </form>
    ${authModalMode === 'login' ? `<button type="button" class="rsl-auth-link" id="rsl-forgot-btn">نسيت كلمة السر؟</button>` : ''}
    <div class="rsl-auth-msg" id="rsl-auth-msg"></div>
  `;
}

function renderAuthModal() {
  injectAuthStyles();
  let overlay = document.getElementById('rsl-auth-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'rsl-auth-overlay';
    overlay.className = 'rsl-auth-overlay';
    overlay.innerHTML = '<div class="rsl-auth-card" id="rsl-auth-card"></div>';
    document.body.appendChild(overlay);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeAuthModal();
    });
  }
  const card = document.getElementById('rsl-auth-card');
  card.innerHTML = buildModalInner();

  card.querySelector('#rsl-auth-close')?.addEventListener('click', closeAuthModal);
  card.querySelectorAll('[data-rsl-branch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setStoredBranch(btn.dataset.rslBranch);
      card.querySelectorAll('[data-rsl-branch]').forEach((o) => {
        o.classList.toggle('active', o.dataset.rslBranch === btn.dataset.rslBranch);
      });
    });
  });


  if (currentUser) {
    card.querySelector('#rsl-sync-now-btn')?.addEventListener('click', async () => {
      setAuthMsg('جاري المزامنة…', 'ok');
      await pullOnceNow();
      await pushNow(currentUser);
      setAuthMsg('تمت المزامنة بنجاح ✓', 'ok');
    });
    const doSignOutAndOpenLogin = async (reopen) => {
      try {
        if (currentUser) {
          try { await pushNow(currentUser); } catch {}
        }
        if (unsubSnapshot) { unsubSnapshot(); unsubSnapshot = null; }
        await signOut(auth);
        clearLocalSyncBag();
        currentUser = null;
        updateAuthButton(null);
        notifyUiUpdated(USER_DATA_KEYS);
        if (reopen) {
          authModalMode = 'login';
          renderAuthModal();
        } else {
          closeAuthModal();
        }
      } catch (e) { setAuthMsg(mapAuthError(e), 'err'); }
    };
    card.querySelector('#rsl-signout-btn')?.addEventListener('click', () => doSignOutAndOpenLogin(true));
    card.querySelector('#rsl-switch-acct-btn')?.addEventListener('click', () => doSignOutAndOpenLogin(true));
    return;
  }

  card.querySelectorAll('[data-auth-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      authModalMode = b.dataset.authTab;
      renderAuthModal();
    });
  });

  card.querySelector('#rsl-google-btn')?.addEventListener('click', async () => {
    setAuthMsg('', '');
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      closeAuthModal();
    } catch (err) {
      if (err && (err.code === 'auth/popup-blocked' || err.code === 'auth/cancelled-popup-request')) {
        await signInWithRedirect(auth, provider);
      } else {
        setAuthMsg(mapAuthError(err), 'err');
      }
    }
  });

  card.querySelector('#rsl-email-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = (card.querySelector('#rsl-auth-email')?.value || '').trim();
    const pass = card.querySelector('#rsl-auth-pass')?.value || '';
    const name = (card.querySelector('#rsl-auth-name')?.value || '').trim();
    setAuthMsg('', '');
    try {
      if (authModalMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email, pass);
        if (name && cred.user) {
          try { await updateProfile(cred.user, { displayName: name }); } catch {}
        }
      } else {
        await signInWithEmailAndPassword(auth, email, pass);
      }
      closeAuthModal();
    } catch (err) {
      setAuthMsg(mapAuthError(err), 'err');
    }
  });

  card.querySelector('#rsl-forgot-btn')?.addEventListener('click', async () => {
    const email = (card.querySelector('#rsl-auth-email')?.value || '').trim();
    if (!email) { setAuthMsg('اكتب إيميلك الأول وبعدين اضغط «نسيت كلمة السر؟».', 'err'); return; }
    try {
      await sendPasswordResetEmail(auth, email);
      setAuthMsg('بعتنالك لينك إعادة تعيين كلمة السر على إيميلك ✓', 'ok');
    } catch (err) {
      setAuthMsg(mapAuthError(err), 'err');
    }
  });
}

function openAuthModal() {
  renderAuthModal();
  document.getElementById('rsl-auth-overlay')?.classList.add('open');
}
function closeAuthModal() {
  document.getElementById('rsl-auth-overlay')?.classList.remove('open');
}

/* ---------------- Initialize Firebase ---------------- */
function initFirebase() {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (err) {
    console.warn('[RSL Sync] init failed:', err);
    return;
  }

  getRedirectResult(auth).catch(() => {});

  const btn = document.getElementById('rsl-auth-btn');
  if (btn) {
    btn.addEventListener('click', () => openAuthModal());
  }

  onAuthStateChanged(auth, (user) => {
    currentUser = user || null;
    updateAuthButton(currentUser);
    if (currentUser) {
      attachRealtimeListener(currentUser);
    } else if (unsubSnapshot) {
      try { unsubSnapshot(); } catch {}
      unsubSnapshot = null;
    }
  });


  // Keep inline auth chip synced inside dynamically rendered subject pages
  const subjRootObs = document.getElementById('view-subject');
  if (subjRootObs && window.MutationObserver) {
    const obs = new MutationObserver(() => {
      if (!document.getElementById('rsl-auth-chip-subj')) syncInlineAuthChips(currentUser);
    });
    obs.observe(subjRootObs, { childList: true });
  }
  window.addEventListener('hashchange', () => setTimeout(() => syncInlineAuthChips(currentUser), 60));

  window.RSL_SYNC = {
    pushNow: () => pushNow(currentUser),
    pullNow: () => pullOnceNow(),
    openAuthModal,
    getUser: () => currentUser,
    isSignedIn: () => Boolean(currentUser),
    getBranch: getStoredBranch,
    setBranch: setStoredBranch
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initFirebase);
} else {
  initFirebase();
}