/* Railway Study Library — Built-in Casio-Style Scientific Calculator (fx-991EX ClassWiz inspired)
 * Floating side panel accessible anywhere on the site AND right on top of the Exam Modal.
 * Works 100% offline, zero external dependencies.
 */
(function () {
  'use strict';

  const U = window.RSL_UTILS || {
    esc: (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ))
  };
  const esc = U.esc;

  let expr = '';
  let lastAns = 0;
  let lastRawResult = null;
  let memVal = 0;
  let angleMode = 'DEG'; // DEG | RAD
  let shiftOn = false;
  let showFrac = false;
  let engStep = 0;
  let activePane = 'calc'; // calc | conv | hist
  let history = [];
  let isOpen = false;
  let justEvaluated = false;

  const CONV_CATS = {
    length: {
      label: 'الطول (Length)',
      base: 'm',
      units: { m: 1, km: 1000, cm: 0.01, mm: 0.001, 'in': 0.0254, ft: 0.3048 }
    },
    force: {
      label: 'القوة (Force)',
      base: 'N',
      units: { N: 1, kN: 1000, MN: 1e6, kgf: 9.80665, lbf: 4.4482216 }
    },
    moment: {
      label: 'العزم (Moment)',
      base: 'N·m',
      units: { 'N·m': 1, 'kN·m': 1000, 'N·mm': 0.001, 'kN·mm': 1, 'kgf·m': 9.80665 }
    },
    stress: {
      label: 'الضغط/الإجهاد (Stress)',
      base: 'Pa',
      units: { Pa: 1, kPa: 1000, MPa: 1e6, GPa: 1e9, bar: 1e5, psi: 6894.757 }
    },
    mass: {
      label: 'الكتلة (Mass)',
      base: 'kg',
      units: { kg: 1, g: 0.001, mg: 1e-6, t: 1000, lb: 0.45359237 }
    },
    area: {
      label: 'المساحة (Area)',
      base: 'm²',
      units: { 'm²': 1, 'cm²': 1e-4, 'mm²': 1e-6, 'in²': 0.00064516 }
    },
    speed: {
      label: 'السرعة (Speed)',
      base: 'm/s',
      units: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704 }
    },
    angle: {
      label: 'الزاوية (Angle)',
      base: 'deg',
      units: { deg: 1, rad: 180 / Math.PI }
    }
  };

  function factorial(n) {
    if (n < 0 || !Number.isFinite(n)) return NaN;
    if (Math.abs(n - Math.round(n)) > 1e-9) return NaN;
    const k = Math.round(n);
    if (k > 170) return Infinity;
    let res = 1;
    for (let i = 2; i <= k; i++) res *= i;
    return res;
  }

  function toFraction(x, maxDen = 10000) {
    if (!Number.isFinite(x)) return null;
    const sign = x < 0 ? -1 : 1;
    const abs = Math.abs(x);
    if (Math.abs(abs - Math.round(abs)) < 1e-10) return { n: sign * Math.round(abs), d: 1 };
    let h1 = 1, h2 = 0, k1 = 0, k2 = 1;
    let b = abs;
    for (let i = 0; i < 24; i++) {
      const a = Math.floor(b);
      const h = a * h1 + h2;
      const k = a * k1 + k2;
      if (k > maxDen) break;
      h2 = h1; h1 = h;
      k2 = k1; k1 = k;
      const err = Math.abs(abs - h1 / k1);
      if (err < 1e-9) break;
      const frac = b - a;
      if (frac < 1e-12) break;
      b = 1 / frac;
    }
    if (k1 <= 1 || Math.abs(abs - h1 / k1) > 1e-6) return null;
    return { n: sign * h1, d: k1 };
  }

  function formatNumber(val) {
    if (typeof val !== 'number' || Number.isNaN(val)) return 'Math Error';
    if (!Number.isFinite(val)) return val > 0 ? '∞' : '-∞';
    if (Math.abs(val) < 1e-12) return '0';

    if (engStep !== 0) {
      const expRaw = Math.floor(Math.log10(Math.abs(val)) / 3) * 3;
      const exp = expRaw - (engStep - 1) * 3;
      const mant = val / Math.pow(10, exp);
      const mantStr = parseFloat(mant.toPrecision(8)).toString();
      return `${mantStr} ×10^${exp}`;
    }

    const rounded = parseFloat(val.toPrecision(10));
    if (Math.abs(rounded) >= 1e10 || (Math.abs(rounded) > 0 && Math.abs(rounded) < 1e-6)) {
      return rounded.toExponential(6).replace(/\.?0+e/, 'e');
    }
    return String(rounded);
  }

  function evalExpression(raw) {
    if (!raw || !raw.trim()) return 0;
    let s = raw
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/π/g, '(Math.PI)')
      .replace(/Ans/g, `(${Number(lastAns) || 0})`)
      .replace(/M\b/g, `(${Number(memVal) || 0})`)
      .replace(/×10\^/g, '*10^')
      .replace(/(\d+(?:\.\d+)?)\s*%/g, '($1/100)');

    // Replace Euler e carefully (not part of words or scientific notation)
    s = s.replace(/(?<![a-zA-Z0-9_.])e(?![a-zA-Z0-9_])/g, '(Math.E)');

    // Auto-close unmatched parentheses
    const openCnt = (s.match(/\(/g) || []).length;
    const closeCnt = (s.match(/\)/g) || []).length;
    if (openCnt > closeCnt) s += ')'.repeat(openCnt - closeCnt);

    // Function mappings (order matters!)
    s = s
      .replace(/\basin\(/g, '_asin(')
      .replace(/\bacos\(/g, '_acos(')
      .replace(/\batan\(/g, '_atan(')
      .replace(/\bsin\(/g, '_sin(')
      .replace(/\bcos\(/g, '_cos(')
      .replace(/\btan\(/g, '_tan(')
      .replace(/\blog\(/g, '_log10(')
      .replace(/\bln\(/g, 'Math.log(')
      .replace(/cbrt\(/g, 'Math.cbrt(')
      .replace(/√\(/g, 'Math.sqrt(')
      .replace(/√(\d+(?:\.\d+)?)/g, 'Math.sqrt($1)')
      .replace(/(\d+(?:\.\d+)?|\))\s*!/g, '_fact($1)')
      .replace(/\^/g, '**');

    // Implicit multiplication: 2( -> 2*(, )( -> )*(, )2 -> )*2 (preserving Math.log10()!)
    s = s.replace(/(?<!log1)(\d)\s*\(/g, '$1*(')
         .replace(/\)\s*\(/g, ')*(')
         .replace(/\)\s*(\d)/g, ')*$1');

    // Handle 2Math. -> 2*Math. and 2_sin -> 2*_sin
    s = s.replace(/(\d|\))\s*(Math\.|_sin|_cos|_tan|_asin|_acos|_atan|_fact|_log10)/g, '$1*$2');

    // Strictly whitelist safe tokens
    const stripped = s.replace(/Math\.(PI|E|sqrt|cbrt|log10|log)|_asin|_acos|_atan|_sin|_cos|_tan|_fact|_log10/g, '');
    if (/[^0-9+\-*/().,\s]/.test(stripped)) {
      throw new Error('Syntax');
    }

    const toRad = (x) => angleMode === 'DEG' ? (x * Math.PI) / 180 : x;
    const fromRad = (x) => angleMode === 'DEG' ? (x * 180) / Math.PI : x;
    const _sin = (x) => { const r = Math.sin(toRad(x)); return Math.abs(r) < 1e-12 ? 0 : r; };
    const _cos = (x) => { const r = Math.cos(toRad(x)); return Math.abs(r) < 1e-12 ? 0 : r; };
    const _tan = (x) => {
      if (angleMode === 'DEG' && Math.abs(((x % 180) + 180) % 180 - 90) < 1e-9) return NaN;
      const r = Math.tan(toRad(x));
      return Math.abs(r) < 1e-12 ? 0 : r;
    };
    const _asin = (x) => fromRad(Math.asin(x));
    const _acos = (x) => fromRad(Math.acos(x));
    const _atan = (x) => fromRad(Math.atan(x));
    const _fact = factorial;
    const _log10 = Math.log10;

    // eslint-disable-next-line no-new-func
    const fn = new Function('_sin', '_cos', '_tan', '_asin', '_acos', '_atan', '_fact', '_log10', `return (${s});`);
    return fn(_sin, _cos, _tan, _asin, _acos, _atan, _fact, _log10);
  }

  function renderResultHTML() {
    if (lastRawResult === null) return `<span class="cw-res-main">0</span>`;
    if (typeof lastRawResult !== 'number' || !Number.isFinite(lastRawResult) || Number.isNaN(lastRawResult)) {
      return `<span class="cw-res-main cw-err">${formatNumber(lastRawResult)}</span>`;
    }
    if (showFrac) {
      const f = toFraction(lastRawResult);
      if (f && f.d > 1) {
        return `<span class="cw-frac" dir="ltr"><span class="cw-num">${f.n}</span><span class="cw-den">${f.d}</span></span>`;
      }
    }
    return `<span class="cw-res-main" dir="ltr">${esc(formatNumber(lastRawResult))}</span>`;
  }

  function injectUI() {
    if (document.getElementById('cw-fab')) return;

    // Floating button on bottom-left (opposite AI assistant)
    const fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'cw-fab';
    fab.className = 'cw-fab';
    fab.title = 'آلة كاسيو العلمية + تحويلات الوحدات';
    fab.innerHTML = '🧮 <span>آلة حاسبة</span>';
    document.body.appendChild(fab);

    // Calculator panel
    const panel = document.createElement('div');
    panel.id = 'cw-panel';
    panel.className = 'cw-panel';
    panel.setAttribute('aria-label', 'آلة كاسيو العلمية');
    panel.innerHTML = `
      <div class="cw-head">
        <div class="cw-brand">
          <strong>CASIO <small>fx-991EX • Railway</small></strong>
          <span class="cw-status">
            <span id="cw-mode-badge" class="cw-badge">${angleMode}</span>
            <span id="cw-shift-badge" class="cw-badge cw-shift-ind" hidden>S</span>
            <span id="cw-mem-badge" class="cw-badge" hidden>M</span>
          </span>
        </div>
        <button type="button" class="cw-close" id="cw-close" aria-label="إغلاق">✕</button>
      </div>

      <div class="cw-tabs">
        <button type="button" class="cw-tab active" data-cw-tab="calc">علمية</button>
        <button type="button" class="cw-tab" data-cw-tab="conv">تحويلات SI</button>
        <button type="button" class="cw-tab" data-cw-tab="hist">السجل</button>
      </div>

      <div id="cw-body-calc" class="cw-body">
        <div class="cw-screen">
          <div id="cw-expr" class="cw-expr" dir="ltr">0</div>
          <div id="cw-result" class="cw-result" dir="ltr"><span class="cw-res-main">0</span></div>
        </div>

        <div class="cw-keys cw-sci">
          <button type="button" class="cw-k cw-shift-btn" data-cw="SHIFT">SHIFT</button>
          <button type="button" class="cw-k cw-fn" data-cw="MODE">D/R</button>
          <button type="button" class="cw-k cw-fn" data-cw="FRAC">a⁄b</button>
          <button type="button" class="cw-k cw-fn" data-cw="SD">S⇔D</button>
          <button type="button" class="cw-k cw-fn" data-cw="ENG">ENG</button>

          <button type="button" class="cw-k cw-fn" data-cw="SQ" id="cw-k-sq">x²</button>
          <button type="button" class="cw-k cw-fn" data-cw="SQRT" id="cw-k-sqrt">√</button>
          <button type="button" class="cw-k cw-fn" data-cw="POW" id="cw-k-pow">xʸ</button>
          <button type="button" class="cw-k cw-fn" data-cw="LOG" id="cw-k-log">log</button>
          <button type="button" class="cw-k cw-fn" data-cw="LN" id="cw-k-ln">ln</button>

          <button type="button" class="cw-k cw-fn" data-cw="SIN" id="cw-k-sin">sin</button>
          <button type="button" class="cw-k cw-fn" data-cw="COS" id="cw-k-cos">cos</button>
          <button type="button" class="cw-k cw-fn" data-cw="TAN" id="cw-k-tan">tan</button>
          <button type="button" class="cw-k cw-fn" data-cw="(">(</button>
          <button type="button" class="cw-k cw-fn" data-cw=")">)</button>

          <button type="button" class="cw-k cw-fn" data-cw="PI">π</button>
          <button type="button" class="cw-k cw-fn" data-cw="E">e</button>
          <button type="button" class="cw-k cw-fn" data-cw="FACT">x!</button>
          <button type="button" class="cw-k cw-fn" data-cw="M+">M+</button>
          <button type="button" class="cw-k cw-fn" data-cw="MR">MR</button>
        </div>

        <div class="cw-keys cw-numpad">
          <button type="button" class="cw-k" data-cw="7">7</button>
          <button type="button" class="cw-k" data-cw="8">8</button>
          <button type="button" class="cw-k" data-cw="9">9</button>
          <button type="button" class="cw-k cw-del" data-cw="DEL">DEL</button>
          <button type="button" class="cw-k cw-ac" data-cw="AC">AC</button>

          <button type="button" class="cw-k" data-cw="4">4</button>
          <button type="button" class="cw-k" data-cw="5">5</button>
          <button type="button" class="cw-k" data-cw="6">6</button>
          <button type="button" class="cw-k cw-op" data-cw="×">×</button>
          <button type="button" class="cw-k cw-op" data-cw="÷">÷</button>

          <button type="button" class="cw-k" data-cw="1">1</button>
          <button type="button" class="cw-k" data-cw="2">2</button>
          <button type="button" class="cw-k" data-cw="3">3</button>
          <button type="button" class="cw-k cw-op" data-cw="+">+</button>
          <button type="button" class="cw-k cw-op" data-cw="−">−</button>

          <button type="button" class="cw-k" data-cw="0">0</button>
          <button type="button" class="cw-k" data-cw=".">.</button>
          <button type="button" class="cw-k cw-fn" data-cw="×10^">×10ˣ</button>
          <button type="button" class="cw-k cw-fn" data-cw="Ans">Ans</button>
          <button type="button" class="cw-k cw-eq" data-cw="=">=</button>
        </div>
      </div>

      <div id="cw-body-conv" class="cw-body" hidden>
        <div class="cw-conv">
          <label>نوع التحويل (Sheet 1 • Applied Mechanics)</label>
          <select id="cw-conv-cat"></select>
          <div class="cw-conv-row">
            <input type="number" step="any" id="cw-conv-val" value="1" dir="ltr" placeholder="القيمة" />
            <select id="cw-conv-from" dir="ltr"></select>
          </div>
          <div class="cw-conv-arrow">↓</div>
          <div class="cw-conv-row">
            <div id="cw-conv-out" class="cw-conv-out" dir="ltr">—</div>
            <select id="cw-conv-to" dir="ltr"></select>
          </div>
          <button type="button" class="cw-send-btn" id="cw-conv-send">إرسال النتيجة للآلة ↩</button>
        </div>
      </div>

      <div id="cw-body-hist" class="cw-body" hidden>
        <div id="cw-hist-list" class="cw-hist-list">
          <p class="cw-empty">لسه مفيش عمليات محفوظة.</p>
        </div>
      </div>
    `;
    document.body.appendChild(panel);

    // Also add quick button inside Exam Modal header
    const examHead = document.querySelector('#exam-modal .dialog-head');
    if (examHead && !document.getElementById('cw-exam-btn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'cw-exam-btn';
      btn.className = 'r-btn cw-exam-btn';
      btn.innerHTML = '🧮 آلة';
      btn.title = 'افتح آلة كاسيو العلمية';
      examHead.insertBefore(btn, examHead.lastElementChild);
      btn.addEventListener('click', togglePanel);
    }

    fab.addEventListener('click', togglePanel);
    panel.querySelector('#cw-close').addEventListener('click', closePanel);

    panel.querySelectorAll('[data-cw-tab]').forEach((t) => {
      t.addEventListener('click', () => {
        activePane = t.dataset.cwTab;
        panel.querySelectorAll('[data-cw-tab]').forEach((b) => b.classList.toggle('active', b === t));
        panel.querySelector('#cw-body-calc').hidden = activePane !== 'calc';
        panel.querySelector('#cw-body-conv').hidden = activePane !== 'conv';
        panel.querySelector('#cw-body-hist').hidden = activePane !== 'hist';
        if (activePane === 'hist') renderHistory();
      });
    });

    panel.querySelectorAll('[data-cw]').forEach((b) => {
      b.addEventListener('click', () => handleKey(b.dataset.cw));
    });

    // Keyboard shortcuts when calculator is open
    window.addEventListener('keydown', (e) => {
      if (!isOpen || activePane !== 'calc') return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      const k = e.key;
      if (/^[0-9.()]$/.test(k)) { e.preventDefault(); handleKey(k); }
      else if (k === '+') { e.preventDefault(); handleKey('+'); }
      else if (k === '-') { e.preventDefault(); handleKey('−'); }
      else if (k === '*') { e.preventDefault(); handleKey('×'); }
      else if (k === '/') { e.preventDefault(); handleKey('÷'); }
      else if (k === '^') { e.preventDefault(); handleKey('^'); }
      else if (k === '%') { e.preventDefault(); handleKey('%'); }
      else if (k === 'Enter' || k === '=') { e.preventDefault(); handleKey('='); }
      else if (k === 'Backspace') { e.preventDefault(); handleKey('DEL'); }
      else if (k === 'Escape') { closePanel(); }
    });

    initConverter();
  }

  function refreshDisplay() {
    const exprEl = document.getElementById('cw-expr');
    const resEl = document.getElementById('cw-result');
    const modeEl = document.getElementById('cw-mode-badge');
    const shiftEl = document.getElementById('cw-shift-badge');
    const memEl = document.getElementById('cw-mem-badge');
    if (exprEl) exprEl.textContent = expr || '0';
    if (resEl) resEl.innerHTML = renderResultHTML();
    if (modeEl) modeEl.textContent = angleMode;
    if (shiftEl) shiftEl.hidden = !shiftOn;
    if (memEl) memEl.hidden = Math.abs(memVal) < 1e-12;

    // Update shifted labels
    const map = [
      ['cw-k-sin', shiftOn ? 'sin⁻¹' : 'sin'],
      ['cw-k-cos', shiftOn ? 'cos⁻¹' : 'cos'],
      ['cw-k-tan', shiftOn ? 'tan⁻¹' : 'tan'],
      ['cw-k-sq', shiftOn ? 'x³' : 'x²'],
      ['cw-k-sqrt', shiftOn ? '∛' : '√'],
      ['cw-k-log', shiftOn ? '10ˣ' : 'log'],
      ['cw-k-ln', shiftOn ? 'eˣ' : 'ln'],
      ['cw-k-pow', shiftOn ? '1/x' : 'xʸ']
    ];
    map.forEach(([id, txt]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    });
  }

  function handleKey(k) {
    if (k === 'SHIFT') { shiftOn = !shiftOn; refreshDisplay(); return; }
    if (k === 'MODE') { angleMode = angleMode === 'DEG' ? 'RAD' : 'DEG'; refreshDisplay(); return; }
    if (k === 'AC') { expr = ''; lastRawResult = null; showFrac = false; engStep = 0; shiftOn = false; justEvaluated = false; refreshDisplay(); return; }
    if (k === 'DEL') {
      if (justEvaluated) { expr = ''; justEvaluated = false; }
      else expr = expr.slice(0, -1);
      refreshDisplay();
      return;
    }
    if (k === 'SD') {
      if (lastRawResult !== null) showFrac = !showFrac;
      refreshDisplay();
      return;
    }
    if (k === 'ENG') {
      if (lastRawResult !== null && lastRawResult !== 0) {
        engStep = (engStep + 1) % 4;
        showFrac = false;
      }
      refreshDisplay();
      return;
    }
    if (k === 'M+') {
      try {
        const v = lastRawResult !== null ? lastRawResult : evalExpression(expr);
        if (Number.isFinite(v)) memVal += v;
      } catch {}
      shiftOn = false;
      refreshDisplay();
      return;
    }
    if (k === 'MR') {
      if (justEvaluated) { expr = ''; justEvaluated = false; }
      expr += 'M';
      refreshDisplay();
      return;
    }
    if (k === '=') {
      try {
        const val = evalExpression(expr || String(lastAns));
        lastRawResult = val;
        engStep = 0;
        if (typeof val === 'number' && Number.isFinite(val)) {
          lastAns = val;
          history.unshift({ expr: expr || String(lastAns), val, str: formatNumber(val) });
          if (history.length > 25) history.pop();
        }
        justEvaluated = true;
      } catch {
        lastRawResult = NaN;
      }
      shiftOn = false;
      refreshDisplay();
      return;
    }

    // If starting fresh after '=', operators continue from Ans
    const isOp = ['+', '−', '×', '÷', '^', '×10^'].includes(k);
    if (justEvaluated) {
      expr = isOp ? 'Ans' : '';
      justEvaluated = false;
    }
    engStep = 0;

    if (k === 'FRAC') expr += '÷';
    else if (k === 'SIN') expr += shiftOn ? 'asin(' : 'sin(';
    else if (k === 'COS') expr += shiftOn ? 'acos(' : 'cos(';
    else if (k === 'TAN') expr += shiftOn ? 'atan(' : 'tan(';
    else if (k === 'SQ') expr += shiftOn ? '^3' : '^2';
    else if (k === 'SQRT') expr += shiftOn ? 'cbrt(' : '√(';
    else if (k === 'POW') expr += shiftOn ? '^-1' : '^';
    else if (k === 'LOG') expr += shiftOn ? '10^' : 'log(';
    else if (k === 'LN') expr += shiftOn ? 'e^' : 'ln(';
    else if (k === 'PI') expr += 'π';
    else if (k === 'E') expr += 'e';
    else if (k === 'FACT') expr += '!';
    else expr += k;

    shiftOn = false;
    refreshDisplay();
  }

  function renderHistory() {
    const list = document.getElementById('cw-hist-list');
    if (!list) return;
    if (!history.length) {
      list.innerHTML = `<p class="cw-empty">لسه مفيش عمليات محفوظة.</p>`;
      return;
    }
    list.innerHTML = history.map((h, i) => `
      <button type="button" class="cw-hist-item" data-hi="${i}">
        <span class="cw-hi-expr" dir="ltr">${esc(h.expr)}</span>
        <strong class="cw-hi-val" dir="ltr">= ${esc(h.str)}</strong>
      </button>
    `).join('');
    list.querySelectorAll('[data-hi]').forEach((b) => {
      b.addEventListener('click', () => {
        const item = history[parseInt(b.dataset.hi, 10)];
        if (!item) return;
        expr = String(item.val);
        lastRawResult = item.val;
        justEvaluated = false;
        document.querySelector('[data-cw-tab="calc"]')?.click();
        refreshDisplay();
      });
    });
  }

  function initConverter() {
    const catSel = document.getElementById('cw-conv-cat');
    const fromSel = document.getElementById('cw-conv-from');
    const toSel = document.getElementById('cw-conv-to');
    const valInp = document.getElementById('cw-conv-val');
    const outEl = document.getElementById('cw-conv-out');
    const sendBtn = document.getElementById('cw-conv-send');
    if (!catSel) return;

    catSel.innerHTML = Object.entries(CONV_CATS)
      .map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`)
      .join('');

    function populateUnits() {
      const cat = CONV_CATS[catSel.value];
      const keys = Object.keys(cat.units);
      fromSel.innerHTML = keys.map((u) => `<option value="${u}">${u}</option>`).join('');
      toSel.innerHTML = keys.map((u, i) => `<option value="${u}" ${i === 1 ? 'selected' : ''}>${u}</option>`).join('');
      calcConv();
    }

    let lastConvVal = null;
    function calcConv() {
      const cat = CONV_CATS[catSel.value];
      const v = parseFloat(valInp.value);
      if (!Number.isFinite(v)) { outEl.textContent = '—'; lastConvVal = null; return; }
      const baseVal = v * cat.units[fromSel.value];
      const res = baseVal / cat.units[toSel.value];
      lastConvVal = res;
      outEl.textContent = formatNumber(res);
    }

    catSel.addEventListener('change', populateUnits);
    fromSel.addEventListener('change', calcConv);
    toSel.addEventListener('change', calcConv);
    valInp.addEventListener('input', calcConv);
    sendBtn.addEventListener('click', () => {
      if (lastConvVal === null) return;
      expr = String(parseFloat(lastConvVal.toPrecision(10)));
      lastRawResult = lastConvVal;
      lastAns = lastConvVal;
      justEvaluated = false;
      document.querySelector('[data-cw-tab="calc"]')?.click();
      refreshDisplay();
    });
    populateUnits();
  }

  function openPanel() {
    isOpen = true;
    document.getElementById('cw-panel')?.classList.add('open');
    document.getElementById('cw-fab')?.classList.add('active');
    refreshDisplay();
  }
  function closePanel() {
    isOpen = false;
    document.getElementById('cw-panel')?.classList.remove('open');
    document.getElementById('cw-fab')?.classList.remove('active');
  }
  function togglePanel() { isOpen ? closePanel() : openPanel(); }

  window.RSL_CALC = { open: openPanel, close: closePanel, toggle: togglePanel, _eval: evalExpression, _toFrac: toFraction };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectUI);
  else injectUI();
})();
