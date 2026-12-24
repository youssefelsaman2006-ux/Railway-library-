/* Railway Study Library — Authentic CASIO fx-991ES PLUS (2nd edition) NATURAL-V.P.A.M. Replica
 * Positioned on bottom-RIGHT (AI Assistant is on bottom-LEFT) — zero overlap!
 * Supports: stacked fractions (a/b), X variable (ALPHA + )), CALC, SHIFT+CALC (SOLVE),
 *           S<=>D, ENG, Abs, nPr, nCr, roots, powers, logs, trig & inverse trig, memory, SI converter.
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
  let cursorPos = 0; // caret position inside expr
  let lastAns = 0;
  let lastRawResult = null;
  let customMsg = '';
  let memVal = 0;
  let varX = 0;
  let varY = 0;
  let angleMode = 'DEG'; // DEG | RAD
  let shiftOn = false;
  let alphaOn = false;
  let showFrac = false;
  let engStep = 0;
  let activePane = 'calc'; // calc | conv | hist
  let history = [];
  let isOpen = false;
  let justEvaluated = false;

  const CONV_CATS = {
    length: { label: 'الطول (Length)', units: { m: 1, km: 1000, cm: 0.01, mm: 0.001, 'in': 0.0254, ft: 0.3048 } },
    force: { label: 'القوة (Force)', units: { N: 1, kN: 1000, MN: 1e6, kgf: 9.80665, lbf: 4.4482216 } },
    moment: { label: 'العزم (Moment)', units: { 'N·m': 1, 'kN·m': 1000, 'N·mm': 0.001, 'kN·mm': 1, 'kgf·m': 9.80665 } },
    stress: { label: 'الضغط/الإجهاد (Stress)', units: { Pa: 1, kPa: 1000, MPa: 1e6, GPa: 1e9, bar: 1e5, psi: 6894.757 } },
    mass: { label: 'الكتلة (Mass)', units: { kg: 1, g: 0.001, mg: 1e-6, t: 1000, lb: 0.45359237 } },
    area: { label: 'المساحة (Area)', units: { 'm²': 1, 'cm²': 1e-4, 'mm²': 1e-6, 'in²': 0.00064516 } },
    speed: { label: 'السرعة (Speed)', units: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704 } },
    angle: { label: 'الزاوية (Angle)', units: { deg: 1, rad: 180 / Math.PI } }
  };

  function factorial(n) {
    if (n < 0 || !Number.isFinite(n)) return NaN;
    if (Math.abs(n - Math.round(n)) > 1e-9) return NaN;
    const k = Math.round(n);
    if (k > 170) return Infinity;
    let r = 1;
    for (let i = 2; i <= k; i++) r *= i;
    return r;
  }
  function nPr(n, r) {
    n = Math.round(n); r = Math.round(r);
    if (n < 0 || r < 0 || r > n) return NaN;
    return factorial(n) / factorial(n - r);
  }
  function nCr(n, r) {
    n = Math.round(n); r = Math.round(r);
    if (n < 0 || r < 0 || r > n) return NaN;
    return factorial(n) / (factorial(r) * factorial(n - r));
  }

  function toFraction(x, maxDen = 10000) {
    if (!Number.isFinite(x)) return null;
    const sign = x < 0 ? -1 : 1;
    const abs = Math.abs(x);
    if (Math.abs(abs - Math.round(abs)) < 1e-10) return { n: sign * Math.round(abs), d: 1 };
    let h1 = 1, h2 = 0, k1 = 0, k2 = 1, b = abs;
    for (let i = 0; i < 24; i++) {
      const a = Math.floor(b);
      const h = a * h1 + h2, k = a * k1 + k2;
      if (k > maxDen) break;
      h2 = h1; h1 = h; k2 = k1; k1 = k;
      if (Math.abs(abs - h1 / k1) < 1e-9) break;
      const f = b - a;
      if (f < 1e-12) break;
      b = 1 / f;
    }
    if (k1 <= 1 || Math.abs(abs - h1 / k1) > 1e-6) return null;
    return { n: sign * h1, d: k1 };
  }

  function formatNumber(val) {
    if (typeof val !== 'number' || Number.isNaN(val)) return 'Math ERROR';
    if (!Number.isFinite(val)) return val > 0 ? '∞' : '-∞';
    if (Math.abs(val) < 1e-12) return '0';
    if (engStep !== 0) {
      const expRaw = Math.floor(Math.log10(Math.abs(val)) / 3) * 3;
      const exp = expRaw - (engStep - 1) * 3;
      const mant = val / Math.pow(10, exp);
      return `${parseFloat(mant.toPrecision(8))} ×10^${exp}`;
    }
    const r = parseFloat(val.toPrecision(10));
    if (Math.abs(r) >= 1e10 || (Math.abs(r) > 0 && Math.abs(r) < 1e-6)) {
      return r.toExponential(6).replace(/\.?0+e/, 'e');
    }
    return String(r);
  }

  function evalExpression(raw, xOverride) {
    if (!raw || !raw.trim()) return 0;
    const xVal = (typeof xOverride === 'number') ? xOverride : varX;
    let s = expandFractions(raw)
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/π/g, '(Math.PI)')
      .replace(/Ans/g, `(${Number(lastAns) || 0})`)
      .replace(/×10\^/g, '*10^')
      .replace(/(\d+(?:\.\d+)?)\s*%/g, '($1/100)');

    // Handle nPr and nCr: e.g. 5P2 or 5C2
    s = s.replace(/(\d+(?:\.\d+)?)\s*P\s*(\d+(?:\.\d+)?)/g, '_nPr($1,$2)')
         .replace(/(\d+(?:\.\d+)?)\s*C\s*(\d+(?:\.\d+)?)/g, '_nCr($1,$2)');

    // Variables X, Y, M, e (careful word boundaries)
    s = s.replace(/(?<![a-zA-Z_])X(?![a-zA-Z_])/g, `(${xVal})`)
         .replace(/(?<![a-zA-Z_])Y(?![a-zA-Z_])/g, `(${varY})`)
         .replace(/(?<![a-zA-Z0-9_])M(?![a-zA-Z0-9_])/g, `(${memVal})`)
         .replace(/(?<![a-zA-Z0-9_.])e(?![a-zA-Z0-9_])/g, '(Math.E)');

    // Auto-close unmatched parentheses
    const openCnt = (s.match(/\(/g) || []).length;
    const closeCnt = (s.match(/\)/g) || []).length;
    if (openCnt > closeCnt) s += ')'.repeat(openCnt - closeCnt);

    // Function mappings
    s = s
      .replace(/\basin\(/g, '_asin(')
      .replace(/\bacos\(/g, '_acos(')
      .replace(/\batan\(/g, '_atan(')
      .replace(/\bsin\(/g, '_sin(')
      .replace(/\bcos\(/g, '_cos(')
      .replace(/\btan\(/g, '_tan(')
      .replace(/\bAbs\(/g, 'Math.abs(')
      .replace(/\blog\(/g, '_logTen(')
      .replace(/\bln\(/g, 'Math.log(')
      .replace(/\bcbrt\(/g, 'Math.cbrt(')
      .replace(/√\(/g, 'Math.sqrt(')
      .replace(/√(\d+(?:\.\d+)?)/g, 'Math.sqrt($1)')
      .replace(/(\d+(?:\.\d+)?|\))\s*!/g, '_fact($1)')
      .replace(/\^/g, '**');

    // Implicit multiplication: 2( -> 2*(, )( -> )*(, )2 -> )*2, 2Math./2_fn -> 2*...
    s = s.replace(/(\d)\s*\(/g, '$1*(')
         .replace(/\)\s*\(/g, ')*(')
         .replace(/\)\s*(\d)/g, ')*$1')
         .replace(/(\d|\))\s*(Math\.|_sin|_cos|_tan|_asin|_acos|_atan|_fact|_logTen|_nPr|_nCr)/g, '$1*$2');

    // Strict whitelist
    const stripped = s.replace(/Math\.(PI|E|sqrt|cbrt|log|abs)|_asin|_acos|_atan|_sin|_cos|_tan|_fact|_logTen|_nPr|_nCr/g, '');
    if (/[^0-9+\-*/().,\s]/.test(stripped)) throw new Error('Syntax');

    const toRad = (v) => angleMode === 'DEG' ? (v * Math.PI) / 180 : v;
    const fromRad = (v) => angleMode === 'DEG' ? (v * 180) / Math.PI : v;
    const _sin = (v) => { const r = Math.sin(toRad(v)); return Math.abs(r) < 1e-12 ? 0 : r; };
    const _cos = (v) => { const r = Math.cos(toRad(v)); return Math.abs(r) < 1e-12 ? 0 : r; };
    const _tan = (v) => {
      if (angleMode === 'DEG' && Math.abs(((v % 180) + 180) % 180 - 90) < 1e-9) return NaN;
      const r = Math.tan(toRad(v)); return Math.abs(r) < 1e-12 ? 0 : r;
    };
    const _asin = (v) => fromRad(Math.asin(v));
    const _acos = (v) => fromRad(Math.acos(v));
    const _atan = (v) => fromRad(Math.atan(v));

    // eslint-disable-next-line no-new-func
    const fn = new Function('_sin', '_cos', '_tan', '_asin', '_acos', '_atan', '_fact', '_logTen', '_nPr', '_nCr', `return (${s});`);
    return fn(_sin, _cos, _tan, _asin, _acos, _atan, factorial, Math.log10, nPr, nCr);
  }

  // Numerical SOLVE for equations like "2X+5=15" or "X^2-9=0" (Newton-Raphson with multi-start)
  function solveEquation(rawEq, guess = 1) {
    let lhs = rawEq, rhs = '0';
    if (rawEq.includes('=')) {
      const parts = rawEq.split('=');
      lhs = parts[0];
      rhs = parts[1] || '0';
    }
    const f = (x) => evalExpression(`(${lhs})-(${rhs})`, x);
    const starts = [guess, 0.1, -1, 1, 5, -5, 10, -10, 0.5];
    for (const s0 of starts) {
      let x = s0;
      for (let i = 0; i < 60; i++) {
        const y = f(x);
        if (!Number.isFinite(y)) break;
        if (Math.abs(y) < 1e-9) return x;
        const h = Math.max(1e-6, Math.abs(x) * 1e-6);
        const dy = (f(x + h) - f(x - h)) / (2 * h);
        if (!Number.isFinite(dy) || Math.abs(dy) < 1e-12) break;
        const nx = x - y / dy;
        if (!Number.isFinite(nx)) break;
        x = nx;
      }
      if (Number.isFinite(f(x)) && Math.abs(f(x)) < 1e-5) return x;
    }
    return NaN;
  }

  // Pretty Natural-V.P.A.M. LCD expression HTML with TRUE stacked fraction boxes!
  // Uses internal fraction template tokens: `⟦num|den⟧` (created by □⁄□ or auto-converted from a/b)
  function renderNaturalExpr(raw) {
    if (!raw) return '<span class="es-caret"></span>';

    // Insert a sentinel marker for caret so it renders INSIDE numerator or denominator box!
    const CARET = '\uE000';
    const withCaret = raw.slice(0, cursorPos) + CARET + raw.slice(cursorPos);

    function renderChunk(str) {
      let out = '';
      let i = 0;
      while (i < str.length) {
        if (str[i] === '⟦') {
          // Find matching ⟧ supporting nested fractions
          let depth = 0, barIdx = -1, endIdx = -1;
          for (let j = i; j < str.length; j++) {
            if (str[j] === '⟦') depth++;
            else if (str[j] === '⟧') {
              depth--;
              if (depth === 0) { endIdx = j; break; }
            } else if (str[j] === '|' && depth === 1 && barIdx === -1) {
              barIdx = j;
            }
          }
          if (barIdx !== -1 && endIdx !== -1) {
            const numRaw = str.slice(i + 1, barIdx);
            const denRaw = str.slice(barIdx + 1, endIdx);
            const numEmpty = numRaw.replace(CARET, '').length === 0;
            const denEmpty = denRaw.replace(CARET, '').length === 0;
            const numHtml = numEmpty
              ? (numRaw.includes(CARET) ? '<span class="es-box active"><span class="es-caret"></span></span>' : '<span class="es-box"></span>')
              : renderChunk(numRaw);
            const denHtml = denEmpty
              ? (denRaw.includes(CARET) ? '<span class="es-box active"><span class="es-caret"></span></span>' : '<span class="es-box"></span>')
              : renderChunk(denRaw);
            out += `<span class="es-nat-frac"><span class="es-nn">${numHtml}</span><span class="es-nd">${denHtml}</span></span>`;
            i = endIdx + 1;
            continue;
          }
        }
        if (str[i] === '^') {
          i++;
          // Case 1: ^( ... ) grouped exponent
          if (str[i] === '(') {
            let d = 0, close = -1;
            for (let j = i; j < str.length; j++) {
              if (str[j] === '(') d++;
              else if (str[j] === ')') { d--; if (d === 0) { close = j; break; } }
            }
            if (close !== -1) {
              const inner = str.slice(i + 1, close);
              const innerClean = inner.replace(CARET, '');
              out += `<sup class="es-sup">${innerClean ? renderChunk(inner) : (inner.includes(CARET) ? '<span class="es-sup-box active"><span class="es-caret"></span></span>' : '<span class="es-sup-box"></span>')}</sup>`;
              i = close + 1;
              continue;
            }
          }
          // Case 2: empty exponent right after ^ (show raised dashed box!)
          let exp = '';
          while (i < str.length && (str[i] === CARET || /[0-9a-zA-Zπ.−-]/.test(str[i]))) {
            // Stop at operators after first char (except negative right after ^)
            if ((str[i] === '-' || str[i] === '−') && exp.replace(CARET, '').length > 0) break;
            exp += str[i];
            i++;
          }
          const expClean = exp.replace(CARET, '');
          if (!expClean) {
            out += `<sup class="es-sup">${exp.includes(CARET) ? '<span class="es-sup-box active"><span class="es-caret"></span></span>' : '<span class="es-sup-box"></span>'}</sup>`;
          } else {
            out += `<sup class="es-sup">${renderChunk(exp)}</sup>`;
          }
          continue;
        }
        const ch = str[i];
        if (ch === CARET) out += '<span class="es-caret"></span>';
        else out += esc(ch);
        i++;
      }
      return out;
    }

    // Also auto-display any typed "a/b" as stacked fraction just in case user used keyboard '/'
    let prepared = renderChunk(withCaret);
    prepared = prepared
      .replace(/(\d+(?:\.\d+)?|X|Y|π|e)\s*\/\s*(\d+(?:\.\d+)?|X|Y|π|e)/g,
        '<span class="es-nat-frac"><span class="es-nn">$1</span><span class="es-nd">$2</span></span>');
    return prepared;
  }

  // Convert internal `⟦num|den⟧` fraction tokens into `((num)/(den))` for exact evaluation
  function expandFractions(raw) {
    let s = raw;
    let guard = 0;
    while (s.includes('⟦') && guard++ < 40) {
      let start = -1, depth = 0, barIdx = -1, endIdx = -1;
      for (let i = 0; i < s.length; i++) {
        if (s[i] === '⟦') {
          if (depth === 0) { start = i; barIdx = -1; }
          depth++;
        } else if (s[i] === '|' && depth === 1 && barIdx === -1) {
          barIdx = i;
        } else if (s[i] === '⟧') {
          depth--;
          if (depth === 0 && start !== -1 && barIdx !== -1) {
            endIdx = i;
            break;
          }
        }
      }
      if (endIdx === -1) break;
      const num = s.slice(start + 1, barIdx).trim() || '0';
      const den = s.slice(barIdx + 1, endIdx).trim() || '1';
      s = s.slice(0, start) + `((${num})/(${den}))` + s.slice(endIdx + 1);
    }
    return s;
  }

  function renderResultHTML() {
    if (customMsg) return `<span class="es-res-main es-msg">${esc(customMsg)}</span>`;
    if (lastRawResult === null) return `<span class="es-res-main">0</span>`;
    if (typeof lastRawResult !== 'number' || !Number.isFinite(lastRawResult) || Number.isNaN(lastRawResult)) {
      return `<span class="es-res-main es-err">${formatNumber(lastRawResult)}</span>`;
    }
    if (showFrac) {
      const f = toFraction(lastRawResult);
      if (f && f.d > 1) {
        return `<span class="es-res-frac" dir="ltr"><span class="es-rn">${f.n}</span><span class="es-rd">${f.d}</span></span>`;
      }
    }
    return `<span class="es-res-main" dir="ltr">${esc(formatNumber(lastRawResult))}</span>`;
  }

  function insertText(txt) {
    if (justEvaluated) {
      const isOp = ['+', '−', '×', '÷', '^', '×10^', 'P', 'C', '='].includes(txt);
      expr = isOp ? 'Ans' : '';
      cursorPos = expr.length;
      justEvaluated = false;
    }
    customMsg = '';
    engStep = 0;
    expr = expr.slice(0, cursorPos) + txt + expr.slice(cursorPos);
    cursorPos += txt.length;
  }

  function injectUI() {
    if (document.getElementById('cw-fab')) return;

    // Bottom-RIGHT floating button (AI Assistant stays on bottom-LEFT -> ZERO overlap!)
    const fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'cw-fab';
    fab.className = 'cw-fab';
    fab.title = 'آلة CASIO fx-991ES PLUS العلمية';
    fab.innerHTML = '🧮 <span>كاسيو 991</span>';
    document.body.appendChild(fab);

    const panel = document.createElement('div');
    panel.id = 'cw-panel';
    panel.className = 'cw-panel es-body';
    panel.setAttribute('aria-label', 'CASIO fx-991ES PLUS');
    panel.innerHTML = `
      <div class="es-topbar">
        <div class="es-brand-block">
          <div class="es-casio">CASIO</div>
          <div class="es-model">fx-991ES PLUS</div>
          <div class="es-vpam">NATURAL-V.P.A.M.</div>
        </div>
        <div class="es-solar-wrap">
          <div class="es-solar"><span></span><span></span><span></span><span></span></div>
          <div class="es-ed">2nd edition</div>
        </div>
        <button type="button" class="es-close" id="cw-close" title="إغلاق">✕</button>
      </div>

      <div class="es-pane-tabs">
        <button type="button" class="es-ptab active" data-cw-tab="calc">fx-991ES</button>
        <button type="button" class="es-ptab" data-cw-tab="conv">تحويلات SI</button>
        <button type="button" class="es-ptab" data-cw-tab="hist">السجل</button>
      </div>

      <div id="cw-body-calc">
        <!-- Classic Olive-Green LCD -->
        <div class="es-lcd">
          <div class="es-lcd-status">
            <span id="es-st-s" class="es-ind">S</span>
            <span id="es-st-a" class="es-ind">A</span>
            <span id="es-st-m" class="es-ind">M</span>
            <span id="es-st-d" class="es-ind on">D</span>
            <span class="es-ind on">Math</span>
            <span id="es-st-x" class="es-ind-x"></span>
          </div>
          <div id="cw-expr" class="es-expr" dir="ltr"></div>
          <div id="cw-result" class="es-result" dir="ltr"><span class="es-res-main">0</span></div>
        </div>

        <!-- Row 1: Metallic Round Control Keys + 4-Way D-Pad -->
        <div class="es-ctrl-row">
          <div class="es-round-col">
            <div class="es-round-wrap">
              <span class="es-lbl-y">SHIFT</span>
              <button type="button" class="es-round" id="es-btn-shift" data-cw="SHIFT"></button>
            </div>
            <div class="es-round-wrap">
              <span class="es-lbl-r">ALPHA</span>
              <button type="button" class="es-round" id="es-btn-alpha" data-cw="ALPHA"></button>
            </div>
          </div>

          <div class="es-dpad" aria-label="التنقل">
            <button type="button" class="es-dp es-up" data-cw="UP" title="السجل">▲</button>
            <button type="button" class="es-dp es-left" data-cw="LEFT" title="يسار">◄</button>
            <button type="button" class="es-dp es-right" data-cw="RIGHT" title="يمين">►</button>
            <button type="button" class="es-dp es-down" data-cw="DOWN" title="تحت">▼</button>
          </div>

          <div class="es-round-col">
            <div class="es-round-wrap">
              <span class="es-lbl-w">MODE</span>
              <button type="button" class="es-round" data-cw="MODE" title="تبديل DEG/RAD"></button>
            </div>
            <div class="es-round-wrap">
              <span class="es-lbl-w">ON</span>
              <button type="button" class="es-round" data-cw="AC" title="مسح / تشغيل"></button>
            </div>
          </div>
        </div>

        <!-- Scientific Dark Key Matrix (exact fx-991ES PLUS order) -->
        <div class="es-sci-grid">
          <!-- Row 2 -->
          <div class="es-cell">
            <span class="es-lbls"><i class="y">SOLVE</i> <i class="r">=</i></span>
            <button type="button" class="es-sk" data-cw="CALC">CALC</button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">d/dx</i></span>
            <button type="button" class="es-sk" data-cw="EQ">=</button>
          </div>
          <div class="es-cell es-spacer"></div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">x!</i></span>
            <button type="button" class="es-sk" data-cw="INV">x⁻¹</button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">∑</i></span>
            <button type="button" class="es-sk" data-cw="LOG10">log<sub>□</sub></button>
          </div>

          <!-- Row 3 -->
          <div class="es-cell">
            <span class="es-lbls"><i class="y">a<sup style="font-size:0.75em">b</sup>⁄<sub style="font-size:0.75em">c</sub></i></span>
            <button type="button" class="es-sk es-frac-key" data-cw="FRAC" aria-label="Fraction"><svg viewBox="0 0 22 22" width="16" height="16" aria-hidden="true"><rect x="7" y="2" width="8" height="6.5" rx="0.8" fill="#f8fafc"/><line x1="3" y1="11" x2="19" y2="11" stroke="#f8fafc" stroke-width="1.8" stroke-linecap="round"/><rect x="7" y="13.5" width="8" height="6.5" rx="0.8" fill="none" stroke="#f8fafc" stroke-width="1.6"/></svg></button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">∛</i></span>
            <button type="button" class="es-sk" data-cw="SQRT">√□</button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">x³</i></span>
            <button type="button" class="es-sk" data-cw="SQ">x²</button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">ˣ√</i></span>
            <button type="button" class="es-sk" data-cw="POW">x<sup>□</sup></button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">10ˣ</i></span>
            <button type="button" class="es-sk" data-cw="LOG">log</button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">eˣ</i></span>
            <button type="button" class="es-sk" data-cw="LN">ln</button>
          </div>

          <!-- Row 4 -->
          <div class="es-cell">
            <span class="es-lbls"><i class="y">∠</i> <i class="r">A</i></span>
            <button type="button" class="es-sk" data-cw="NEG">(-)</button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">←</i> <i class="r">B</i></span>
            <button type="button" class="es-sk" data-cw="DMS">° ′ ″</button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">Abs</i></span>
            <button type="button" class="es-sk" data-cw="ABS">hyp</button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">sin⁻¹</i></span>
            <button type="button" class="es-sk" data-cw="SIN">sin</button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">cos⁻¹</i></span>
            <button type="button" class="es-sk" data-cw="COS">cos</button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">tan⁻¹</i></span>
            <button type="button" class="es-sk" data-cw="TAN">tan</button>
          </div>

          <!-- Row 5 -->
          <div class="es-cell">
            <span class="es-lbls"><i class="y">STO</i></span>
            <button type="button" class="es-sk" data-cw="RCL">RCL</button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">←</i></span>
            <button type="button" class="es-sk" data-cw="ENG">ENG</button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">%</i></span>
            <button type="button" class="es-sk" data-cw="(">(</button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">,</i> <i class="r">X</i></span>
            <button type="button" class="es-sk" data-cw=")">)</button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="r">Y</i></span>
            <button type="button" class="es-sk" data-cw="SD">S⇔D</button>
          </div>
          <div class="es-cell">
            <span class="es-lbls"><i class="y">M−</i> <i class="r">M</i></span>
            <button type="button" class="es-sk" data-cw="M+">M+</button>
          </div>
        </div>

        <!-- Numpad with signature lime-green DEL / AC -->
        <div class="es-num-grid">
          <div class="es-cell"><span class="es-lbls"><i class="y">CONST</i></span><button type="button" class="es-nk" data-cw="7">7</button></div>
          <div class="es-cell"><span class="es-lbls"><i class="y">CONV</i></span><button type="button" class="es-nk" data-cw="8">8</button></div>
          <div class="es-cell"><span class="es-lbls"><i class="y">CLR</i></span><button type="button" class="es-nk" data-cw="9">9</button></div>
          <div class="es-cell"><span class="es-lbls"><i class="y">INS</i></span><button type="button" class="es-nk es-green" data-cw="DEL">DEL</button></div>
          <div class="es-cell"><span class="es-lbls"><i class="y">OFF</i></span><button type="button" class="es-nk es-green" data-cw="AC">AC</button></div>

          <div class="es-cell"><span class="es-lbls"><i class="y">MATRIX</i></span><button type="button" class="es-nk" data-cw="4">4</button></div>
          <div class="es-cell"><span class="es-lbls"><i class="y">VECTOR</i></span><button type="button" class="es-nk" data-cw="5">5</button></div>
          <div class="es-cell"><span class="es-lbls"></span><button type="button" class="es-nk" data-cw="6">6</button></div>
          <div class="es-cell"><span class="es-lbls"><i class="y">nPr</i></span><button type="button" class="es-nk es-op" data-cw="MUL">×</button></div>
          <div class="es-cell"><span class="es-lbls"><i class="y">nCr</i></span><button type="button" class="es-nk es-op" data-cw="DIV">÷</button></div>

          <div class="es-cell"><span class="es-lbls"><i class="y">STAT</i></span><button type="button" class="es-nk" data-cw="1">1</button></div>
          <div class="es-cell"><span class="es-lbls"><i class="y">CMPLX</i></span><button type="button" class="es-nk" data-cw="2">2</button></div>
          <div class="es-cell"><span class="es-lbls"><i class="y">BASE</i></span><button type="button" class="es-nk" data-cw="3">3</button></div>
          <div class="es-cell"><span class="es-lbls"><i class="y">Pol</i></span><button type="button" class="es-nk es-op" data-cw="+">+</button></div>
          <div class="es-cell"><span class="es-lbls"><i class="y">Rec</i></span><button type="button" class="es-nk es-op" data-cw="−">−</button></div>

          <div class="es-cell"><span class="es-lbls"><i class="y">Rnd</i></span><button type="button" class="es-nk" data-cw="0">0</button></div>
          <div class="es-cell"><span class="es-lbls"><i class="y">Ran#</i></span><button type="button" class="es-nk" data-cw=".">.</button></div>
          <div class="es-cell"><span class="es-lbls"><i class="y">π</i> <i class="r">e</i></span><button type="button" class="es-nk es-x10" data-cw="EXP">×10<sup>x</sup></button></div>
          <div class="es-cell"><span class="es-lbls"><i class="y">DRG▸</i></span><button type="button" class="es-nk es-ans" data-cw="Ans">Ans</button></div>
          <div class="es-cell"><span class="es-lbls"></span><button type="button" class="es-nk es-eq" data-cw="=">=</button></div>
        </div>
      </div>

      <div id="cw-body-conv" hidden>
        <div class="cw-conv">
          <label>تحويلات SI السريعة (Applied Mechanics • Sheet 1)</label>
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
          <button type="button" class="cw-send-btn" id="cw-conv-send">إرسال النتيجة للشاشة ↩</button>
        </div>
      </div>

      <div id="cw-body-hist" hidden>
        <div id="cw-hist-list" class="cw-hist-list">
          <p class="cw-empty">لسه مفيش عمليات محفوظة.</p>
        </div>
      </div>
    `;
    document.body.appendChild(panel);

    // Quick button inside Exam Modal header
    const examHead = document.querySelector('#exam-modal .dialog-head');
    if (examHead && !document.getElementById('cw-exam-btn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'cw-exam-btn';
      btn.className = 'r-btn cw-exam-btn';
      btn.innerHTML = '🧮 كاسيو 991';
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

    window.addEventListener('keydown', (e) => {
      if (!isOpen || activePane !== 'calc') return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      const k = e.key;
      if (/^[0-9.()]$/.test(k)) { e.preventDefault(); insertText(k); refreshDisplay(); }
      else if (k === 'x' || k === 'X') { e.preventDefault(); insertText('X'); refreshDisplay(); }
      else if (k === '+') { e.preventDefault(); insertText('+'); refreshDisplay(); }
      else if (k === '-') { e.preventDefault(); insertText('−'); refreshDisplay(); }
      else if (k === '*') { e.preventDefault(); insertText('×'); refreshDisplay(); }
      else if (k === '/') { e.preventDefault(); handleKey('FRAC'); }
      else if (k === '^') { e.preventDefault(); insertText('^'); refreshDisplay(); }
      else if (k === '=') { e.preventDefault(); handleKey('='); }
      else if (k === 'Enter') { e.preventDefault(); handleKey('='); }
      else if (k === 'Backspace') { e.preventDefault(); handleKey('DEL'); }
      else if (k === 'ArrowLeft') { e.preventDefault(); handleKey('LEFT'); }
      else if (k === 'ArrowRight') { e.preventDefault(); handleKey('RIGHT'); }
      else if (k === 'Escape') closePanel();
    });

    initConverter();
    refreshDisplay();
  }

  function refreshDisplay() {
    const exprEl = document.getElementById('cw-expr');
    const resEl = document.getElementById('cw-result');
    if (exprEl) exprEl.innerHTML = renderNaturalExpr(expr);
    if (resEl) resEl.innerHTML = renderResultHTML();

    document.getElementById('es-st-s')?.classList.toggle('on', shiftOn);
    document.getElementById('es-st-a')?.classList.toggle('on', alphaOn);
    document.getElementById('es-st-m')?.classList.toggle('on', Math.abs(memVal) > 1e-12);
    const dEl = document.getElementById('es-st-d');
    if (dEl) dEl.textContent = angleMode === 'DEG' ? 'D' : 'R';
    const xEl = document.getElementById('es-st-x');
    if (xEl) xEl.textContent = varX ? `X=${parseFloat(varX.toPrecision(4))}` : '';
  }

  function handleKey(k) {
    if (k === 'SHIFT') { shiftOn = !shiftOn; alphaOn = false; refreshDisplay(); return; }
    if (k === 'ALPHA') { alphaOn = !alphaOn; shiftOn = false; refreshDisplay(); return; }
    if (k === 'LEFT') { cursorPos = Math.max(0, cursorPos - 1); refreshDisplay(); return; }
    if (k === 'RIGHT') { cursorPos = Math.min(expr.length, cursorPos + 1); refreshDisplay(); return; }
    if (k === 'DOWN') {
      // If inside a fraction numerator (before '|'), jump directly into denominator!
      const barAfter = expr.indexOf('|', cursorPos);
      const endAfter = expr.indexOf('⟧', cursorPos);
      if (barAfter !== -1 && (endAfter === -1 || barAfter < endAfter)) {
        cursorPos = barAfter + 1;
      } else if (endAfter !== -1) {
        cursorPos = endAfter + 1;
      }
      refreshDisplay(); return;
    }
    if (k === 'UP') {
      // If inside a fraction denominator (after '|'), jump directly into numerator!
      const barBefore = expr.lastIndexOf('|', cursorPos - 1);
      const startBefore = expr.lastIndexOf('⟦', cursorPos - 1);
      if (barBefore !== -1 && startBefore !== -1 && barBefore > startBefore) {
        cursorPos = startBefore + 1;
        refreshDisplay(); return;
      }
      if (history.length) {
        expr = history[0].expr; cursorPos = expr.length;
        lastRawResult = history[0].val; justEvaluated = false; customMsg = '';
      }
      refreshDisplay(); return;
    }
    if (k === 'MODE') {
      angleMode = angleMode === 'DEG' ? 'RAD' : 'DEG';
      customMsg = angleMode === 'DEG' ? 'Mode: DEG' : 'Mode: RAD';
      refreshDisplay(); return;
    }
    if (k === 'AC') {
      expr = ''; cursorPos = 0; lastRawResult = null; customMsg = '';
      showFrac = false; engStep = 0; shiftOn = false; alphaOn = false; justEvaluated = false;
      refreshDisplay(); return;
    }
    if (k === 'DEL') {
      if (justEvaluated) { expr = ''; cursorPos = 0; justEvaluated = false; }
      else if (cursorPos > 0) {
        const ch = expr[cursorPos - 1];
        if (ch === '|' || ch === '⟦' || ch === '⟧') {
          // Remove empty fraction skeleton cleanly
          if (expr.slice(cursorPos - 1, cursorPos + 2) === '⟦|⟧') {
            expr = expr.slice(0, cursorPos - 1) + expr.slice(cursorPos + 2);
            cursorPos--;
          } else if (expr.slice(cursorPos - 2, cursorPos + 1) === '⟦|⟧') {
            expr = expr.slice(0, cursorPos - 2) + expr.slice(cursorPos + 1);
            cursorPos -= 2;
          } else if (expr.slice(cursorPos - 3, cursorPos) === '⟦|⟧') {
            expr = expr.slice(0, cursorPos - 3) + expr.slice(cursorPos);
            cursorPos -= 3;
          } else {
            cursorPos--; // just move cursor out of delimiter instead of corrupting structure
          }
        } else {
          expr = expr.slice(0, cursorPos - 1) + expr.slice(cursorPos);
          cursorPos--;
        }
      }
      customMsg = '';
      refreshDisplay(); return;
    }
    if (k === 'SD') {
      if (alphaOn) { insertText('Y'); alphaOn = false; refreshDisplay(); return; }
      if (lastRawResult !== null) { showFrac = !showFrac; customMsg = ''; }
      refreshDisplay(); return;
    }
    if (k === 'ENG') {
      if (lastRawResult !== null && lastRawResult !== 0) { engStep = (engStep + 1) % 4; showFrac = false; customMsg = ''; }
      refreshDisplay(); return;
    }
    if (k === 'RCL') {
      if (shiftOn) {
        try {
          const v = lastRawResult !== null ? lastRawResult : evalExpression(expr);
          if (Number.isFinite(v)) { varX = v; customMsg = `STO→X: ${formatNumber(v)}`; }
        } catch {}
        shiftOn = false;
      } else {
        insertText('M');
      }
      refreshDisplay(); return;
    }
    if (k === 'M+') {
      if (alphaOn) { insertText('M'); alphaOn = false; refreshDisplay(); return; }
      try {
        const v = lastRawResult !== null ? lastRawResult : evalExpression(expr);
        if (Number.isFinite(v)) {
          memVal += shiftOn ? -v : v;
          customMsg = shiftOn ? 'M− saved' : 'M+ saved';
        }
      } catch {}
      shiftOn = false; refreshDisplay(); return;
    }
    if (k === 'CALC') {
      if (alphaOn) { insertText('='); alphaOn = false; refreshDisplay(); return; }
      if (shiftOn) {
        // SOLVE equation for X!
        shiftOn = false;
        if (!expr.trim()) { customMsg = 'اكتب معادلة بـ X الأول'; refreshDisplay(); return; }
        const sol = solveEquation(expr, varX || 1);
        if (Number.isFinite(sol)) {
          varX = sol; lastRawResult = sol; lastAns = sol;
          customMsg = `X = ${formatNumber(sol)}`;
          history.unshift({ expr: `SOLVE: ${expr}`, val: sol, str: `X = ${formatNumber(sol)}` });
        } else {
          customMsg = "Can't Solve";
        }
        refreshDisplay(); return;
      }
      // CALC: ask for X value and evaluate
      const inp = window.prompt('أدخل قيمة X لحساب التعبير:', String(varX || 0));
      if (inp !== null && inp.trim() !== '') {
        const xv = parseFloat(inp);
        if (Number.isFinite(xv)) {
          varX = xv;
          try {
            const v = evalExpression(expr, varX);
            lastRawResult = v; lastAns = Number.isFinite(v) ? v : lastAns;
            customMsg = ''; showFrac = false;
          } catch { lastRawResult = NaN; }
        }
      }
      refreshDisplay(); return;
    }
    if (k === '=') {
      if (expr.includes('=') && expr.includes('X')) {
        const sol = solveEquation(expr, varX || 1);
        if (Number.isFinite(sol)) {
          varX = sol; lastRawResult = sol; lastAns = sol;
          customMsg = `X = ${formatNumber(sol)}`;
          history.unshift({ expr, val: sol, str: `X = ${formatNumber(sol)}` });
        } else {
          customMsg = "Can't Solve";
        }
        shiftOn = false; alphaOn = false; justEvaluated = true;
        refreshDisplay(); return;
      }
      try {
        const v = evalExpression(expr || String(lastAns));
        lastRawResult = v; engStep = 0; customMsg = '';
        if (typeof v === 'number' && Number.isFinite(v)) {
          lastAns = v;
          history.unshift({ expr: expr || String(lastAns), val: v, str: formatNumber(v) });
          if (history.length > 25) history.pop();
        }
        justEvaluated = true;
      } catch {
        lastRawResult = NaN; customMsg = '';
      }
      shiftOn = false; alphaOn = false;
      refreshDisplay(); return;
    }

    // Handle SHIFT/ALPHA modified inputs
    if (k === 'FRAC') {
      if (justEvaluated) {
        expr = '⟦Ans|⟧';
        cursorPos = expr.indexOf('|') + 1;
        justEvaluated = false;
      } else {
        const before = expr.slice(0, cursorPos);
        const after = expr.slice(cursorPos);
        const m = before.match(/((?:Ans|π|e|X|Y|\d+(?:\.\d+)?|\)))$/);
        if (m) {
          const num = m[1];
          const prefix = before.slice(0, before.length - num.length);
          expr = `${prefix}⟦${num}|⟧${after}`;
          cursorPos = `${prefix}⟦${num}|`.length;
        } else {
          expr = `${before}⟦|⟧${after}`;
          cursorPos = `${before}⟦`.length;
        }
      }
      customMsg = ''; engStep = 0;
    }
    else if (k === 'SQRT') insertText(shiftOn ? 'cbrt(' : '√(');
    else if (k === 'SQ') insertText(shiftOn ? '^3' : '^2');
    else if (k === 'POW') insertText(shiftOn ? '^(1/' : '^');
    else if (k === 'INV') insertText(shiftOn ? '!' : '^-1');
    else if (k === 'LOG' || k === 'LOG10') insertText(shiftOn ? '10^' : 'log(');
    else if (k === 'LN') insertText(shiftOn ? 'e^' : 'ln(');
    else if (k === 'SIN') insertText(shiftOn ? 'asin(' : 'sin(');
    else if (k === 'COS') insertText(shiftOn ? 'acos(' : 'cos(');
    else if (k === 'TAN') insertText(shiftOn ? 'atan(' : 'tan(');
    else if (k === 'ABS') insertText('Abs(');
    else if (k === 'NEG') insertText('−');
    else if (k === 'DMS') insertText('°');
    else if (k === 'EQ') insertText('=');
    else if (k === '(') insertText(shiftOn ? '%' : '(');
    else if (k === ')') insertText(alphaOn ? 'X' : (shiftOn ? ',' : ')'));
    else if (k === 'MUL') insertText(shiftOn ? 'P' : '×');
    else if (k === 'DIV') insertText(shiftOn ? 'C' : '÷');
    else if (k === 'EXP') insertText(alphaOn ? 'e' : (shiftOn ? 'π' : '×10^'));
    else if (k === '0' && shiftOn) insertText('0');
    else insertText(k);

    shiftOn = false;
    alphaOn = false;
    refreshDisplay();
  }

  function renderHistory() {
    const list = document.getElementById('cw-hist-list');
    if (!list) return;
    if (!history.length) { list.innerHTML = `<p class="cw-empty">لسه مفيش عمليات محفوظة.</p>`; return; }
    list.innerHTML = history.map((h, i) => `
      <button type="button" class="cw-hist-item" data-hi="${i}">
        <span class="cw-hi-expr" dir="ltr">${esc(h.expr)}</span>
        <strong class="cw-hi-val" dir="ltr">= ${esc(h.str)}</strong>
      </button>
    `).join('');
    list.querySelectorAll('[data-hi]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = history[parseInt(b.dataset.hi, 10)];
        if (!it) return;
        expr = String(it.val); cursorPos = expr.length;
        lastRawResult = it.val; customMsg = ''; justEvaluated = false;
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

    catSel.innerHTML = Object.entries(CONV_CATS).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join('');
    function populateUnits() {
      const keys = Object.keys(CONV_CATS[catSel.value].units);
      fromSel.innerHTML = keys.map((u) => `<option value="${u}">${u}</option>`).join('');
      toSel.innerHTML = keys.map((u, i) => `<option value="${u}" ${i === 1 ? 'selected' : ''}>${u}</option>`).join('');
      calcConv();
    }
    let lastConvVal = null;
    function calcConv() {
      const cat = CONV_CATS[catSel.value];
      const v = parseFloat(valInp.value);
      if (!Number.isFinite(v)) { outEl.textContent = '—'; lastConvVal = null; return; }
      const res = (v * cat.units[fromSel.value]) / cat.units[toSel.value];
      lastConvVal = res;
      outEl.textContent = formatNumber(res);
    }
    catSel.addEventListener('change', populateUnits);
    fromSel.addEventListener('change', calcConv);
    toSel.addEventListener('change', calcConv);
    valInp.addEventListener('input', calcConv);
    sendBtn.addEventListener('click', () => {
      if (lastConvVal === null) return;
      expr = String(parseFloat(lastConvVal.toPrecision(10))); cursorPos = expr.length;
      lastRawResult = lastConvVal; lastAns = lastConvVal; customMsg = ''; justEvaluated = false;
      document.querySelector('[data-cw-tab="calc"]')?.click();
      refreshDisplay();
    });
    populateUnits();
  }

  function openPanel() { isOpen = true; document.getElementById('cw-panel')?.classList.add('open'); document.getElementById('cw-fab')?.classList.add('active'); refreshDisplay(); }
  function closePanel() { isOpen = false; document.getElementById('cw-panel')?.classList.remove('open'); document.getElementById('cw-fab')?.classList.remove('active'); }
  function togglePanel() { isOpen ? closePanel() : openPanel(); }

  window.RSL_CALC = { open: openPanel, close: closePanel, toggle: togglePanel, _eval: evalExpression, _solve: solveEquation, _toFrac: toFraction };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectUI);
  else injectUI();
})();
