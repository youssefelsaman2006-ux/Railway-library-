/* Railway Study Library — Free Google Sign-In & Smart Cloud Sync (Firebase Spark Plan)
 * Zero backend server required. Compatible with GitHub Pages.
 * Each student's data is stored privately under Firestore document: users/{uid}
 * Smart per-key merge ensures a new phone (with only theme/recent data) NEVER overwrites
 * exam progress from your computer.
 */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc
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
  'rsl_exam_scores_v1',
  'rsl_quiz_scores_v1',
  'rsl_exam_history_v1',
  'rsl_bookmarks_v1',
  'rsl_notes_v1',
  'rsl_positions_v1',
  'rsl_flashcards_v1',
  'rsl_recent_v1',
  'rsl_academy_v1'
];

const URGENT_KEYS = new Set([
  'rsl_exam_scores_v1',
  'rsl_quiz_scores_v1',
  'rsl_exam_history_v1'
]);

let app, auth, db;
let currentUser = null;
let pushTimer = null;
let isApplyingRemote = false;
let lastSyncError = '';

function readLocalBag() {
  const bag = {};
  for (const k of SYNC_KEYS) {
    try {
      const raw = localStorage.getItem(k);
      if (raw !== null) {
        try { bag[k] = JSON.parse(raw); } catch { bag[k] = raw; }
      }
    } catch {}
  }
  return bag;
}

function writeLocalBag(bag) {
  if (!bag || typeof bag !== 'object') return;
  isApplyingRemote = true;
  try {
    for (const k of SYNC_KEYS) {
      if (bag[k] !== undefined && bag[k] !== null) {
        const val = typeof bag[k] === 'string' ? bag[k] : JSON.stringify(bag[k]);
        localStorage.setItem(k, val);
      }
    }
    if (bag.rsl_theme_v1 === 'dark' || bag.rsl_theme_v1 === 'light') {
      document.documentElement.setAttribute('data-theme', bag.rsl_theme_v1);
    }
  } catch {}
  finally {
    isApplyingRemote = false;
  }
}

function isPlainObj(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

// Merge remote and local bags per key so NO exam progress is ever wiped out
function mergeBags(localBag, remoteBag, localTs, remoteTs) {
  const out = {};

  // Theme: prefer newer timestamp
  if (localBag.rsl_theme_v1 || remoteBag.rsl_theme_v1) {
    out.rsl_theme_v1 = (remoteTs >= localTs ? (remoteBag.rsl_theme_v1 || localBag.rsl_theme_v1) : (localBag.rsl_theme_v1 || remoteBag.rsl_theme_v1));
  }

  // Exam scores: keep higher bestPct & attempts per subject
  if (isPlainObj(localBag.rsl_exam_scores_v1) || isPlainObj(remoteBag.rsl_exam_scores_v1)) {
    const l = isPlainObj(localBag.rsl_exam_scores_v1) ? localBag.rsl_exam_scores_v1 : {};
    const r = isPlainObj(remoteBag.rsl_exam_scores_v1) ? remoteBag.rsl_exam_scores_v1 : {};
    const m = {};
    for (const sid of new Set([...Object.keys(l), ...Object.keys(r)])) {
      const a = l[sid];
      const b = r[sid];
      if (!a) { m[sid] = b; continue; }
      if (!b) { m[sid] = a; continue; }
      const aTime = Date.parse(a.updatedAt || '') || 0;
      const bTime = Date.parse(b.updatedAt || '') || 0;
      const newer = bTime >= aTime ? b : a;
      m[sid] = {
        ...newer,
        bestPct: Math.max(a.bestPct || 0, b.bestPct || 0),
        attempts: Math.max(a.attempts || 0, b.attempts || 0)
      };
    }
    out.rsl_exam_scores_v1 = m;
  }

  // Quiz scores: keep higher best & attempts per quiz key
  if (isPlainObj(localBag.rsl_quiz_scores_v1) || isPlainObj(remoteBag.rsl_quiz_scores_v1)) {
    const l = isPlainObj(localBag.rsl_quiz_scores_v1) ? localBag.rsl_quiz_scores_v1 : {};
    const r = isPlainObj(remoteBag.rsl_quiz_scores_v1) ? remoteBag.rsl_quiz_scores_v1 : {};
    const m = {};
    for (const qk of new Set([...Object.keys(l), ...Object.keys(r)])) {
      const a = l[qk];
      const b = r[qk];
      if (!a) { m[qk] = b; continue; }
      if (!b) { m[qk] = a; continue; }
      const newer = (b.ts || 0) >= (a.ts || 0) ? b : a;
      m[qk] = {
        ...newer,
        best: Math.max(a.best || 0, b.best || 0),
        attempts: Math.max(a.attempts || 0, b.attempts || 0)
      };
    }
    out.rsl_quiz_scores_v1 = m;
  }

  // Exam history: union & deduplicate, newest first
  if (Array.isArray(localBag.rsl_exam_history_v1) || Array.isArray(remoteBag.rsl_exam_history_v1)) {
    const l = Array.isArray(localBag.rsl_exam_history_v1) ? localBag.rsl_exam_history_v1 : [];
    const r = Array.isArray(remoteBag.rsl_exam_history_v1) ? remoteBag.rsl_exam_history_v1 : [];
    const seen = new Set();
    const combined = [];
    for (const item of [...r, ...l]) {
      if (!item) continue;
      const key = `${item.ts || item.date || ''}|${item.subjectId || ''}|${item.correct || 0}|${item.total || 0}`;
      if (seen.has(key)) continue;
      seen.add(key);
      combined.push(item);
    }
    combined.sort((a, b) => (Date.parse(b.date || b.ts || '') || Number(b.ts || 0) || 0) - (Date.parse(a.date || a.ts || '') || Number(a.ts || 0) || 0));
    out.rsl_exam_history_v1 = combined.slice(0, 60);
  }

  // Object-based keys: shallow merge favoring newer bag
  for (const k of ['rsl_progress_v1', 'rsl_notes_v1', 'rsl_positions_v1', 'rsl_flashcards_v1']) {
    if (isPlainObj(localBag[k]) || isPlainObj(remoteBag[k])) {
      const l = isPlainObj(localBag[k]) ? localBag[k] : {};
      const r = isPlainObj(remoteBag[k]) ? remoteBag[k] : {};
      out[k] = remoteTs >= localTs ? { ...l, ...r } : { ...r, ...l };
    } else if (localBag[k] !== undefined || remoteBag[k] !== undefined) {
      out[k] = remoteTs >= localTs ? (remoteBag[k] ?? localBag[k]) : (localBag[k] ?? remoteBag[k]);
    }
  }

  // Bookmarks: union
  if (Array.isArray(localBag.rsl_bookmarks_v1) || Array.isArray(remoteBag.rsl_bookmarks_v1)) {
    const l = Array.isArray(localBag.rsl_bookmarks_v1) ? localBag.rsl_bookmarks_v1 : [];
    const r = Array.isArray(remoteBag.rsl_bookmarks_v1) ? remoteBag.rsl_bookmarks_v1 : [];
    const seen = new Set();
    const res = [];
    for (const b of [...r, ...l]) {
      const key = typeof b === 'string' ? b : (b && (b.pdfUrl || b.url || b.title)) || JSON.stringify(b);
      if (seen.has(key)) continue;
      seen.add(key);
      res.push(b);
    }
    out.rsl_bookmarks_v1 = res;
  }

  // Recent files: union, max 12
  if (Array.isArray(localBag.rsl_recent_v1) || Array.isArray(remoteBag.rsl_recent_v1)) {
    const l = Array.isArray(localBag.rsl_recent_v1) ? localBag.rsl_recent_v1 : [];
    const r = Array.isArray(remoteBag.rsl_recent_v1) ? remoteBag.rsl_recent_v1 : [];
    const seen = new Set();
    const res = [];
    for (const it of (remoteTs >= localTs ? [...r, ...l] : [...l, ...r])) {
      const key = typeof it === 'string' ? it : (it && (it.pdfUrl || it.url || it.title)) || JSON.stringify(it);
      if (seen.has(key)) continue;
      seen.add(key);
      res.push(it);
    }
    out.rsl_recent_v1 = res.slice(0, 12);
  }

  return out;
}

function refreshAllUI() {
  try {
    if (typeof window.RSL_RENDER_EVAL === 'function') window.RSL_RENDER_EVAL();
    if (window.RSL_FEATURES && typeof window.RSL_FEATURES.renderDashboard === 'function') {
      window.RSL_FEATURES.renderDashboard();
    }
  } catch {}
}

function updateAuthButton(user, statusText) {
  const btn = document.getElementById('rsl-auth-btn');
  if (!btn) return;
  if (statusText) {
    btn.textContent = statusText;
    btn.disabled = true;
    return;
  }
  btn.disabled = false;
  if (user) {
    const shortName = (user.displayName || user.email || 'حسابي').split(' ')[0];
    if (lastSyncError) {
      btn.textContent = `⚠️ ${shortName} (مشكلة مزامنة)`;
      btn.title = `المزامنة فشلت: ${lastSyncError}`;
    } else {
      btn.innerHTML = `<svg class="tb-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg><span>${shortName} (خروج)</span>`;
      btn.title = `متزامن بحساب: ${user.email || ''} — اضغط لتسجيل الخروج`;
    }
  } else {
    btn.textContent = '🔐 دخول بـ Google';
    btn.title = 'تسجيل الدخول بحساب جوجل لمزامنة تقدمك بين كل أجهزتك';
  }
}

async function pullAndMerge(user) {
  if (!db || !user) return;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const localBag = readLocalBag();
    const localTs = parseInt(localStorage.getItem('rsl_last_local_change') || '0', 10) || 0;

    let merged = localBag;
    if (snap.exists()) {
      const remote = snap.data() || {};
      const remoteBag = remote.data || {};
      const remoteTs = remote.updatedAt || 0;
      merged = mergeBags(localBag, remoteBag, localTs, remoteTs);
      writeLocalBag(merged);
      refreshAllUI();
    }
    lastSyncError = '';
    // Push merged result back up so both devices and Firestore match
    await pushNow(user, merged);
  } catch (err) {
    lastSyncError = (err && (err.code || err.message)) || String(err);
    console.warn('[RSL Sync] pull error:', lastSyncError);
    updateAuthButton(currentUser);
  }
}

async function pushNow(user, bagOverride) {
  if (!db || !user) return;
  try {
    const ref = doc(db, 'users', user.uid);
    const bag = bagOverride || readLocalBag();
    const ts = Date.now();
    await setDoc(ref, {
      email: user.email || '',
      displayName: user.displayName || '',
      updatedAt: ts,
      data: bag
    }, { merge: true });
    lastSyncError = '';
    try { localStorage.setItem('rsl_last_local_change', String(ts)); } catch {}
    updateAuthButton(currentUser);
  } catch (err) {
    lastSyncError = (err && (err.code || err.message)) || String(err);
    console.warn('[RSL Sync] push error:', lastSyncError);
    updateAuthButton(currentUser);
  }
}

function schedulePush(delayMs) {
  if (!currentUser || isApplyingRemote) return;
  try { localStorage.setItem('rsl_last_local_change', String(Date.now())); } catch {}
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    if (currentUser) pushNow(currentUser);
  }, typeof delayMs === 'number' ? delayMs : 2000);
}

// Intercept localStorage.setItem so ANY change in app.js or features.js auto-syncs
const origSetItem = Storage.prototype.setItem;
Storage.prototype.setItem = function (key, value) {
  origSetItem.apply(this, arguments);
  if (this === window.localStorage && SYNC_KEYS.includes(key) && !isApplyingRemote) {
    schedulePush(URGENT_KEYS.has(key) ? 250 : 2000);
  }
};

function ensureAuthButton() {
  if (document.getElementById('rsl-auth-btn')) return;
  const bar = document.querySelector('.topbar-actions');
  if (!bar) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'rsl-auth-btn';
  btn.className = 'tool-pill';
  btn.textContent = '🔐 دخول بـ Google';
  bar.insertBefore(btn, bar.firstChild);

  btn.addEventListener('click', async () => {
    if (!auth) return;
    if (currentUser) {
      if (lastSyncError) {
        alert('حصلت مشكلة في المزامنة مع Firebase:\n' + lastSyncError + '\n\nتأكد إن Rules في Cloud Firestore منشورة (Publish) بالشكل الصحيح.');
        await pullAndMerge(currentUser);
        return;
      }
      if (confirm('تعمل تسجيل خروج؟ (بياناتك محفوظة على حسابك في جوجل وموجودة محلياً هنا)')) {
        await signOut(auth);
      }
      return;
    }
    const provider = new GoogleAuthProvider();
    updateAuthButton(null, 'جارٍ الدخول...');
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      if (err && (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment')) {
        await signInWithRedirect(auth, provider);
      } else {
        updateAuthButton(null);
        alert('تعذّر تسجيل الدخول بـ Google: ' + (err && err.message ? err.message : err));
      }
    }
  });
}

function init() {
  ensureAuthButton();
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    getRedirectResult(auth).catch(() => {});

    onAuthStateChanged(auth, async (user) => {
      currentUser = user || null;
      updateAuthButton(currentUser);
      if (currentUser) {
        await pullAndMerge(currentUser);
        updateAuthButton(currentUser);
      }
    });
  } catch (err) {
    console.warn('[RSL Sync] init error:', err && err.message ? err.message : err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

window.addEventListener('online', () => {
  if (currentUser) pullAndMerge(currentUser);
});
window.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && currentUser && pushTimer) {
    clearTimeout(pushTimer);
    pushTimer = null;
    pushNow(currentUser);
  }
});
