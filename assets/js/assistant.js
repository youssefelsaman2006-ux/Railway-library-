/* Railway Study Library — Hybrid Railway AI Assistant
 * Online mode:  Sends your question + relevant curriculum snippets to your free Cloudflare Worker
 *               (which calls Google Gemini API safely without exposing any API key on GitHub).
 * Offline mode: Automatically falls back to the built-in Arabic <-> English bilingual search across
 *               all 538 verified Q&As, 32 glossary terms, 11 formula cards, 7 subjects' files,
 *               and the official final exam schedule.
 */
(function () {
  'use strict';

  // >>> Paste your Cloudflare Worker URL here (e.g. 'https://railway-ai.YOURNAME.workers.dev') <<<
  const WORKER_URL = 'https://railway-ai.youssefelsaman2006.workers.dev';
  window.RSL_WORKER_URL = WORKER_URL;

  const U = window.RSL_UTILS || {
    esc: (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ))
  };
  const esc = U.esc;

  // Cross-lingual Arabic <-> English railway & mechanics concept bridge.
  const CONCEPT_MAP = [
    { keys: ['ديزل', 'مضخه حقن', 'مضخة حقن', 'حاقن', 'رشاش', 'بخاخ', 'diesel', 'injector', 'injection pump'], expand: ['diesel', 'injection', 'pump', 'injector', 'crdi'] },
    { keys: ['كومن ريل', 'common rail', 'crdi'], expand: ['common rail', 'crdi', '1500', '2500', 'ecu'] },
    { keys: ['مضخه دواره', 'مضخة دوارة', 'rotary', 'distributor'], expand: ['distributor', 'rotary', 'plunger', 'firing order'] },
    { keys: ['مضخه صف', 'مضخة صف', 'in-line', 'inline', 'jerk', 'helix'], expand: ['in-line', 'jerk', 'helical groove', 'plunger', 'barrel'] },
    { keys: ['سيتان', 'cetane', 'بtdc', 'btdc', 'atdc', 'tdc', 'bdc', 'soi'], expand: ['cetane', 'btdc', 'soi', 'ignition quality'] },
    { keys: ['طريق دائم', 'سكة حديد', 'سكه حديد', 'خط السكه', 'خط السكة', 'permanent way', 'track structure'], expand: ['permanent way', 'track', 'rails', 'sleepers', 'ballast'] },
    { keys: ['قضيب', 'قضبان', 'rail', 'rails'], expand: ['rail', 'rails', 'permanent way'] },
    { keys: ['فلنكه', 'فلنكات', 'عارضه', 'عوارض', 'فوارش', 'sleeper', 'sleepers', 'tie', 'ties'], expand: ['sleeper', 'sleepers', 'ties', 'concrete sleeper', 'wooden sleeper'] },
    { keys: ['زلط', 'صابوره', 'حصباء', 'بحص', 'ballast'], expand: ['ballast', 'track', 'formation', 'subgrade'] },
    { keys: ['جسور التربه', 'تأسيس', 'تربه', 'تحتيه', 'subgrade', 'formation'], expand: ['formation', 'subgrade', 'ballast'] },
    { keys: ['مقياس قياسي', 'مقياس السكه', 'اتساع السكه', 'gauge', '1435', 'ستاندرد جيدج'], expand: ['gauge', 'standard gauge', '1435', 'broad gauge', 'narrow gauge'] },
    { keys: ['رفع جانبي', 'الرفع الجانبي', 'ارتفاع خارجي', 'كانت', 'cant', 'superelevation', 'سوبر اليفيشن'], expand: ['cant', 'superelevation', 'cant deficiency', 'equilibrium cant', 'curve'] },
    { keys: ['قضيب ملحوم طويل', 'قضبان ملحومه طويله', 'ملحوم طويل', 'lwr', 'long welded'], expand: ['lwr', 'long welded rail', 'breathing length', 'anchor length', 'sej'] },
    { keys: ['قضيب ملحوم مستمر', 'قضبان ملحومه مستمره', 'ملحوم مستمر', 'cwr', 'continuous welded'], expand: ['cwr', 'continuous welded rail', 'thermal stress', 'buckling', 'stress free'] },
    { keys: ['قضيب ملحوم', 'قضبان ملحومه', 'welded rail', 'welded track'], expand: ['lwr', 'cwr', 'welded', 'welding', 'thermal stress'] },
    { keys: ['طول التنفس', 'تنفس القضيب', 'breathing length', 'breathing'], expand: ['breathing length', 'lwr', 'expansion', 'sej'] },
    { keys: ['طول التثبيت', 'تثبيت', 'anchor length', 'anchor'], expand: ['anchor length', 'lwr', 'fixed zone'] },
    { keys: ['وصلة تمدد', 'وصله تمدد', 'فواصل التمدد', 'فاصل تمدد', 'sej', 'expansion joint', 'switch expansion'], expand: ['sej', 'switch expansion joint', 'expansion', 'gap', 'breathing'] },
    { keys: ['قضبان تهدئه', 'قضيب تهدئه', 'قضبان فصل', 'buffer rail', 'buffer rails'], expand: ['buffer rail', 'buffer rails', 'lwr'] },
    { keys: ['وصلة قضبان', 'وصله قضبان', 'وصلة سمكه', 'فيش بليت', 'fish plate', 'fishplate'], expand: ['fish plate', 'fishplate', 'joint', 'slotted', 'compromise', 'joggled'] },
    { keys: ['وصلة توفيقيه', 'وصله توفيقيه', 'compromise'], expand: ['compromise fish plate', 'fish plate'] },
    { keys: ['وصلة طوارئ', 'وصله طوارئ', 'joggled'], expand: ['joggled fish plate', 'emergency', 'crack'] },
    { keys: ['ثقوب مسامير', 'ثقب بيضاوي', 'بيضاويه', 'slotted bolt'], expand: ['slotted bolt holes', 'bolt', 'expansion'] },
    { keys: ['زحف القضبان', 'زحف القضيب', 'زحف', 'creep', 'rail creep'], expand: ['rail creep', 'creep', 'longitudinal'] },
    { keys: ['كلبس', 'مشبك', 'تثبيت مرن', 'fastening', 'elastic clip', 'pandrol', 'clip'], expand: ['elastic rail clip', 'clip', 'fastening', 'pandrol', 'pad'] },
    { keys: ['وساده مطاطيه', 'وسادة مطاطية', 'باد', 'rubber pad', 'rail pad'], expand: ['rubber rail pad', 'pad', 'insulation', 'damping'] },
    { keys: ['دائره التراك', 'دائرة التراك', 'اشارات', 'إشارات', 'track circuit', 'signaling'], expand: ['track circuit', 'insulation', 'signal', 'signaling'] },
    { keys: ['اختبار السقوط', 'فحص السقوط', 'سقوط بالثقل', 'تاب تست', 'falling weight', 'tup test', 'tup'], expand: ['falling weight', 'tup test', 'impact', 'rail test'] },
    { keys: ['اختبار الشد', 'فحص الشد', 'مقاومه الشد', 'tensile test', 'tensile'], expand: ['tensile test', 'yield strength', 'ultimate tensile', 'uts', 'elongation'] },
    { keys: ['اجهاد الخضوع', 'إجهاد الخضوع', 'خضوع', 'yield strength', 'yield'], expand: ['yield strength', 'yield', 'tensile'] },
    { keys: ['اقصي مقاومه شد', 'أقصى مقاومة شد', 'uts', 'ultimate tensile'], expand: ['ultimate tensile strength', 'uts', 'tensile'] },
    { keys: ['اختبار المطرقه', 'فحص المطرقه', 'شاكوش', 'hammer test', 'hammer'], expand: ['hammer test', 'hammer', 'loose'] },
    { keys: ['موجات فوق صوتيه', 'الموجات فوق الصوتيه', 'التراسونيك', 'فحص غير اتلافي', 'ultrasonic', 'ndt', 'flaw'], expand: ['ultrasonic', 'flaw detection', 'ndt', 'defect', 'internal crack'] },
    { keys: ['عيوب القضبان', 'كسر القضيب', 'شروخ', 'انبعاج', 'التواء', 'defect', 'buckling', 'crack'], expand: ['buckling', 'defect', 'crack', 'flaw', 'thermal stress'] },
    { keys: ['لحام', 'الومينوثيرميك', 'ثيرميت', 'ومضي', 'welding', 'thermit', 'flash butt', 'aluminothermic'], expand: ['welding', 'weld', 'aluminothermic', 'thermit', 'flash butt'] },
    { keys: ['اجهاد حراري', 'إجهاد حراري', 'تمدد حراري', 'حراره', 'thermal stress', 'temperature'], expand: ['thermal stress', 'temperature', 'expansion', 'buckling', 'stress free'] },
    { keys: ['اختبار التجميع', 'تجميع', 'assembly'], expand: ['assembly', 'testing', 'inspection'] },
    { keys: ['صيانه', 'صيانة', 'اغلاق المسار', 'إغلاق المسار', 'possession', 'maintenance'], expand: ['possession', 'maintenance window', 'maintenance'] },
    { keys: ['سرعه قصوي', 'سرعة قصوى', 'اقصي سرعه', 'أقصى سرعة', 'crest speed', 'vm'], expand: ['crest speed', 'maximum speed', 'vm', 'speed'] },
    { keys: ['سرعه متوسطه', 'سرعة متوسطة', 'متوسط السرعه', 'average speed', 'va'], expand: ['average speed', 'va', 'stop', 'speed'] },
    { keys: ['سرعه الجدول', 'سرعة الجدول', 'schedule speed', 'vs'], expand: ['schedule speed', 'vs', 'stop time', 'station'] },
    { keys: ['استهلاك الطاقه', 'استهلاك الطاقة', 'طاقه نوعيه', 'sec', 's.e.c', 'specific energy'], expand: ['specific energy consumption', 's.e.c', 'energy', 'traction'] },
    { keys: ['قطارات سريعه', 'قطار سريع', 'سكك سريعه', 'hsr', 'high speed', 'تحديث السكك', 'modernization'], expand: ['high speed', 'hsr', 'modernization', 'track geometry'] },
    { keys: ['منحني', 'منحنيات', 'قوس', 'منحني انتقالي', 'curve', 'curves', 'transition'], expand: ['curve', 'transition curve', 'cant', 'radius', 'centrifugal'] },
    { keys: ['ميل', 'ميول', 'انحدار', 'gradient', 'grade', 'slope'], expand: ['gradient', 'ruling gradient', 'grade', 'resistance'] },
    { keys: ['مقاومه القطار', 'مقاومة القطار', 'قوه الجر', 'جر', 'resistance', 'tractive', 'traction', 'braking', 'فرمله', 'فرامل'], expand: ['resistance', 'tractive', 'traction', 'braking', 'acceleration', 'train movement'] },
    { keys: ['تفريعه', 'تحويله', 'مفتاح', 'turnout', 'switch', 'crossing', 'points'], expand: ['turnout', 'switch', 'crossing', 'points'] },
    { keys: ['ينزل من القطار', 'نزول', 'disembark', 'alighting'], expand: ['disembark', 'board', 'platform', 'passenger'] },
    { keys: ['وحدات', 'تحويل وحدات', 'نظام دولي', 'units', 'conversion'], expand: ['units', 'si', 'conversion', 'applied mechanics', 'شيت 1'] },
    { keys: ['مفاهيم اساسيه', 'مفاهيم أساسية', 'كميات قياسيه', 'متجهات', 'scalar', 'vector', 'basic concepts'], expand: ['vector', 'scalar', 'applied mechanics', 'شيت 2'] },
    { keys: ['قوانين القوي', 'قوانين القوى', 'محصله', 'اتزان', 'لامي', 'تحليل قوي', 'forces', 'equilibrium', 'resultant', 'lami'], expand: ['force', 'resultant', 'equilibrium', 'law', 'applied mechanics', 'شيت 3'] },
    { keys: ['عزم', 'عزوم', 'ازدواج', 'فاريجنون', 'moment', 'moments', 'couple', 'torque', 'varignon'], expand: ['moment', 'couple', 'varignon', 'applied mechanics', 'شيت 4'] },
    { keys: ['مركز الثقل', 'مركز ثقل', 'سنترويد', 'cg', 'c.g', 'center of gravity', 'centroid'], expand: ['center of gravity', 'centroid', 'c.g', 'cg', 'شيت 5'] },
    { keys: ['احتكاك', 'قوه الاحتكاك', 'friction'], expand: ['friction', 'coefficient', 'static', 'kinetic'] },
    { keys: ['انجليزي', 'إنجليزي', 'انجلش', 'قواعد', 'ميدترم انجليزي', 'english'], expand: ['english', 'midterm', 'grammar'] }
  ];

  const EXAM_TRIGGER = ['امتحان', 'امتحانات', 'امتي', 'إمتى', 'موعد', 'مواعيد', 'جدول', 'لجنه', 'لجنة', 'قاعه', 'قاعة', 'exam', 'schedule', 'date', 'final'];
  const FORMULA_TRIGGER = ['قانون', 'قوانين', 'معادله', 'معادلة', 'صيغه', 'صيغة', 'حساب', 'formula', 'equation', 'rule'];

  const EXAM_INFO = {
    'applied-mechanics': { date: 'الإثنين 28/12/2026', time: '1:00 – 3:00 م', hall: 'H1A (1–125) • Lib A (126–200) • R:A 101 (201–209)', ar: 'الميكانيكا التطبيقية' },
    'modernization': { date: 'الأربعاء 30/12/2026', time: '10:00 ص – 12:00 م', hall: 'H1A + 101', ar: 'تحديث السكك الحديدية والقطارات السريعة' },
    'assembly-testing': { date: 'الإثنين 4/1/2027', time: '1:00 – 3:00 م', hall: 'H1A (1–125) • Lib A (126–200) • R:A 101 (201–209)', ar: 'أنواع واختبارات التجميع' },
    'testing-track': { date: 'الإثنين 11/1/2027', time: '1:00 – 3:00 م', hall: 'H1A (1–125) • Lib A (126–200) • R:A 101 (201–209)', ar: 'اختبارات السكة الحديدية' },
    'english-2': { date: 'الأربعاء 13/1/2027', time: '10:00 ص – 12:00 م', hall: 'H1A (1–125) • Lib A (126–200) • R:A 101 (201–209)', ar: 'اللغة الإنجليزية 2' },
    'modern-welded': { date: 'الإثنين 18/1/2027', time: '1:00 – 3:00 م', hall: 'H1A (1–125) • Lib A (126–200) • R:A 101 (201–209)', ar: 'السكك الملحومة الحديثة' }
  };

  const QUICK_CHIPS = [
    'زحف القضبان',
    'وصلة التمدد',
    'الرفع الجانبي',
    'الفلنكات',
    'اختبار السقوط',
    'مركز الثقل',
    'مواعيد الامتحانات'
  ];

  const STOP = new Set([
    'ما', 'هو', 'هي', 'هم', 'في', 'من', 'على', 'عن', 'ايه', 'إيه', 'يعني', 'ازاي', 'إزاي', 'ليه', 'علشان', 'عشان', 'الي', 'اللي',
    'ده', 'دي', 'دول', 'ممكن', 'قولي', 'قلي', 'اشرحلي', 'اشرح', 'عايز', 'اعرف', 'فهمني', 'بتاع', 'بتاعة', 'او', 'أو', 'و',
    'الفرق', 'بين', 'معنى', 'تعريف', 'فايدة', 'فائدة', 'وظيفة', 'استخدام', 'امتى', 'إمتى', 'فين', 'كام', 'هل', 'لا', 'مش',
    'what', 'is', 'are', 'was', 'were', 'the', 'of', 'in', 'to', 'a', 'an', 'how', 'why', 'for', 'and', 'or', 'on', 'at', 'by', 'with', 'explain', 'define', 'difference', 'between', 'tell', 'me', 'about'
  ]);

  function normalize(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/[^\w\u0600-\u06FF\s\.]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stripArPrefix(tok) {
    if (/^[\u0600-\u06FF]+$/.test(tok)) {
      if (tok.length > 4 && /^(وال|بال|كال|لال|فال)/.test(tok)) return tok.slice(3);
      if (tok.length > 3 && tok.startsWith('ال')) return tok.slice(2);
      if (tok.length > 4 && (tok.startsWith('و') || tok.startsWith('ب') || tok.startsWith('ل'))) return tok.slice(1);
    }
    return tok;
  }

  function stemToken(tok) {
    const t = stripArPrefix(tok);
    if (/^[a-z]+$/.test(t) && t.length > 4) {
      if (t.endsWith('ies')) return t.slice(0, -3) + 'y';
      if (t.endsWith('ing')) return t.slice(0, -3);
      if (t.endsWith('es') && /(ches|shes|sses|xes|zes)$/.test(t)) return t.slice(0, -2);
      if (t.endsWith('s') && !t.endsWith('ss')) return t.slice(0, -1);
    }
    return t;
  }

  function tokenize(q) {
    const raw = normalize(q).split(' ').filter((t) => t.length > 1);
    const out = [];
    for (const t of raw) {
      if (STOP.has(t)) continue;
      const st = stemToken(t);
      if (STOP.has(st)) continue;
      out.push(t);
      if (st !== t && st.length > 1) out.push(st);
    }
    return [...new Set(out)];
  }

  function expandQuery(query) {
    const qNorm = normalize(query);
    const qNoAl = qNorm.split(' ').map(stripArPrefix).join(' ');
    const baseTokens = tokenize(query);
    const expandedPhrases = new Set();
    const expandedTokens = new Set();

    for (const entry of CONCEPT_MAP) {
      let matched = false;
      for (const k of entry.keys) {
        const kn = normalize(k);
        const kNoAl = kn.split(' ').map(stripArPrefix).join(' ');
        if (
          (kn.length >= 2 && qNorm.includes(kn)) ||
          (kNoAl.length >= 3 && qNoAl.includes(kNoAl))
        ) {
          matched = true;
          break;
        }
      }
      if (matched) {
        for (const ex of entry.expand) {
          const exn = normalize(ex);
          expandedPhrases.add(exn);
          for (const tok of exn.split(' ')) {
            if (tok.length > 1 && !STOP.has(tok)) {
              expandedTokens.add(tok);
              expandedTokens.add(stemToken(tok));
            }
          }
        }
      }
    }

    return {
      rawNorm: qNorm,
      tokens: baseTokens,
      expandedPhrases: [...expandedPhrases],
      expandedTokens: [...expandedTokens]
    };
  }

  function scoreText(text, exp) {
    const hay = normalize(text);
    if (!hay) return 0;
    let score = 0;
    if (exp.rawNorm.length >= 3 && hay.includes(exp.rawNorm)) score += 14;
    for (const tok of exp.tokens) {
      if (tok.length >= 2 && hay.includes(tok)) score += 4;
    }
    for (const ph of exp.expandedPhrases) {
      if (ph.length >= 3 && hay.includes(ph)) score += 8;
    }
    for (const tok of exp.expandedTokens) {
      if (tok.length >= 3 && hay.includes(tok)) score += 2.5;
    }
    return score;
  }

  function buildAnswer(query) {
    const exp = expandQuery(query);
    if (!exp.tokens.length && !exp.expandedTokens.length && exp.rawNorm.length < 2) {
      return {
        hits: [],
        expanded: [],
        note: 'اكتب سؤالك بالعربي أو بالإنجليزي (مثلاً: «يعني ايه زحف القضيب؟» أو «الفرق بين السرعة المتوسطة وسرعة الجدول» أو «مواعيد الامتحانات» أو «SEJ»).'
      };
    }

    const hits = [];
    const data = window.STUDY_DATA || { subjects: [] };
    const isExamQuery = EXAM_TRIGGER.some((k) => exp.rawNorm.includes(normalize(k)));
    const isFormulaQuery = FORMULA_TRIGGER.some((k) => exp.rawNorm.includes(normalize(k)));

    if (isExamQuery) {
      let specificCount = 0;
      for (const s of data.subjects) {
        const info = EXAM_INFO[s.id];
        if (!info) continue;
        const subjMatch = scoreText(`${s.enTitle} ${info.ar} ${s.id}`, exp);
        if (subjMatch > 0) {
          specificCount++;
          hits.push({
            score: 30 + subjMatch,
            kind: 'موعد امتحان رسمي',
            title: `${s.enTitle} — ${info.ar}`,
            body: `📅 ${info.date}\n🕐 ${info.time}\n📍 ${info.hall}`,
            source: 'Final exam level 3.pdf'
          });
        }
      }
      if (specificCount === 0) {
        const lines = data.subjects
          .filter((s) => EXAM_INFO[s.id])
          .map((s) => `• ${s.enTitle}: ${EXAM_INFO[s.id].date} (${EXAM_INFO[s.id].time})`)
          .join('\n');
        hits.push({
          score: 32,
          kind: 'جدول الامتحانات الرسمي',
          title: 'مواعيد امتحانات الفاينال — ترم أول 2026–2027',
          body: lines,
          source: 'Final exam level 3.pdf'
        });
      }
    }

    const gloss = window.RAILWAY_GLOSSARY || [];
    for (const g of gloss) {
      const sc = scoreText(`${g.en} ${g.ar} ${g.def} ${(g.related || []).join(' ')}`, exp);
      if (sc >= 3.5) {
        hits.push({
          score: sc + 6,
          kind: 'تعريف موثّق',
          title: `${g.en} — ${g.ar}`,
          body: g.def,
          source: g.source
        });
      }
    }

    for (const s of data.subjects) {
      for (const f of (s.formulas || [])) {
        const itemsTxt = (f.items || []).map((it) => {
          if (typeof it === 'string') return it;
          return `${it.name || it.label || ''}: ${it.eq || it.formula || ''} ${it.desc || it.note || ''}`;
        }).join('\n');
        const sc = scoreText(`${f.tag || ''} ${f.title || ''} ${itemsTxt} ${s.enTitle}`, exp);
        if (sc >= 4 || (isFormulaQuery && sc >= 2.5)) {
          hits.push({
            score: sc + (isFormulaQuery ? 5 : 1),
            kind: `قوانين • ${s.enTitle}`,
            title: f.title || f.tag || 'قوانين المادة',
            body: itemsTxt.slice(0, 420) + (itemsTxt.length > 420 ? '…' : ''),
            source: f.tag || s.enTitle
          });
        }
      }
    }

    for (const s of data.subjects) {
      for (const q of (s.questions || [])) {
        const correctOpt = q.options && q.options[q.ans] ? q.options[q.ans] : '';
        const sc = scoreText(`${q.q} ${correctOpt} ${q.idea || ''} ${q.sheet || ''} ${s.enTitle}`, exp);
        if (sc >= 4) {
          hits.push({
            score: sc,
            kind: `سؤال موثّق • ${s.enTitle}`,
            title: q.q,
            body: `✅ الإجابة: ${correctOpt}${q.idea ? `\n💡 ${q.idea}` : ''}`,
            source: q.sheet || s.enTitle
          });
        }
      }
      for (const grp of ['headlineDocs', 'lectures', 'assignments']) {
        for (const it of (s[grp] || [])) {
          const sc = scoreText(`${it.title || ''} ${it.ar || ''} ${it.pdfUrl || ''} ${s.enTitle}`, exp);
          if (sc >= 4) {
            hits.push({
              score: sc - 1,
              kind: `ملف • ${s.enTitle}`,
              title: it.title,
              body: it.ar || 'اضغط لفتح الملف مباشرة جوّه الموقع.',
              source: grp === 'assignments' ? 'شيت / بنك أسئلة' : 'ملف / محاضرة',
              item: it,
              subjId: s.id
            });
          }
        }
      }
    }

    hits.sort((a, b) => b.score - a.score);
    const seen = new Set();
    const finalHits = [];
    for (const h of hits) {
      const key = `${h.kind}|${normalize(h.title).slice(0, 48)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      finalHits.push(h);
      if (finalHits.length >= 6) break;
    }

    return { hits: finalHits, expanded: exp.expandedPhrases.slice(0, 4) };
  }


  /* -------- Full-Text RAG Engine across ALL 80 Indexed Files (962 pages/slides) -------- */
  let docsIndexLoading = null;
  function ensureDocsIndexLoaded() {
    if (Array.isArray(window.RSL_DOCS_INDEX)) return Promise.resolve(window.RSL_DOCS_INDEX);
    if (docsIndexLoading) return docsIndexLoading;
    docsIndexLoading = new Promise((resolve) => {
      const sc = document.createElement('script');
      sc.src = 'assets/js/docs-index.js';
      sc.async = true;
      sc.onload = () => resolve(window.RSL_DOCS_INDEX || []);
      sc.onerror = () => resolve([]);
      document.head.appendChild(sc);
    });
    return docsIndexLoading;
  }

  const SUBJ_ALIASES = {
    'applied-mechanics': ['ابلايد', 'أبلايد', 'applied', 'mechanics', 'ميكانيكا تطبيقية', 'مركز الثقل', 'عزوم', 'قوى', 'سي جي', 'cg', 'moment', 'couple', 'si unit'],
    'modernization': ['مودرنزيشن', 'modernization', 'تحديث', 'hsr', 'كهرباء', 'جر كهرب', 'قطار سريع', 'بانتوغراف', 'catenary', 'traction'],
    'diesel-injection': ['ديزل', 'diesel', 'حقن', 'مضخه', 'مضخة', 'حاقن', 'فلاتر', 'كومن ريل', 'common rail', 'injector', 'pump'],
    'modern-welded': ['ملحوم', 'ملحومة', 'welded', 'lwr', 'حديثة', 'فلنكات', 'sleeper', 'قضيب', 'سبايك', 'temperature', 'stabilizer'],
    'testing-track': ['اختبارات السكة', 'اختبارات السكك', 'testing', 'شد', 'tensile', 'tup', 'hammer', 'falling weight', 'ndt'],
    'assembly-testing': ['تجميع', 'تجميعات', 'assembly', 'ربط', 'fastening', 'bearing plate', 'insulated joint', 'fishplate'],
    'english-2': ['انجليزي', 'إنجليزي', 'english', 'prep', 'luggage', 'chart', 'graph', 'ielts']
  };

  function normArEn(s) {
    return String(s || '').toLowerCase()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[\u064B-\u065F]/g, '');
  }

  function convertArabicDigits(s) {
    return String(s || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  }

  function parseWordNumber(q) {
    const t = convertArabicDigits(normArEn(q));
    const map = [
      [/\b(خمسه|خامس|الخامس|5)\b/, '5'],
      [/\b(اربعه|رابع|الرابع|4)\b/, '4'],
      [/\b(تلاته|ثلاثه|ثالث|الثالث|3)\b/, '3'],
      [/\b(اتنين|اثنين|تاني|ثاني|الثاني|2)\b/, '2'],
      [/\b(واحد|اول|الأول|الاول|1)\b/, '1'],
      [/\b(سته|سادس|السادس|6)\b/, '6'],
      [/\b(سبعه|سابع|السابع|7)\b/, '7'],
      [/\b(تمانيه|ثمانيه|ثامن|الثامن|8)\b/, '8'],
      [/\b(تسعه|تاسع|التاسع|9)\b/, '9'],
    ];
    for (const [rx, num] of map) {
      if (rx.test(t)) return num;
    }
    return null;
  }

  function searchFullDocs(rawQuery) {
    const idx = window.RSL_DOCS_INDEX || [];
    if (!idx.length) return [];
    const qNorm = convertArabicDigits(normArEn(rawQuery));

    // 1. Detect requested subject(s)
    const matchedSubjs = new Set();
    for (const [sid, aliases] of Object.entries(SUBJ_ALIASES)) {
      if (aliases.some((a) => qNorm.includes(normArEn(a)))) matchedSubjs.add(sid);
    }

    // 2. Detect file type & number (e.g., "اسايمنت رقم 5" / "شيت 2" / "محاضره 3")
    const wantsAssign = /(اسايمنت|أسايمنت|شيت|sheet|assignment|tutorial|solved|حل)/.test(qNorm);
    const wantsLec = /(محاضر|لكتشر|lecture|lec\b|درس)/.test(qNorm);
    const wantsSum = /(ملخص|مراجعه|مراجعة|summary|revision|final rev|cheat)/.test(qNorm);
    const targetNum = parseWordNumber(rawQuery);

    // Build tokens for keyword scoring across all pages
    const stop = new Set(['في', 'من', 'على', 'عن', 'هو', 'هي', 'دي', 'ده', 'رقم', 'ماده', 'مادة', 'عايز', 'عايزك', 'تشرح', 'تشرحلي', 'اشرح', 'اشرحلي', 'موجود', 'موجوده', 'موجودة', 'ايه', 'إيه', 'the', 'and', 'for', 'with', 'what', 'how', 'that', 'this']);
    const tokens = qNorm.split(/[^a-z0-9\u0621-\u064A]+/).filter((w) => w.length >= 2 && !stop.has(w));

    const fileScores = [];
    for (const doc of idx) {
      let score = 0;
      const fnLow = normArEn(doc.n);
      const pathLow = normArEn(doc.p);

      // Subject bonus
      if (matchedSubjs.size && matchedSubjs.has(doc.s)) score += 35;

      // Exact assignment / sheet / lecture / summary targeting!
      if (wantsAssign && /(assignment|sheet|sh\d|_asg|solved|ex\d)/.test(pathLow)) score += 40;
      if (wantsLec && /(lecture|_l\d|^\d_|lec\d|_sec\d)/.test(fnLow)) score += 35;
      if (wantsSum && /(summary|sum|rev|cheat|comparisons)/.test(fnLow)) score += 30;

      // Number match inside filename (e.g. Assignment_5.pdf when user says 5)
      if (targetNum) {
        const numRx = new RegExp(`(^|[^0-9])${targetNum}([^0-9]|$)`);
        if (numRx.test(fnLow)) {
          score += 55;
          if (wantsAssign && /(assignment|sheet|sh|asg)/.test(pathLow)) score += 60;
          if (wantsLec && /(lecture|_l\d|^\d_)/.test(fnLow)) score += 50;
        }
      }

      // If exact file strongly matched, grab its FIRST 4 pages (so ALL problems in Assignment 5 are sent verbatim!)
      if (score >= 90) {
        fileScores.push({
          score,
          doc,
          pages: doc.g.slice(0, 4)
        });
        continue;
      }

      // Otherwise score individual pages by keyword overlap
      const scoredPages = [];
      for (const [pgNum, pgText] of doc.g) {
        const tLow = normArEn(pgText);
        let pScore = 0;
        for (const tk of tokens) {
          if (tLow.includes(tk)) pScore += tk.length >= 4 ? 5 : 2;
        }
        if (pScore > 0) scoredPages.push([pScore, pgNum, pgText]);
      }
      scoredPages.sort((a, b) => b[0] - a[0]);
      if (scoredPages.length) {
        const topScore = scoredPages[0][0] + score;
        fileScores.push({
          score: topScore,
          doc,
          pages: scoredPages.slice(0, 2).map((p) => [p[1], p[2]])
        });
      } else if (score >= 55) {
        fileScores.push({ score, doc, pages: doc.g.slice(0, 2) });
      }
    }

    fileScores.sort((a, b) => b.score - a.score);
    return fileScores.slice(0, 3);
  }

  function formatFullDocContext(docMatches) {
    if (!docMatches.length) return '';
    return docMatches.map((m) => {
      const head = `=== ملف: ${m.doc.n} (المسار: ${m.doc.p} | المادة: ${m.doc.s}) ===`;
      const body = m.pages.map(([pg, txt]) => `[صفحة ${pg}]\n${txt}`).join('\n\n');
      return `${head}\n${body}`;
    }).join('\n\n').slice(0, 14000);
  }

  function formatContext(hits) {
    return (hits || []).slice(0, 5).map((h, idx) => (
      `[${idx + 1}] (${h.kind}) ${h.title}\n${h.body}\nالمصدر: ${h.source}`
    )).join('\n\n');
  }

  function cleanLatex(raw) {
    let s = String(raw || '');
    // Remove LaTeX block/inline delimiters ($$, $, \[, \], \(, \))
    s = s.replace(/\\\[/g, '').replace(/\\\]/g, '')
         .replace(/\\\(/g, '').replace(/\\\)/g, '');
    s = s.replace(/\$\$/g, '').replace(/\$/g, '');

    function readBraced(str, startIdx) {
      while (startIdx < str.length && /\s/.test(str[startIdx])) startIdx++;
      if (str[startIdx] !== '{') return null;
      let depth = 0, i = startIdx;
      for (; i < str.length; i++) {
        if (str[i] === '{') depth++;
        else if (str[i] === '}') {
          depth--;
          if (depth === 0) return { inner: str.slice(startIdx + 1, i), end: i + 1 };
        }
      }
      return null;
    }
    // Replace \frac{A}{B} (even with nested subscripts/braces) -> [كسر: A | B]
    for (let pass = 0; pass < 3; pass++) {
      let m = /\\(?:d|t)?frac\s*\{/.exec(s);
      if (!m) break;
      const g1 = readBraced(s, m.index + m[0].length - 1);
      if (!g1) break;
      const g2 = readBraced(s, g1.end);
      if (!g2) break;
      s = s.slice(0, m.index) + '[كسر: ' + g1.inner.trim() + ' | ' + g2.inner.trim() + ']' + s.slice(g2.end);
    }
    // Replace \sqrt{A} (even when A contains [كسر: ...]) -> √(A)
    for (let pass = 0; pass < 3; pass++) {
      let m = /\\sqrt\s*\{/.exec(s);
      if (!m) break;
      const g1 = readBraced(s, m.index + m[0].length - 1);
      if (!g1) break;
      s = s.slice(0, m.index) + '√(' + g1.inner.trim() + ')' + s.slice(g1.end);
    }
    // Text/formatting wrappers
    s = s.replace(/\\(?:text|mathrm|mathbf|mathit|operatorname)\s*\{([^{}]+)\}/g, '$1');
    s = s.replace(/\\(?:left|right|big|Big|quad|qquad|,|;|!)/g, ' ');
    // Accents
    s = s.replace(/\\bar\s*\{([^{}]+)\}/g, '$1̄');
    s = s.replace(/\\bar\s*([A-Za-z])/g, '$1̄');
    s = s.replace(/\\vec\s*\{([^{}]+)\}/g, '$1⃗');
    s = s.replace(/\\hat\s*\{([^{}]+)\}/g, '$1̂');
    s = s.replace(/\\sqrt\s*([0-9A-Za-z]+)/g, '√$1');
    // Common symbols
    const syms = [
      [/\\times/g, '×'], [/\\div/g, '÷'], [/\\cdot/g, '·'], [/\\pm/g, '±'],
      [/\\Sigma|\\sum/g, 'Σ'], [/\\Delta/g, 'Δ'], [/\\Omega/g, 'Ω'],
      [/\\alpha/g, 'α'], [/\\beta/g, 'β'], [/\\gamma/g, 'γ'], [/\\delta/g, 'δ'],
      [/\\theta/g, 'θ'], [/\\pi/g, 'π'], [/\\rho/g, 'ρ'], [/\\eta/g, 'η'],
      [/\\mu/g, 'µ'], [/\\sigma/g, 'σ'], [/\\omega/g, 'ω'], [/\\lambda/g, 'λ'],
      [/\\phi/g, 'φ'], [/\\varepsilon|\\epsilon/g, 'ε'],
      [/\\approx/g, '≈'], [/\\neq|\\ne/g, '≠'], [/\\leq|\\le/g, '≤'], [/\\geq|\\ge/g, '≥'],
      [/\\propto/g, '∝'], [/\\infty/g, '∞'], [/\\degree|\^\\circ/g, '°'],
      [/\\Rightarrow|\\implies/g, '⇒'], [/\\rightarrow|\\to/g, '→'],
      [/\\leftarrow/g, '←'], [/\\%/g, '%']
    ];
    for (const [rx, rep] of syms) s = s.replace(rx, rep);
    // Clean any leftover unknown backslash command while keeping its text
    s = s.replace(/\\([A-Za-z]+)/g, '$1');
    return s;
  }

  function renderSimpleMarkdown(text) {
    if (window.RSL_UTILS && typeof window.RSL_UTILS.formatRichMath === 'function') {
      return window.RSL_UTILS.formatRichMath(text);
    }
    let out = esc(cleanLatex(text).replace(/^[ \t]*#{1,6}[ \t]+/gm, ''));
    out = out.replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>').replace(/\*/g, '');
    out = out.replace(/\[كسر:\s*([^|\]]+?)\s*\|\s*([^\]]+?)\s*\]/g, (m, num, den) => (
      '<span class="rsl-frac" dir="ltr"><span class="rsl-num">' + num.trim() + '</span><span class="rsl-den">' + den.trim() + '</span></span>'
    ));
    return out;
  }

    // Matching minimalist Gemini/Claude-style SVG icons
  const ICON_CAMERA = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3.5"/></svg>`;
  const ICON_MIC = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5 10.5v1a7 7 0 0 0 14 0v-1"/><path d="M12 18.5v3"/><path d="M8.5 21.5h7"/></svg>`;
  const ICON_STOP = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.6"/></svg>`;
  const ICON_CLOSE = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;
  const ICON_SEND = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>`;

  function injectStyles() {
    if (document.getElementById('rsl-ai-styles')) return;
    const style = document.createElement('style');
    style.id = 'rsl-ai-styles';
    style.textContent = `
      .rsl-ai-fab {
        position: fixed;
        bottom: 18px;
        left: 18px;
        z-index: 90;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 11px 16px;
        border-radius: 999px;
        border: 1px solid rgba(255,255,255,0.18);
        background: linear-gradient(135deg, #138a5e, #0f766e);
        color: #fff;
        font-weight: 900;
        font-size: 0.88rem;
        font-family: inherit;
        cursor: pointer;
        box-shadow: 0 10px 26px rgba(19, 138, 94, 0.35);
        transition: transform 0.16s ease;
      }
      .rsl-ai-fab:hover { transform: translateY(-2px); }
      .rsl-ai-drawer {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100dvh;
        max-height: none;
        z-index: 9999;
        display: none;
        flex-direction: column;
        border-radius: 0;
        background: #ffffff;
        color: #1a1a1c;
        border: none;
        box-shadow: none;
        overflow: hidden;
      }
      .rsl-ai-drawer.open { display: flex; }
      /* Hide Casio 991 floating button & panel while full-screen AI is open (prevents mobile overlap) */
      body.rsl-ai-open #cw-fab,
      body.rsl-ai-open .cw-fab,
      body.rsl-ai-open #cw-panel,
      body.rsl-ai-open .cw-panel,
      body.rsl-ai-open #rsl-ai-fab {
        display: none !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }
      html[data-theme="dark"] .rsl-ai-drawer {
        background: #12151c;
        color: #f8fafc;
        border-color: rgba(255,255,255,0.16);
      }
      .rsl-ai-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 14px max(16px, calc((100vw - 860px) / 2));
        background: #111827;
        color: #fff;
        font-weight: 900;
        font-size: 1rem;
        border-bottom: 1px solid rgba(255,255,255,0.08);
      }
      .rsl-ai-head #rsl-ai-close {
        width: 38px;
        height: 38px;
        padding: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 10px;
        background: rgba(255,255,255,0.12);
        transition: background 0.15s ease, transform 0.15s ease;
      }
      .rsl-ai-head #rsl-ai-close:hover {
        background: rgba(220,38,38,0.85);
        transform: scale(1.04);
      }
      .rsl-ai-head-actions { display: flex; gap: 6px; align-items: center; }
      .rsl-ai-head button {
        background: rgba(255,255,255,0.14);
        color: #fff;
        border: none;
        border-radius: 8px;
        padding: 4px 9px;
        cursor: pointer;
        font-weight: 800;
        font-family: inherit;
        font-size: 0.78rem;
      }
      .rsl-ai-head button:hover { background: rgba(255,255,255,0.24); }
      .rsl-ai-status {
        font-size: 0.72rem;
        font-weight: 800;
        padding: 6px max(16px, calc((100vw - 860px) / 2));
        background: rgba(19,138,94,0.09);
        color: #0b5c3e;
        border-bottom: 1px solid rgba(15,23,42,0.08);
      }
      html[data-theme="dark"] .rsl-ai-status {
        background: rgba(52,211,153,0.12);
        color: #6ee7b7;
        border-bottom-color: rgba(255,255,255,0.08);
      }
      .rsl-ai-chips {
        display: flex;
        gap: 6px;
        padding: 10px max(16px, calc((100vw - 860px) / 2)) 6px;
        overflow-x: auto;
        scrollbar-width: none;
      }
      .rsl-ai-chips::-webkit-scrollbar { display: none; }
      .rsl-ai-chip {
        white-space: nowrap;
        border: 1px solid rgba(19,138,94,0.28);
        background: rgba(19,138,94,0.08);
        color: #0b5c3e;
        border-radius: 999px;
        padding: 5px 10px;
        font-size: 0.75rem;
        font-weight: 800;
        font-family: inherit;
        cursor: pointer;
      }
      html[data-theme="dark"] .rsl-ai-chip {
        background: rgba(52,211,153,0.14);
        color: #6ee7b7;
        border-color: rgba(52,211,153,0.3);
      }
      .rsl-ai-msgs {
        flex: 1;
        overflow-y: auto;
        padding: 16px max(16px, calc((100vw - 860px) / 2));
        display: flex;
        flex-direction: column;
        gap: 12px;
        font-size: 0.94rem;
      }
      .rsl-ai-user {
        align-self: flex-start;
        background: #138a5e;
        color: #fff;
        padding: 8px 12px;
        border-radius: 14px 14px 14px 4px;
        font-weight: 700;
        max-width: 88%;
        line-height: 1.45;
      }
      .rsl-ai-bot-group { display: flex; flex-direction: column; gap: 7px; }
      .rsl-ai-understood {
        font-size: 0.72rem;
        color: #0f766e;
        font-weight: 700;
        padding: 0 4px;
      }
      html[data-theme="dark"] .rsl-ai-understood { color: #5eead4; }
      .rsl-ai-hit {
        padding: 10px 12px;
        border-radius: 12px;
        background: rgba(15,23,42,0.05);
        border: 1px solid rgba(15,23,42,0.08);
        line-height: 1.55;
      }
      html[data-theme="dark"] .rsl-ai-hit {
        background: #1a1f2b;
        border-color: rgba(255,255,255,0.12);
        color: #f1f5f9;
      }
      .rsl-ai-hit.is-ai {
        background: rgba(19,138,94,0.08);
        border-color: rgba(19,138,94,0.28);
      }
      html[data-theme="dark"] .rsl-ai-hit.is-ai {
        background: rgba(16,185,129,0.12);
        border-color: rgba(52,211,153,0.32);
      }
      .rsl-ai-hit small { opacity: 0.72; display: block; margin-top: 5px; font-size: 0.72rem; }
      .rsl-ai-kind {
        display: inline-block;
        font-size: 0.69rem;
        font-weight: 800;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(19,138,94,0.14);
        color: #0b5c3e;
        margin-bottom: 4px;
      }
      html[data-theme="dark"] .rsl-ai-kind {
        background: rgba(52,211,153,0.22);
        color: #6ee7b7;
      }
      .rsl-ai-form {
        display: flex;
        gap: 6px;
        padding: 12px max(14px, calc((100vw - 860px) / 2)) max(14px, env(safe-area-inset-bottom));
        border-top: 1px solid rgba(15,23,42,0.1);
        align-items: center;
      }
      html[data-theme="dark"] .rsl-ai-form { border-top-color: rgba(255,255,255,0.12); }
      .rsl-ai-form input {
        flex: 1;
        padding: 9px 12px;
        border-radius: 10px;
        border: 1px solid rgba(15,23,42,0.18);
        font-family: inherit;
        font-size: 0.86rem;
        background: #fff;
        color: #1a1a1c;
      }
      html[data-theme="dark"] .rsl-ai-form input {
        background: #0f172a;
        color: #f8fafc;
        border-color: rgba(255,255,255,0.2);
      }
      .rsl-ai-send {
        padding: 9px 14px;
        border-radius: 10px;
        border: none;
        background: #138a5e;
        color: #fff;
        font-weight: 800;
        cursor: pointer;
        font-family: inherit;
      }
      .rsl-ai-send:disabled { opacity: 0.6; cursor: not-allowed; }

      .rsl-ai-icon-btn {
        border: 1px solid rgba(15,23,42,0.14);
        background: rgba(15,23,42,0.04);
        color: #334155;
        width: 42px;
        height: 42px;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease, transform 0.16s ease;
      }
      .rsl-ai-icon-btn svg { display: block; pointer-events: none; }
      .rsl-ai-icon-btn:hover {
        background: rgba(19,138,94,0.11);
        border-color: rgba(19,138,94,0.45);
        color: #0b5c3e;
        transform: translateY(-1px);
      }
      .rsl-ai-icon-btn.recording {
        background: #dc2626 !important;
        color: #ffffff !important;
        border-color: #dc2626 !important;
        box-shadow: 0 0 0 4px rgba(220,38,38,0.22);
        animation: rslMicPulse 1.15s ease-in-out infinite;
      }
      @keyframes rslMicPulse { 50% { transform: scale(1.08); opacity: 0.85; } }
      html[data-theme="dark"] .rsl-ai-icon-btn {
        background: rgba(255,255,255,0.07);
        border-color: rgba(255,255,255,0.16);
        color: #e2e8f0;
      }
      html[data-theme="dark"] .rsl-ai-icon-btn:hover {
        background: rgba(52,211,153,0.16);
        border-color: rgba(52,211,153,0.5);
        color: #6ee7b7;
      }
      .rsl-ai-wave {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 9px max(16px, calc((100vw - 860px) / 2));
        background: rgba(220,38,38,0.06);
        border-top: 1px solid rgba(220,38,38,0.18);
        direction: rtl;
      }
      .rsl-ai-wave[hidden] { display: none !important; }
      html[data-theme="dark"] .rsl-ai-wave {
        background: rgba(220,38,38,0.14);
        border-top-color: rgba(248,113,113,0.28);
      }
      .rsl-ai-wave-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: #dc2626;
        flex-shrink: 0;
        animation: rslWaveDot 1s ease-in-out infinite;
      }
      @keyframes rslWaveDot { 50% { opacity: 0.35; transform: scale(0.8); } }
      .rsl-ai-wave-time {
        font-size: 0.8rem;
        font-weight: 800;
        color: #b91c1c;
        font-variant-numeric: tabular-nums;
        min-width: 36px;
        direction: ltr;
        text-align: center;
        flex-shrink: 0;
      }
      html[data-theme="dark"] .rsl-ai-wave-time { color: #fca5a5; }
      .rsl-ai-wave-bars {
        flex: 1;
        height: 28px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 3px;
        overflow: hidden;
      }
      .rsl-ai-wave-bars i {
        display: block;
        width: 3.5px;
        height: 5px;
        min-height: 4px;
        max-height: 26px;
        border-radius: 999px;
        background: linear-gradient(180deg, #ef4444, #dc2626);
        transition: height 60ms linear;
      }
      .rsl-ai-wave-hint {
        font-size: 0.74rem;
        font-weight: 700;
        opacity: 0.78;
        white-space: nowrap;
      }
      @media (max-width: 640px) {
        .rsl-ai-wave-hint { display: none; }
      }
      .rsl-ai-img-preview {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px max(16px, calc((100vw - 860px) / 2));
        background: rgba(15,139,117,0.08);
        border-top: 1px solid rgba(15,139,117,0.2);
        font-size: 0.78rem;
      }
      .rsl-ai-img-preview img {
        width: 42px;
        height: 42px;
        object-fit: cover;
        border-radius: 7px;
        border: 1px solid rgba(0,0,0,0.15);
      }
      .rsl-ai-img-preview button {
        margin-inline-start: auto;
        border: none;
        background: rgba(220,38,38,0.15);
        color: #b91c1c;
        border-radius: 6px;
        padding: 3px 8px;
        font-weight: 800;
        cursor: pointer;
      }
      @media (max-width: 640px) {
        .rsl-ai-drawer {
          inset: 0 !important;
          width: 100vw !important;
          height: 100dvh !important;
          max-height: none !important;
          border-radius: 0 !important;
        }
        .rsl-ai-fab {
          left: 12px !important;
          bottom: 12px !important;
          padding: 9px 12px !important;
          font-size: 0.8rem !important;
        }
      }
      .rsl-frac {
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        vertical-align: middle;
        margin: 0 4px;
        line-height: 1.15;
        font-weight: 800;
        font-size: 0.94em;
      }
      .rsl-frac .rsl-num {
        padding: 0 5px 2px;
        border-bottom: 1.8px solid currentColor;
        text-align: center;
      }
      .rsl-frac .rsl-den {
        padding: 2px 5px 0;
        text-align: center;
      }
    `;
    document.head.appendChild(style);
  }

  function welcomeHTML() {
    const modeNote = WORKER_URL
      ? 'اسأل أي سؤال طبيعي بالعربي أو الإنجليزي — وأنت أونلاين هيرد عليك <b>Gemini AI</b> مع ربط بملفاتك، ولو النت فصل هيرجع تلقائيًا للمساعد الأوفلاين!'
      : 'المساعد الأوفلاين شغال الآن (عربي ↔ إنجليزي). لتفعيل الذكاء الاصطناعي الأونلاين (Gemini)، الصق رابط الـ Cloudflare Worker في أول ملف <code>assets/js/assistant.js</code>.';
    return `
      <div class="rsl-ai-hit">
        <span class="rsl-ai-kind">${WORKER_URL ? '✨ وضع هجين (أونلاين + أوفلاين)' : '⚡ وضع أوفلاين جاهز'}</span>
        <div>${modeNote}</div>
      </div>
    `;
  }

  function mount() {
    if (document.getElementById('rsl-ai-fab')) return;
    injectStyles();

    const chatHistory = [];
    const fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'rsl-ai-fab';
    fab.className = 'rsl-ai-fab';
    fab.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10.5h14"/><path d="M9 17l-2.5 4M15 17l2.5 4"/><path d="M8.5 14h.01M15.5 14h.01"/><path d="M9 3V1.8M15 3V1.8"/></svg><span>اسأل في المنهج</span>';
    document.body.appendChild(fab);

    const drawer = document.createElement('div');
    drawer.id = 'rsl-ai-drawer';
    drawer.className = 'rsl-ai-drawer';
    drawer.setAttribute('aria-label', 'مساعد السكك الحديدية');
    drawer.innerHTML = `
      <div class="rsl-ai-head">
        <span style="display:inline-flex;align-items:center;gap:8px;"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10.5h14"/><path d="M9 17l-2.5 4M15 17l2.5 4"/><path d="M8.5 14h.01M15.5 14h.01"/><path d="M9 3V1.8M15 3V1.8"/></svg><span>مساعد السكك الحديدية</span></span>
        <div class="rsl-ai-head-actions">
          <button type="button" id="rsl-ai-clear" title="مسح المحادثة">مسح</button>
          <button type="button" id="rsl-ai-close" aria-label="إغلاق" title="إغلاق">${ICON_CLOSE}</button>
        </div>
      </div>
      <div class="rsl-ai-status" id="rsl-ai-status">
        ${WORKER_URL ? '🟢 متصل بوضع الذكاء الاصطناعي الهجين (Gemini + أوفلاين)' : '⚡ أوفلاين (عربي ↔ إنجليزي) — جاهز لربط رابط Worker'}
      </div>
      <div class="rsl-ai-chips" id="rsl-ai-chips">
        ${QUICK_CHIPS.map((c) => `<button type="button" class="rsl-ai-chip" data-chip="${esc(c)}">${esc(c)}</button>`).join('')}
      </div>
      <div class="rsl-ai-msgs" id="rsl-ai-msgs">${welcomeHTML()}</div>
      <div id="rsl-ai-wave" class="rsl-ai-wave" hidden aria-live="polite">
        <span class="rsl-ai-wave-dot"></span>
        <span class="rsl-ai-wave-time" id="rsl-ai-wave-time">0:00</span>
        <div class="rsl-ai-wave-bars" id="rsl-ai-wave-bars">${'<i></i>'.repeat(24)}</div>
        <span class="rsl-ai-wave-hint">دوس على المربع الأحمر لما تخلّص</span>
      </div>
      <div id="rsl-ai-img-preview" class="rsl-ai-img-preview" hidden></div>
      <form class="rsl-ai-form" id="rsl-ai-form">
        <input type="file" id="rsl-ai-file" accept="image/*" hidden />
        <button type="button" class="rsl-ai-icon-btn" id="rsl-ai-img-btn" title="إرفاق صورة من جهازك لشرحها" aria-label="إرفاق صورة">${ICON_CAMERA}</button>
        <button type="button" class="rsl-ai-icon-btn" id="rsl-ai-mic-btn" title="اضغط للتحدث بصوتك" aria-label="تشغيل الميكروفون">${ICON_MIC}</button>
        <input type="text" id="rsl-ai-input" dir="auto" placeholder="اكتب أو اتكلم أو ارفع صورة..." autocomplete="off" />
        <button type="submit" class="rsl-ai-send" id="rsl-ai-send">اسأل</button>
      </form>
    `;
    document.body.appendChild(drawer);

    const msgs = drawer.querySelector('#rsl-ai-msgs');
    const inp = drawer.querySelector('#rsl-ai-input');
    const sendBtn = drawer.querySelector('#rsl-ai-send');
    const fileInp = drawer.querySelector('#rsl-ai-file');
    const imgBtn = drawer.querySelector('#rsl-ai-img-btn');
    const micBtn = drawer.querySelector('#rsl-ai-mic-btn');
    const previewEl = drawer.querySelector('#rsl-ai-img-preview');
    let pendingImage = null; // { mimeType, data, dataUrl, name }

    function clearPendingImage() {
      pendingImage = null;
      previewEl.hidden = true;
      previewEl.innerHTML = '';
      fileInp.value = '';
    }

    function compressImageToBase64(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () => {
          const img = new Image();
          img.onerror = reject;
          img.onload = () => {
            const maxDim = 1280;
            let w = img.width, h = img.height;
            if (w > maxDim || h > maxDim) {
              const s = maxDim / Math.max(w, h);
              w = Math.round(w * s); h = Math.round(h * s);
            }
            const canvas = document.createElement('canvas');
            canvas.width = w; canvas.height = h;
            canvas.getContext('2d').drawImage(img, 0, 0, w, h);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
            const base64 = dataUrl.split(',')[1];
            resolve({ mimeType: 'image/jpeg', data: base64, dataUrl, name: file.name || 'صورة' });
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    imgBtn?.addEventListener('click', () => fileInp?.click());
    fileInp?.addEventListener('change', async () => {
      const f = fileInp.files && fileInp.files[0];
      if (!f) return;
      try {
        pendingImage = await compressImageToBase64(f);
        previewEl.hidden = false;
        previewEl.innerHTML = `
          <img src="${pendingImage.dataUrl}" alt="preview" />
          <span>${esc(pendingImage.name)}</span>
          <button type="button" id="rsl-ai-img-rm">✕</button>
        `;
        previewEl.querySelector('#rsl-ai-img-rm')?.addEventListener('click', clearPendingImage);
      } catch {
        clearPendingImage();
      }
    });

    const statusEl = drawer.querySelector('#rsl-ai-status');
    const DEFAULT_STATUS = statusEl ? statusEl.textContent.trim() : '';

    // ===== UNIVERSAL VOICE ENGINE (Works in Brave, Firefox, Safari, Chrome, Edge, Android, iOS!) =====
    // 1) Tries Web Speech API for instant live text on Chrome/Edge.
    // 2) On Brave / Firefox / ANY browser where SpeechRecognition is missing or blocked ('network'),
    //    AUTOMATICALLY falls back to standard MediaRecorder -> Gemini Audio Transcription via your free Worker!
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    let speechBlockedInit = false;
    if (navigator.brave && typeof navigator.brave.isBrave === 'function') { navigator.brave.isBrave().then((b) => { if (b) speechBlocked = true; }).catch(() => {}); }
    const canMediaRec = Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    let speechBlocked = speechBlockedInit; // Brave blocks Google Speech API by default -> go straight to universal recorder!
    let rec = null;
    let isRec = false;
    let manualStop = false;
    let recMode = ''; // 'speech' | 'media'
    let micCommitted = '';
    let micCurFinal = '';
    let micStartedAt = 0;
    let micFastEnds = 0;
    let micHadResult = false;
    let micFatalError = false;
    let mediaRec = null;
    let mediaStream = null;
    let mediaChunks = [];
    let recTimerId = null;
    let recSeconds = 0;
    let audioCtx = null;
    let waveRafId = null;
    const waveEl = drawer.querySelector('#rsl-ai-wave');
    const waveTimeEl = drawer.querySelector('#rsl-ai-wave-time');
    const waveBars = Array.from(drawer.querySelectorAll('#rsl-ai-wave-bars i'));

    function stopWaveVisualizer() {
      if (waveRafId) {
        cancelAnimationFrame(waveRafId);
        waveRafId = null;
      }
      if (audioCtx) {
        try { audioCtx.close(); } catch {}
        audioCtx = null;
      }
      waveBars.forEach((b) => { b.style.height = '5px'; });
      if (waveEl) waveEl.hidden = true;
      if (waveTimeEl) waveTimeEl.textContent = '0:00';
    }

    function startWaveVisualizer(stream) {
      stopWaveVisualizer();
      if (waveEl) waveEl.hidden = false;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx || !waveBars.length) return;
      try {
        audioCtx = new AudioCtx();
        const src = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.72;
        src.connect(analyser);
        const bins = new Uint8Array(analyser.frequencyBinCount);
        const n = waveBars.length;
        const tick = () => {
          if (!isRec) return;
          analyser.getByteFrequencyData(bins);
          for (let i = 0; i < n; i++) {
            // Mirror center-out for a clean Gemini/WhatsApp symmetrical wave look
            const distFromCenter = Math.abs(i - (n - 1) / 2) / (n / 2);
            const binIdx = Math.min(bins.length - 1, Math.floor(distFromCenter * (bins.length * 0.65)));
            const v = bins[binIdx] / 255;
            const h = Math.round(4 + v * 22 * (1 - distFromCenter * 0.35));
            waveBars[i].style.height = `${Math.max(4, Math.min(26, h))}px`;
          }
          waveRafId = requestAnimationFrame(tick);
        };
        waveRafId = requestAnimationFrame(tick);
      } catch {}
    }

    function setMicStatus(msg) {
      if (statusEl) statusEl.textContent = msg;
    }

    function setMicUI(recording) {
      if (!micBtn) return;
      if (recording) {
        micBtn.classList.add('recording');
        micBtn.innerHTML = ICON_STOP;
        micBtn.title = 'اضغط على المربع لإيقاف التسجيل';
        micBtn.setAttribute('aria-label', 'إيقاف التسجيل');
        inp.placeholder = 'بيسجّل الآن... اتكلم براحتك ودوس على المربع للإيقاف';
      } else {
        micBtn.classList.remove('recording');
        micBtn.innerHTML = ICON_MIC;
        micBtn.title = 'اضغط للتحدث بصوتك';
        micBtn.setAttribute('aria-label', 'تشغيل الميكروفون');
        inp.placeholder = 'اكتب أو اتكلم أو ارفع صورة...';
      }
    }

    function clearRecTimer() {
      if (recTimerId) {
        clearInterval(recTimerId);
        recTimerId = null;
      }
    }

    function fmtSec(s) {
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${m}:${String(r).padStart(2, '0')}`;
    }

    function blobToBase64(blob) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () => {
          const res = String(reader.result || '');
          resolve(res.includes(',') ? res.split(',')[1] : res);
        };
        reader.readAsDataURL(blob);
      });
    }

    function stopMediaStream() {
      stopWaveVisualizer();
      if (mediaStream) {
        try { mediaStream.getTracks().forEach((t) => t.stop()); } catch {}
        mediaStream = null;
      }
    }

    function stopMic(keepStatusMsg, skipTranscribe) {
      manualStop = true;
      isRec = false;
      clearRecTimer();

      if (recMode === 'media' && mediaRec) {
        const active = mediaRec;
        mediaRec = null;
        if (skipTranscribe) active._skipTranscribe = true;
        try {
          if (active.state !== 'inactive') active.stop();
        } catch {
          stopMediaStream();
        }
        recMode = '';
        setMicUI(false);
        if (keepStatusMsg !== undefined) setMicStatus(keepStatusMsg || DEFAULT_STATUS);
        return;
      }

      if (rec) {
        try {
          rec.onresult = null;
          rec.onerror = null;
          rec.onend = null;
          rec.onstart = null;
          rec.stop();
        } catch {}
        rec = null;
      }
      recMode = '';
      setMicUI(false);
      setMicStatus(keepStatusMsg || DEFAULT_STATUS);
    }

    async function transcribeViaWorker(blob, mimeType) {
      if (!WORKER_URL || !navigator.onLine) {
        setMicStatus('⚠️ محتاج اتصال بالإنترنت لتحويل الصوت لنص في هذا المتصفح');
        return;
      }
      setMicStatus('⏳ جاري تحويل صوتك لنص...');
      inp.placeholder = 'جاري تحويل صوتك لنص...';
      try {
        const data = await blobToBase64(blob);
        const resp = await fetch(WORKER_URL.replace(/\/$/, ''), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'transcribe',
            audio: { mimeType: mimeType || 'audio/webm', data }
          })
        });
        const j = await resp.json().catch(() => ({}));
        if (!resp.ok || !j.transcript) {
          if (j.error === 'EMPTY_QUESTION') {
            setMicStatus('⚠️ حدّث كود worker-vision.js في Cloudflare عشان الصوت يشتغل في Brave وكل المتصفحات');
          } else {
            setMicStatus('⚠️ تعذّر تحويل الصوت الآن — تأكد من النت أو جرّب مرة تانية');
          }
          inp.placeholder = 'اكتب أو اتكلم أو ارفع صورة...';
          return;
        }
        const combined = (micCommitted + j.transcript).replace(/\s+/g, ' ').trim();
        inp.value = combined;
        inp.scrollLeft = inp.scrollWidth;
        try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch {}
        inp.placeholder = 'اكتب أو اتكلم أو ارفع صورة...';
        inp.focus();
        setMicStatus('✅ اتكتب كلامك — راجعه ودوس إرسال');
      } catch {
        setMicStatus('⚠️ تعذّر الاتصال بالخدمة لتحويل الصوت لنص');
        inp.placeholder = 'اكتب أو اتكلم أو ارفع صورة...';
      }
    }

    async function startMediaRecorderFallback() {
      if (!canMediaRec) {
        setMicUI(false);
        setMicStatus('⚠️ متصفحك لا يدعم تسجيل الصوت');
        return;
      }
      try {
        recMode = 'media';
        manualStop = false;
        isRec = true;
        micCommitted = inp.value ? inp.value.trim() + ' ' : '';
        mediaChunks = [];
        setMicUI(true);
        setMicStatus('🎙️ جاري فتح الميكروفون...');

        mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (manualStop || !isRec) {
          stopMediaStream();
          return;
        }

        const prefs = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
        const chosenMime = prefs.find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
        mediaRec = chosenMime ? new MediaRecorder(mediaStream, { mimeType: chosenMime }) : new MediaRecorder(mediaStream);

        mediaRec.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) mediaChunks.push(ev.data);
        };
        mediaRec.onstop = () => {
          const skip = Boolean(mediaRec && mediaRec._skipTranscribe);
          const mime = (mediaChunks[0] && mediaChunks[0].type) || chosenMime || 'audio/webm';
          const blob = new Blob(mediaChunks, { type: mime });
          mediaChunks = [];
          stopMediaStream();
          if (skip || blob.size < 400) {
            if (!skip) setMicStatus('⚠️ ما سمعناش صوت واضح — جرّب تتكلم قريب من المايك');
            return;
          }
          transcribeViaWorker(blob, mime);
        };

        mediaRec.start(250);
        startWaveVisualizer(mediaStream);
        recSeconds = 0;
        if (waveTimeEl) waveTimeEl.textContent = fmtSec(recSeconds);
        setMicStatus(`🎙️ بيسجّل صوتك ${fmtSec(recSeconds)} — دوس على المربع لإيقاف التسجيل`);
        recTimerId = setInterval(() => {
          recSeconds += 1;
          if (waveTimeEl) waveTimeEl.textContent = fmtSec(recSeconds);
          setMicStatus(`🎙️ بيسجّل صوتك ${fmtSec(recSeconds)} — دوس على المربع لإيقاف التسجيل`);
          if (recSeconds >= 60) stopMic('⏳ أقصى مدة دقيقة واحدة — جاري التحويل لنص...');
        }, 1000);
      } catch (err) {
        stopMediaStream();
        isRec = false;
        recMode = '';
        setMicUI(false);
        const name = err && err.name ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setMicStatus('⚠️ اسمح بصلاحية الميكروفون من علامة القفل جنب الرابط');
        } else if (name === 'NotFoundError') {
          setMicStatus('⚠️ مفيش ميكروفون متصل بالجهاز');
        } else {
          setMicStatus('⚠️ تعذّر فتح الميكروفون في هذا المتصفح');
        }
      }
    }

    function startSpeechSession() {
      if (!SpeechRec || manualStop) return;
      try {
        recMode = 'speech';
        rec = new SpeechRec();
        rec.lang = 'ar-EG';
        rec.interimResults = true;
        rec.continuous = true;
        rec.maxAlternatives = 1;
        micCurFinal = '';
        micStartedAt = Date.now();
        micFatalError = false;

        rec.onstart = () => {
          if (!isRec || manualStop) return;
          setMicStatus('🎙️ جاري الاستماع... اتكلم الآن ودوس على المربع لإيقاف التسجيل');
        };

        rec.onresult = (ev) => {
          micHadResult = true;
          micFastEnds = 0;
          let sessionFinal = '';
          let sessionInterim = '';
          for (let i = 0; i < ev.results.length; i++) {
            const res = ev.results[i];
            const piece = (res && res[0] && res[0].transcript) ? res[0].transcript : '';
            if (res.isFinal) sessionFinal += piece + ' ';
            else sessionInterim += piece;
          }
          micCurFinal = sessionFinal;
          inp.value = (micCommitted + sessionFinal + sessionInterim).replace(/\s+/g, ' ').trimStart();
          inp.scrollLeft = inp.scrollWidth;
          try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch {}
          setMicStatus('📝 بيكتب كلامك دلوقتي... دوس على المربع لما تخلّص');
        };

        rec.onerror = (ev) => {
          const err = ev && ev.error ? ev.error : '';
          if (err === 'no-speech') {
            setMicStatus('🎙️ لسه مستني صوتك... قرّب من المايك واتكلم بوضوح');
            return;
          }
          if (err === 'aborted' && !manualStop) return;

          // Brave / Firefox / Chromium forks block Google Speech API -> auto-switch seamlessly to universal MediaRecorder!
          if (err === 'network' || err === 'service-not-allowed' || err === 'language-not-supported') {
            speechBlocked = true;
            micFatalError = true;
            try { rec.onend = null; rec.stop(); } catch {}
            rec = null;
            if (canMediaRec && WORKER_URL) {
              setMicStatus('🔄 بنحوّل لوضع التسجيل الشامل المتوافق مع متصفحك...');
              startMediaRecorderFallback();
            } else {
              stopMic('⚠️ متصفحك مانع خدمة الصوت السحابية — اكتب سؤالك');
            }
            return;
          }

          if (err === 'not-allowed') {
            micFatalError = true;
            stopMic('⚠️ المتصفح مانع صلاحية الميكروفون — اسمح بها من علامة القفل جنب الرابط');
            return;
          }
          if (err === 'audio-capture') {
            micFatalError = true;
            stopMic('⚠️ مفيش ميكروفون متوصل أو المايك مستخدم في برنامج تاني');
            return;
          }
          micFatalError = true;
          stopMic(`⚠️ تعذّر تشغيل الصوت (${err || 'خطأ'})`);
        };

        rec.onend = () => {
          if (micCurFinal) {
            micCommitted = (micCommitted + micCurFinal).replace(/\s+/g, ' ').trim() + ' ';
            micCurFinal = '';
          }
          if (manualStop || !isRec || micFatalError) return;
          const elapsed = Date.now() - micStartedAt;
          if (elapsed < 1000) {
            micFastEnds += 1;
            if (micFastEnds >= 2 && canMediaRec && WORKER_URL) {
              speechBlocked = true;
              try { rec = null; } catch {}
              startMediaRecorderFallback();
              return;
            }
          } else {
            micFastEnds = 0;
          }
          setTimeout(() => {
            if (!manualStop && isRec && !micFatalError) startSpeechSession();
          }, 260);
        };

        rec.start();
      } catch {
        if (canMediaRec && WORKER_URL) {
          speechBlocked = true;
          startMediaRecorderFallback();
        } else {
          stopMic('⚠️ تعذّر بدء الميكروفون في هذا المتصفح');
        }
      }
    }

    if (micBtn) {
      if (!SpeechRec && !canMediaRec) {
        micBtn.title = 'متصفحك لا يدعم تسجيل الصوت';
        micBtn.style.opacity = '0.45';
      }
      micBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (isRec) {
          stopMic(recMode === 'speech' ? (micHadResult ? '✅ تم إيقاف التسجيل — راجع الكلام ودوس إرسال' : DEFAULT_STATUS) : undefined);
          return;
        }
        if (speechBlocked || !SpeechRec) {
          startMediaRecorderFallback();
          return;
        }
        manualStop = false;
        isRec = true;
        micHadResult = false;
        micFastEnds = 0;
        micCommitted = inp.value ? inp.value.trim() + ' ' : '';
        micCurFinal = '';
        setMicUI(true);
        setMicStatus('🎙️ جاري فتح الميكروفون...');
        startSpeechSession();
      });
    }
    drawer.querySelector('#rsl-ai-form')?.addEventListener('submit', () => { if (isRec) stopMic(DEFAULT_STATUS, true); }, true);

    function wireOpenButtons(container, hits) {
      container.querySelectorAll('[data-ai-open]').forEach((b) => {
        b.addEventListener('click', () => {
          const h = hits[parseInt(b.dataset.aiOpen, 10)];
          if (h && h.item && typeof window.RSL_OPEN_READER === 'function') {
            setDrawerOpen(false);
            window.RSL_OPEN_READER({
              title: h.item.title,
              pdfUrl: h.item.externalUrl || h.item.pdfUrl,
              subjectId: h.subjId,
              previewPrefix: h.item.previewPrefix,
              pageCount: h.item.pageCount,
              isDrive: Boolean(h.item.externalUrl),
              externalUrl: h.item.externalUrl || '',
              page: window.RSL_FEATURES ? window.RSL_FEATURES.getPosition(h.item.externalUrl || h.item.pdfUrl) : 1
            });
          }
        });
      });
    }

    function renderOfflineHits(container, q, res, fallbackNote) {
      if (res.note) {
        container.innerHTML = `<div class="rsl-ai-hit">${esc(res.note)}</div>`;
        return;
      }
      const noteHTML = fallbackNote
        ? `<div class="rsl-ai-understood">ℹ️ ${esc(fallbackNote)}</div>`
        : '';
      if (!res.hits.length) {
        container.innerHTML = noteHTML + `
          <div class="rsl-ai-hit">
            <strong>مفيش نتيجة مطابقة لـ «${esc(q)}» في ملفات الـ 7 مواد دلوقتي.</strong>
            <small>جرّب كلمة تانية (بالعربي أو اختصار بالإنجليزي زي LWR أو SEJ أو Cant أو مركز الثقل).</small>
          </div>
        `;
        return;
      }
      const understoodHTML = res.expanded && res.expanded.length
        ? `<div class="rsl-ai-understood">🔎 فهمت المصطلح ودوّرت كمان على: ${esc(res.expanded.join('، '))}</div>`
        : '';
      container.innerHTML = noteHTML + understoodHTML + res.hits.map((h, i) => `
        <div class="rsl-ai-hit">
          <span class="rsl-ai-kind">${esc(h.kind)}</span>
          <div style="font-weight:800;margin-bottom:3px;direction:auto;">${esc(h.title)}</div>
          <div style="white-space:pre-line;direction:auto;">${esc(h.body)}</div>
          <small>المصدر: ${esc(h.source)}</small>
          ${h.item ? `<button type="button" class="dash-chip" style="margin-top:6px;" data-ai-open="${i}">افتح الملف ←</button>` : ''}
        </div>
      `).join('');
      wireOpenButtons(container, res.hits);
    }

    async function handleAsk(rawQuery) {
      const imgPayload = pendingImage ? { mimeType: pendingImage.mimeType, data: pendingImage.data, dataUrl: pendingImage.dataUrl } : null;
      const q = (rawQuery || '').trim() || (imgPayload ? 'اشرح الصورة المرفقة وحل أي مسألة فيها خطوة بخطوة.' : '');
      if (!q) return;
      if (imgPayload) clearPendingImage();

      const userBubble = document.createElement('div');
      userBubble.className = 'rsl-ai-user';
      if (imgPayload) {
        userBubble.innerHTML = `<img src="${imgPayload.dataUrl}" alt="صورة مرفقة" style="max-width:180px;border-radius:10px;display:block;margin-bottom:6px;" /><div>${esc(q)}</div>`;
      } else {
        userBubble.textContent = q;
      }
      msgs.appendChild(userBubble);

      const botGroup = document.createElement('div');
      botGroup.className = 'rsl-ai-bot-group';
      msgs.appendChild(botGroup);

      const offlineRes = buildAnswer(q);
      await ensureDocsIndexLoaded();
      const docMatches = searchFullDocs(q);
      const docCtx = formatFullDocContext(docMatches);
      const baseCtx = formatContext(offlineRes.hits);
      const solverInstruction = [
        'تعليمات إلزامية لمساعد السكة الحديد:',
        '1) استرشد بالقوانين والتعريفات وأسلوب الحل في ملفات ومحاضرات المنهج المرفقة أدناه كمرجع استرشادي.',
        '2) إذا كان السؤال نفسه غير موجود حرفياً في الملفات المرفقة (مثل سؤال امتحان جديد، أو مسألة ميكانيكا تطبيقية، أو رسمة مركز ثقل C.G.، أو مسألة كهرباء وجر كهربي، أو ديزل، أو مسار السكة، أو صورة مسألة بخط اليد)، لا ترفض السؤال ولا تعتذر أبداً لمجرد أنه غير منسوخ في الـ PDF — بل حلّه بالكامل خطوة بخطوة بناءً على قوانين المنهج والمبادئ الهندسية الصحيحة.',
        imgPayload
          ? '3) توجد صورة مرفقة: اقرأ بدقة كل نص وأبعاد وأرقام ورموز ومحاور في الصورة (حتى لو بخط اليد)، واكتب المعطيات بوضوح ثم ابدأ الحل الكامل. لو فيه رقم أو بُعد غير واضح تماماً، وضّح افتراضك وأكمل الحل به.'
          : '3) استخرج المعطيات والمطلوب بوضوح ثم اعرض القانون والتعويض والخطوات حتى الناتج النهائي مع الوحدة المناسبة.',
        '4) وضّح أي افتراضات هندسية تستخدمها (مثل اختيار المحاور المرجعية أو الإشارات أو التقريب) إن وُجدت.',
        '5) اشرح بأسلوب عربي مصري بسيط وواضح مع الإبقاء على الرموز والمصطلحات الهندسية بالإنجليزي.',
        '6) تنسيق المعادلات والكسور إلزامي: اكتب كل كسر أو قسمة رياضية بصيغة [كسر: البسط | المقام] فقط ليُعرض بسطاً فوق مقام، مع ترك وحدات القياس مثل km/h و m/s و N/m كما هي، وممنوع استخدام رموز LaTeX أو أي نجوم (*) أو (**) أو هاشتاج (#) أو علامة دولار ($) أو باك تيك (`).'
      ].join('\n');
      const materialsParts = [];
      if (docCtx) materialsParts.push(docCtx);
      if (baseCtx) materialsParts.push(`--- ملخصات وبنك الأسئلة ---\n${baseCtx}`);
      const materialsCtx = materialsParts.length
        ? materialsParts.join('\n\n')
        : 'لا يوجد تطابق حرفي في ملفات المنهج المفهرسة لهذا السؤال؛ استخدم قوانين المنهج والمبادئ الهندسية لحله بالكامل خطوة بخطوة.';
      const fullCtx = `${solverInstruction}\n\n--- مقتطفات المنهج الاسترشادية ---\n${materialsCtx}`;

      if (!WORKER_URL || !navigator.onLine) {
        const note = WORKER_URL && !navigator.onLine ? 'أنت أوفلاين دلوقتي — ده رد سريع من ملفاتك:' : '';
        renderOfflineHits(botGroup, q, offlineRes, note);
        msgs.scrollTop = msgs.scrollHeight;
        return;
      }

      // Online AI mode via Cloudflare Worker
      sendBtn.disabled = true;
      botGroup.innerHTML = `<div class="rsl-ai-hit is-ai">⏳ جاري التفكير والبحث في المنهج…</div>`;
      msgs.scrollTop = msgs.scrollHeight;

      try {
        const resp = await fetch(WORKER_URL.replace(/\/$/, ''), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: q,
            context: fullCtx,
            history: chatHistory.slice(-6),
            image: imgPayload ? { mimeType: imgPayload.mimeType, data: imgPayload.data } : undefined
          })
        });

        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || !data.answer) {
          const reason = data.error === 'RATE_LIMIT'
            ? 'ضغط مؤقت على الخطة المجانية — رديت عليك من البحث الأوفلاين:'
            : 'تعذّر الاتصال بالذكاء الاصطناعي — رديت عليك من البحث الأوفلاين:';
          renderOfflineHits(botGroup, q, offlineRes, reason);
          statusEl.textContent = '⚠️ احتياطي أوفلاين مؤقت';
        } else {
          chatHistory.push({ role: 'user', text: q });
          chatHistory.push({ role: 'model', text: data.answer });

          const docFileRefs = docMatches.map((m) => ({
            title: m.doc.n,
            item: { title: m.doc.n, pdfUrl: m.doc.p, page: (m.pages[0] && m.pages[0][0]) || 1 }
          }));
          const fileRefs = [...docFileRefs, ...offlineRes.hits.filter((h) => h.item)].slice(0, 3);
          const filesHTML = fileRefs.length
            ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">${fileRefs.map((f, i) => `<button type="button" class="dash-chip" data-ai-open="${i}">📄 ${esc(f.title.slice(0, 32))}</button>`).join('')}</div>`
            : '';

          botGroup.innerHTML = `
            <div class="rsl-ai-hit is-ai">
              <span class="rsl-ai-kind">✨ Gemini AI${docMatches.length ? ' • قرأ نص ' + docMatches[0].doc.n : (offlineRes.hits.length ? ' • مدعوم بملفات المنهج' : '')}</span>
              <div style="white-space:pre-line;direction:auto;">${renderSimpleMarkdown(data.answer)}</div>
              ${filesHTML}
            </div>
          `;
          if (fileRefs.length) wireOpenButtons(botGroup, fileRefs);
          statusEl.textContent = '🟢 متصل بالذكاء الاصطناعي (Gemini)';
        }
      } catch {
        renderOfflineHits(botGroup, q, offlineRes, 'مفيش اتصال بالـ Worker دلوقتي — ده رد من البحث الأوفلاين:');
        statusEl.textContent = '⚡ أوفلاين (المساعد المحلي)';
      } finally {
        sendBtn.disabled = false;
        msgs.scrollTop = msgs.scrollHeight;
      }
    }

    function setDrawerOpen(open) {
      drawer.classList.toggle('open', open);
      document.body.classList.toggle('rsl-ai-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
      if (!open && isRec) stopMic();
      if (open) setTimeout(() => inp.focus(), 80);
    }
    fab.addEventListener('click', () => setDrawerOpen(!drawer.classList.contains('open')));
    drawer.querySelector('#rsl-ai-close').addEventListener('click', () => setDrawerOpen(false));
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && drawer.classList.contains('open')) setDrawerOpen(false);
    });
    drawer.querySelector('#rsl-ai-clear').addEventListener('click', () => {
      chatHistory.length = 0;
      msgs.innerHTML = welcomeHTML();
    });
    drawer.querySelector('#rsl-ai-chips').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-chip]');
      if (!btn) return;
      handleAsk(btn.dataset.chip);
    });
    drawer.querySelector('#rsl-ai-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const q = inp.value;
      inp.value = '';
      handleAsk(q);
    });
  }

  window.RSL_ASSISTANT = { buildAnswer, expandQuery, formatContext };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
