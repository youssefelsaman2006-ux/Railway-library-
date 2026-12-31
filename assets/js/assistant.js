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

  function searchFullDocs(rawQuery, subjectFilter) {
    const idx = window.RSL_DOCS_INDEX || [];
    if (!idx.length) return [];
    const qNorm = convertArabicDigits(normArEn(rawQuery));

    // 1. Detect requested subject(s)
    const matchedSubjs = new Set();
    if (subjectFilter && subjectFilter !== 'all') matchedSubjs.add(subjectFilter);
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

      // Subject bonus (stronger when user explicitly scoped to a subject)
      if (subjectFilter && subjectFilter !== 'all' && doc.s === subjectFilter) score += 65;
      else if (matchedSubjs.size && matchedSubjs.has(doc.s)) score += 35;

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

  // Consistent hollow-stroke SVG icon system (railway identity)
  const ICON_TRAIN = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10.5h14"/><path d="M9 17l-2.5 4M15 17l2.5 4"/><path d="M8.5 14h.01M15.5 14h.01"/><path d="M9 3V1.8M15 3V1.8"/></svg>`;
  const ICON_ATTACH = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`;
  const ICON_CAMERA = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3.5"/></svg>`;
  const ICON_IMAGE = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/></svg>`;
  const ICON_MIC = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5 10.5v1a7 7 0 0 0 14 0v-1"/><path d="M12 18.5v3"/><path d="M8.5 21.5h7"/></svg>`;
  const ICON_STOP = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2.5"/></svg>`;
  const ICON_CLOSE = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;
  const ICON_ARROW_UP = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>`;
  const ICON_SIDEBAR = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M15 4v16"/></svg>`;
  const ICON_NEW_CHAT = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`;
  const ICON_TRASH = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>`;
  const ICON_COPY = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
  const ICON_CHECK = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`;
  const ICON_REFRESH = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/></svg>`;
  const ICON_FILE = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/></svg>`;
  const ICON_CHEVRON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
  const ICON_BOOK = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v16a1.5 1.5 0 0 0-1.5-1.5H4.5A2.5 2.5 0 0 1 2 17Z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v16a1.5 1.5 0 0 1 1.5-1.5h6A2.5 2.5 0 0 0 22 17Z"/></svg>`;
  const ICON_CALC = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8"/><path d="M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h4"/></svg>`;
  const ICON_CALENDAR = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2.5"/><path d="M8 2v4M16 2v4M3 10h18"/></svg>`;
  const ICON_LAYERS = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 16.5 9 5 9-5"/></svg>`;
  const ICON_MSG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/></svg>`;
  const ICON_UPLOAD = `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/></svg>`;

  const CHATS_KEY = 'rsl_ai_chats_v1';
  const MAX_SAVED_CHATS = 30;
  const DEFAULT_SUBJECTS = [
    { id: 'applied-mechanics', enTitle: 'Applied Mechanics' },
    { id: 'modernization', enTitle: 'Railway Modernization' },
    { id: 'diesel-injection', enTitle: 'Diesel Injection' },
    { id: 'modern-welded', enTitle: 'Modern Welded Track' },
    { id: 'testing-track', enTitle: 'Testing Track' },
    { id: 'assembly-testing', enTitle: 'Assembly & Testing' },
    { id: 'english-2', enTitle: 'English 2' }
  ];

  function getSubjectList() {
    const subs = (window.STUDY_DATA && Array.isArray(window.STUDY_DATA.subjects)) ? window.STUDY_DATA.subjects : [];
    if (subs.length) return subs.map((s) => ({ id: s.id, enTitle: s.enTitle || s.id }));
    return DEFAULT_SUBJECTS;
  }

  function loadChats() {
    try {
      const raw = window.localStorage.getItem(CHATS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }

  const DELETED_CHATS_KEY = 'rsl_ai_deleted_chats_v1';
  function markChatDeleted(id) {
    if (!id) return;
    try {
      const map = JSON.parse(window.localStorage.getItem(DELETED_CHATS_KEY) || '{}') || {};
      map[id] = Date.now();
      window.localStorage.setItem(DELETED_CHATS_KEY, JSON.stringify(map));
      window.dispatchEvent(new CustomEvent('rsl-ai-chats-changed', { detail: { deletedId: id } }));
    } catch {}
  }
  function saveChats(list) {
    try {
      window.localStorage.setItem(CHATS_KEY, JSON.stringify(list.slice(0, MAX_SAVED_CHATS)));
      window.dispatchEvent(new CustomEvent('rsl-ai-chats-changed', { detail: { key: CHATS_KEY } }));
    } catch {}
  }

  const WELCOME_CARDS = [
    {
      icon: ICON_CALC,
      title: 'حل مسألة خطوة بخطوة',
      sub: 'قوانين وتعويض حتى الناتج بالوحدة',
      prompt: 'اشرحلي خطوات حساب مركز الثقل C.G مع مثال محلول من المنهج'
    },
    {
      icon: ICON_BOOK,
      title: 'شرح فرق بين مصطلحات',
      sub: 'مقارنة واضحة بالعربي والإنجليزي',
      prompt: 'إيه الفرق بين LWR و CWR وإمتى نستخدم وصلة التمدد SEJ؟'
    },
    {
      icon: ICON_ATTACH,
      title: 'ارفع صورة سؤال أو رسمة',
      sub: 'يقرأ خط اليد ويحل المسألة بالكامل',
      action: 'upload'
    },
    {
      icon: ICON_CALENDAR,
      title: 'مواعيد امتحانات الفاينال',
      sub: 'التواريخ والأوقات واللجان الرسمية',
      prompt: 'اعرضلي جدول ومواعيد امتحانات الفاينال كاملة'
    }
  ];

  function injectStyles() {
    if (document.getElementById('rsl-ai-styles')) return;
    const style = document.createElement('style');
    style.id = 'rsl-ai-styles';
    style.textContent = `
      /* ---------- Design tokens scoped to AI workspace ---------- */
      .rsl-ai-drawer {
        --ai-bg: #f7f5f0;
        --ai-surface: #ffffff;
        --ai-sidebar: #efece4;
        --ai-user-bg: #eae6dc;
        --ai-ink: #1a1917;
        --ai-ink-2: #5c5850;
        --ai-ink-3: #837e74;
        --ai-line: rgba(26, 25, 23, 0.1);
        --ai-line-strong: rgba(26, 25, 23, 0.18);
        --ai-hover: rgba(26, 25, 23, 0.055);
        --ai-accent: #0f766e;
        --ai-accent-soft: rgba(15, 118, 110, 0.1);
        --ai-accent-ink: #0b5c55;
        --ai-amber: #b47315;
        --ai-amber-soft: rgba(180, 115, 21, 0.12);
        --ai-danger: #c62828;
        --ai-danger-soft: rgba(198, 40, 40, 0.1);
        --ai-send-bg: #1a1917;
        --ai-send-ink: #ffffff;
        --ai-shadow-composer: 0 2px 6px rgba(24, 22, 18, 0.04), 0 14px 36px rgba(24, 22, 18, 0.08);
        --ai-shadow-pop: 0 8px 28px rgba(24, 22, 18, 0.14);
        --ai-col: 760px;
      }
      html[data-theme="dark"] .rsl-ai-drawer {
        --ai-bg: #0f1115;
        --ai-surface: #181c23;
        --ai-sidebar: #13161c;
        --ai-user-bg: #1f242e;
        --ai-ink: #f3f1ec;
        --ai-ink-2: #a9aeb8;
        --ai-ink-3: #767c87;
        --ai-line: rgba(255, 255, 255, 0.09);
        --ai-line-strong: rgba(255, 255, 255, 0.16);
        --ai-hover: rgba(255, 255, 255, 0.065);
        --ai-accent: #34d399;
        --ai-accent-soft: rgba(52, 211, 153, 0.14);
        --ai-accent-ink: #6ee7b7;
        --ai-amber: #e2a33a;
        --ai-amber-soft: rgba(226, 163, 58, 0.15);
        --ai-danger: #f87171;
        --ai-danger-soft: rgba(248, 113, 113, 0.16);
        --ai-send-bg: #f3f1ec;
        --ai-send-ink: #0f1115;
        --ai-shadow-composer: 0 4px 12px rgba(0, 0, 0, 0.28), 0 18px 42px rgba(0, 0, 0, 0.42);
        --ai-shadow-pop: 0 12px 34px rgba(0, 0, 0, 0.55);
      }

      /* ---------- Floating Launch Button (matches solid black topbar) ---------- */
      .rsl-ai-fab {
        position: fixed;
        bottom: 18px;
        left: 18px;
        z-index: 90;
        display: inline-flex;
        align-items: center;
        gap: 9px;
        padding: 11px 17px 11px 15px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        background: #111317;
        color: #f6f4ef;
        font-weight: 700;
        font-size: 0.87rem;
        font-family: var(--font-main, inherit);
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2), 0 14px 30px rgba(0, 0, 0, 0.28);
        transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), background 0.18s ease, box-shadow 0.2s ease;
      }
      .rsl-ai-fab:hover {
        transform: translateY(-2px);
        background: #1b1f26;
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.26), 0 18px 34px rgba(0, 0, 0, 0.32);
      }
      .rsl-ai-fab:active { transform: translateY(0) scale(0.98); }
      .rsl-ai-fab-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #34d399;
        flex-shrink: 0;
      }
      .rsl-ai-fab-dot.offline { background: #e2a33a; }
      html[data-theme="dark"] .rsl-ai-fab {
        background: #1b1f27;
        border-color: rgba(255, 255, 255, 0.18);
      }

      /* Hide Casio 991 floating button & panel while full-screen AI is open */
      body.rsl-ai-open #cw-fab,
      body.rsl-ai-open .cw-fab,
      body.rsl-ai-open #cw-panel,
      body.rsl-ai-open .cw-panel,
      body.rsl-ai-open #rsl-ai-fab {
        display: none !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }

      /* ---------- Fullscreen AI Shell ---------- */
      .rsl-ai-drawer {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100dvh;
        z-index: 9999;
        display: none;
        flex-direction: row;
        background: var(--ai-bg);
        color: var(--ai-ink);
        font-family: var(--font-main, inherit);
        overflow: hidden;
        direction: rtl;
        caret-color: var(--ai-accent);
      }
      .rsl-ai-drawer.open {
        display: flex;
        animation: rslAiShellIn 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes rslAiShellIn {
        from { opacity: 0; transform: scale(0.992); }
        to { opacity: 1; transform: scale(1); }
      }
      .rsl-ai-drawer ::selection {
        background: var(--ai-accent-soft);
        color: var(--ai-ink);
      }
      .rsl-ai-drawer button {
        font-family: inherit;
      }

      /* ---------- Collapsible History Sidebar ---------- */
      .rsl-ai-sidebar {
        width: 268px;
        flex-shrink: 0;
        background: var(--ai-sidebar);
        border-left: 1px solid var(--ai-line);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        transition: width 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease, transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .rsl-ai-drawer.sidebar-collapsed .rsl-ai-sidebar {
        width: 0;
        border-left-color: transparent;
        opacity: 0;
        pointer-events: none;
      }
      .rsl-ai-side-inner {
        width: 268px;
        height: 100%;
        display: flex;
        flex-direction: column;
        padding: 12px 10px 14px;
      }
      .rsl-ai-side-brand {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 4px 8px 12px;
        gap: 8px;
      }
      .rsl-ai-brand-lockup {
        display: inline-flex;
        align-items: center;
        gap: 9px;
        font-weight: 800;
        font-size: 0.94rem;
        color: var(--ai-ink);
      }
      .rsl-ai-brand-mark {
        width: 30px;
        height: 30px;
        border-radius: 9px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: var(--ai-surface);
        border: 1px solid var(--ai-line-strong);
        color: var(--ai-accent);
        flex-shrink: 0;
      }
      .rsl-ai-new-btn {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 10px 12px;
        border-radius: 11px;
        background: var(--ai-surface);
        border: 1px solid var(--ai-line);
        color: var(--ai-ink);
        font-weight: 700;
        font-size: 0.87rem;
        cursor: pointer;
        transition: background 0.15s ease, border-color 0.15s ease;
        margin-bottom: 14px;
      }
      .rsl-ai-new-btn:hover {
        border-color: var(--ai-line-strong);
        background: var(--ai-surface);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
      }
      .rsl-ai-chat-list {
        flex: 1;
        overflow-y: auto;
        padding: 2px 2px 8px;
        scrollbar-width: thin;
      }
      .rsl-ai-chat-group-label {
        font-size: 0.72rem;
        font-weight: 700;
        color: var(--ai-ink-3);
        padding: 10px 10px 5px;
      }
      .rsl-ai-chat-empty {
        font-size: 0.8rem;
        color: var(--ai-ink-3);
        padding: 18px 10px;
        line-height: 1.55;
        text-align: center;
      }
      .rsl-ai-chat-row {
        position: relative;
        display: flex;
        align-items: center;
        border-radius: 10px;
        margin-bottom: 2px;
        transition: background 0.14s ease;
      }
      .rsl-ai-chat-row:hover { background: var(--ai-hover); }
      .rsl-ai-chat-row.active { background: var(--ai-surface); box-shadow: 0 1px 2px rgba(0,0,0,0.04); }
      .rsl-ai-chat-open {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 9px 10px;
        border: none;
        background: none;
        color: var(--ai-ink);
        font-size: 0.83rem;
        font-weight: 600;
        text-align: right;
        cursor: pointer;
      }
      .rsl-ai-chat-open svg { color: var(--ai-ink-3); flex-shrink: 0; }
      .rsl-ai-chat-title {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .rsl-ai-chat-del {
        opacity: 0;
        width: 28px;
        height: 28px;
        margin-left: 4px;
        border-radius: 7px;
        border: none;
        background: none;
        color: var(--ai-ink-3);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition: opacity 0.14s ease, color 0.14s ease, background 0.14s ease;
      }
      .rsl-ai-chat-row:hover .rsl-ai-chat-del,
      .rsl-ai-chat-row.active .rsl-ai-chat-del,
      .rsl-ai-chat-del:focus-visible { opacity: 1; }
      .rsl-ai-chat-del:hover { color: var(--ai-danger); background: var(--ai-danger-soft); }
      .rsl-ai-side-foot {
        padding: 10px 10px 2px;
        border-top: 1px solid var(--ai-line);
        font-size: 0.72rem;
        color: var(--ai-ink-3);
        line-height: 1.5;
      }
      .rsl-ai-side-backdrop {
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(10, 11, 14, 0.45);
        z-index: 10000;
      }

      /* ---------- Main Conversation Pane ---------- */
      .rsl-ai-main {
        flex: 1;
        min-width: 0;
        height: 100%;
        display: flex;
        flex-direction: column;
        position: relative;
        background: var(--ai-bg);
      }

      /* Minimal Top Bar */
      .rsl-ai-topbar {
        height: 58px;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 0 16px;
        border-bottom: 1px solid transparent;
        transition: border-color 0.2s ease, background 0.2s ease;
        z-index: 5;
      }
      .rsl-ai-topbar.scrolled {
        border-bottom-color: var(--ai-line);
      }
      .rsl-ai-top-start,
      .rsl-ai-top-end {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .rsl-ai-top-btn {
        width: 36px;
        height: 36px;
        border-radius: 10px;
        border: none;
        background: transparent;
        color: var(--ai-ink-2);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition: background 0.14s ease, color 0.14s ease;
      }
      .rsl-ai-top-btn:hover {
        background: var(--ai-hover);
        color: var(--ai-ink);
      }
      .rsl-ai-top-btn.is-close:hover {
        background: var(--ai-danger-soft);
        color: var(--ai-danger);
      }
      .rsl-ai-model-title {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 5px 10px;
        border-radius: 999px;
        font-size: 0.9rem;
        font-weight: 800;
        color: var(--ai-ink);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .rsl-ai-conn-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: 999px;
        background: var(--ai-hover);
        color: var(--ai-ink-2);
        font-size: 0.72rem;
        font-weight: 700;
        white-space: nowrap;
      }
      .rsl-ai-conn-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--ai-accent);
        flex-shrink: 0;
      }
      .rsl-ai-conn-dot.is-offline { background: var(--ai-amber); }

      /* Scrollable Thread */
      .rsl-ai-scroll {
        flex: 1;
        overflow-y: auto;
        overflow-x: hidden;
        padding: 12px 18px 28px;
        scrollbar-width: thin;
        scrollbar-color: var(--ai-line-strong) transparent;
      }
      .rsl-ai-scroll::-webkit-scrollbar { width: 7px; }
      .rsl-ai-scroll::-webkit-scrollbar-thumb {
        background: var(--ai-line-strong);
        border-radius: 999px;
      }
      .rsl-ai-msgs {
        max-width: var(--ai-col);
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 24px;
        min-height: 100%;
      }

      /* ---------- Empty / Welcome State (Claude × Gemini) ---------- */
      .rsl-ai-welcome {
        margin: auto 0;
        padding: 20px 0 12px;
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        animation: rslAiFadeUp 0.35s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .rsl-ai-welcome-emblem {
        width: 56px;
        height: 56px;
        border-radius: 16px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: var(--ai-surface);
        border: 1px solid var(--ai-line);
        color: var(--ai-accent);
        margin-bottom: 18px;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.05);
      }
      .rsl-ai-welcome-emblem svg { width: 28px; height: 28px; }
      .rsl-ai-welcome h2 {
        margin: 0 0 8px;
        font-size: clamp(1.45rem, 3vw, 2.05rem);
        font-weight: 800;
        letter-spacing: -0.02em;
        color: var(--ai-ink);
        line-height: 1.3;
        text-wrap: balance;
      }
      .rsl-ai-welcome p {
        margin: 0 0 26px;
        max-width: 500px;
        font-size: 0.94rem;
        line-height: 1.65;
        color: var(--ai-ink-2);
      }
      .rsl-ai-starters {
        width: 100%;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
        margin-bottom: 16px;
      }
      .rsl-ai-starter {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 13px 15px;
        border-radius: 14px;
        border: 1px solid var(--ai-line);
        background: var(--ai-surface);
        color: var(--ai-ink);
        text-align: right;
        cursor: pointer;
        transition: border-color 0.16s ease, transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), background 0.16s ease;
      }
      .rsl-ai-starter:hover {
        border-color: var(--ai-line-strong);
        transform: translateY(-2px);
      }
      .rsl-ai-starter > .rsl-ai-starter-ico {
        width: 36px;
        height: 36px;
        border-radius: 10px;
        background: var(--ai-hover);
        color: var(--ai-accent);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .rsl-ai-starter > .rsl-ai-starter-ico svg { display: block; }
      .rsl-ai-starter > span:last-child {
        min-width: 0;
        flex: 1;
      }
      .rsl-ai-starter strong {
        display: block;
        font-size: 0.88rem;
        font-weight: 800;
        line-height: 1.35;
        margin-bottom: 2px;
      }
      .rsl-ai-starter > span:last-child > span {
        display: block;
        font-size: 0.78rem;
        color: var(--ai-ink-2);
        line-height: 1.45;
      }
      .rsl-ai-quick-row {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 7px;
      }
      .rsl-ai-chip {
        border: 1px solid var(--ai-line);
        background: transparent;
        color: var(--ai-ink-2);
        border-radius: 999px;
        padding: 5px 12px;
        font-size: 0.77rem;
        font-weight: 700;
        cursor: pointer;
        transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
      }
      .rsl-ai-chip:hover {
        background: var(--ai-surface);
        color: var(--ai-ink);
        border-color: var(--ai-line-strong);
      }

      /* ---------- Conversation Turns ---------- */
      .rsl-ai-user {
        align-self: flex-start;
        max-width: min(82%, 560px);
        background: var(--ai-user-bg);
        color: var(--ai-ink);
        padding: 12px 16px;
        border-radius: 18px 18px 4px 18px;
        font-size: 0.95rem;
        font-weight: 600;
        line-height: 1.65;
        white-space: pre-wrap;
        word-break: break-word;
        animation: rslAiFadeUp 0.2s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .rsl-ai-user-img {
        max-width: 220px;
        max-height: 220px;
        object-fit: cover;
        border-radius: 12px;
        display: block;
        margin-bottom: 8px;
        border: 1px solid var(--ai-line);
        cursor: zoom-in;
      }

      .rsl-ai-bot-group {
        display: flex;
        flex-direction: column;
        gap: 10px;
        animation: rslAiFadeUp 0.26s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes rslAiFadeUp {
        from { opacity: 0; transform: translateY(6px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .rsl-ai-answer {
        display: flex;
        gap: 13px;
        align-items: flex-start;
      }
      .rsl-ai-avatar {
        width: 30px;
        height: 30px;
        border-radius: 999px;
        background: var(--ai-surface);
        border: 1px solid var(--ai-line);
        color: var(--ai-accent);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        margin-top: 2px;
      }
      .rsl-ai-avatar svg { width: 16px; height: 16px; }
      .rsl-ai-avatar.is-thinking {
        animation: rslAiPulse 1.5s ease-in-out infinite;
      }
      @keyframes rslAiPulse {
        0%, 100% { transform: scale(1); border-color: var(--ai-line); }
        50% { transform: scale(1.06); border-color: var(--ai-accent); }
      }
      .rsl-ai-answer-col {
        flex: 1;
        min-width: 0;
      }
      .rsl-ai-answer-meta {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 6px;
        font-size: 0.78rem;
      }
      .rsl-ai-answer-name {
        font-weight: 800;
        color: var(--ai-ink);
      }
      .rsl-ai-source-tag {
        color: var(--ai-accent-ink);
        background: var(--ai-accent-soft);
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 0.71rem;
        font-weight: 700;
      }
      .rsl-ai-source-tag.is-offline {
        color: var(--ai-amber);
        background: var(--ai-amber-soft);
      }
      .rsl-ai-prose {
        font-size: 0.98rem;
        line-height: 1.85;
        color: var(--ai-ink);
        white-space: pre-line;
        word-break: break-word;
        direction: auto;
      }
      .rsl-ai-prose strong {
        font-weight: 800;
        color: var(--ai-ink);
      }
      .rsl-ai-note {
        font-size: 0.8rem;
        color: var(--ai-amber);
        font-weight: 700;
        margin-bottom: 10px;
      }
      .rsl-ai-understood {
        font-size: 0.76rem;
        color: var(--ai-ink-2);
        margin-bottom: 10px;
      }

      /* Thinking indicator */
      .rsl-ai-thinking-row {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 6px 0;
        color: var(--ai-ink-2);
        font-size: 0.9rem;
        font-weight: 600;
      }
      .rsl-ai-dots {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .rsl-ai-dots i {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--ai-accent);
        opacity: 0.3;
        animation: rslAiDot 1.2s ease-in-out infinite;
      }
      .rsl-ai-dots i:nth-child(2) { animation-delay: 0.18s; }
      .rsl-ai-dots i:nth-child(3) { animation-delay: 0.36s; }
      @keyframes rslAiDot {
        0%, 80%, 100% { opacity: 0.25; transform: translateY(0); }
        40% { opacity: 1; transform: translateY(-2.5px); }
      }

      /* Offline Hits (calm editorial cards) */
      .rsl-ai-hits-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .rsl-ai-hit {
        padding: 13px 15px;
        border-radius: 13px;
        background: var(--ai-surface);
        border: 1px solid var(--ai-line);
        line-height: 1.65;
      }
      .rsl-ai-hit-title {
        font-weight: 800;
        font-size: 0.92rem;
        margin: 4px 0;
        color: var(--ai-ink);
        direction: auto;
      }
      .rsl-ai-hit-body {
        font-size: 0.9rem;
        color: var(--ai-ink);
        white-space: pre-line;
        direction: auto;
      }
      .rsl-ai-hit small {
        display: block;
        margin-top: 6px;
        font-size: 0.74rem;
        color: var(--ai-ink-3);
      }
      .rsl-ai-kind {
        display: inline-block;
        font-size: 0.7rem;
        font-weight: 800;
        padding: 2px 8px;
        border-radius: 999px;
        background: var(--ai-accent-soft);
        color: var(--ai-accent-ink);
      }

      /* Source File Chips */
      .rsl-ai-sources {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
        margin-top: 12px;
      }
      .rsl-ai-src-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 11px;
        border-radius: 999px;
        border: 1px solid var(--ai-line);
        background: var(--ai-surface);
        color: var(--ai-ink);
        font-size: 0.76rem;
        font-weight: 700;
        cursor: pointer;
        transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
        max-width: 260px;
      }
      .rsl-ai-src-btn span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .rsl-ai-src-btn svg { color: var(--ai-accent); flex-shrink: 0; }
      .rsl-ai-src-btn:hover {
        border-color: var(--ai-accent);
        color: var(--ai-accent-ink);
      }

      /* Message Action Bar (Copy, Regenerate) */
      .rsl-ai-actions {
        display: flex;
        align-items: center;
        gap: 4px;
        margin-top: 10px;
      }
      .rsl-ai-act-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 5px 9px;
        border-radius: 8px;
        border: none;
        background: transparent;
        color: var(--ai-ink-3);
        font-size: 0.76rem;
        font-weight: 700;
        cursor: pointer;
        transition: background 0.14s ease, color 0.14s ease;
      }
      .rsl-ai-act-btn:hover {
        background: var(--ai-hover);
        color: var(--ai-ink);
      }
      .rsl-ai-act-btn.copied { color: var(--ai-accent-ink); }

      /* ---------- Floating Pill Composer (Signature Claude/Gemini) ---------- */
      .rsl-ai-composer-wrap {
        flex-shrink: 0;
        padding: 8px 16px max(14px, env(safe-area-inset-bottom));
        background: linear-gradient(to top, var(--ai-bg) 78%, transparent);
        position: relative;
        z-index: 6;
      }
      .rsl-ai-composer {
        position: relative;
        max-width: var(--ai-col);
        margin: 0 auto;
        background: var(--ai-surface);
        border: 1px solid var(--ai-line-strong);
        border-radius: 22px;
        box-shadow: var(--ai-shadow-composer);
        padding: 11px 13px 10px;
        display: flex;
        flex-direction: column;
        gap: 9px;
        transition: border-color 0.18s ease, box-shadow 0.18s ease;
      }
      .rsl-ai-composer:focus-within {
        border-color: rgba(26, 25, 23, 0.32);
        box-shadow: 0 4px 10px rgba(24, 22, 18, 0.06), 0 18px 40px rgba(24, 22, 18, 0.11);
      }
      html[data-theme="dark"] .rsl-ai-composer:focus-within {
        border-color: rgba(255, 255, 255, 0.28);
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.36), 0 20px 46px rgba(0, 0, 0, 0.5);
      }
      .rsl-ai-composer.is-recording {
        border-color: var(--ai-danger);
      }

      .rsl-ai-img-preview {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 6px 8px;
        border-radius: 12px;
        background: var(--ai-hover);
        font-size: 0.79rem;
        color: var(--ai-ink);
      }
      .rsl-ai-img-preview[hidden] { display: none !important; }
      .rsl-ai-img-preview img {
        width: 44px;
        height: 44px;
        object-fit: cover;
        border-radius: 9px;
        border: 1px solid var(--ai-line);
        flex-shrink: 0;
      }
      .rsl-ai-img-preview span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-weight: 700;
      }
      .rsl-ai-img-preview button {
        margin-inline-start: auto;
        width: 26px;
        height: 26px;
        border-radius: 999px;
        border: none;
        background: var(--ai-surface);
        color: var(--ai-ink-2);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
      }
      .rsl-ai-img-preview button:hover {
        background: var(--ai-danger-soft);
        color: var(--ai-danger);
      }

      .rsl-ai-textarea {
        width: 100%;
        min-height: 26px;
        max-height: 168px;
        border: none;
        outline: none;
        resize: none;
        background: transparent;
        color: var(--ai-ink);
        font-family: inherit;
        font-size: 0.96rem;
        line-height: 1.55;
        padding: 3px 6px 0;
        overflow-y: auto;
      }
      .rsl-ai-textarea::placeholder { color: var(--ai-ink-3); }

      /* Inline Live Voice Waveform inside Composer */
      .rsl-ai-wave {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 6px 10px;
        border-radius: 12px;
        background: var(--ai-danger-soft);
        direction: rtl;
      }
      .rsl-ai-wave[hidden] { display: none !important; }
      .rsl-ai-wave-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--ai-danger);
        flex-shrink: 0;
        animation: rslWaveDot 1s ease-in-out infinite;
      }
      @keyframes rslWaveDot { 50% { opacity: 0.35; transform: scale(0.8); } }
      .rsl-ai-wave-time {
        font-size: 0.8rem;
        font-weight: 800;
        color: var(--ai-danger);
        font-variant-numeric: tabular-nums;
        min-width: 36px;
        direction: ltr;
        text-align: center;
        flex-shrink: 0;
      }
      .rsl-ai-wave-bars {
        flex: 1;
        height: 26px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 3px;
        overflow: hidden;
      }
      .rsl-ai-wave-bars i {
        display: block;
        width: 3px;
        height: 5px;
        min-height: 4px;
        max-height: 24px;
        border-radius: 999px;
        background: var(--ai-danger);
        transition: height 60ms linear;
      }
      .rsl-ai-wave-hint {
        font-size: 0.74rem;
        font-weight: 700;
        color: var(--ai-ink-2);
        white-space: nowrap;
      }

      /* Composer Inner Toolbar */
      .rsl-ai-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .rsl-ai-tools-start,
      .rsl-ai-tools-end {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .rsl-ai-icon-btn {
        border: 1px solid transparent;
        background: transparent;
        color: var(--ai-ink-2);
        width: 36px;
        height: 36px;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition: background 0.15s ease, color 0.15s ease, transform 0.15s ease;
      }
      .rsl-ai-icon-btn:hover {
        background: var(--ai-hover);
        color: var(--ai-ink);
      }
      .rsl-ai-icon-btn.recording {
        background: var(--ai-danger) !important;
        color: #ffffff !important;
        animation: rslMicPulse 1.15s ease-in-out infinite;
      }
      @keyframes rslMicPulse { 50% { transform: scale(1.07); opacity: 0.88; } }

      /* Paperclip Attach Menu Popover */
      .rsl-ai-attach-wrap {
        position: static;
      }
      .rsl-ai-attach-menu {
        position: absolute;
        bottom: calc(100% + 10px);
        right: 8px;
        min-width: 196px;
        background: var(--ai-surface);
        border: 1px solid var(--ai-line-strong);
        border-radius: 14px;
        box-shadow: var(--ai-shadow-pop);
        padding: 6px;
        z-index: 32;
        display: flex;
        flex-direction: column;
        gap: 2px;
        animation: rslAiFadeUp 0.15s ease;
      }
      .rsl-ai-attach-menu[hidden] { display: none !important; }
      .rsl-ai-attach-opt {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        padding: 9px 12px;
        border-radius: 10px;
        border: none;
        background: transparent;
        color: var(--ai-ink);
        font-size: 0.84rem;
        font-weight: 700;
        text-align: right;
        cursor: pointer;
        transition: background 0.12s ease, color 0.12s ease;
      }
      .rsl-ai-attach-opt svg {
        color: var(--ai-accent);
        flex-shrink: 0;
      }
      .rsl-ai-attach-opt:hover {
        background: var(--ai-hover);
      }
      .rsl-ai-file-badge {
        width: 38px;
        height: 38px;
        border-radius: 9px;
        background: var(--ai-accent-soft);
        color: var(--ai-accent-ink);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      /* Subject Scope Selector Popover (anchors above entire composer capsule) */
      .rsl-ai-scope-wrap {
        position: static;
      }
      .rsl-ai-scope-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 32px;
        padding: 0 11px;
        border-radius: 999px;
        border: 1px solid var(--ai-line);
        background: transparent;
        color: var(--ai-ink-2);
        font-size: 0.77rem;
        font-weight: 700;
        cursor: pointer;
        max-width: 195px;
        transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
      }
      .rsl-ai-scope-btn span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .rsl-ai-scope-btn:hover {
        background: var(--ai-hover);
        color: var(--ai-ink);
      }
      .rsl-ai-scope-btn.is-filtered {
        background: var(--ai-accent-soft);
        border-color: transparent;
        color: var(--ai-accent-ink);
      }
      .rsl-ai-scope-menu {
        position: absolute;
        bottom: calc(100% + 10px);
        right: 10px;
        min-width: 248px;
        max-width: calc(100% - 20px);
        max-height: 360px;
        overflow-y: auto;
        background: var(--ai-surface);
        border: 1px solid var(--ai-line-strong);
        border-radius: 14px;
        box-shadow: var(--ai-shadow-pop);
        padding: 6px;
        z-index: 30;
        display: flex;
        flex-direction: column;
        gap: 2px;
        animation: rslAiFadeUp 0.15s ease;
      }
      .rsl-ai-scope-menu[hidden] { display: none !important; }
      .rsl-ai-scope-opt {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 11px;
        border-radius: 9px;
        border: none;
        background: transparent;
        color: var(--ai-ink);
        font-size: 0.81rem;
        font-weight: 600;
        text-align: left;
        direction: ltr;
        cursor: pointer;
        transition: background 0.12s ease;
      }
      .rsl-ai-scope-opt.is-ar { direction: rtl; text-align: right; }
      .rsl-ai-scope-opt:hover { background: var(--ai-hover); }
      .rsl-ai-scope-opt.active {
        background: var(--ai-accent-soft);
        color: var(--ai-accent-ink);
        font-weight: 800;
      }

      /* Send / Stop Circular Button */
      .rsl-ai-send {
        width: 36px;
        height: 36px;
        border-radius: 999px;
        border: none;
        background: var(--ai-send-bg);
        color: var(--ai-send-ink);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition: opacity 0.15s ease, transform 0.15s ease, background 0.15s ease;
      }
      .rsl-ai-send:hover:not(:disabled) { transform: scale(1.05); }
      .rsl-ai-send:disabled {
        opacity: 0.3;
        cursor: not-allowed;
      }
      .rsl-ai-send.is-stop {
        background: var(--ai-danger);
        color: #ffffff;
        opacity: 1 !important;
      }

      .rsl-ai-status-line {
        max-width: var(--ai-col);
        margin: 6px auto 0;
        text-align: center;
        font-size: 0.72rem;
        color: var(--ai-ink-3);
        min-height: 16px;
        line-height: 1.4;
      }

      /* Drag & Drop Overlay */
      .rsl-ai-drop-overlay {
        position: absolute;
        inset: 14px;
        border-radius: 20px;
        border: 2px dashed var(--ai-accent);
        background: var(--ai-bg);
        opacity: 0.94;
        z-index: 40;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
        color: var(--ai-accent-ink);
        font-size: 1rem;
        font-weight: 800;
        pointer-events: none;
      }
      .rsl-ai-drop-overlay[hidden] { display: none !important; }

      /* Image Lightbox */
      .rsl-ai-lightbox {
        position: fixed;
        inset: 0;
        z-index: 10020;
        background: rgba(8, 9, 12, 0.86);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        cursor: zoom-out;
      }
      .rsl-ai-lightbox[hidden] { display: none !important; }
      .rsl-ai-lightbox img {
        max-width: 94vw;
        max-height: 90dvh;
        border-radius: 14px;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.55);
      }

      /* Stacked Math Fractions */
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

      /* ---------- Responsive ---------- */
      @media (max-width: 860px) {
        .rsl-ai-sidebar {
          position: fixed;
          top: 0;
          bottom: 0;
          right: 0;
          width: 280px !important;
          max-width: 84vw;
          z-index: 10001;
          opacity: 1 !important;
          pointer-events: auto !important;
          transform: translateX(0);
          box-shadow: -8px 0 32px rgba(0, 0, 0, 0.22);
        }
        .rsl-ai-drawer.sidebar-collapsed .rsl-ai-sidebar {
          transform: translateX(100%);
          box-shadow: none;
          pointer-events: none !important;
        }
        .rsl-ai-drawer:not(.sidebar-collapsed) .rsl-ai-side-backdrop {
          display: block;
        }
        .rsl-ai-side-inner { width: 100%; }
      }
      @media (max-width: 640px) {
        .rsl-ai-fab {
          left: 12px !important;
          bottom: 14px !important;
          width: 46px !important;
          height: 46px !important;
          padding: 0 !important;
          border-radius: 50% !important;
          justify-content: center !important;
          gap: 0 !important;
        }
        .rsl-ai-fab > span:not(.rsl-ai-fab-dot) { display: none !important; }
        .rsl-ai-fab .rsl-ai-fab-dot { position: absolute !important; top: 4px !important; right: 4px !important; }
        .rsl-ai-starters { grid-template-columns: 1fr; }
        .rsl-ai-scroll { padding: 10px 14px 20px; }
        .rsl-ai-composer-wrap { padding: 6px 10px max(12px, env(safe-area-inset-bottom)); }
        .rsl-ai-composer { border-radius: 20px; padding: 9px 10px 8px; }
        .rsl-ai-wave-hint { display: none; }

      .rsl-ai-composer textarea,
      .rsl-ai-composer textarea:focus,
      .rsl-ai-composer textarea:focus-visible,
      .rsl-ai-composer input,
      .rsl-ai-composer input:focus,
      .rsl-ai-composer input:focus-visible,
      #rsl-ai-input,
      #rsl-ai-input:focus,
      #rsl-ai-input:focus-visible,
      #rsl-ai-ta,
      #rsl-ai-ta:focus,
      #rsl-ai-ta:focus-visible {
        outline: none !important;
        outline-offset: 0 !important;
        box-shadow: none !important;
        border: 0 !important;
      }
      .rsl-ai-composer:focus-within {
        border-color: rgba(255, 255, 255, 0.28) !important;
        box-shadow: none !important;
      }

        .rsl-ai-conn-pill { display: none; }
        .rsl-ai-user { max-width: 90%; }
        .rsl-ai-scope-btn { max-width: 145px; font-size: 0.73rem; }
      }
      @media (prefers-reduced-motion: reduce) {
        .rsl-ai-drawer, .rsl-ai-welcome, .rsl-ai-user, .rsl-ai-bot-group,
        .rsl-ai-avatar.is-thinking, .rsl-ai-dots i, .rsl-ai-icon-btn.recording {
          animation: none !important;
          transition: none !important;
        }
      }
    
      .rsl-ai-composer textarea,
      .rsl-ai-composer textarea:focus,
      .rsl-ai-composer textarea:focus-visible,
      .rsl-ai-composer input,
      .rsl-ai-composer input:focus,
      .rsl-ai-composer input:focus-visible,
      #rsl-ai-input,
      #rsl-ai-input:focus,
      #rsl-ai-input:focus-visible,
      #rsl-ai-ta,
      #rsl-ai-ta:focus,
      #rsl-ai-ta:focus-visible {
        outline: none !important;
        outline-offset: 0 !important;
        box-shadow: none !important;
        border: 0 !important;
      }
      .rsl-ai-composer:focus-within {
        border-color: rgba(255, 255, 255, 0.28) !important;
        box-shadow: none !important;
      }

    `;
    document.head.appendChild(style);
  }

  function welcomeHTML() {
    return `
      <div class="rsl-ai-welcome" id="rsl-ai-welcome">
        <div class="rsl-ai-welcome-emblem">${ICON_TRAIN}</div>
        <h2>أهلاً بيك، أساعدك في إيه النهارده؟</h2>
        <p>${WORKER_URL
          ? 'مدعوم بالذكاء الاصطناعي وملفات الـ 7 مواد — اشرح محاضرات، حل مسائل وصور، أو راجع جدول الامتحانات.'
          : 'المساعد الأوفلاين جاهز للبحث الفوري في كل ملفات المنهج والقاموس وجدول الامتحانات.'}</p>
        <div class="rsl-ai-starters">
          ${WELCOME_CARDS.map((c, idx) => `
            <button type="button" class="rsl-ai-starter" data-starter="${idx}">
              <span class="rsl-ai-starter-ico">${c.icon}</span>
              <span>
                <strong>${esc(c.title)}</strong>
                <span>${esc(c.sub)}</span>
              </span>
            </button>
          `).join('')}
        </div>
        <div class="rsl-ai-quick-row">
          ${QUICK_CHIPS.filter((c) => c !== 'مواعيد الامتحانات').map((c) => `<button type="button" class="rsl-ai-chip" data-chip="${esc(c)}">${esc(c)}</button>`).join('')}
        </div>
      </div>
    `;
  }

  function mount() {
    if (document.getElementById('rsl-ai-fab')) return;
    injectStyles();

    const isMobileInit = window.innerWidth <= 860;
    const savedChats = loadChats();
    let activeChatId = null;
    let activeSubject = 'all';
    let chatHistory = [];
    let activeMessages = []; // persisted lightweight transcript for current chat
    let activeAbort = null;
    let thinkingTimer = null;
    let lastUserQuery = '';

    const fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'rsl-ai-fab';
    fab.className = 'rsl-ai-fab';
    fab.setAttribute('aria-label', 'افتح مساعد السكك الحديدية');
    fab.innerHTML = `${ICON_TRAIN}<span>مساعد السكة</span><span class="rsl-ai-fab-dot${WORKER_URL && navigator.onLine ? '' : ' offline'}" aria-hidden="true"></span>`;
    document.body.appendChild(fab);

    const drawer = document.createElement('div');
    drawer.id = 'rsl-ai-drawer';
    drawer.className = `rsl-ai-drawer${isMobileInit ? ' sidebar-collapsed' : ''}`;
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-label', 'مساعد السكك الحديدية');
    drawer.innerHTML = `
      <aside class="rsl-ai-sidebar" id="rsl-ai-sidebar" aria-label="سجل المحادثات">
        <div class="rsl-ai-side-inner">
          <div class="rsl-ai-side-brand">
            <span class="rsl-ai-brand-lockup">
              <span class="rsl-ai-brand-mark">${ICON_TRAIN}</span>
              <span>Railway AI</span>
            </span>
          </div>
          <button type="button" class="rsl-ai-new-btn" id="rsl-ai-new-side">
            ${ICON_NEW_CHAT}
            <span>محادثة جديدة</span>
          </button>
          <div class="rsl-ai-chat-list" id="rsl-ai-chat-list"></div>
          <div class="rsl-ai-side-foot">
            المحادثات تتحفظ محلياً على جهازك فقط. الصور المرفوعة مش بتتخزّن في السجل.
          </div>
        </div>
      </aside>
      <div class="rsl-ai-side-backdrop" id="rsl-ai-side-backdrop"></div>

      <main class="rsl-ai-main">
        <div class="rsl-ai-drop-overlay" id="rsl-ai-drop" hidden>
          ${ICON_UPLOAD}
          <span>سيب الصورة أو الملف هنا عشان أقرأه وأحله</span>
        </div>

        <header class="rsl-ai-topbar" id="rsl-ai-topbar">
          <div class="rsl-ai-top-start">
            <button type="button" class="rsl-ai-top-btn" id="rsl-ai-side-toggle" title="المحادثات السابقة" aria-label="إظهار أو إخفاء القائمة">${ICON_SIDEBAR}</button>
            <span class="rsl-ai-model-title" id="rsl-ai-top-title">مساعد السكك الحديدية</span>
            <span class="rsl-ai-conn-pill" id="rsl-ai-conn-pill">
              <span class="rsl-ai-conn-dot${WORKER_URL && navigator.onLine ? '' : ' is-offline'}" id="rsl-ai-conn-dot"></span>
              <span id="rsl-ai-conn-text">${WORKER_URL && navigator.onLine ? 'Gemini متصل' : 'وضع أوفلاين'}</span>
            </span>
          </div>
          <div class="rsl-ai-top-end">
            <button type="button" class="rsl-ai-top-btn" id="rsl-ai-clear" title="محادثة جديدة" aria-label="محادثة جديدة">${ICON_NEW_CHAT}</button>
            <button type="button" class="rsl-ai-top-btn is-close" id="rsl-ai-close" title="إغلاق (Esc)" aria-label="إغلاق">${ICON_CLOSE}</button>
          </div>
        </header>

        <div class="rsl-ai-scroll" id="rsl-ai-scroll">
          <div class="rsl-ai-msgs" id="rsl-ai-msgs">${welcomeHTML()}</div>
        </div>

        <div class="rsl-ai-composer-wrap">
          <form class="rsl-ai-composer" id="rsl-ai-form">
            <input type="file" id="rsl-ai-file" accept="image/*" hidden />
            <input type="file" id="rsl-ai-doc-file" accept=".pdf,.txt,.md,.csv,.json,application/pdf,text/plain" hidden />
            <input type="file" id="rsl-ai-cam-file" accept="image/*" capture="environment" hidden />
            <div id="rsl-ai-img-preview" class="rsl-ai-img-preview" hidden></div>
            <div id="rsl-ai-wave" class="rsl-ai-wave" hidden aria-live="polite">
              <span class="rsl-ai-wave-dot"></span>
              <span class="rsl-ai-wave-time" id="rsl-ai-wave-time">0:00</span>
              <div class="rsl-ai-wave-bars" id="rsl-ai-wave-bars">${'<i></i>'.repeat(24)}</div>
              <span class="rsl-ai-wave-hint">اضغط على المربع الأحمر للإيقاف</span>
            </div>
            <textarea id="rsl-ai-input" class="rsl-ai-textarea" rows="1" dir="auto" placeholder="اسأل في المنهج أو ارفع صورة..." autocomplete="off"></textarea>
            <div class="rsl-ai-toolbar">
              <div class="rsl-ai-tools-start">
                <div class="rsl-ai-attach-wrap">
                  <button type="button" class="rsl-ai-icon-btn" id="rsl-ai-img-btn" title="إرفاق صورة أو ملف أو فتح الكاميرا" aria-label="إرفاق" aria-haspopup="menu" aria-expanded="false">${ICON_ATTACH}</button>
                  <div class="rsl-ai-attach-menu" id="rsl-ai-attach-menu" role="menu" hidden>
                    <button type="button" class="rsl-ai-attach-opt" id="rsl-ai-opt-image" role="menuitem">${ICON_IMAGE}<span>صورة</span></button>
                    <button type="button" class="rsl-ai-attach-opt" id="rsl-ai-opt-file" role="menuitem">${ICON_FILE}<span>ملف (PDF / TXT)</span></button>
                    <button type="button" class="rsl-ai-attach-opt" id="rsl-ai-opt-cam" role="menuitem">${ICON_CAMERA}<span>الكاميرا</span></button>
                  </div>
                </div>
                <div class="rsl-ai-scope-wrap">
                  <button type="button" class="rsl-ai-scope-btn" id="rsl-ai-scope-btn" aria-haspopup="listbox" aria-expanded="false" title="تحديد مادة للتركيز">
                    ${ICON_LAYERS}
                    <span id="rsl-ai-scope-label">كل المواد</span>
                    ${ICON_CHEVRON}
                  </button>
                  <div class="rsl-ai-scope-menu" id="rsl-ai-scope-menu" role="listbox" hidden></div>
                </div>
              </div>
              <div class="rsl-ai-tools-end">
                <button type="button" class="rsl-ai-icon-btn" id="rsl-ai-mic-btn" title="اضغط للتحدث بصوتك" aria-label="تشغيل الميكروفون">${ICON_MIC}</button>
                <button type="submit" class="rsl-ai-send" id="rsl-ai-send" title="إرسال" aria-label="إرسال" disabled>${ICON_ARROW_UP}</button>
              </div>
            </div>
          </form>
          <div class="rsl-ai-status-line" id="rsl-ai-status">يدعم العربي والإنجليزي والصور والصوت • Enter للإرسال • Shift+Enter لسطر جديد</div>
        </div>
      </main>

      <div class="rsl-ai-lightbox" id="rsl-ai-lightbox" hidden>
        <img id="rsl-ai-lightbox-img" alt="معاينة الصورة" />
      </div>
    `;
    document.body.appendChild(drawer);

    const scrollEl = drawer.querySelector('#rsl-ai-scroll');
    const topbarEl = drawer.querySelector('#rsl-ai-topbar');
    const msgs = drawer.querySelector('#rsl-ai-msgs');
    const composerEl = drawer.querySelector('#rsl-ai-form');
    const inp = drawer.querySelector('#rsl-ai-input');
    const sendBtn = drawer.querySelector('#rsl-ai-send');
    const fileInp = drawer.querySelector('#rsl-ai-file');
    const docFileInp = drawer.querySelector('#rsl-ai-doc-file');
    const camFileInp = drawer.querySelector('#rsl-ai-cam-file');
    const imgBtn = drawer.querySelector('#rsl-ai-img-btn');
    const attachMenu = drawer.querySelector('#rsl-ai-attach-menu');
    const micBtn = drawer.querySelector('#rsl-ai-mic-btn');
    const previewEl = drawer.querySelector('#rsl-ai-img-preview');
    const statusEl = drawer.querySelector('#rsl-ai-status');
    const connDot = drawer.querySelector('#rsl-ai-conn-dot');
    const connText = drawer.querySelector('#rsl-ai-conn-text');
    const fabDot = fab.querySelector('.rsl-ai-fab-dot');
    const chatListEl = drawer.querySelector('#rsl-ai-chat-list');
    const scopeBtn = drawer.querySelector('#rsl-ai-scope-btn');
    const scopeLabel = drawer.querySelector('#rsl-ai-scope-label');
    const scopeMenu = drawer.querySelector('#rsl-ai-scope-menu');
    const topTitleEl = drawer.querySelector('#rsl-ai-top-title');
    const dropOverlay = drawer.querySelector('#rsl-ai-drop');
    const lightboxEl = drawer.querySelector('#rsl-ai-lightbox');
    const lightboxImg = drawer.querySelector('#rsl-ai-lightbox-img');

    const DEFAULT_STATUS = 'يدعم العربي والإنجليزي والصور والصوت • Enter للإرسال • Shift+Enter لسطر جديد';
    let pendingImage = null; // { mimeType, data, dataUrl, name, isPdf?, textContent? }

    function setConnectionBadge(mode, label) {
      const online = mode === 'online';
      connDot.classList.toggle('is-offline', !online);
      fabDot?.classList.toggle('offline', !online);
      connText.textContent = label || (online ? 'Gemini متصل' : 'وضع أوفلاين');
    }

    function updateSendState() {
      if (activeAbort) {
        sendBtn.disabled = false;
        sendBtn.classList.add('is-stop');
        sendBtn.innerHTML = ICON_STOP;
        sendBtn.title = 'إيقاف الإجابة';
        sendBtn.setAttribute('aria-label', 'إيقاف الإجابة');
        return;
      }
      sendBtn.classList.remove('is-stop');
      sendBtn.innerHTML = ICON_ARROW_UP;
      sendBtn.title = 'إرسال';
      sendBtn.setAttribute('aria-label', 'إرسال');
      sendBtn.disabled = !(inp.value.trim() || pendingImage);
    }

    function autoGrowInput() {
      inp.style.height = 'auto';
      const next = Math.min(168, Math.max(26, inp.scrollHeight));
      inp.style.height = `${next}px`;
      updateSendState();
    }

    function scrollToBottom(smooth) {
      if (!scrollEl) return;
      if (smooth) scrollEl.scrollTo({ top: scrollEl.scrollHeight, behavior: 'smooth' });
      else scrollEl.scrollTop = scrollEl.scrollHeight;
    }

    scrollEl.addEventListener('scroll', () => {
      topbarEl.classList.toggle('scrolled', scrollEl.scrollTop > 8);
    }, { passive: true });

    window.addEventListener('online', () => {
      if (WORKER_URL) setConnectionBadge('online', 'Gemini متصل');
    });
    window.addEventListener('offline', () => setConnectionBadge('offline', 'وضع أوفلاين'));

    /* -------- Subject Scope Picker -------- */
    function renderScopeMenu() {
      const subjects = getSubjectList();
      scopeMenu.innerHTML = `
        <button type="button" class="rsl-ai-scope-opt is-ar${activeSubject === 'all' ? ' active' : ''}" data-scope="all">
          <span>كل المواد (بحث شامل)</span>
          ${activeSubject === 'all' ? ICON_CHECK : ''}
        </button>
        ${subjects.map((s) => `
          <button type="button" class="rsl-ai-scope-opt${activeSubject === s.id ? ' active' : ''}" data-scope="${esc(s.id)}">
            <span>${esc(s.enTitle)}</span>
            ${activeSubject === s.id ? ICON_CHECK : ''}
          </button>
        `).join('')}
      `;
      if (activeSubject === 'all') {
        scopeLabel.textContent = 'كل المواد';
        scopeBtn.classList.remove('is-filtered');
      } else {
        const hit = subjects.find((s) => s.id === activeSubject);
        scopeLabel.textContent = hit ? hit.enTitle : activeSubject;
        scopeBtn.classList.add('is-filtered');
      }
    }

    function closeScopeMenu() {
      scopeMenu.hidden = true;
      scopeBtn.setAttribute('aria-expanded', 'false');
    }

    function closeAttachMenu() {
      if (!attachMenu) return;
      attachMenu.hidden = true;
      imgBtn?.setAttribute('aria-expanded', 'false');
    }

    scopeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeAttachMenu();
      renderScopeMenu();
      const willOpen = scopeMenu.hidden;
      scopeMenu.hidden = !willOpen;
      scopeBtn.setAttribute('aria-expanded', String(willOpen));
    });
    scopeMenu.addEventListener('click', (e) => {
      const opt = e.target.closest('[data-scope]');
      if (!opt) return;
      activeSubject = opt.dataset.scope || 'all';
      renderScopeMenu();
      closeScopeMenu();
      inp.focus();
    });
    drawer.addEventListener('click', (e) => {
      if (!e.target.closest('.rsl-ai-scope-wrap')) closeScopeMenu();
      if (!e.target.closest('.rsl-ai-attach-wrap')) closeAttachMenu();
    });
    renderScopeMenu();

    /* -------- Image Upload / Paste / Drag-and-Drop -------- */
    function clearPendingImage() {
      pendingImage = null;
      previewEl.hidden = true;
      previewEl.innerHTML = '';
      fileInp.value = '';
      if (docFileInp) docFileInp.value = '';
      if (camFileInp) camFileInp.value = '';
      updateSendState();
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

    async function attachImageFile(f) {
      if (!f || !String(f.type || '').startsWith('image/')) return;
      try {
        pendingImage = await compressImageToBase64(f);
        previewEl.hidden = false;
        previewEl.innerHTML = `
          <img src="${pendingImage.dataUrl}" alt="صورة مرفقة" />
          <span>${esc(pendingImage.name)}</span>
          <button type="button" id="rsl-ai-img-rm" aria-label="إزالة الصورة">${ICON_CLOSE}</button>
        `;
        previewEl.querySelector('#rsl-ai-img-rm')?.addEventListener('click', clearPendingImage);
        updateSendState();
        inp.focus();
      } catch {
        clearPendingImage();
      }
    }

    async function attachDocFile(f) {
      if (!f) return;
      const name = f.name || 'ملف';
      const lower = name.toLowerCase();
      try {
        if (f.type === 'application/pdf' || lower.endsWith('.pdf')) {
          if (f.size > 4 * 1024 * 1024) {
            if (statusEl) statusEl.textContent = '⚠️ حجم الـ PDF كبير (أقصى حد 4 ميجا) — جرّب رفع صورة للصفحة.';
            return;
          }
          const data = await blobToBase64(f);
          pendingImage = { mimeType: 'application/pdf', data, dataUrl: '', name, isPdf: true };
          previewEl.hidden = false;
          previewEl.innerHTML = `
            <span class="rsl-ai-file-badge">${ICON_FILE}</span>
            <span>${esc(name)}</span>
            <button type="button" id="rsl-ai-img-rm" aria-label="إزالة الملف">${ICON_CLOSE}</button>
          `;
          previewEl.querySelector('#rsl-ai-img-rm')?.addEventListener('click', clearPendingImage);
          updateSendState();
          inp.focus();
          return;
        }
        // Plain text / Markdown / CSV / JSON
        const txt = (await f.text()).slice(0, 14000);
        pendingImage = { mimeType: 'text/plain', data: '', dataUrl: '', name, textContent: txt };
        previewEl.hidden = false;
        previewEl.innerHTML = `
          <span class="rsl-ai-file-badge">${ICON_FILE}</span>
          <span>${esc(name)}</span>
          <button type="button" id="rsl-ai-img-rm" aria-label="إزالة الملف">${ICON_CLOSE}</button>
        `;
        previewEl.querySelector('#rsl-ai-img-rm')?.addEventListener('click', clearPendingImage);
        updateSendState();
        inp.focus();
      } catch {
        clearPendingImage();
      }
    }

    imgBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      closeScopeMenu();
      const willOpen = attachMenu.hidden;
      attachMenu.hidden = !willOpen;
      imgBtn.setAttribute('aria-expanded', String(willOpen));
    });
    drawer.querySelector('#rsl-ai-opt-image')?.addEventListener('click', () => {
      closeAttachMenu();
      fileInp?.click();
    });
    drawer.querySelector('#rsl-ai-opt-file')?.addEventListener('click', () => {
      closeAttachMenu();
      docFileInp?.click();
    });
    drawer.querySelector('#rsl-ai-opt-cam')?.addEventListener('click', () => {
      closeAttachMenu();
      camFileInp?.click();
    });
    fileInp?.addEventListener('change', () => {
      const f = fileInp.files && fileInp.files[0];
      if (f) attachImageFile(f);
    });
    docFileInp?.addEventListener('change', () => {
      const f = docFileInp.files && docFileInp.files[0];
      if (f) attachDocFile(f);
    });
    camFileInp?.addEventListener('change', () => {
      const f = camFileInp.files && camFileInp.files[0];
      if (f) attachImageFile(f);
    });
    inp.addEventListener('paste', (ev) => {
      const items = ev.clipboardData && ev.clipboardData.items;
      if (!items) return;
      for (const it of items) {
        if (it.type && it.type.startsWith('image/')) {
          const file = it.getAsFile();
          if (file) {
            ev.preventDefault();
            attachImageFile(file);
            break;
          }
        }
      }
    });
    let dragDepth = 0;
    drawer.addEventListener('dragenter', (ev) => {
      if (!ev.dataTransfer || !Array.from(ev.dataTransfer.types || []).includes('Files')) return;
      ev.preventDefault();
      dragDepth += 1;
      dropOverlay.hidden = false;
    });
    drawer.addEventListener('dragover', (ev) => {
      if (!ev.dataTransfer || !Array.from(ev.dataTransfer.types || []).includes('Files')) return;
      ev.preventDefault();
    });
    drawer.addEventListener('dragleave', () => {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) dropOverlay.hidden = true;
    });
    drawer.addEventListener('drop', (ev) => {
      dragDepth = 0;
      dropOverlay.hidden = true;
      const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (f) {
        ev.preventDefault();
        if (f.type && f.type.startsWith('image/')) attachImageFile(f);
        else attachDocFile(f);
      }
    });

    /* -------- Saved Chats Sidebar -------- */
    function renderChatList() {
      if (!savedChats.length) {
        chatListEl.innerHTML = `<div class="rsl-ai-chat-empty">لسه مفيش محادثات محفوظة.<br/>ابدأ أول سؤال وهيتحفظ هنا تلقائي.</div>`;
        return;
      }
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const tMs = todayStart.getTime();
      const todayItems = [];
      const olderItems = [];
      for (const c of savedChats) {
        if ((c.updatedAt || c.createdAt || 0) >= tMs) todayItems.push(c);
        else olderItems.push(c);
      }
      const renderGroup = (label, arr) => {
        if (!arr.length) return '';
        return `
          <div class="rsl-ai-chat-group-label">${esc(label)}</div>
          ${arr.map((c) => `
            <div class="rsl-ai-chat-row${c.id === activeChatId ? ' active' : ''}" data-chat-id="${esc(c.id)}">
              <button type="button" class="rsl-ai-chat-open" data-chat-open="${esc(c.id)}" title="${esc(c.title)}">
                ${ICON_MSG}
                <span class="rsl-ai-chat-title">${esc(c.title)}</span>
              </button>
              <button type="button" class="rsl-ai-chat-del" data-chat-del="${esc(c.id)}" title="حذف المحادثة" aria-label="حذف المحادثة">${ICON_TRASH}</button>
            </div>
          `).join('')}
        `;
      };
      chatListEl.innerHTML = renderGroup('اليوم', todayItems) + renderGroup('سابقاً', olderItems);
    }

    function persistCurrentChat() {
      if (!activeMessages.length) return;
      const now = Date.now();
      if (!activeChatId) activeChatId = 'c_' + now + '_' + Math.random().toString(36).slice(2, 6);
      const firstUser = activeMessages.find((m) => m.role === 'user');
      const title = ((firstUser && firstUser.text) || 'محادثة جديدة').replace(/\s+/g, ' ').trim().slice(0, 46);
      const existingIdx = savedChats.findIndex((c) => c.id === activeChatId);
      const record = {
        id: activeChatId,
        title,
        subject: activeSubject,
        createdAt: existingIdx >= 0 ? savedChats[existingIdx].createdAt : now,
        updatedAt: now,
        messages: activeMessages.slice(-24)
      };
      if (existingIdx >= 0) savedChats.splice(existingIdx, 1);
      savedChats.unshift(record);
      if (savedChats.length > MAX_SAVED_CHATS) savedChats.length = MAX_SAVED_CHATS;
      saveChats(savedChats);
      topTitleEl.textContent = title;
      renderChatList();
    }


    window.addEventListener('rsl-sync-updated', () => {
      try {
        const fresh = loadChats();
        savedChats.splice(0, savedChats.length, ...fresh);
        renderChatList();
        if (activeChatId && !activeAbort) {
          const updated = savedChats.find((c) => c.id === activeChatId);
          if (updated && Array.isArray(updated.messages) && updated.messages.length > activeMessages.length) {
            openSavedChat(activeChatId);
          } else if (!updated && activeMessages.length) {
            // Deleted on another device
            startNewChat();
          }
        }
      } catch {}
    });

    function startNewChat() {
      if (activeAbort) {
        try { activeAbort.abort(); } catch {}
        activeAbort = null;
      }
      clearThinkingTimer();
      activeChatId = null;
      activeMessages = [];
      chatHistory = [];
      lastUserQuery = '';
      topTitleEl.textContent = 'مساعد السكك الحديدية';
      msgs.innerHTML = welcomeHTML();
      if (statusEl) statusEl.textContent = DEFAULT_STATUS;
      updateSendState();
      renderChatList();
      if (window.innerWidth <= 860) drawer.classList.add('sidebar-collapsed');
      setTimeout(() => inp.focus(), 60);
    }

    function openSavedChat(id) {
      const c = savedChats.find((item) => item.id === id);
      if (!c) return;
      if (activeAbort) {
        try { activeAbort.abort(); } catch {}
        activeAbort = null;
      }
      clearThinkingTimer();
      activeChatId = c.id;
      activeSubject = c.subject || 'all';
      renderScopeMenu();
      activeMessages = Array.isArray(c.messages) ? c.messages.slice() : [];
      chatHistory = [];
      msgs.innerHTML = '';
      topTitleEl.textContent = c.title || 'مساعد السكك الحديدية';

      for (const m of activeMessages) {
        if (m.role === 'user') {
          lastUserQuery = m.text || '';
          const ub = document.createElement('div');
          ub.className = 'rsl-ai-user';
          ub.textContent = m.hadImage ? `صورة مرفقة • ${m.text}` : m.text;
          msgs.appendChild(ub);
          chatHistory.push({ role: 'user', text: m.text });
        } else if (m.role === 'model') {
          const bg = document.createElement('div');
          bg.className = 'rsl-ai-bot-group';
          if (m.offlineHits) {
            renderOfflineHits(bg, m.query || '', { hits: m.offlineHits, expanded: m.expanded || [] }, m.note || '');
          } else {
            renderAIAnswer(bg, m.text, m.tag || 'مدعوم بالمنهج', m.fileRefs || [], m.query || '');
            chatHistory.push({ role: 'model', text: m.text });
          }
          msgs.appendChild(bg);
        }
      }
      renderChatList();
      if (window.innerWidth <= 860) drawer.classList.add('sidebar-collapsed');
      scrollToBottom(false);
    }

    chatListEl.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-chat-del]');
      if (delBtn) {
        e.stopPropagation();
        const id = delBtn.dataset.chatDel;
        markChatDeleted(id);
        const idx = savedChats.findIndex((c) => c.id === id);
        if (idx >= 0) savedChats.splice(idx, 1);
        saveChats(savedChats);
        if (activeChatId === id) startNewChat();
        else renderChatList();
        return;
      }
      const openBtn = e.target.closest('[data-chat-open]');
      if (openBtn) openSavedChat(openBtn.dataset.chatOpen);
    });
    renderChatList();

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
      composerEl.classList.toggle('is-recording', recording);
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
        inp.placeholder = 'اسأل في المنهج أو ارفع صورة...';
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
          inp.placeholder = 'اسأل في المنهج أو ارفع صورة...';
          return;
        }
        const combined = (micCommitted + j.transcript).replace(/\s+/g, ' ').trim();
        inp.value = combined;
        inp.scrollLeft = inp.scrollWidth;
        try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch {}
        inp.placeholder = 'اسأل في المنهج أو ارفع صورة...';
        inp.focus();
        setMicStatus('✅ اتكتب كلامك — راجعه ودوس إرسال');
      } catch {
        setMicStatus('⚠️ تعذّر الاتصال بالخدمة لتحويل الصوت لنص');
        inp.placeholder = 'اسأل في المنهج أو ارفع صورة...';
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

    function clearThinkingTimer() {
      if (thinkingTimer) {
        clearInterval(thinkingTimer);
        thinkingTimer = null;
      }
    }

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
              page: h.item.page || (window.RSL_FEATURES ? window.RSL_FEATURES.getPosition(h.item.externalUrl || h.item.pdfUrl) : 1)
            });
          }
        });
      });
    }

    function wireAnswerActions(container, plainText, retryQuery) {
      const copyBtn = container.querySelector('[data-ai-copy]');
      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          const clean = String(plainText || '').replace(/\*\*/g, '').replace(/\[كسر:\s*([^|\]]+?)\s*\|\s*([^\]]+?)\s*\]/g, '$1 / $2');
          try {
            await navigator.clipboard.writeText(clean);
            copyBtn.classList.add('copied');
            copyBtn.innerHTML = `${ICON_CHECK}<span>اتنسخ</span>`;
            setTimeout(() => {
              copyBtn.classList.remove('copied');
              copyBtn.innerHTML = `${ICON_COPY}<span>نسخ</span>`;
            }, 1600);
          } catch {}
        });
      }
      const regenBtn = container.querySelector('[data-ai-regen]');
      if (regenBtn && retryQuery) {
        regenBtn.addEventListener('click', () => {
          if (activeAbort) return;
          handleAsk(retryQuery);
        });
      }
    }

    function renderAIAnswer(container, answerText, tagLabel, fileRefs, retryQuery) {
      const filesHTML = (fileRefs && fileRefs.length)
        ? `<div class="rsl-ai-sources">${fileRefs.map((f, i) => `
            <button type="button" class="rsl-ai-src-btn" data-ai-open="${i}" title="${esc(f.title)}">
              ${ICON_FILE}
              <span>${esc(f.title.slice(0, 38))}${f.item && f.item.page ? ` • ص ${f.item.page}` : ''}</span>
            </button>`).join('')}</div>`
        : '';

      container.innerHTML = `
        <div class="rsl-ai-answer">
          <span class="rsl-ai-avatar">${ICON_TRAIN}</span>
          <div class="rsl-ai-answer-col">
            <div class="rsl-ai-answer-meta">
              <span class="rsl-ai-answer-name">Railway AI</span>
              ${tagLabel ? `<span class="rsl-ai-source-tag">${esc(tagLabel)}</span>` : ''}
            </div>
            <div class="rsl-ai-prose">${renderSimpleMarkdown(answerText)}</div>
            ${filesHTML}
            <div class="rsl-ai-actions">
              <button type="button" class="rsl-ai-act-btn" data-ai-copy title="نسخ الإجابة">${ICON_COPY}<span>نسخ</span></button>
              ${retryQuery ? `<button type="button" class="rsl-ai-act-btn" data-ai-regen title="إعادة التوليد">${ICON_REFRESH}<span>إعادة</span></button>` : ''}
            </div>
          </div>
        </div>
      `;
      if (fileRefs && fileRefs.length) wireOpenButtons(container, fileRefs);
      wireAnswerActions(container, answerText, retryQuery);
    }

    function renderOfflineHits(container, q, res, fallbackNote) {
      if (res.note) {
        container.innerHTML = `
          <div class="rsl-ai-answer">
            <span class="rsl-ai-avatar">${ICON_TRAIN}</span>
            <div class="rsl-ai-answer-col">
              <div class="rsl-ai-prose">${esc(res.note)}</div>
            </div>
          </div>`;
        return;
      }
      const noteHTML = fallbackNote
        ? `<div class="rsl-ai-note">${esc(fallbackNote)}</div>`
        : '';
      if (!res.hits.length) {
        container.innerHTML = `
          <div class="rsl-ai-answer">
            <span class="rsl-ai-avatar">${ICON_TRAIN}</span>
            <div class="rsl-ai-answer-col">
              <div class="rsl-ai-answer-meta">
                <span class="rsl-ai-answer-name">Railway AI</span>
                <span class="rsl-ai-source-tag is-offline">بحث محلي</span>
              </div>
              ${noteHTML}
              <div class="rsl-ai-hit">
                <div class="rsl-ai-hit-title">مفيش نتيجة مطابقة لـ «${esc(q)}» في ملفات المواد دلوقتي.</div>
                <small>جرّب كلمة تانية (بالعربي أو اختصار بالإنجليزي زي LWR أو SEJ أو Cant أو مركز الثقل).</small>
              </div>
            </div>
          </div>
        `;
        return;
      }
      const understoodHTML = res.expanded && res.expanded.length
        ? `<div class="rsl-ai-understood">فهمت المصطلح ودوّرت كمان على: ${esc(res.expanded.join('، '))}</div>`
        : '';
      container.innerHTML = `
        <div class="rsl-ai-answer">
          <span class="rsl-ai-avatar">${ICON_TRAIN}</span>
          <div class="rsl-ai-answer-col">
            <div class="rsl-ai-answer-meta">
              <span class="rsl-ai-answer-name">Railway AI</span>
              <span class="rsl-ai-source-tag is-offline">بحث محلي أوفلاين</span>
            </div>
            ${noteHTML}
            ${understoodHTML}
            <div class="rsl-ai-hits-list">
              ${res.hits.map((h, i) => `
                <div class="rsl-ai-hit">
                  <span class="rsl-ai-kind">${esc(h.kind)}</span>
                  <div class="rsl-ai-hit-title">${esc(h.title)}</div>
                  <div class="rsl-ai-hit-body">${esc(h.body)}</div>
                  <small>المصدر: ${esc(h.source)}</small>
                  ${h.item ? `<div class="rsl-ai-sources" style="margin-top:8px;"><button type="button" class="rsl-ai-src-btn" data-ai-open="${i}">${ICON_FILE}<span>افتح الملف</span></button></div>` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
      wireOpenButtons(container, res.hits);
    }

    async function handleAsk(rawQuery) {
      if (activeAbort) return;
      const imgPayload = pendingImage ? { ...pendingImage } : null;
      const defaultPrompt = imgPayload
        ? (imgPayload.isPdf || imgPayload.textContent ? 'اقرأ الملف المرفق واشرح محتواه أو حل أي مسألة فيه خطوة بخطوة.' : 'اشرح الصورة المرفقة وحل أي مسألة فيها خطوة بخطوة.')
        : '';
      const q = (rawQuery || '').trim() || defaultPrompt;
      if (!q) return;
      if (imgPayload) clearPendingImage();

      const welcomeEl = msgs.querySelector('#rsl-ai-welcome');
      if (welcomeEl) welcomeEl.remove();
      lastUserQuery = q;

      const userBubble = document.createElement('div');
      userBubble.className = 'rsl-ai-user';
      if (imgPayload && imgPayload.dataUrl) {
        const imgEl = document.createElement('img');
        imgEl.src = imgPayload.dataUrl;
        imgEl.alt = 'صورة مرفقة';
        imgEl.className = 'rsl-ai-user-img';
        imgEl.addEventListener('click', () => {
          lightboxImg.src = imgPayload.dataUrl;
          lightboxEl.hidden = false;
        });
        userBubble.appendChild(imgEl);
        const txtEl = document.createElement('div');
        txtEl.textContent = q;
        userBubble.appendChild(txtEl);
      } else if (imgPayload) {
        const txtEl = document.createElement('div');
        txtEl.textContent = `ملف مرفق (${imgPayload.name}) • ${q}`;
        userBubble.appendChild(txtEl);
      } else {
        userBubble.textContent = q;
      }
      msgs.appendChild(userBubble);
      activeMessages.push({ role: 'user', text: q, hadImage: Boolean(imgPayload) });

      const botGroup = document.createElement('div');
      botGroup.className = 'rsl-ai-bot-group';
      msgs.appendChild(botGroup);
      scrollToBottom(true);

      // Build live site snapshot so AI knows EVERYTHING about the student's current state
      const buildSiteSnapshot = () => {
        try {
          const branchRaw = localStorage.getItem('rsl_branch_v1') || 'all';
          const branchMap = { electrical: 'شعبة كهرباء (بدون Diesel Injection)', mechanical: 'شعبة ميكانيكا / ديزل (بدون Modernization)', all: 'كل الشعب (كهرباء + ميكانيكا)' };
          const branchLabel = branchMap[branchRaw] || branchRaw;
          const activePage = location.hash || '#home';
          const now = new Date();
          const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
          const todayAr = now.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
          const parts = [
            `التاريخ اليوم (الوقت الحقيقي الآن): ${todayAr} (${todayStr})`,
            `الشعبة الحالية للطالب: ${branchLabel}`,
            `الصفحة المفتوحة حالياً: ${activePage}`
          ];

          // Exam dates from STUDY_DATA — split strictly into PAST (finished) vs UPCOMING
          const subs = (window.STUDY_DATA && window.STUDY_DATA.subjects) || [];
          const relevantSubs = subs
            .filter(s => s.examDate)
            .filter(s => branchRaw === 'all' || (branchRaw === 'electrical' ? s.id !== 'diesel-injection' : s.id !== 'modernization'))
            .map(s => ({ title: s.enTitle || s.id, id: s.id, raw: s.examDate, ts: Date.parse(s.examDate) }))
            .filter(x => !isNaN(x.ts))
            .sort((a, b) => a.ts - b.ts);

          const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
          const pastExams = relevantSubs.filter(x => x.ts < now.getTime());
          const upcomingExams = relevantSubs.filter(x => x.ts >= now.getTime());

          if (pastExams.length) {
            parts.push(`امتحانات انتهت بالفعل (ممنوع تقترح مذاكرتها أو تذكرها كقادمة): ${pastExams.map(x => `${x.title} (${x.raw.slice(0, 10)})`).join(' | ')}`);
          }
          if (upcomingExams.length) {
            const upText = upcomingExams.map(x => {
              const examDayStart = new Date(x.ts);
              const dayMs = new Date(examDayStart.getFullYear(), examDayStart.getMonth(), examDayStart.getDate()).getTime();
              const diffDays = Math.round((dayMs - startOfToday) / 86400000);
              const left = diffDays === 0 ? 'اليوم' : diffDays === 1 ? 'بكرة' : `باقي ${diffDays} أيام`;
              return `${x.title}: ${x.raw.slice(0, 10)} (${left})`;
            });
            parts.push(`الامتحان القادم مباشرة: ${upText[0]}`);
            parts.push(`كل الامتحانات القادمة المتبقية فقط: ${upText.join(' | ')}`);
          } else if (relevantSubs.length) {
            parts.push('كل امتحانات الجدول الحالي انتهت بالفعل.');
          }

          // Saved wrong questions
          try {
            const wrongRaw = JSON.parse(localStorage.getItem('rsl_wrong_qs_v1') || '[]');
            const wrongArr = Array.isArray(wrongRaw) ? wrongRaw : Object.values(wrongRaw || {});
            if (wrongArr.length) {
              const sample = wrongArr.slice(0, 3).map(w => (w && (w.q || w.title || w.subjectId || '')).toString().slice(0, 70)).filter(Boolean);
              parts.push(`عدد أخطاء الطالب المحفوظة للمراجعة: ${wrongArr.length}` + (sample.length ? ` (أمثلة: ${sample.join(' • ')})` : ''));
            }
          } catch {}

          // Academy progress & weak topics
          try {
            const aca = JSON.parse(localStorage.getItem('rsl_academy_v1') || '{}');
            const attempts = Array.isArray(aca.examAttempts) ? aca.examAttempts.length : 0;
            const fmDone = aca.formulasDone ? Object.keys(aca.formulasDone).length : 0;
            const weak = Object.entries(aca.weakStats || {})
              .filter(([, v]) => v && v.wrong > 0)
              .sort((a, b) => (b[1].wrong || 0) - (a[1].wrong || 0))
              .slice(0, 3)
              .map(([k, v]) => `${k} (${v.wrong} غلط)`);
            if (attempts || fmDone || weak.length) {
              parts.push(`تقدم الأكاديمية: ${attempts} محاولة امتحان • ${fmDone} قانون متقَن` + (weak.length ? ` • نقاط ضعف: ${weak.join('، ')}` : ''));
            }
          } catch {}

          return parts.join('\n');
        } catch {
          return '';
        }
      };

      const cleanHistoryForApi = (hist) => {
        const sliced = (Array.isArray(hist) ? hist : []).filter(m => m && m.text && String(m.text).trim()).slice(-20);
        // Merge consecutive same-role turns so Gemini always receives crisp alternating context
        const merged = [];
        for (const m of sliced) {
          const role = m.role === 'model' ? 'model' : 'user';
          const txt = String(m.text).slice(0, 2800);
          if (merged.length && merged[merged.length - 1].role === role) {
            merged[merged.length - 1].text += '\n' + txt;
          } else {
            merged.push({ role, text: txt });
          }
        }
        return merged;
      };

      // Detect casual greetings or personal progress/status updates so we don't attach bogus PDFs (e.g. tt_sum.pdf)
      const hasTechnicalSignal = /(قانون|معادل|مسأل|شرح|اشرح|الفرق|مقارن|ليه|ازاي|إزاي|يعني ايه|تعريف|حساب|احسب|ارسم|جدول|امتحان|موعد|سؤال|صفح|ملف|pdf|vvvf|bogie|pantograph|lwr|sej|igbt|diesel|track|welded|moderniz|traction|brake|mechanic|c\.g|moment|force|stress|speed|gear|inject|rail|sleeper|ballast)/i.test(q);
      const isStatusOrCasual = !imgPayload && q.length <= 85 && !hasTechnicalSignal &&
        /(خلصت|امتحنت|مخلص|الحمد لله|تمام|عامل|إزيك|ازيك|أهلا|اهلا|هاي|سلام|شكرا|شكراً|ماشي|حلو|كويس|اوكي|طيب|يعني|بص|منا |أنا خلصت|انا خلصت|النهارده|النهاردة|بكرة|بكره|فاضلي|باقيلي|متبقي)/i.test(q);

      // Smart follow-up RAG: if question is short or refers to prior message, chain last user query
      const isFollowUp = q.length < 48 || /^(ليه|ازاي|إزاي|طب|كمل|كمّل|وضح|وضّح|اشرح|تاني|غير|ممكن|اربط|واللي|وبعدين|ده|دي|دول|اللي فات|الأول|التاني|بالتفصيل)/.test(q.trim());
      const prevUserMsgs = chatHistory.filter(m => m && m.role === 'user' && m.text).map(m => m.text);
      const ragQuery = (isFollowUp && prevUserMsgs.length)
        ? `${prevUserMsgs[prevUserMsgs.length - 1]} ${q}`
        : q;

      const offlineRes = isStatusOrCasual ? { hits: [], expanded: [] } : buildAnswer(ragQuery);
      let docMatches = [];
      let docCtx = '';
      if (!isStatusOrCasual) {
        await ensureDocsIndexLoaded();
        docMatches = searchFullDocs(ragQuery, activeSubject);
        docCtx = formatFullDocContext(docMatches);
      }
      const baseCtx = isStatusOrCasual ? '' : formatContext(offlineRes.hits);
      const selectedSubjObj = activeSubject !== 'all' ? getSubjectList().find((s) => s.id === activeSubject) : null;
      const solverInstruction = [
        selectedSubjObj ? `المادة المفتوحة حالياً في الموقع: ${selectedSubjObj.enTitle}.` : '',
        imgPayload ? 'يوجد ملف/صورة مرفقة مع الرسالة: اقرأ ما فيها بدقة وجاوب أو حل مباشرة.' : '',
        'خلك طبيعي ومباشر في الرد زي جيميناي العادي (بدون مقدمات محفوظة وبدون سرد بيانات الطالب إلا لو سأل عنها).',
        'في الأسئلة العلمية: اعتمد على مقتطفات ملفات المواد المرفقة أولاً واذكر اسم الملف ورقم الصفحة، ولو اضطررت تجيب معلومة من بره وضّح ببساطة إنها مش في المحاضرة: (المعلومة دي مش في المحاضرة).',
        'اكتب أي كسر رياضي بصيغة [كسر: البسط | المقام] بدون رموز LaTeX أو ($) أو أقواس مربعة حوالين المصطلحات الإنجليزية.'
      ].filter(Boolean).join('\n');
      const materialsParts = [];
      if (imgPayload && imgPayload.textContent) {
        materialsParts.push(`--- محتوى الملف المرفق: ${imgPayload.name} ---
${imgPayload.textContent}`);
      }
      if (docCtx) materialsParts.push(docCtx);
      if (baseCtx) materialsParts.push(`--- ملخصات وبنك الأسئلة ---\n${baseCtx}`);
      const materialsCtx = materialsParts.length
        ? materialsParts.join('\n\n')
        : (isStatusOrCasual ? 'كلام عادي من الطالب — رد عليه بشكل طبيعي ومختصر زي جيميناي، من غير ما تقتبس ملفات أو تسرد بياناته.' : 'لا يوجد تطابق حرفي في ملفات المنهج المفهرسة لهذا السؤال؛ استخدم قوانين المنهج والمبادئ الهندسية لحله بالكامل خطوة بخطوة.');
      const siteSnap = buildSiteSnapshot();
      const fullCtx = `${solverInstruction}${siteSnap ? `\n\n--- خلفية صامتة عن الطالب (ماتذكرهاش إلا لو سأل عنها أو مرتبطة فعلاً بكلامه) ---\n${siteSnap}` : ""}\n\n--- مقتطفات ملفات المواد ---\n${materialsCtx}`;

      if (!WORKER_URL || !navigator.onLine) {
        const note = WORKER_URL && !navigator.onLine ? 'أنت أوفلاين دلوقتي — ده رد سريع من ملفاتك:' : '';
        renderOfflineHits(botGroup, q, offlineRes, note);
        activeMessages.push({
          role: 'model',
          query: q,
          note,
          expanded: offlineRes.expanded || [],
          offlineHits: (offlineRes.hits || []).map((h) => ({ kind: h.kind, title: h.title, body: h.body, source: h.source, item: h.item, subjId: h.subjId }))
        });
        persistCurrentChat();
        setConnectionBadge('offline', 'وضع أوفلاين');
        scrollToBottom(true);
        return;
      }

      // Online AI mode via Cloudflare Worker with AbortController + Rotating thinking state
      const controller = new AbortController();
      activeAbort = controller;
      updateSendState();

      const steps = imgPayload
        ? ['بيقرأ تفاصيل الصورة والمعطيات...', 'بيطبّق القوانين الهندسية...', 'بيجهّز الحل خطوة بخطوة...']
        : ['بيدوّر في ملفات المنهج...', 'بيحلّل القوانين والمعادلات...', 'بيصيغ الشرح المبسط...'];
      let stepIdx = 0;
      botGroup.innerHTML = `
        <div class="rsl-ai-answer">
          <span class="rsl-ai-avatar is-thinking">${ICON_TRAIN}</span>
          <div class="rsl-ai-answer-col">
            <div class="rsl-ai-answer-meta"><span class="rsl-ai-answer-name">Railway AI</span></div>
            <div class="rsl-ai-thinking-row">
              <span class="rsl-ai-dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <span id="rsl-ai-think-label">${esc(steps[0])}</span>
            </div>
          </div>
        </div>
      `;
      clearThinkingTimer();
      thinkingTimer = setInterval(() => {
        stepIdx = (stepIdx + 1) % steps.length;
        const lbl = botGroup.querySelector('#rsl-ai-think-label');
        if (lbl) lbl.textContent = steps[stepIdx];
      }, 2200);
      scrollToBottom(true);

      try {
        const resp = await fetch(WORKER_URL.replace(/\/$/, ''), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            question: q,
            context: fullCtx,
            history: cleanHistoryForApi(chatHistory),
            image: (imgPayload && imgPayload.data) ? { mimeType: imgPayload.mimeType, data: imgPayload.data } : undefined
          })
        });

        const data = await resp.json().catch(() => ({}));
        clearThinkingTimer();

        if (!resp.ok || !data.answer) {
          const reason = data.error === 'RATE_LIMIT'
            ? 'ضغط مؤقت على الخطة المجانية — رديت عليك من البحث الأوفلاين:'
            : 'تعذّر الاتصال بالذكاء الاصطناعي — رديت عليك من البحث الأوفلاين:';
          renderOfflineHits(botGroup, q, offlineRes, reason);
          activeMessages.push({
            role: 'model',
            query: q,
            note: reason,
            expanded: offlineRes.expanded || [],
            offlineHits: (offlineRes.hits || []).map((h) => ({ kind: h.kind, title: h.title, body: h.body, source: h.source, item: h.item, subjId: h.subjId }))
          });
          setConnectionBadge('offline', 'احتياطي أوفلاين');
        } else {
          chatHistory.push({ role: 'user', text: q });
          chatHistory.push({ role: 'model', text: data.answer });

          const docFileRefs = docMatches.map((m) => ({
            title: m.doc.n,
            subjId: m.doc.s,
            item: { title: m.doc.n, pdfUrl: m.doc.p, page: (m.pages[0] && m.pages[0][0]) || 1 }
          }));
          const fileRefs = [...docFileRefs, ...offlineRes.hits.filter((h) => h.item)].slice(0, 4);
          const tagLabel = docMatches.length
            ? `قرأ ${docMatches[0].doc.n}`
            : (offlineRes.hits.length ? 'مدعوم بملفات المنهج' : 'Gemini AI');

          renderAIAnswer(botGroup, data.answer, tagLabel, fileRefs, q);
          activeMessages.push({ role: 'model', text: data.answer, tag: tagLabel, fileRefs, query: q });
          setConnectionBadge('online', 'Gemini متصل');
        }
        persistCurrentChat();
      } catch (err) {
        clearThinkingTimer();
        if (err && err.name === 'AbortError') {
          botGroup.innerHTML = `
            <div class="rsl-ai-answer">
              <span class="rsl-ai-avatar">${ICON_TRAIN}</span>
              <div class="rsl-ai-answer-col">
                <div class="rsl-ai-understood">تم إيقاف الإجابة.</div>
                <div class="rsl-ai-actions">
                  <button type="button" class="rsl-ai-act-btn" data-ai-regen>${ICON_REFRESH}<span>أعد المحاولة</span></button>
                </div>
              </div>
            </div>`;
          wireAnswerActions(botGroup, '', lastUserQuery);
        } else {
          const reason = 'مفيش اتصال بالخدمة دلوقتي — ده رد من البحث الأوفلاين:';
          renderOfflineHits(botGroup, q, offlineRes, reason);
          activeMessages.push({
            role: 'model',
            query: q,
            note: reason,
            expanded: offlineRes.expanded || [],
            offlineHits: (offlineRes.hits || []).map((h) => ({ kind: h.kind, title: h.title, body: h.body, source: h.source, item: h.item, subjId: h.subjId }))
          });
          persistCurrentChat();
          setConnectionBadge('offline', 'وضع أوفلاين');
        }
      } finally {
        clearThinkingTimer();
        activeAbort = null;
        updateSendState();
        scrollToBottom(true);
      }
    }

    function setDrawerOpen(open) {
      drawer.classList.toggle('open', open);
      document.body.classList.toggle('rsl-ai-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
      if (!open) {
        closeScopeMenu();
        closeAttachMenu();
        lightboxEl.hidden = true;
        if (isRec) stopMic();
      } else {
        setTimeout(() => inp.focus(), 90);
      }
    }

    fab.addEventListener('click', () => setDrawerOpen(!drawer.classList.contains('open')));
    drawer.querySelector('#rsl-ai-close').addEventListener('click', () => setDrawerOpen(false));
    drawer.querySelector('#rsl-ai-side-toggle').addEventListener('click', () => {
      drawer.classList.toggle('sidebar-collapsed');
    });
    drawer.querySelector('#rsl-ai-side-backdrop').addEventListener('click', () => {
      drawer.classList.add('sidebar-collapsed');
    });
    drawer.querySelector('#rsl-ai-clear').addEventListener('click', startNewChat);
    drawer.querySelector('#rsl-ai-new-side').addEventListener('click', startNewChat);
    lightboxEl.addEventListener('click', () => { lightboxEl.hidden = true; });

    document.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape' || !drawer.classList.contains('open')) return;
      if (!lightboxEl.hidden) { lightboxEl.hidden = true; return; }
      if (attachMenu && !attachMenu.hidden) { closeAttachMenu(); return; }
      if (!scopeMenu.hidden) { closeScopeMenu(); return; }
      if (window.innerWidth <= 860 && !drawer.classList.contains('sidebar-collapsed')) {
        drawer.classList.add('sidebar-collapsed');
        return;
      }
      setDrawerOpen(false);
    });

    msgs.addEventListener('click', (e) => {
      const starterBtn = e.target.closest('[data-starter]');
      if (starterBtn) {
        const card = WELCOME_CARDS[parseInt(starterBtn.dataset.starter, 10)];
        if (!card) return;
        if (card.action === 'upload') fileInp?.click();
        else if (card.prompt) handleAsk(card.prompt);
        return;
      }
      const chipBtn = e.target.closest('[data-chip]');
      if (chipBtn) handleAsk(chipBtn.dataset.chip);
    });

    inp.addEventListener('input', autoGrowInput);
    inp.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) {
        ev.preventDefault();
        if (activeAbort) return;
        if (inp.value.trim() || pendingImage) {
          const q = inp.value;
          inp.value = '';
          autoGrowInput();
          handleAsk(q);
        }
      }
    });

    composerEl.addEventListener('submit', (e) => {
      e.preventDefault();
      if (activeAbort) {
        try { activeAbort.abort(); } catch {}
        return;
      }
      const q = inp.value;
      if (!q.trim() && !pendingImage) return;
      inp.value = '';
      autoGrowInput();
      handleAsk(q);
    });
  }

  window.RSL_ASSISTANT = {
    buildAnswer,
    expandQuery,
    formatContext,
    ensureDocsIndexLoaded,
    searchFullDocs,
    formatFullDocContext,
    normalize
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();