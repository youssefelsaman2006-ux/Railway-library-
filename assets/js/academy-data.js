/* =====================================================================
 * Railway Academy — Source-Grounded Educational Data Module
 * Every technical scenario, procedure, and formula cites an exact course
 * file and page from this library. Diagrams are explicitly marked as
 * "Educational Illustration" (not official university drawings).
 * Topics without verified library sources are marked "awaiting_source".
 * ===================================================================== */
window.ACADEMY_DATA = {
  // -------- 1. FAULT DIAGNOSIS SCENARIOS (Strictly source-cited) --------
  faultScenarios: [
    {
      id: 'fd-diesel-filter',
      subjectId: 'diesel-injection',
      title: 'انخفاض ضغط دخل مضخة الحقن وبطء التشغيل',
      enTitle: 'Low Injection-Pump Inlet Pressure & Hard Starting',
      situation: 'في قاطرة ديزل، لاحظ الفني صعوبة تشغيل المحرك (Hard starting / long cranking)، وبقياس الضغط بعد فلتر الوقود الثانوي الناعم عند تدفق 300 L/h وجد هبوط الضغط الكلي ΔP = 0.69 bar بينما خرج مضخة التغذية Pout = 1.20 bar والحد الأدنى المطلوب عند دخل مضخة الحقن 0.65 bar.',
      symptoms: [
        'تأخر وصعوبة في بدء التشغيل (Long cranking)',
        'هبوط ضغط عبر الفلتر الثانوي ارتفع إلى 2.4× قيمته النظيفة',
        'ضغط دخل مضخة الحقن هبط إلى Pin = 0.51 bar (عجز 0.14 bar عن المطلوب)'
      ],
      causes: [
        'انسداد/اتساخ الفلتر الثانوي الناعم (Clogged secondary fine filter)',
        'انضغاط خاطئ في نظام التزييت',
        'عطل في فوهة Pintle فقط'
      ],
      options: [
        'استبدال الفلتر الثانوي الناعم المتسخ وفحص وتنفيس الهواء من خط الضغط المنخفض',
        'رفع ضغط الإطارات في البوجي',
        'إلغاء فاصل المياه تماماً من الدورة'
      ],
      correct: 0,
      inspectionSteps: [
        'قياس فرق الضغط ΔP قبل وبعد الفلتر الثانوي عند التدفق الاسمي',
        'فحص صمام الـ Bypass وصمام منع التفريغ والتأكد من عدم وجود هواء في خط السحب',
        'استبدال عنصر الفلتر (2–10 µm) ثم إعادة اختبار Pin للتأكد أنه ≥ 0.65 bar'
      ],
      explanation: 'حسب الحساب في Tutorial Sheet 02 Problem 1: عند اتساخ الفلتر الثانوي بمعامل 2.4× يصبح ΔP الكلي = 0.150 + 0.540 = 0.69 bar، فينخفض ضغط دخل مضخة الحقن إلى 1.20 − 0.69 = 0.51 bar وهو أقل من الحد الأدنى المطلوب (0.65 bar).',
      source: 'diesel_sheet2_solved.docx (p.1) • diesel_pumps_deck.pdf (p.11) • diesel_final_rev.pdf (p.11)'
    },
    {
      id: 'fd-diesel-retarded',
      subjectId: 'diesel-injection',
      title: 'دخان أسود كثيف وضعف عزم في محرك ديزل',
      enTitle: 'Black Smoke & Incomplete Combustion',
      situation: 'محرك ديزل يعمل تحت حمل، وبدأ يُخرج دخاناً أسود ملحوظاً من العادم مع تراجع في كفاءة الاحتراق وعدم اكتماله.',
      symptoms: [
        'ظهور دخان أسود كثيف (Black smoke)',
        'احتراق غير كامل (Incomplete combustion)',
        'هبوط نسبي في العزم وارتفاع استهلاك الوقود'
      ],
      causes: [
        'تأخير توقيت الحقن (Retarded injection timing — متأخر عن موعده)',
        'تقديم توقيت الحقن جداً (Advanced timing)',
        'قصر طول خط السحب'
      ],
      options: [
        'فحص وإعادة ضبط توقيت بداية الحقن (SOI) لأنه متأخر (Retarded timing)',
        'تأخير التوقيت زيادة عن اللازم',
        'تقليل نسبة انضغاط المحرك إلى 6:1'
      ],
      correct: 0,
      inspectionSteps: [
        'التحقق من توقيت بداية الحقن (SOI) مقارنة بالمواصفة التصميمية قبل TDC',
        'فحص حالة الفوهة (Nozzle) والتأكد من عدم التقطير أو سوء التذرير',
        'مراجعة جودة الوقود (Cetane Number النموذجي 45–55)'
      ],
      explanation: 'الحقن المتأخر (Retarded timing) يؤدي مباشرةً لاحتراق غير كامل ودخان أسود، بعكس الحقن المبكر (Advanced timing) الذي يرفع درجة الحرارة وNOx ويسبب فرقعة (Knocking).',
      source: 'diesel_final_rev.pdf (p.9)'
    },
    {
      id: 'fd-diesel-advanced',
      subjectId: 'diesel-injection',
      title: 'صوت طرق/فرقعة معدنية وارتفاع NOx في الديزل',
      enTitle: 'Engine Knocking & Elevated NOx Emissions',
      situation: 'بعد صيانة مضخة الحقن، اشتكى الفني من صوت فرقعة عالية (Knocking) وصعوبة تشغيل مع ارتفاع درجة حرارة الاحتراق وانبعاثات أكاسيد النيتروجين NOx.',
      symptoms: [
        'فرقعة معدنية عالية أثناء التشغيل (Engine knocking)',
        'ارتفاع حرارة الاحتراق ومعدل NOx',
        'صعوبة بدء التشغيل (Hard starting)'
      ],
      causes: [
        'تقديم توقيت الحقن أكثر من اللازم (Advanced / too early timing)',
        'انسداد كامل في خط الراجع',
        'استبدال فلتر هواء الكابينة'
      ],
      options: [
        'مراجعة توقيت بداية الحقن وإرجاعه من الوضع المتقدم جداً (Advanced) إلى التوقيت الصحيح',
        'تقديم الحقن أكثر لتقليل الصوت',
        'إضافة هواء مضغوط داخل الوقود (Air injection)'
      ],
      correct: 0,
      inspectionSteps: [
        'مقارنة زاوية SOI الفعلية بالزاوية التصميمية BTDC',
        'التحقق من ضبط منظم التوقيت (Governor/Timing device) أو إشارة ECU في Common Rail',
        'إعادة اختبار الضوضاء وحرارة العادم بعد الضبط'
      ],
      explanation: 'تقديم توقيت الحقن زيادة عن اللازم (Advanced timing) يرفع درجة حرارة وضغط الاحتراق بسرعة فيسبب Knocking وارتفاع NOx.',
      source: 'diesel_final_rev.pdf (p.9)'
    },
    {
      id: 'fd-lwr-buckling',
      subjectId: 'modern-welded',
      title: 'خطر انبعاج حراري في قضبان ملحومة طويلة (LWR)',
      enTitle: 'Thermal Buckling Risk in Long Welded Rail (LWR)',
      situation: 'خلال موجة حر شديدة على خط مكون من قضبان ملحومة طويلة (LWR)، ارتفعت درجة حرارة القضيب بشكل كبير عن درجة التثبيت (ΔT مرتفعة) على منحنى حاد.',
      symptoms: [
        'قوة انضغاط محورية عالية داخل القضيب (P = A · E · α · ΔT)',
        'خطر انبعاج جانبي (Buckling) في المواقع الممنوعة أو الضعيفة بالحصى',
        'احتمال حركة غير متوازنة عند فواصل التمدد'
      ],
      causes: [
        'تجاوز الإجهاد الحراري لقدرة مقاومة الزلط وأدوات التثبيت في موقع غير مناسب لـ LWR',
        'زيادة تدفق مضخة الوقود',
        'انخفاض الجهد الكهربائي للسلك العلوي'
      ],
      options: [
        'تطبيق قيود مواقع LWR المحظورة ومراجعة مقاومة الزلط والتثبيت وفواصل التمدد (SEJ)',
        'لحام فواصل التمدد SEJ لمنع أي حركة',
        'زيادة ΔT بالتسخين المتعمد'
      ],
      correct: 0,
      inspectionSteps: [
        'التأكد أن الموقع ليس ضمن المواقع المحظورة لـ LWR (مثل المنحنيات الحادة والانحدارات الشديدة)',
        'فحص حالة وحجم الزلط الجانبي (Ballast shoulder) وتماسك أدوات التثبيت',
        'مراجعة أداء فواصل التمدد SEJ ومطابقتها للمواصفة'
      ],
      explanation: 'وفقاً للمحاضرات، الإجهاد الحراري σ = E · α · ΔT يولّد قوة محورية كبيرة تسبب الانبعاج (Buckling) في المواقع الحرجة، ولذلك تحدد المواصفات مواقع محظورة لـ LWR وتُستخدم فواصل SEJ.',
      source: 'modern-welded/mw_l1.pdf (p.8) • modern-welded/mw_bank.pdf (p.5)'
    },
    {
      id: 'fd-at-creep',
      subjectId: 'assembly-testing',
      title: 'حركة طولية للقضيب وفقدان إحكام التثبيت',
      enTitle: 'Longitudinal Rail Creep & Loose Bearing Plates',
      situation: 'لاحظ فريق الفحص هبوطاً في الزلط تحت الفلنكات ورطوبة تتسلل عند مواضع المسامير مع بداية ارتخاء ألواح التحميل (Bearing Plates) وحركة طولية للقضيب.',
      symptoms: [
        'حركة طولية للقضيب على طول السكة (Rail creep)',
        'ارتخاء ألواح التحميل (Loose bearing plates)',
        'هبوط الزلط ودخول الرطوبة عند ثقوب المسامير'
      ],
      causes: [
        'هبوط الزلط/الفلنكات وتلف أو ضعف إحكام أدوات التثبيت المرنة',
        'انخفاض رقم السيتان في الوقود',
        'عطل في حساس الضغط داخل الـ Rail'
      ],
      options: [
        'صيانة وهبوط الزلط وإعادة إحكام/تبديل أدوات التثبيت لمنع الزحف ودخول الرطوبة',
        'تجاهل ارتخاء الألواح لأنه حركة رأسية طبيعية',
        'إزالة أدوات التثبيت بالكامل'
      ],
      correct: 0,
      inspectionSteps: [
        'فحص اتساع السكة (Gauge) ومقدار الحركة الطولية (Creep)',
        'مراجعة إحكام ألواح التحميل والمسامير (Spikes / Fang bolts)',
        'إعادة دكّ الزلط حول الفلنكة ومعالجة أسباب تسرب الرطوبة'
      ],
      explanation: 'الزحف (Rail creep) حركة طولية للقضيب (وليس هبوطاً رأسياً)، وتوضح محاضرات التجميع أن هبوط الزلط يؤدي لارتخاء Bearing plates ودخول الرطوبة مما يضعف التثبيت.',
      source: 'assembly-testing/at_rev.pdf (p.5) • assembly-testing/at_l23.pdf (p.11)'
    },
    {
      id: 'fd-awaiting-switches',
      subjectId: 'testing-track',
      title: 'سيناريوهات أعطال المفاتيح والمحامل والاتصالات',
      enTitle: 'Switches, Axle Bearings & Signalling Comms (Awaiting Source)',
      awaitingSource: true,
      situation: 'لم نجد إجراءات صيانة رسمية مفصّلة لأعطال المحامل (Double taper roller bearing) أو أعطال أنظمة الاتصالات داخل الملفات المرفوعة حالياً.',
      symptoms: ['موضوع خارج الملفات المتاحة حالياً'],
      causes: ['بانتظار رفع المحاضرة أو المذكرة الرسمية'],
      options: ['وضع علامة: بانتظار مصدر معتمد (Awaiting Verified Course Source)'],
      correct: 0,
      inspectionSteps: ['ارفع المحاضرة/PDF للموقع وسيتم توثيق السيناريو بمصدره ورقم صفحته.'],
      explanation: 'التزاماً بالدقة الأكاديمية، لا يتم اختراع خطوات صيانة أو تشخيص رسمي غير مدعوم بملفات المنهج المرفوعة.',
      source: 'بانتظار مصدر معتمد داخل المكتبة (Awaiting Verified Source)'
    }
  ],

  // -------- 2. PROCESS SEQUENCING (Strictly source-cited) --------
  sequences: [
    {
      id: 'seq-inline-cycle',
      subjectId: 'diesel-injection',
      title: 'دورة عمل مضخة الحقن الخطية (In-Line / Jerk Pump)',
      enTitle: 'In-Line Pump 3-Stage Pumping Cycle',
      steps: [
        { id: 's1', text: '① Filling — المكبس منخفض وفتحة الدخول مفتوحة فيمتلئ الـ barrel بالوقود' },
        { id: 's2', text: '② Port Cut-Off — يصعد المكبس ويغطي الفتحة فيرتفع الضغط ويبدأ الحقن' },
        { id: 's3', text: '③ Spill — يكشف المجرى الحلزوني (Spill Helix) الفتحة فينهار الضغط وينتهي الحقن' }
      ],
      explanation: 'المشوار الكلي للمكبس ثابت دائماً؛ تدوير المكبس بالـ rack يغيّر لحظة الـ Spill وبالتالي المشوار الفعّال وكمية الوقود المحقونة.',
      source: 'diesel-injection/diesel_final_rev.pdf (p.4)'
    },
    {
      id: 'seq-diesel-path',
      subjectId: 'diesel-injection',
      title: 'مسار الوقود في دورة الديزل (Common Rail)',
      enTitle: 'Complete Diesel Common Rail Flow Path',
      steps: [
        { id: 'p1', text: 'خزان الوقود (Fuel Tank — ~0 bar)' },
        { id: 'p2', text: 'الفلتر الابتدائي / فاصل المياه (Primary Filter / Water Separator)' },
        { id: 'p3', text: 'مضخة التغذية والفلتر الثانوي الناعم (Feed Pump & Fine Filter)' },
        { id: 'p4', text: 'مضخة الضغط العالي (High-Pressure Pump)' },
        { id: 'p5', text: 'ماسورة التجميع المشتركة (Common Rail Accumulator)' },
        { id: 'p6', text: 'الرشاشات المتحكم فيها بالـ ECU (Solenoid / Piezo Injectors)' }
      ],
      explanation: 'الوقود ينتقل من جانب الضغط المنخفض (الخزان ← الفلاتر ← مضخة التغذية) إلى جانب الضغط العالي (مضخة HP ← Common Rail ← الرشاشات).',
      source: 'diesel-injection/diesel_final_rev.pdf (p.6, p.11)'
    },
    {
      id: 'seq-sheet2-filter',
      subjectId: 'diesel-injection',
      title: 'خطوات حل مسألة هبوط الضغط في الفلتر (Sheet 02)',
      enTitle: 'Filter Restriction Calculation Sequence',
      steps: [
        { id: 'f1', text: 'احسب معامل التدفق: Q₂ / Q₁ (مثلاً 300 / 240 = 1.25)' },
        { id: 'f2', text: 'اضرب هبوط الضغط النظيف لكل فلتر في معامل التدفق (ΔP₂ = ΔP₁ × Q₂/Q₁)' },
        { id: 'f3', text: 'طبّق معامل الاتساخ على الفلتر الثانوي (مثلاً × 2.4) واجمع ΔP الكلي' },
        { id: 'f4', text: 'احسب ضغط دخل مضخة الحقن: Pin = Pout − ΔP الكلي' },
        { id: 'f5', text: 'قارن Pin بالحد الأدنى المطلوب وحدد العجز إن وجد' }
      ],
      explanation: 'تعتمد مسألة Sheet 02 على التناسب الطردي ΔP ∝ Q لحساب تأثير زيادة التدفق واتساخ الفلتر الثانوي على ضغط دخل مضخة الحقن.',
      source: 'diesel-injection/diesel_sheet2_solved.docx (p.1)'
    },
    {
      id: 'seq-uis-cycle',
      subjectId: 'diesel-injection',
      title: 'تسلسل عمل وحدة الحقن المدمجة (Unit Injector UIS)',
      enTitle: 'Unit Injector System (UIS) Actuation Steps',
      steps: [
        { id: 'u1', text: 'حدبة عمود الكامات (Cam lobe) تدفع ذراع التأرجح (Rocker arm)' },
        { id: 'u2', text: 'ذراع التأرجح يدفع المكبس (Plunger) لأسفل' },
        { id: 'u3', text: 'ينضغط الوقود داخل غرفة الضغط المدمجة بدون مواسير ضغط عالي' },
        { id: 'u4', text: 'عندما يتغلب الضغط على ياى الإبرة، تفتح الفوهة وتخرج رذاذ الوقود للسلندر' }
      ],
      explanation: 'في نظام UIS تُدمج المضخة والفوهة في جسم واحد فوق كل سلندر فتختفي مواسير الضغط العالي وانعكاسات الموجات.',
      source: 'diesel-injection/diesel_final_rev.pdf (p.7)'
    }
  ],

  // -------- 3. IMAGE OCCLUSION DECKS (Explicitly marked Educational Illustration) --------
  occlusionDecks: [
    {
      id: 'occ-common-rail',
      subjectId: 'diesel-injection',
      title: 'مخطط نظام Common Rail (رسم توضيحي تعليمي)',
      badge: 'Educational Illustration • ليس رسماً رسمياً من المنهج',
      source: 'مستند إلى الوصف في diesel_final_rev.pdf (p.6)',
      svg: `<svg class="occ-bg" viewBox="0 0 800 320" xmlns="http://www.w3.org/2000/svg">
        <rect width="800" height="320" fill="#faf7f0"/>
        <rect x="28" y="120" width="110" height="90" rx="10" fill="#dbeafe" stroke="#1e40af" stroke-width="3"/>
        <text x="83" y="170" text-anchor="middle" font-size="14" font-weight="800" fill="#1e3a8a">Fuel Tank</text>
        <path d="M138 165 H188" stroke="#0f766e" stroke-width="6" fill="none"/>
        <rect x="188" y="130" width="104" height="70" rx="10" fill="#dcfce7" stroke="#15803d" stroke-width="3"/>
        <text x="240" y="170" text-anchor="middle" font-size="13" font-weight="800" fill="#14532d">Filter</text>
        <path d="M292 165 H342" stroke="#0f766e" stroke-width="6" fill="none"/>
        <rect x="342" y="120" width="118" height="90" rx="10" fill="#fef3c7" stroke="#b45309" stroke-width="3"/>
        <text x="401" y="162" text-anchor="middle" font-size="13" font-weight="800" fill="#78350f">HP Pump</text>
        <text x="401" y="182" text-anchor="middle" font-size="11" fill="#92400e">(Radial)</text>
        <path d="M460 165 H510" stroke="#b91c1c" stroke-width="7" fill="none"/>
        <rect x="510" y="92" width="250" height="44" rx="22" fill="#fee2e2" stroke="#b91c1c" stroke-width="3.5"/>
        <text x="635" y="119" text-anchor="middle" font-size="15" font-weight="900" fill="#7f1d1d">COMMON RAIL</text>
        <path d="M555 136 V195 M610 136 V195 M665 136 V195 M720 136 V195" stroke="#b91c1c" stroke-width="4"/>
        <rect x="541" y="195" width="28" height="58" rx="6" fill="#ede9fe" stroke="#5b21b6" stroke-width="2.5"/>
        <rect x="596" y="195" width="28" height="58" rx="6" fill="#ede9fe" stroke="#5b21b6" stroke-width="2.5"/>
        <rect x="651" y="195" width="28" height="58" rx="6" fill="#ede9fe" stroke="#5b21b6" stroke-width="2.5"/>
        <rect x="706" y="195" width="28" height="58" rx="6" fill="#ede9fe" stroke="#5b21b6" stroke-width="2.5"/>
        <text x="635" y="280" text-anchor="middle" font-size="13" font-weight="800" fill="#4c1d95">ECU-Controlled Injectors (Solenoid / Piezo)</text>
        <rect x="510" y="26" width="250" height="38" rx="8" fill="#171412"/>
        <text x="635" y="50" text-anchor="middle" font-size="13" font-weight="800" fill="#f6d58e">ECU + Rail Pressure Sensor</text>
      </svg>`,
      masks: [
        { id: 'm1', x: 18, y: 40, w: 14, h: 18, label: 'Filter (الفلتر)' },
        { id: 'm2', x: 42, y: 37, w: 15, h: 24, label: 'HP Pump (ضغط عالي)' },
        { id: 'm3', x: 64, y: 28, w: 30, h: 14, label: 'Common Rail (مجمّع)' },
        { id: 'm4', x: 65, y: 60, w: 29, h: 21, label: 'Solenoid / Piezo Injectors' },
        { id: 'm5', x: 64, y: 8, w: 31, h: 12, label: 'ECU + Pressure Sensor' }
      ]
    },
    {
      id: 'occ-track-layers',
      subjectId: 'assembly-testing',
      title: 'مكونات الطريق الدائم (رسم توضيحي تعليمي)',
      badge: 'Educational Illustration • ليس رسماً رسمياً من المنهج',
      source: 'مستند إلى glossary-data.js (Permanent Way) و assembly-testing/at_l1.pdf',
      svg: `<svg class="occ-bg" viewBox="0 0 800 320" xmlns="http://www.w3.org/2000/svg">
        <rect width="800" height="320" fill="#faf7f0"/>
        <polygon points="80,290 720,290 670,228 130,228" fill="#cbd5e1" stroke="#475569" stroke-width="2.5"/>
        <text x="400" y="266" text-anchor="middle" font-size="16" font-weight="900" fill="#1e293b">Formation / Subgrade</text>
        <polygon points="130,228 670,228 615,158 185,158" fill="#e5e7eb" stroke="#64748b" stroke-width="2.5"/>
        <text x="400" y="200" text-anchor="middle" font-size="16" font-weight="900" fill="#334155">Ballast (الزلط)</text>
        <rect x="190" y="128" width="420" height="32" rx="6" fill="#92400e" stroke="#451a03" stroke-width="2.5"/>
        <text x="400" y="149" text-anchor="middle" font-size="14" font-weight="800" fill="#fef3c7">Sleeper (الفلنكة)</text>
        <rect x="242" y="114" width="54" height="14" rx="3" fill="#e29d27" stroke="#78350f" stroke-width="2"/>
        <rect x="504" y="114" width="54" height="14" rx="3" fill="#e29d27" stroke="#78350f" stroke-width="2"/>
        <text x="400" y="110" text-anchor="middle" font-size="13" font-weight="800" fill="#92400e">Fastenings & Bearing Plates</text>
        <path d="M258 64h22v10h-6v32h10v8h-30v-8h10V74h-6Z" fill="#334155"/>
        <path d="M520 64h22v10h-6v32h10v8h-30v-8h10V74h-6Z" fill="#334155"/>
        <text x="269" y="50" text-anchor="middle" font-size="14" font-weight="900" fill="#0f172a">Rail</text>
        <text x="531" y="50" text-anchor="middle" font-size="14" font-weight="900" fill="#0f172a">Rail</text>
      </svg>`,
      masks: [
        { id: 't1', x: 30, y: 10, w: 40, h: 12, label: 'Rails (القضبان)' },
        { id: 't2', x: 30, y: 28, w: 40, h: 11, label: 'Fastenings & Bearing Plates' },
        { id: 't3', x: 25, y: 40, w: 50, h: 11, label: 'Sleeper (الفلنكة)' },
        { id: 't4', x: 25, y: 54, w: 50, h: 14, label: 'Ballast (الزلط)' },
        { id: 't5', x: 20, y: 74, w: 60, h: 14, label: 'Formation (طبقة التأسيس)' }
      ]
    }
  ],

  // -------- 4. FORMULA TRAINER (Derived strictly from window.STUDY_DATA formulas) --------
  formulaDrills: [
    {
      id: 'fm-lwr-stress',
      subjectId: 'modern-welded',
      title: 'الإجهاد الحراري في القضيب الملحوم (LWR)',
      prompt: 'σ = E · α · [ ___ ]',
      answer: 'ΔT',
      choices: ['ΔT', 'Q', 'η', 'g'],
      symbols: 'σ = الإجهاد الحراري (N/mm²) • E = معامل المرونة • α = معامل التمدد الحراري • ΔT = التغيّر في درجة الحرارة (°C)',
      unit: 'N/mm² أو MPa',
      source: 'modern-welded (STUDY_DATA.formulas)'
    },
    {
      id: 'fm-lwr-force',
      subjectId: 'modern-welded',
      title: 'القوة المحورية في القضيب الملحوم',
      prompt: 'P = [ ___ ] · E · α · ΔT',
      answer: 'A',
      choices: ['A', 'V', 'N', 'ρ'],
      symbols: 'P = القوة المحورية (N أو kN) • A = مساحة مقطع القضيب • E = معامل المرونة • α = معامل التمدد • ΔT = تغير الحرارة',
      unit: 'N أو kN',
      source: 'modern-welded (STUDY_DATA.formulas)'
    },
    {
      id: 'fm-die-dp',
      subjectId: 'diesel-injection',
      title: 'هبوط الضغط عبر الفلتر (تناسب طردي)',
      prompt: 'ΔP₂ = ΔP₁ × ( [ ___ ] / Q₁ )',
      answer: 'Q₂',
      choices: ['Q₂', 'Vd', 'ηv', 'Pout'],
      symbols: 'ΔP₁, ΔP₂ = هبوط الضغط (bar) • Q₁, Q₂ = معدل التدفق (L/h)',
      unit: 'bar',
      source: 'diesel-injection • Tutorial Sheet 02'
    },
    {
      id: 'fm-die-qth',
      subjectId: 'diesel-injection',
      title: 'التدفق النظري لمضخة التغذية',
      prompt: 'Qth = [ ___ ] × N',
      answer: 'Vd',
      choices: ['Vd', 'ΔT', 'Cd', 'k'],
      symbols: 'Qth = التدفق النظري (cm³/min ثم ÷1000 ×60 = L/h) • Vd = الإزاحة لكل لفة (cm³/rev) • N = السرعة (rpm)',
      unit: 'L/h (بعد التحويل)',
      source: 'diesel-injection • Tutorial Sheet 02'
    },
    {
      id: 'fm-mod-k',
      subjectId: 'modernization',
      title: 'ثابت منحنى السرعة/الزمن (شبه المنحرف)',
      prompt: 'K = (α + β) / ( 2 · [ ___ ] )',
      answer: 'αβ',
      choices: ['αβ', 'α−β', 'Vt', 'D'],
      symbols: 'K = ثابت الزمن • α = التسارع • β = التباطؤ',
      unit: 'وحدة زمن لكل سرعة',
      source: 'modernization (STUDY_DATA.formulas)'
    },
    {
      id: 'fm-mod-va',
      subjectId: 'modernization',
      title: 'السرعة المتوسطة بدون التوقف',
      prompt: 'Va = [ ___ ] / t_run',
      answer: 'D',
      choices: ['D', 'P', 'A', 'σ'],
      symbols: 'Va = السرعة المتوسطة • D = المسافة بين المحطتين • t_run = زمن الجري الفعلي',
      unit: 'km/h أو m/s',
      source: 'modernization (STUDY_DATA.formulas)'
    }
  ]
};
