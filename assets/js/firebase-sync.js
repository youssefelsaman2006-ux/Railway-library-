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
  'rsl_branch_v1',
  'railway_lib_progress_v1',
  'rsl_progress_v1',
  'rsl_exam_scores_v1',
  'rsl_quiz_scores_v1',
  'rsl_exam_history_v1',
  'rsl_wrong_qs_v1',
  'rsl_bookmarks_v1',
  'rsl_notes_v1',
  'rsl_positions_v1',
  'rsl_flashcards_v1',
  'rsl_fc_state_v1',
  'rsl_recent_v1',
  'rsl_academy_v1'
];

const URGENT_KEYS = new Set([
  'railway_lib_progress_v1',
  'rsl_exam_scores_v1',
  'rsl_quiz_scores_v1',
  'rsl_exam_history_v1',
  'rsl_wrong_qs_v1',
  'rsl_fc_state_v1',
  'rsl_academy_v1'
]);

let app, auth, db;
let currentUser = null;
let pushTimer = null;
let hasPendingLocalPush = false;
let isApplyingRemote = false;
let isPulling = false;
let lastSyncError = '';
let lastPullAt = 0;
let lastPushedTs = 0;
let lastAppliedRemoteTs = 0;
let lastAcademySnapshot = '';
let unsubSnapshot = null;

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
    if (bag.rsl_academy_v1 && typeof bag.rsl_academy_v1 === 'object') {
      lastAcademySnapshot = stripStudySeconds(bag.rsl_academy_v1);
    }
    if (bag.rsl_theme_v1 === 'dark' || bag.rsl_theme_v1 === 'light') {
      document.documentElement.setAttribute('data-theme', bag.rsl_theme_v1);
      const tbtn = document.getElementById('rsl-theme-btn');
      if (tbtn) tbtn.textContent = bag.rsl_theme_v1 === 'dark' ? '☀️ فاتح' : '🌙 داكن';
    }
  } catch {}
  finally {
    isApplyingRemote = false;
  }
}

function isPlainObj(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function stripStudySeconds(obj) {
  if (!isPlainObj(obj)) return '';
  try {
    const copy = { ...obj };
    delete copy.studySeconds;
    return JSON.stringify(copy);
  } catch {
    return '';
  }
}

function isStudySecondsOnlyTick(rawVal) {
  try {
    const parsed = typeof rawVal === 'string' ? JSON.parse(rawVal) : rawVal;
    if (!isPlainObj(parsed)) return false;
    const next = stripStudySeconds(parsed);
    const same = Boolean(lastAcademySnapshot) && next === lastAcademySnapshot;
    lastAcademySnapshot = next;
    return same;
  } catch {
    return false;
  }
}

function mergeNestedProgress(localMap, remoteMap, remoteWins) {
  const l = isPlainObj(localMap) ? localMap : {};
  const r = isPlainObj(remoteMap) ? remoteMap : {};
  const out = {};
  for (const sid of new Set([...Object.keys(l), ...Object.keys(r)])) {
    const a = l[sid];
    const b = r[sid];
    if (isPlainObj(a) || isPlainObj(b)) {
      const ma = isPlainObj(a) ? a : {};
      const mb = isPlainObj(b) ? b : {};
      const items = {};
      for (const iid of new Set([...Object.keys(ma), ...Object.keys(mb)])) {
        const av = ma[iid];
        const bv = mb[iid];
        if (av === undefined) items[iid] = bv;
        else if (bv === undefined) items[iid] = av;
        else items[iid] = remoteWins ? bv : av;
      }
      out[sid] = items;
    } else {
      out[sid] = remoteWins ? (b !== undefined ? b : a) : (a !== undefined ? a : b);
    }
  }
  return out;
}

function mergeTimedMap(localMap, remoteMap) {
  const l = isPlainObj(localMap) ? localMap : {};
  const r = isPlainObj(remoteMap) ? remoteMap : {};
  const out = {};
  for (const id of new Set([...Object.keys(l), ...Object.keys(r)])) {
    const a = l[id];
    const b = r[id];
    if (!a) { out[id] = b; continue; }
    if (!b) { out[id] = a; continue; }
    const aTime = Number(a.at || a.ts || 0);
    const bTime = Number(b.at || b.ts || 0);
    if (bTime > aTime) out[id] = b;
    else if (aTime > bTime) out[id] = a;
    else out[id] = (b.ok && !a.ok) ? b : a;
  }
  return out;
}

function mergeAcademy(localA, remoteA, localTs, remoteTs, trustRemoteDeletes) {
  const l = isPlainObj(localA) ? localA : null;
  const r = isPlainObj(remoteA) ? remoteA : null;
  if (!l && !r) return null;
  const lSafe = l || {};
  const rSafe = r || {};
  const remoteWins = !l || (Boolean(r) && remoteTs >= localTs);
  const out = {
    v: 1,
    examAttempts: [],
    weakStats: {},
    faultsDone: {},
    seqDone: {},
    formulasDone: {},
    occStats: {},
    vocabStatus: {},
    planner: [],
    recent: [],
    activityDays: [],
    studySeconds: 0,
    dailyDoneDate: ''
  };

  // examAttempts: union & deduplicate, sorted chronologically, keep latest 40
  {
    const la = Array.isArray(lSafe.examAttempts) ? lSafe.examAttempts : [];
    const ra = Array.isArray(rSafe.examAttempts) ? rSafe.examAttempts : [];
    const seen = new Set();
    const combined = [];
    for (const item of [...ra, ...la]) {
      if (!item || typeof item !== 'object') continue;
      const key = `${item.ts || 0}|${item.subj || ''}|${item.total || 0}|${item.score || 0}`;
      if (seen.has(key)) continue;
      seen.add(key);
      combined.push(item);
    }
    combined.sort((a, b) => (Number(a.ts) || 0) - (Number(b.ts) || 0));
    out.examAttempts = combined.slice(-40);
  }

  // weakStats: keep max seen/wrong per topic (idempotent)
  {
    const lw = isPlainObj(lSafe.weakStats) ? lSafe.weakStats : {};
    const rw = isPlainObj(rSafe.weakStats) ? rSafe.weakStats : {};
    for (const k of new Set([...Object.keys(lw), ...Object.keys(rw)])) {
      const a = isPlainObj(lw[k]) ? lw[k] : {};
      const b = isPlainObj(rw[k]) ? rw[k] : {};
      const wrong = Math.max(Number(a.wrong) || 0, Number(b.wrong) || 0);
      const seen = Math.max(Number(a.seen) || 0, Number(b.seen) || 0, wrong);
      out.weakStats[k] = { wrong, seen };
    }
  }

  // faultsDone, seqDone, formulasDone (also fold legacy formulaDone typo)
  out.faultsDone = mergeTimedMap(lSafe.faultsDone, rSafe.faultsDone);
  out.seqDone = mergeTimedMap(lSafe.seqDone, rSafe.seqDone);
  const localFm = { ...(isPlainObj(lSafe.formulaDone) ? lSafe.formulaDone : {}), ...(isPlainObj(lSafe.formulasDone) ? lSafe.formulasDone : {}) };
  const remoteFm = { ...(isPlainObj(rSafe.formulaDone) ? rSafe.formulaDone : {}), ...(isPlainObj(rSafe.formulasDone) ? rSafe.formulasDone : {}) };
  out.formulasDone = mergeTimedMap(localFm, remoteFm);

  // occStats: max ok/bad/ts per deck
  {
    const lo = isPlainObj(lSafe.occStats) ? lSafe.occStats : {};
    const ro = isPlainObj(rSafe.occStats) ? rSafe.occStats : {};
    for (const k of new Set([...Object.keys(lo), ...Object.keys(ro)])) {
      const a = isPlainObj(lo[k]) ? lo[k] : {};
      const b = isPlainObj(ro[k]) ? ro[k] : {};
      out.occStats[k] = {
        ok: Math.max(Number(a.ok) || 0, Number(b.ok) || 0),
        bad: Math.max(Number(a.bad) || 0, Number(b.bad) || 0),
        ts: Math.max(Number(a.ts) || 0, Number(b.ts) || 0)
      };
    }
  }

  // vocabStatus: merge per term; newer bag wins if both differ
  {
    const lv = isPlainObj(lSafe.vocabStatus) ? lSafe.vocabStatus : {};
    const rv = isPlainObj(rSafe.vocabStatus) ? rSafe.vocabStatus : {};
    for (const term of new Set([...Object.keys(lv), ...Object.keys(rv)])) {
      const a = lv[term];
      const b = rv[term];
      if (!a) out.vocabStatus[term] = b;
      else if (!b) out.vocabStatus[term] = a;
      else if (a === b) out.vocabStatus[term] = a;
      else out.vocabStatus[term] = remoteWins ? b : a;
    }
  }

  // planner: trust remote deletes on live snapshot with no pending local edits; else union by id
  {
    const lp = Array.isArray(lSafe.planner) ? lSafe.planner : [];
    const rp = Array.isArray(rSafe.planner) ? rSafe.planner : [];
    if (trustRemoteDeletes && remoteTs > localTs) {
      out.planner = rp.filter(Boolean);
    } else {
      const map = new Map();
      const first = remoteWins ? lp : rp;
      const second = remoteWins ? rp : lp;
      for (const item of first) {
        if (!item || typeof item !== 'object') continue;
        const key = item.id || `${item.subject || ''}|${item.topic || ''}`;
        map.set(key, item);
      }
      for (const item of second) {
        if (!item || typeof item !== 'object') continue;
        const key = item.id || `${item.subject || ''}|${item.topic || ''}`;
        map.set(key, { ...(map.get(key) || {}), ...item });
      }
      out.planner = Array.from(map.values());
    }
  }

  // recent: union & deduplicate, newest first, max 12
  {
    const lr = Array.isArray(lSafe.recent) ? lSafe.recent : [];
    const rr = Array.isArray(rSafe.recent) ? rSafe.recent : [];
    const seen = new Set();
    const combined = [];
    for (const it of [...rr, ...lr]) {
      if (!it || typeof it !== 'object') continue;
      const key = `${it.ts || 0}|${it.tool || ''}|${it.label || ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      combined.push(it);
    }
    combined.sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0));
    out.recent = combined.slice(0, 12);
  }

  // activityDays: union, sorted ascending, keep last 180
  {
    const ld = Array.isArray(lSafe.activityDays) ? lSafe.activityDays : [];
    const rd = Array.isArray(rSafe.activityDays) ? rSafe.activityDays : [];
    out.activityDays = Array.from(new Set([...ld, ...rd].filter((x) => typeof x === 'string' && x))).sort().slice(-180);
  }

  // studySeconds & dailyDoneDate
  out.studySeconds = Math.max(Number(lSafe.studySeconds) || 0, Number(rSafe.studySeconds) || 0);
  const ldDate = typeof lSafe.dailyDoneDate === 'string' ? lSafe.dailyDoneDate : '';
  const rdDate = typeof rSafe.dailyDoneDate === 'string' ? rSafe.dailyDoneDate : '';
  out.dailyDoneDate = rdDate > ldDate ? rdDate : ldDate;

  return out;
}

// Merge remote and local bags per key so NO progress is ever wiped out
function mergeBags(localBag, remoteBag, localTs, remoteTs, options) {
  const opts = options || {};
  const trustRemoteDeletes = Boolean(opts.trustRemoteDeletes);
  const remoteWins = remoteTs >= localTs;
  const out = {};

  // Theme & branch: prefer newer timestamp
  for (const k of ['rsl_theme_v1', 'rsl_branch_v1']) {
    if (localBag[k] || remoteBag[k]) {
      out[k] = remoteWins ? (remoteBag[k] || localBag[k]) : (localBag[k] || remoteBag[k]);
    }
  }

  // Subject file completion progress (deep per-subject & per-item merge)
  if (isPlainObj(localBag.railway_lib_progress_v1) || isPlainObj(remoteBag.railway_lib_progress_v1)) {
    out.railway_lib_progress_v1 = mergeNestedProgress(localBag.railway_lib_progress_v1, remoteBag.railway_lib_progress_v1, remoteWins);
  }
  if (isPlainObj(localBag.rsl_progress_v1) || isPlainObj(remoteBag.rsl_progress_v1)) {
    out.rsl_progress_v1 = mergeNestedProgress(localBag.rsl_progress_v1, remoteBag.rsl_progress_v1, remoteWins);
  }
  // One-time migration if only legacy rsl_progress_v1 has data
  if (!isPlainObj(out.railway_lib_progress_v1) || !Object.keys(out.railway_lib_progress_v1).length) {
    if (isPlainObj(out.rsl_progress_v1) && Object.keys(out.rsl_progress_v1).length) {
      out.railway_lib_progress_v1 = mergeNestedProgress({}, out.rsl_progress_v1, true);
    }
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

  // Saved wrong questions per subject
  if (isPlainObj(localBag.rsl_wrong_qs_v1) || isPlainObj(remoteBag.rsl_wrong_qs_v1)) {
    const l = isPlainObj(localBag.rsl_wrong_qs_v1) ? localBag.rsl_wrong_qs_v1 : {};
    const r = isPlainObj(remoteBag.rsl_wrong_qs_v1) ? remoteBag.rsl_wrong_qs_v1 : {};
    const m = {};
    for (const sid of new Set([...Object.keys(l), ...Object.keys(r)])) {
      const a = Array.isArray(l[sid]) ? l[sid] : [];
      const b = Array.isArray(r[sid]) ? r[sid] : [];
      if (trustRemoteDeletes && remoteTs > localTs && Array.isArray(r[sid])) {
        m[sid] = Array.from(new Set(b));
      } else {
        m[sid] = Array.from(new Set([...b, ...a]));
      }
    }
    out.rsl_wrong_qs_v1 = m;
  }

  // Notes (string): never let an empty string on a new phone wipe real notes
  if (localBag.rsl_notes_v1 !== undefined || remoteBag.rsl_notes_v1 !== undefined) {
    const ln = typeof localBag.rsl_notes_v1 === 'string' ? localBag.rsl_notes_v1 : '';
    const rn = typeof remoteBag.rsl_notes_v1 === 'string' ? remoteBag.rsl_notes_v1 : '';
    if (trustRemoteDeletes && remoteTs > localTs && remoteBag.rsl_notes_v1 !== undefined) {
      out.rsl_notes_v1 = rn;
    } else if (ln.trim() && !rn.trim()) {
      out.rsl_notes_v1 = ln;
    } else if (rn.trim() && !ln.trim()) {
      out.rsl_notes_v1 = rn;
    } else {
      out.rsl_notes_v1 = remoteWins ? rn : ln;
    }
  }

  // Reading positions: shallow merge per URL favoring newer bag
  if (isPlainObj(localBag.rsl_positions_v1) || isPlainObj(remoteBag.rsl_positions_v1)) {
    const l = isPlainObj(localBag.rsl_positions_v1) ? localBag.rsl_positions_v1 : {};
    const r = isPlainObj(remoteBag.rsl_positions_v1) ? remoteBag.rsl_positions_v1 : {};
    out.rsl_positions_v1 = remoteWins ? { ...l, ...r } : { ...r, ...l };
  }

  // Custom flashcards (ARRAY, not object!)
  if (Array.isArray(localBag.rsl_flashcards_v1) || Array.isArray(remoteBag.rsl_flashcards_v1)) {
    const l = Array.isArray(localBag.rsl_flashcards_v1) ? localBag.rsl_flashcards_v1 : [];
    const r = Array.isArray(remoteBag.rsl_flashcards_v1) ? remoteBag.rsl_flashcards_v1 : [];
    if (trustRemoteDeletes && remoteTs > localTs) {
      out.rsl_flashcards_v1 = r;
    } else {
      const map = new Map();
      for (const c of [...r, ...l]) {
        if (!c || typeof c !== 'object') continue;
        const key = c.id || `${c.front || ''}|${c.back || ''}`;
        const prev = map.get(key);
        if (!prev) map.set(key, c);
        else map.set(key, (Number(c.due) || 0) >= (Number(prev.due) || 0) ? c : prev);
      }
      out.rsl_flashcards_v1 = Array.from(map.values());
    }
  }

  // Built-in flashcard spaced-review state
  if (isPlainObj(localBag.rsl_fc_state_v1) || isPlainObj(remoteBag.rsl_fc_state_v1)) {
    const l = isPlainObj(localBag.rsl_fc_state_v1) ? localBag.rsl_fc_state_v1 : {};
    const r = isPlainObj(remoteBag.rsl_fc_state_v1) ? remoteBag.rsl_fc_state_v1 : {};
    if (trustRemoteDeletes && remoteTs > localTs) {
      out.rsl_fc_state_v1 = r;
    } else {
      const m = {};
      for (const cid of new Set([...Object.keys(l), ...Object.keys(r)])) {
        m[cid] = Math.max(Number(l[cid]) || 0, Number(r[cid]) || 0);
      }
      out.rsl_fc_state_v1 = m;
    }
  }

  // Bookmarks: union (trust remote deletes on live snapshot)
  if (Array.isArray(localBag.rsl_bookmarks_v1) || Array.isArray(remoteBag.rsl_bookmarks_v1)) {
    const l = Array.isArray(localBag.rsl_bookmarks_v1) ? localBag.rsl_bookmarks_v1 : [];
    const r = Array.isArray(remoteBag.rsl_bookmarks_v1) ? remoteBag.rsl_bookmarks_v1 : [];
    if (trustRemoteDeletes && remoteTs > localTs) {
      out.rsl_bookmarks_v1 = r;
    } else {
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
  }

  // Recent files: union, newest ts first, max 12
  if (Array.isArray(localBag.rsl_recent_v1) || Array.isArray(remoteBag.rsl_recent_v1)) {
    const l = Array.isArray(localBag.rsl_recent_v1) ? localBag.rsl_recent_v1 : [];
    const r = Array.isArray(remoteBag.rsl_recent_v1) ? remoteBag.rsl_recent_v1 : [];
    const map = new Map();
    for (const it of (remoteWins ? [...l, ...r] : [...r, ...l])) {
      if (!it) continue;
      const key = typeof it === 'string' ? it : (it.pdfUrl || it.url || it.title || JSON.stringify(it));
      const prev = map.get(key);
      if (!prev || (Number(it.ts) || 0) >= (Number(prev.ts) || 0)) {
        map.set(key, it);
      }
    }
    const res = Array.from(map.values()).sort((a, b) => (Number(b && b.ts) || 0) - (Number(a && a.ts) || 0));
    out.rsl_recent_v1 = res.slice(0, 12);
  }

  // Railway Academy progress (full deep smart merge!)
  const mergedAcademy = mergeAcademy(localBag.rsl_academy_v1, remoteBag.rsl_academy_v1, localTs, remoteTs, trustRemoteDeletes);
  if (mergedAcademy) {
    out.rsl_academy_v1 = mergedAcademy;
  }

  return out;
}

function refreshAllUI() {
  try {
    if (typeof window.RSL_REFRESH_PROGRESS === 'function') window.RSL_REFRESH_PROGRESS();
    else if (typeof window.RSL_RENDER_EVAL === 'function') window.RSL_RENDER_EVAL();
    if (window.RSL_FEATURES && typeof window.RSL_FEATURES.renderDashboard === 'function') {
      window.RSL_FEATURES.renderDashboard();
    }
    if (window.RSL_ACADEMY && typeof window.RSL_ACADEMY.refresh === 'function') {
      window.RSL_ACADEMY.refresh();
    }
    window.dispatchEvent(new CustomEvent('rsl:remote-sync'));
  } catch {}
}

function describeSyncError(errCode) {
  const s = String(errCode || '');
  if (s.includes('permission-denied')) {
    return 'صلاحيات Firestore مانعة الحفظ/القراءة (permission-denied). راجع Rules في Cloud Firestore.';
  }
  if (s.includes('unavailable') || s.includes('offline')) {
    return 'مفيش اتصال بـ Firebase حالياً — البيانات محفوظة محلياً وهتتزامن أول ما النت يرجع.';
  }
  if (s.includes('unauthenticated')) {
    return 'جلسة الدخول انتهت — سجّل خروج وادخل بحساب Google تاني.';
  }
  return s;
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
      btn.title = `المزامنة فشلت: ${describeSyncError(lastSyncError)}`;
    } else {
      btn.innerHTML = `<svg class="tb-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg><span>${shortName} (خروج)</span>`;
      btn.title = `متزامن بحساب: ${user.email || ''} — اضغط لتسجيل الخروج`;
    }
  } else {
    btn.textContent = '🔐 دخول بـ Google';
    btn.title = 'تسجيل الدخول بحساب جوجل لمزامنة تقدمك بين كل أجهزتك';
  }
}

function bagsEqual(a, b) {
  try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; }
}

function applyRemoteDoc(remote, options) {
  const remoteBag = (remote && isPlainObj(remote.data)) ? remote.data : {};
  const remoteTs = Number(remote && remote.updatedAt) || 0;
  const localBag = readLocalBag();
  const localTs = parseInt(localStorage.getItem('rsl_last_local_change') || '0', 10) || 0;
  const merged = mergeBags(localBag, remoteBag, localTs, remoteTs, options);
  const changedLocal = !bagsEqual(localBag, merged);
  const changedRemote = !bagsEqual(remoteBag, merged);
  if (changedLocal) {
    writeLocalBag(merged);
    refreshAllUI();
  }
  if (remoteTs > lastAppliedRemoteTs) lastAppliedRemoteTs = remoteTs;
  return { merged, changedLocal, changedRemote };
}

async function pullAndMerge(user, force) {
  if (!db || !user || isPulling) return;
  const now = Date.now();
  if (!force && now - lastPullAt < 2500) return;
  isPulling = true;
  lastPullAt = now;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    lastSyncError = '';
    if (snap.exists()) {
      const { merged, changedRemote } = applyRemoteDoc(snap.data() || {}, { trustRemoteDeletes: false });
      // Only push back if the merged state has data missing from Firestore (saves writes & avoids echo loops)
      if (changedRemote) {
        await pushNow(user, merged);
      } else {
        updateAuthButton(currentUser);
      }
    } else {
      const localBag = readLocalBag();
      if (Object.keys(localBag).length) {
        await pushNow(user, localBag);
      } else {
        updateAuthButton(currentUser);
      }
    }
  } catch (err) {
    lastSyncError = (err && (err.code || err.message)) || String(err);
    console.warn('[RSL Sync] pull error:', lastSyncError);
    updateAuthButton(currentUser);
  } finally {
    isPulling = false;
  }
}

function attachRealtimeListener(user) {
  if (unsubSnapshot) { try { unsubSnapshot(); } catch {} unsubSnapshot = null; }
  if (!db || !user) return;
  try {
    const ref = doc(db, 'users', user.uid);
    unsubSnapshot = onSnapshot(ref, (snap) => {
      if (!currentUser || currentUser.uid !== user.uid) return;
      if (snap.metadata && snap.metadata.hasPendingWrites) return;
      if (!snap.exists()) return;
      const remote = snap.data() || {};
      const remoteTs = Number(remote.updatedAt) || 0;
      // Ignore our own write echoed back from Firestore
      if (remoteTs && (remoteTs === lastPushedTs || remoteTs <= lastAppliedRemoteTs)) return;
      lastSyncError = '';
      applyRemoteDoc(remote, { trustRemoteDeletes: !hasPendingLocalPush });
      updateAuthButton(currentUser);
    }, (err) => {
      lastSyncError = (err && (err.code || err.message)) || String(err);
      console.warn('[RSL Sync] snapshot error:', lastSyncError);
      updateAuthButton(currentUser);
    });
  } catch (err) {
    console.warn('[RSL Sync] attach listener error:', err);
  }
}

async function pushNow(user, bagOverride) {
  if (!db || !user) return;
  clearTimeout(pushTimer);
  pushTimer = null;
  hasPendingLocalPush = false;
  try {
    const ref = doc(db, 'users', user.uid);
    const bag = JSON.parse(JSON.stringify(bagOverride || readLocalBag()));
    const ts = Date.now();
    lastPushedTs = ts;
    await setDoc(ref, {
      email: user.email || '',
      displayName: user.displayName || '',
      updatedAt: ts,
      data: bag
    }, { mergeFields: ['email', 'displayName', 'updatedAt', 'data'] });
    lastAppliedRemoteTs = Math.max(lastAppliedRemoteTs, ts);
    lastSyncError = '';
    try { localStorage.setItem('rsl_last_local_change', String(ts)); } catch {}
    updateAuthButton(currentUser);
  } catch (err) {
    hasPendingLocalPush = true;
    lastSyncError = (err && (err.code || err.message)) || String(err);
    console.warn('[RSL Sync] push error:', lastSyncError);
    updateAuthButton(currentUser);
  }
}

function schedulePush(delayMs) {
  if (!currentUser || isApplyingRemote) return;
  hasPendingLocalPush = true;
  try { localStorage.setItem('rsl_last_local_change', String(Date.now())); } catch {}
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    if (currentUser) pushNow(currentUser);
  }, typeof delayMs === 'number' ? delayMs : 1500);
}

// Intercept localStorage.setItem so ANY change in app.js, features.js, or academy.js auto-syncs
const origSetItem = Storage.prototype.setItem;
Storage.prototype.setItem = function (key, value) {
  origSetItem.apply(this, arguments);
  if (this === window.localStorage && SYNC_KEYS.includes(key) && !isApplyingRemote) {
    if (key === 'rsl_academy_v1' && isStudySecondsOnlyTick(value)) {
      schedulePush(20000);
    } else {
      schedulePush(URGENT_KEYS.has(key) ? 400 : 1500);
    }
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
        alert('حصلت مشكلة في المزامنة مع Firebase:\n' + describeSyncError(lastSyncError) + '\n\n(' + lastSyncError + ')');
        await pullAndMerge(currentUser, true);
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

    // Seed academy snapshot baseline so first studySeconds tick isn't treated as a fresh action
    try {
      const rawAca = localStorage.getItem('rsl_academy_v1');
      if (rawAca) lastAcademySnapshot = stripStudySeconds(JSON.parse(rawAca));
    } catch {}

    onAuthStateChanged(auth, async (user) => {
      currentUser = user || null;
      if (!currentUser && unsubSnapshot) {
        try { unsubSnapshot(); } catch {}
        unsubSnapshot = null;
        lastAppliedRemoteTs = 0;
        lastPushedTs = 0;
      }
      updateAuthButton(currentUser);
      if (currentUser) {
        await pullAndMerge(currentUser, true);
        attachRealtimeListener(currentUser);
        updateAuthButton(currentUser);
      }
    });
  } catch (err) {
    console.warn('[RSL Sync] init error:', err && err.message ? err.message : err);
  }
}

window.RSL_SYNC = {
  syncNow: () => currentUser ? pullAndMerge(currentUser, true) : Promise.resolve(),
  getStatus: () => ({
    signedIn: Boolean(currentUser),
    email: currentUser ? currentUser.email : '',
    lastError: lastSyncError,
    lastAppliedRemoteTs
  })
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

window.addEventListener('online', () => {
  if (currentUser) pullAndMerge(currentUser, true);
});
window.addEventListener('visibilitychange', () => {
  if (!currentUser) return;
  if (document.visibilityState === 'hidden') {
    if (pushTimer) pushNow(currentUser);
  } else if (document.visibilityState === 'visible') {
    pullAndMerge(currentUser, false);
  }
});
