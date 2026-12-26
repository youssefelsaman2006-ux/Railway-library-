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
      id: 'occ-tt-wheel-track',
      subjectId: 'testing-track',
      subjectLabel: 'Testing of Track',
      title: 'مكونات العجلة والسكة الحديدية (Train Wheel & Track)',
      badge: 'رسم محاضرة أصلي • Testing of Track',
      source: 'testing-track/tt_l1.pdf (p.8)',
      imgSrc: 'assets/academy-diagrams/tt_wheel_track.jpg',
      mode: 'pins',
      hideExistingPins: false,
      note: 'الصورة مستخرجة مباشرة من المحاضرة الأصلية بعد إخفاء الأسماء فقط — اكتب اسم كل مكون أمام رقمه.',
      masks: [
        { id: 'w1', num: 1, pinX: 13.5, pinY: 36.5, label: 'Wheel', ar: 'العجلة', aliases: ['wheel', 'train wheel', 'عجلة', 'العجلة'] },
        { id: 'w2', num: 2, pinX: 46.0, pinY: 22.8, label: 'Axle', ar: 'المحور', aliases: ['axle', 'axis', 'shaft', 'محور', 'المحور', 'اكس'] },
        { id: 'w3', num: 3, pinX: 52.3, pinY: 16.5, label: 'Flange', ar: 'شفة العجلة', aliases: ['flange', 'wheel flange', 'شفة', 'الشفة', 'شفة العجلة', 'فلانج', 'فلانجة'] },
        { id: 'w4', num: 4, pinX: 13.5, pinY: 53.5, label: 'Rail', ar: 'القضيب', aliases: ['rail', 'steel rail', 'قضيب', 'القضيب', 'سكة', 'قضيب حديد'] },
        { id: 'w5', num: 5, pinX: 46.0, pinY: 51.5, label: 'Sleeper', ar: 'الفلنكة', aliases: ['sleeper', 'tie', 'crosstie', 'railroad tie', 'فلنكة', 'الفلنكة', 'فلانكة'] },
        { id: 'w6', num: 6, pinX: 72.3, pinY: 46.0, label: 'Spike', ar: 'مسمار التثبيت', aliases: ['spike', 'rail spike', 'dog spike', 'fastener', 'مسمار', 'مسمار تثبيت', 'مسمار التثبيت', 'سبايك'] },
        { id: 'w7', num: 7, pinX: 87.5, pinY: 46.0, label: 'Ballast', ar: 'الزلط / الحصى', aliases: ['ballast', 'crushed stone', 'زلط', 'الزلط', 'حصى', 'بالاست'] },
        { id: 'w8', num: 8, pinX: 89.2, pinY: 63.0, label: 'Subgrade', ar: 'طبقة التأسيس / القاعدة الترابية', aliases: ['subgrade', 'formation', 'sub grade', 'تأسيس', 'طبقة التأسيس', 'قاعدة ترابية', 'ساب جريد'] }
      ]
    },
    {
      id: 'occ-mod-ac-loco',
      subjectId: 'modernization',
      subjectLabel: 'Modernization',
      title: 'مخطط القاطرة الكهربائية (Block Diagram of an AC Locomotive)',
      badge: 'رسم محاضرة أصلي • Modernization',
      source: 'modernization/mod_l4.pdf (p.9)',
      imgSrc: 'assets/academy-diagrams/mod_ac_loco.jpg',
      mode: 'pins',
      hideExistingPins: true,
      note: 'الأرقام 1 إلى 8 مطابقة تماماً لمخطط محاضرة الدكتور (تم فصل قائمة الأسماء حتى تختبر نفسك فعلياً).',
      masks: [
        { id: 'ac1', num: 1, pinX: 6.5,  pinY: 11.0, label: 'OH contact wire', ar: 'سلك التلامس العلوي', aliases: ['oh contact wire', 'overhead contact wire', 'contact wire', 'catenary', 'overhead line', 'ohe', 'سلك علوي', 'سلك التلامس العلوي', 'خط علوي', 'كاتينري'] },
        { id: 'ac2', num: 2, pinX: 16.5, pinY: 20.5, label: 'Pantograph', ar: 'البانتوجراف', aliases: ['pantograph', 'panto', 'بانتوجراف', 'بانتوغراف', 'البانتوجراف', 'لاقط تيار'] },
        { id: 'ac3', num: 3, pinX: 52.5, pinY: 14.5, label: 'C.B. (Circuit Breaker)', ar: 'قاطع الدائرة', aliases: ['cb', 'c.b.', 'circuit breaker', 'main breaker', 'vcb', 'قاطع دائرة', 'قاطع الدائرة', 'سيركت بريكر', 'مفتاح قاطع'] },
        { id: 'ac4', num: 4, pinX: 65.5, pinY: 32.0, label: 'On load tap changer', ar: 'مغير الخطوات تحت الحمل', aliases: ['on load tap changer', 'tap changer', 'oltc', 'مغير الخطوات', 'مغير الجهد', 'تاب تشينجر'] },
        { id: 'ac5', num: 5, pinX: 57.5, pinY: 32.0, label: 'Transformer', ar: 'المحول الكهربائي', aliases: ['transformer', 'main transformer', 'traction transformer', 'محول', 'المحول', 'ترانسفورمر'] },
        { id: 'ac6', num: 6, pinX: 45.0, pinY: 32.0, label: 'Rectifier', ar: 'المقوم', aliases: ['rectifier', 'diode bridge', 'converter', 'مقوم', 'المقوم', 'ريكتيفاير', 'موحد تيار'] },
        { id: 'ac7', num: 7, pinX: 32.5, pinY: 32.0, label: 'Smoothing chock', ar: 'ملف التنعيم', aliases: ['smoothing chock', 'smoothing choke', 'choke', 'chock', 'inductor', 'smoothing reactor', 'ملف تنعيم', 'ملف التنعيم', 'تشوك'] },
        { id: 'ac8', num: 8, pinX: 32.0, pinY: 96.0, label: 'DC Traction Motors', ar: 'محركات الجر DC', aliases: ['dc traction motors', 'traction motor', 'traction motors', 'dc motor', 'dc motors', 'motors', 'محرك جر', 'محركات جر', 'محركات الجر', 'موتور جر'] }
      ]
    },
    {
      id: 'occ-at-fastening-parts',
      subjectId: 'assembly-testing',
      subjectLabel: 'Assembly & Testing',
      title: 'مكونات نظام التثبيت (Rail Fastening System — Naming of Parts)',
      badge: 'رسم هام من ملف الدكتور • Assembly & Testing',
      source: 'Question bank2 (20/7/2026) — p.12 (Section 2.2)',
      imgSrc: 'assets/academy-diagrams/at_fastening_parts.jpg',
      mode: 'pins',
      hideExistingPins: false,
      note: 'من الرسومات التي أكد الدكتور على التركيز عليها في آخر الملف — سمِّ كل مكون يشير إليه الرقم.',
      masks: [
        { id: 'fp-rail', num: 1, pinX: 50.0, pinY: 36.0, label: 'Rail', ar: 'القضيب', aliases: ['rail', 'steel rail', 'قضيب', 'القضيب'] },
        { id: 'fp-clip', num: 2, pinX: 25.0, pinY: 50.0, label: 'Clip', ar: 'المشبك المرن (Clip)', aliases: ['clip', 'clips', 'rail clip', 'elastic clip', 'مشبك', 'المشبك', 'كليب', 'كليبس'] },
        { id: 'fp-ins',  num: 3, pinX: 35.5, pinY: 64.5, label: 'Insulator', ar: 'العازل (Insulator)', aliases: ['insulator', 'insulators', 'عازل', 'العازل', 'انسوليتر'] },
        { id: 'fp-shld', num: 4, pinX: 24.5, pinY: 67.5, label: 'Shoulder', ar: 'الكتف (Shoulder)', aliases: ['shoulder', 'shoulders', 'كتف', 'الكتف', 'شولدر'] },
        { id: 'fp-pad',  num: 5, pinX: 50.0, pinY: 73.0, label: 'Railpad', ar: 'وسادة القضيب (Railpad)', aliases: ['railpad', 'rail pad', 'pad', 'وسادة', 'وسادة القضيب', 'باد', 'ريل باد'] }
      ]
    },
    {
      id: 'occ-at-fastening-forces',
      subjectId: 'assembly-testing',
      subjectLabel: 'Assembly & Testing',
      title: 'قوى مشبك التثبيت (Forces Applied by Clip)',
      badge: 'رسم هام من ملف الدكتور • Assembly & Testing',
      source: 'Question bank2 (20/7/2026) — p.12 (Section 2.4)',
      imgSrc: 'assets/academy-diagrams/at_fastening_forces.jpg',
      mode: 'pins',
      hideExistingPins: false,
      note: 'مطلوب تحديد اتجاه القوى وأذرع العزم (Heel / Pivot / Toe / A / B) — القوانين: Fh = Ft×B/A و Fc = Ft×(1+B/A).',
      masks: [
        { id: 'ff-fh', num: 1, pinX: 29.0, pinY: 43.0, label: 'Fh (Heel force)', ar: 'قوة الكعب Fh', aliases: ['fh', 'f_h', 'heel force', 'heel', 'كعب', 'قوة الكعب', 'هيل'] },
        { id: 'ff-fc', num: 2, pinX: 51.0, pinY: 23.0, label: 'Fc (Center reaction)', ar: 'رد فعل المركز Fc', aliases: ['fc', 'f_c', 'center force', 'centre force', 'reaction', 'bolt force', 'قوة المركز', 'رد فعل المركز'] },
        { id: 'ff-ft', num: 3, pinX: 65.5, pinY: 39.0, label: 'Ft (Clamping force / toe load)', ar: 'قوة التثبيت / حمل المقدمة Ft', aliases: ['ft', 'f_t', 'toe load', 'toe force', 'clamping force', 'toe', 'قوة التثبيت', 'حمل المقدمة', 'تو لود'] },
        { id: 'ff-a',  num: 4, pinX: 38.5, pinY: 26.0, label: 'A (Heel lever arm)', ar: 'الذراع A', aliases: ['a', 'arm a', 'lever arm a', 'الذراع a', 'ذراع a'] },
        { id: 'ff-b',  num: 5, pinX: 58.0, pinY: 26.0, label: 'B (Toe lever arm)', ar: 'الذراع B', aliases: ['b', 'arm b', 'lever arm b', 'الذراع b', 'ذراع b'] }
      ]
    },
    {
      id: 'occ-at-fang-hook',
      subjectId: 'assembly-testing',
      subjectLabel: 'Assembly & Testing',
      title: 'مقارنة مسمار الفانج ومسمار الهوك (Fang Bolt vs Hook Bolt)',
      badge: 'رسم هام من ملف الدكتور • Assembly & Testing',
      source: 'Question bank2 (20/7/2026) — p.13',
      imgSrc: 'assets/academy-diagrams/at_fang_hook.jpg',
      mode: 'pins',
      hideExistingPins: false,
      note: 'حدد نوع كل مسمار من الرسم القطاعي الموضح في ملف الدكتور.',
      masks: [
        { id: 'fh-fang', num: 1, pinX: 16.5, pinY: 72.0, label: 'Fang Bolt', ar: 'مسمار الفانج (Fang Bolt)', aliases: ['fang bolt', 'fang', 'فانج بولت', 'مسمار فانج', 'فانج'] },
        { id: 'fh-hook', num: 2, pinX: 37.5, pinY: 72.0, label: 'Hook Bolt', ar: 'مسمار الهوك (Hook Bolt)', aliases: ['hook bolt', 'hook', 'هوك بولت', 'مسمار هوك', 'هوك'] }
      ]
    },
    {
      id: 'occ-at-spikes-types',
      subjectId: 'assembly-testing',
      subjectLabel: 'Assembly & Testing',
      title: 'أنواع مسامير التثبيت الأربعة (Types of Spikes)',
      badge: 'رسم هام من ملف الدكتور • Assembly & Testing',
      source: 'Question bank2 (20/7/2026) — p.14',
      imgSrc: 'assets/academy-diagrams/at_spikes_types.jpg',
      mode: 'pins',
      hideExistingPins: false,
      note: 'تعرّف على الأنواع الأربعة للمسامير من أشكالها الهندسية في الرسم الأصلي.',
      masks: [
        { id: 'sp-dog',   num: 1, pinX: 13.0, pinY: 92.0, label: 'Dog spike', ar: 'مسمار دوج (Dog spike)', aliases: ['dog spike', 'dog spikes', 'dog', 'دوج سبايك', 'مسمار دوج'] },
        { id: 'sp-screw', num: 2, pinX: 31.5, pinY: 92.0, label: 'Screw spike', ar: 'مسمار ملولب (Screw spike)', aliases: ['screw spike', 'screw spikes', 'screw', 'مسمار ملولب', 'سكرو سبايك', 'مسمار قلاووظ'] },
        { id: 'sp-round', num: 3, pinX: 46.0, pinY: 92.0, label: 'Round spike', ar: 'مسمار دائري (Round spike)', aliases: ['round spike', 'round spikes', 'round', 'مسمار دائري', 'راوند سبايك'] },
        { id: 'sp-elast', num: 4, pinX: 57.0, pinY: 92.0, label: 'Elastic spike', ar: 'مسمار مرن (Elastic spike)', aliases: ['elastic spike', 'elastic spikes', 'elastic', 'مسمار مرن', 'إلاستيك سبايك'] }
      ]
    },
    {
      id: 'occ-at-fishplate',
      subjectId: 'assembly-testing',
      subjectLabel: 'Assembly & Testing',
      title: 'أنواع ألواح الوصل (Bone Shape & Increased Depth Fish Plate)',
      badge: 'رسم محاضرة أصلي • Assembly & Testing',
      source: 'assembly-testing/at_l23.pdf (p.8)',
      imgSrc: 'assets/academy-diagrams/at_fishplate.jpg',
      mode: 'pins',
      hideExistingPins: false,
      note: 'رسم قطاعي حقيقي من محاضرة Assembly & Testing — اكتب اسم كل عنصر يشير إليه السهم.',
      masks: [
        { id: 'fp1', num: 1, pinX: 74.5, pinY: 8.5,  label: 'F.F. rail (44.7 kg)', ar: 'قضيب ذو قاعدة مسطحة', aliases: ['ff rail', 'f.f. rail', 'flat footed rail', 'flat bottom rail', 'rail', 'قضيب مسطح', 'قضيب قاعدة مسطحة', 'قضيب'] },
        { id: 'fp2', num: 2, pinX: 16.5, pinY: 19.5, label: 'Bone shaped fish plate', ar: 'لوح وصل على شكل عظمة', aliases: ['bone shaped fish plate', 'bone shape fish plate', 'fish plate', 'bone fish plate', 'فيش بليت', 'لوح وصل', 'بون شيب'] },
        { id: 'fp3', num: 3, pinX: 82.0, pinY: 28.0, label: 'Fish bolt', ar: 'مسمار وصل القضبان', aliases: ['fish bolt', 'bolt', 'rail bolt', 'مسمار فيش', 'فيش بولت', 'مسمار وصل', 'مسمار'] },
        { id: 'fp4', num: 4, pinX: 67.0, pinY: 60.0, label: 'BH rail (43.9 kg)', ar: 'قضيب بول هيد', aliases: ['bh rail', 'bull headed rail', 'bull head rail', 'rail', 'قضيب بول هيد', 'قضيب'] },
        { id: 'fp5', num: 5, pinX: 76.0, pinY: 74.0, label: 'Increased depth fish plate', ar: 'لوح وصل عميق', aliases: ['increased depth fish plate', 'deep fish plate', 'fish plate', 'لوح وصل عميق', 'فيش بليت عميق'] },
        { id: 'fp6', num: 6, pinX: 80.5, pinY: 86.5, label: 'Fish bolt', ar: 'مسمار وصل القضبان', aliases: ['fish bolt', 'bolt', 'rail bolt', 'مسمار فيش', 'فيش بولت', 'مسمار وصل', 'مسمار'] }
      ]
    }
  ],

  // -------- 4. FORMULA TRAINER (Derived strictly from window.STUDY_DATA formulas) --------
  formulaDrills: [
    {
      id: 'fm-clip-fh',
      subjectId: 'assembly-testing',
      title: 'قوة الكعب على مشبك التثبيت (Heel Force Fh)',
      formula: 'Fh = Ft × [ ? ]',
      missingHint: 'النسبة بين ذراع المقدمة B وذراع الكعب A',
      choices: ['B / A', 'A / B', '1 + B / A', 'A × B'],
      answer: 'B / A',
      units: 'Ft = clamping force / toe load (N أو kN)',
      source: 'Question bank2 (20/7/2026) — p.12 (Section 2.4)'
    },
    {
      id: 'fm-clip-fc',
      subjectId: 'assembly-testing',
      title: 'قوة رد الفعل بالمركز (Center Reaction Fc)',
      formula: 'Fc = Ft × [ ? ]',
      missingHint: 'مجموع القوتين Ft + Fh بدلالة النسبة B/A',
      choices: ['(1 + B / A)', '(1 - B / A)', 'B / A', 'A / B'],
      answer: '(1 + B / A)',
      units: 'Fc = Ft + Fh = Ft × (1 + B/A)',
      source: 'Question bank2 (20/7/2026) — p.12 (Section 2.4)'
    },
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
