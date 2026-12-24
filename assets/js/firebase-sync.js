/* Railway Study Library — Free Google Sign-In & Cloud Sync (Firebase Spark Plan)
 * Zero backend server required. Compatible with GitHub Pages.
 * Each student's data is stored privately under Firestore document: users/{uid}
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
  'rsl_recent_v1'
];

let app, auth, db;
let currentUser = null;
let pushTimer = null;
let isApplyingRemote = false;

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

function hasData(bag) {
  return Object.keys(bag || {}).some((k) => {
    const v = bag[k];
    if (Array.isArray(v)) return v.length > 0;
    if (v && typeof v === 'object') return Object.keys(v).length > 0;
    return Boolean(v);
  });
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
    btn.textContent = `☁️ ${shortName} (خروج)`;
    btn.title = `متزامن بحساب: ${user.email || ''} — اضغط لتسجيل الخروج`;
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

    if (snap.exists()) {
      const remote = snap.data() || {};
      const remoteBag = remote.data || {};
      const remoteTs = remote.updatedAt || 0;

      if (hasData(remoteBag) && (remoteTs >= localTs || !hasData(localBag))) {
        writeLocalBag(remoteBag);
        if (window.RSL_FEATURES && typeof window.RSL_FEATURES.renderDashboard === 'function') {
          window.RSL_FEATURES.renderDashboard();
        }
        return;
      }
    }
    // Otherwise push local progress up to the cloud
    await pushNow(user, localBag);
  } catch (err) {
    console.warn('[RSL Sync] pull error:', err && err.message ? err.message : err);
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
    try { localStorage.setItem('rsl_last_local_change', String(ts)); } catch {}
  } catch (err) {
    console.warn('[RSL Sync] push error:', err && err.message ? err.message : err);
  }
}

function schedulePush() {
  if (!currentUser || isApplyingRemote) return;
  try { localStorage.setItem('rsl_last_local_change', String(Date.now())); } catch {}
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    if (currentUser) pushNow(currentUser);
  }, 2500);
}

// Intercept localStorage.setItem so ANY change in app.js or features.js auto-syncs
const origSetItem = Storage.prototype.setItem;
Storage.prototype.setItem = function (key, value) {
  origSetItem.apply(this, arguments);
  if (this === window.localStorage && SYNC_KEYS.includes(key) && !isApplyingRemote) {
    schedulePush();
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
      // Fallback to redirect for mobile browsers that block popups
      if (err && (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment')) {
        await signInWithRedirect(auth, provider);
      } else {
        updateAuthButton(null);
        alert('تعذّر تسجيل الدخول بـ Google: ' + (err && err.message ? err.message : err) + '\nتأكد إن Google مفعّل في Firebase وإن الدومين youssefelsaman2006-ux.github.io متضاف في Authorized domains.');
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
  if (currentUser) pushNow(currentUser);
});
