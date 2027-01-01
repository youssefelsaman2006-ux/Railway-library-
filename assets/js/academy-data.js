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
    }
    ,
    {
      id: 'fd-ext-hotbox',
      subjectId: 'rolling-stock',
      category: 'Rolling Stock • Axle Bearings',
      scope: 'industry',
      title: 'سخونة صندوق المحور ومحامل العجلات | Hot Axle Box / CTRB Overheating',
      enTitle: 'Hot Axle Box (Bearing Overheating & Seizure)',
      situation: 'أثناء مرور القطار بجهاز كشف السخونة (HBD)، رُصد ارتفاع حاد في حرارة أحد صناديق المحور مع رائحة شحم محروق. | During train passage past a wayside Hot Box Detector (HBD), one axle box showed an abnormal temperature spike with a burning-grease odor.',
      symptoms: [
        'رائحة شحم محروق وتغيّر لون الغطاء | Burning-grease smell & paint discoloration',
        'دخان خفيف أو ضوضاء معدنية غير طبيعية | Light smoke or metallic/humming noise',
        'انزلاق العجلة أو تيبّس المحور عند التطور | Wheel skidding or locked axle in late stages'
      ],
      causes: [
        'نقص أو تلف الشحم أو زيادته عن الحد | Poor, degraded, or excessive grease lubrication',
        'تلوث بأتربة أو رطوبة بسبب تلف مانع التسرب | Dust/moisture ingress via damaged grease seal',
        'مرور تيار كهربائي أثناء اللحام بسبب تأريض خاطئ | Electrical arcing craters from improper welding earthing'
      ],
      options: [
        'الاستمرار بالسرعة العادية حتى نهاية الخط | Continue at normal speed to destination',
        'إيقاف القطار/فحص صندوق المحور فوراً وفصل العربة إذا تجاوزت الحرارة الحد الآمن | Stop/inspect immediately and detach the vehicle if temperature exceeds the safe limit',
        'رش ماء بارد فوق المحمل لإكمال الرحلة | Pour cold water over the bearing to keep moving'
      ],
      correct: 1,
      inspectionSteps: [
        'قياس الحرارة بمقياس لا تلامسي وفحص تسرب الشحم | Non-contact temp check & inspect grease leakage',
        'فحص مانع التسرب، حلقة التآكل، وبراغي الغطاء الطرفي | Inspect grease seal, wear ring, end-cap bolts',
        'عدم استمرار تشغيل العربة ذات المحور الساخن حتى الإصلاح | Do not operate a hot-axle wagon onward'
      ],
      explanation: 'تطور سخونة المحمل قد يؤدي إلى «حرق المحور» وانكساره وخروج القطار عن القضبان (Derailment). | Unchecked overheating can cause bearing burn-off, axle fracture, and derailment.',
      source: 'معرفة هندسية عامة • RDSO / IRIMEE Hot Axle Guide & PHM Society'
    },
    {
      id: 'fd-ext-corrugation',
      subjectId: 'testing-track',
      category: 'Track • Rail Head Wear',
      scope: 'industry',
      title: 'تموّج سطح القضيب | Rail Corrugation',
      enTitle: 'Periodic Wave-Shaped Rail Head Wear (Corrugation)',
      situation: 'شكاوى متكررة من ضوضاء واهتزازات عالية في أحد المنحنيات مع ظهور تموّجات منتظمة لامعة على رأس القضيب. | Repeated complaints of loud noise and vibration on a curve with periodic shiny wave-like wear along the rail head.',
      symptoms: [
        'موجات لامعة منتظمة بطول 80–300 مم على المنحنى | Periodic shiny waves (80–300 mm on curved legs)',
        'ارتفاع حاد في الضوضاء والاهتزازات المنقولة للفلنكات | Loud roaring noise & high dynamic vibration',
        'تفكك تدريجي للتثبيتات وتلف بالزلط | Accelerated fastening loosening & ballast degradation'
      ],
      causes: [
        'رنين ميكانيكي بين العجلة والقضيب أثناء الحركة | Wheel-rail dynamic resonance mechanisms',
        'انزلاق وتثبّت (Stick-slip) للعجلات في المنحنيات | Wheel creep/stick-slip forces on curves'
      ],
      options: [
        'تزييت رأس القضيب بالكامل داخل مسار الجر | Grease the entire running band of the rail head',
        'قياس طول الموجة أولاً ثم إجراء طحن/تجليخ دقيق (Rail Grinding) مناسب للطول الموجي | Measure the wavelength band first, then apply precision rail grinding matched to that band',
        'رفع سرعة القطار لتجاوز الاهتزازات | Increase train speed to ride over the waves'
      ],
      correct: 1,
      inspectionSteps: [
        'قياس طول الموجة وعمقها (قصيرة/متوسطة/طويلة) | Measure wavelength band and amplitude',
        'تنفيذ تجليخ القضيب بالاستراتيجية المناسبة للموجة | Apply band-specific precision rail grinding'
      ],
      explanation: 'قياس نطاق طول الموجة أساسي لأن استخدام استراتيجية موجات طويلة لتموّج قصير يزيد العيب سوءاً. | Measuring the wavelength band first is critical — mismatched grinding worsens the defect.',
      source: 'معرفة هندسية عامة • RailwayCare Technical Guide (Rail Corrugation)'
    },
    {
      id: 'fd-ext-panto-arc',
      subjectId: 'modernization',
      category: 'Electrification • Pantograph & Catenary',
      scope: 'industry',
      title: 'القوس الكهربائي بالبانتوجراف | Pantograph Arcing & Contact Loss',
      enTitle: 'Pantograph-Catenary Electrical Arcing',
      situation: 'شوهد شرار/قوس كهربائي متكرر بين شريحة الكربون بالبانتوجراف وسلك التلامس العلوي مع تقطع متكرر في التغذية وتداخل كهرومغناطيسي. | Frequent electrical arcing observed between the pantograph carbon strip and contact wire with intermittent power loss and EMI.',
      symptoms: [
        'ومضات قوس كهربائي مرئية وتآكل حروق على شريحة الكربون | Visible arcing sparks & burn craters on carbon strip',
        'انقطاعات لحظية للتيار وتداخل مع دوائر الإشارات | Momentary power drops & EMI with track circuits/radio',
        'تآكل غير منتظم وسريع في سلك التلامس النحاسي | Accelerated uneven wear of the copper contact wire'
      ],
      causes: [
        'قوة تلامس غير مناسبة (منخفضة فتفصل أو عالية فتسرّع التآكل) | Improper contact force (too low = detachment, too high = wear)',
        'عدم انتظام هندسة الكاتينري أو تأثير الرياح والجليد | Poor catenary geometry, strong wind, or ice/contamination',
        'سرعة تشغيل عالية مع ضعف استجابة تعليق البانتوجراف | High speed exceeding pantograph suspension response'
      ],
      options: [
        'زيادة ضغط البانتوجراف لأقصى حد ممكن | Maximize pantograph contact force beyond limits',
        'ضبط قوة التلامس وفحص هندسة الكاتينري واستبدال شرائح الكربون المتآكلة | Adjust contact force, inspect catenary alignment/geometry, and replace worn carbon strips',
        'تجاهل الشرار لأنه لا يؤثر على الإشارات | Ignore arcing as harmless to signaling'
      ],
      correct: 1,
      inspectionSteps: [
        'فحص حالة شريحة الكربون وآلية الرفع والنوابض | Inspect carbon strip wear, springs & hinges',
        'قياس قوة التلامس ومراجعة استقامة سلك التلامس | Check contact force & catenary geometry'
      ],
      explanation: 'القوس الكهربائي يتلف السلك النحاسي وشريحة الكربون ويولّد تشويشاً كهرومغناطيسياً (EMI) قد يؤثر على دوائر السكة والاتصالات. | Arcing erodes both wire and carbon strip and injects broadband EMI affecting signaling/communications.',
      source: 'معرفة هندسية عامة • KTH EMC Research & Yonggui Electric Pantograph Guide'
    },
    {
      id: 'fd-ext-insulator',
      subjectId: 'modernization',
      category: 'Electrification • Overhead Line',
      scope: 'industry',
      title: 'انهيار/كسر عازل الخط العلوي | Overhead Line Insulator Failure',
      enTitle: 'Short Circuit or Break in OHE Insulator',
      situation: 'حدث فصل مفاجئ لقاطع الدائرة الرئيسي بالمحطة الفرعية مع تدلّي جزء من أسلاك التثبيت في نطاق الخط العلوي. | Sudden trip of the substation circuit breaker accompanied by a sagging/detached overhead support assembly.',
      symptoms: [
        'فصل فوري للقاطع نتيجة قصر كهربائي (Short Circuit) | Immediate breaker trip due to short circuit',
        'انفصال أو سقوط جزء من حامل الكاتينري نحو السكة | Detached support parts risking contact with track'
      ],
      causes: [
        'إجهاد ميكانيكي زائد على العازل | Over-dimensioned mechanical stress on insulator',
        'قصر كهربائي أو تلوث وانهيار عزل | Electrical flashover or insulation breakdown'
      ],
      options: [
        'إعادة توصيل القاطع عدة مرات بالقوة | Repeatedly force-reclose the substation breaker',
        'تأمين العزل وفصل التغذية وتحديد موقع العازل التالف واستبداله قبل إعادة التشغيل | Isolate and ground the line, locate the broken insulator (anchor/fixed/switch), and replace it safely before re-energizing',
        'إرسال قطار آخر بسرعة لاختبار السلك | Run another train at speed to test the wire'
      ],
      correct: 1,
      inspectionSteps: [
        'عزل وتأريض الخط العلوي تماماً | Isolate & earth the affected OHE section',
        'فحص العوازل في نقاط التثبيت والمنصات واستبدال التالف | Inspect anchor/switch insulators & replace damaged unit'
      ],
      explanation: 'كسر العازل قد يسقط مكونات معدنية حية على خط سير القطارات. | A broken insulator can drop live overhead components onto the running track.',
      source: 'معرفة هندسية عامة • Structuralia — Railway Electrification Failures'
    },
    {
      id: 'fd-ext-wire-break',
      subjectId: 'modernization',
      category: 'Electrification • Contact Wire',
      scope: 'industry',
      title: 'قطع أو تشابك سلك التلامس العلوي | Contact Wire Break / Tangled Catenary',
      enTitle: 'Contact Wire Break or Tangled Overhead Cables',
      situation: 'تم رصد انخفاض مفاجئ للبانتوجراف أثناء سحب تيار عالٍ تبعه انقطاع/تشابك في سلك التلامس وتوقف القطار. | Sudden lowering of the pantograph while drawing heavy current led to a contact wire break and tangled cables.',
      symptoms: [
        'تشابك الكابلات حول البانتوجراف وسطح القطار | Tangled cables around pantograph/roof',
        'انقطاع كامل للقدرة الكهربائية وتوقف فوري للقطار | Total traction power loss & halted train'
      ],
      causes: [
        'إنزال البانتوجراف فجأة تحت حمل تيار كهربائي | Sudden pantograph lowering under load current',
        'وصلة سلك تلامس غير منفّذة بشكل صحيح أو تآكل شديد | Improper contact wire splice or severe wire wear'
      ],
      options: [
        'سحب القطار الكهربائي المتوقف باستخدام قاطرة ديزل بعد إبعاد الكابلات وتأمينها وفحص الخط | Clear/secure cables away from track, tow the train using a diesel locomotive, then repair/splice the catenary',
        'تشغيل القطار بالقصور الذاتي فوق الكابلات | Coast the train directly over the fallen cables'
      ],
      correct: 0,
      inspectionSteps: [
        'إبعاد وتأمين الكابلات وفحص البانتوجراف | Clear cables & inspect pantograph',
        'سحب القطار بديزل وفحص الحمّالات والوصلات واستبدال التالف | Tow with diesel loco; inspect brackets/splices'
      ],
      explanation: 'التعامل الآمن يتطلب فصل الكابلات وإزالة القطار بقاطرة ديزل قبل إعادة شدّ وربط السلك بوصلة مناسبة. | Safe recovery clears the cables and removes the consist via diesel locomotive before re-tensioning and splicing.',
      source: 'معرفة هندسية عامة • Structuralia — Railway Electrification Failures'
    },
    {
      id: 'fd-ext-internal-rail',
      subjectId: 'testing-track',
      category: 'Track • NDT Inspection',
      scope: 'industry',
      title: 'شروخ داخلية خفية برأس القضيب | Hidden Transverse & Split-Head Rail Defects',
      enTitle: 'Internal Rail Fatigue Cracks (UT & EC Inspection)',
      situation: 'القضيب يبدو سليماً ظاهرياً أثناء الفحص بالمشي، لكن عربة الفحص بالموجات فوق الصوتية سجّلت إشارات انعكاس داخلية غير طبيعية. | The rail surface looks normal during walking inspection, yet an ultrasonic testing (UT) vehicle recorded abnormal internal reflections.',
      symptoms: [
        'لا توجد علامات واضحة على السطح أثناء الفحص البصري | Often invisible during walking inspection',
        'مؤشرات انعكاس غير طبيعية على شاشة B-Scan بالسونار | Abnormal B-scan reflectors in UT inspection'
      ],
      causes: [
        'إجهاد كلل التلامس المتكرر (RCF) تحت الأحمال المحورية | Rolling Contact Fatigue (RCF) under cyclic axle loads',
        'عيوب داخلية في اللحام أو تشققات عرضية مخفية | Internal weld flaws or hidden transverse cracks'
      ],
      options: [
        'الاكتفاء بالفحص البصري ما دام لا يوجد كسر ظاهر | Rely only on walking inspection if no visible break appears',
        'تأكيد المؤشر بعربة فحص يدوية بالموجات فوق الصوتية (UT) مع تكميله بالتيار الدوامي (EC) للسطح | Verify locally with a manual ultrasonic trolley (UT) and pair with eddy current (EC) testing for near-surface head checks',
        'تغطية السطح بطلاء لمنع الرطوبة فقط | Paint over the rail head to stop moisture'
      ],
      correct: 1,
      inspectionSteps: [
        'إعادة المسح اليدوي بعربة UT على موقع المؤشر | Local verification with manual UT trolley',
        'فحص التيار الدوامي (EC) لرصد الشروخ السطحية الضحلة | Eddy current (EC) check for shallow RCF head checks'
      ],
      explanation: 'الفحص بالموجات فوق الصوتية يكشف العيوب العميقة واللحامات، بينما التيار الدوامي يكشف الشروخ السطحية الضحلة (Head Checks) ولا يغني أحدهما عن الآخر. | UT detects deep internal/weld defects while EC detects shallow surface cracks — both complement each other.',
      source: 'معرفة هندسية عامة • Railway Engineering Ch.4 — Defects & UT/EC Inspection'
    }

  ],

  // -------- 2. PROCESS SEQUENCING (Strictly source-cited) --------
  sequences: [
    {
      id: 'seq-mod-ac-power-flow',
      subjectId: 'modernization',
      title: 'مسار القدرة الكهربائية في قاطرة AC | AC Locomotive Power Flow',
      steps: [
        'OH contact wire (سلك التلامس العلوي)',
        'Pantograph (البانتوجراف لاقط التيار)',
        'C.B. — Circuit Breaker (قاطع الدائرة الرئيسي)',
        'On-load tap changer (مغير الخطوات تحت الحمل)',
        'Main Transformer (المحول الكهربائي لخفض الجهد)',
        'Rectifier (المقوم لتحويل AC إلى DC)',
        'Smoothing choke (ملف التنعيم لتقليل التموجات)',
        'DC Traction Motors (محركات الجر DC)'
      ],
      source: 'modernization/mod_l4.pdf (p.9)'
    },
    {
      id: 'seq-tt-track-layers',
      subjectId: 'testing-track',
      title: 'ترتيب طبقات السكة الحديدية من أعلى لأسفل | Track Layers (Top to Bottom)',
      steps: [
        'Wheel / Flange (العجلة وشفة العجلة)',
        'Rail (القضيب الفولاذي)',
        'Sleeper (الفلنكة لتوزيع الحمل)',
        'Ballast (طبقة الزلط والحصى)',
        'Subgrade / Formation (طبقة التأسيس الترابية)'
      ],
      source: 'testing-track/tt_l1.pdf (p.8)'
    },
    {
      id: 'seq-am-centroid-steps',
      subjectId: 'applied-mechanics',
      title: 'خطوات إيجاد مركز الثقل لشكل مركب | Steps to Find Composite Centroid (C.G.)',
      steps: [
        'Divide the composite figure into simple shapes (تقسيم الشكل لأجزاء بسيطة)',
        'Choose consistent reference axes X and Y (اختيار محاور مرجعية ثابتة)',
        'Calculate area Aᵢ and centroid (xᵢ, yᵢ) of each part (حساب المساحة والمركز لكل جزء)',
        'Compute products Aᵢ·xᵢ and Aᵢ·yᵢ in a table (تجميع حاصل الضرب في جدول)',
        'Apply x̄ = Σ(Aᵢ·xᵢ)/ΣAᵢ and ȳ = Σ(Aᵢ·yᵢ)/ΣAᵢ (التعويض في القانون النهائي)'
      ],
      source: 'Applied Mechanics — Assignment 5'
    },
    {
      id: 'seq-at-fastening-order',
      subjectId: 'assembly-testing',
      title: 'ترتيب مكونات نظام التثبيت على الفلنكة | Rail Fastening Stack (Bottom to Top)',
      steps: [
        'Sleeper / Concrete slab (الفلنكة أو البلاطة الخرسانية)',
        'Railpad (وسادة القضيب لامتصاص الصدمات)',
        'Flat-footed steel rail (القضيب الفولاذي)',
        'Insulators (العوازل الكهربائية الجانبية)',
        'Elastic rail clips engaged on shoulders (المشابك المرنة داخل الأكتاف)'
      ],
      source: 'Question bank2 (20/7/2026) — p.12 (Section 2.2)'
    },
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
      id: 'occ-mod-dc-circuit',
      subjectId: 'modernization',
      subjectLabel: 'Modernization of Railways',
      title: 'دائرة الجر الكهربائي DC (DC Traction Circuit)',
      badge: 'رسم محاضرة أصلي • Modernization of Railways',
      source: 'modernization/mod_l4.pdf (p.8)',
      imgSrc: 'assets/academy-diagrams/mod_dc_circuit_quiz.jpg',
      mode: 'pins',
      hideExistingPins: false,
      note: 'مخطط دائرة جر DC بالثايرستور من المحاضرة — اكتب اسم كل عنصر يشير إليه الرقم.',
      masks: [
        { id: 'dc1', num: 1, pinX: 13.0, pinY: 16.5, label: 'Pantograph', ar: 'البانتوجراف', aliases: ['pantograph', 'panto', 'بانتوجراف'] },
        { id: 'dc2', num: 2, pinX: 18.0, pinY: 28.0, label: 'Circuit breaker', ar: 'قاطع الدائرة', aliases: ['circuit breaker', 'cb', 'c.b.', 'قاطع دائرة', 'قاطع الدائرة'] },
        { id: 'dc3', num: 3, pinX: 34.0, pinY: 27.5, label: 'Armature thyristor', ar: 'ثايرستور المنتج', aliases: ['armature thyristor', 'thyristor', 'chopper', 'ثايرستور', 'ثايرستور المنتج'] },
        { id: 'dc4', num: 4, pinX: 57.5, pinY: 27.5, label: 'Thyristor commutator circuit', ar: 'دائرة إطفاء/تبديل الثايرستور', aliases: ['thyristor commutator circuit', 'commutator circuit', 'commutation circuit', 'دائرة التبديل', 'كوميوتاتور'] },
        { id: 'dc5', num: 5, pinX: 74.5, pinY: 30.0, label: 'Freewheel diode', ar: 'دايود المسار الحر', aliases: ['freewheel diode', 'freewheeling diode', 'flyback diode', 'diode', 'دايود حر', 'فري ويل دايود'] },
        { id: 'dc6', num: 6, pinX: 89.0, pinY: 26.0, label: 'Separately excited DC motors', ar: 'محركات DC منفصلة التغذية', aliases: ['separately excited dc motors', 'dc motors', 'traction motors', 'dc motor', 'محركات جر', 'محركات dc'] },
        { id: 'dc7', num: 7, pinX: 12.0, pinY: 49.0, label: 'Line filter elements', ar: 'عناصر مرشح الخط', aliases: ['line filter elements', 'line filter', 'filter', 'مرشح الخط', 'فلتر'] },
        { id: 'dc8', num: 8, pinX: 9.0,  pinY: 78.0, label: 'Axle brush', ar: 'فرشاة المحور', aliases: ['axle brush', 'brush', 'earthing brush', 'فرشاة المحور', 'فرشاة'] }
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
    },
    {
      id: 'occ-at-fishplate-joint-user',
      subjectId: 'assembly-testing',
      subjectLabel: 'Assembly & Testing',
      title: 'وصلة القضيب ولوح الوصل (Rail Joint & Fish Plate)',
      badge: 'رسم شيت أصلي • Sheet 01',
      source: 'Sheet 01 — Answers (Assembly Elements)',
      imgSrc: 'assets/academy-diagrams/at_fishplate_joint_user.jpg',
      mode: 'pins',
      hideExistingPins: false,
      note: 'رسم وصلة القضيب المستخرج من الشيت الأول — اكتب اسم كل جزء يشير إليه السهم.',
      masks: [
        { id: 'fju1', num: 1, pinX: 6.5,  pinY: 40.5, label: 'Rail',       ar: 'القضيب',              aliases: ['rail', 'steel rail', 'قضيب', 'القضيب'] },
        { id: 'fju2', num: 2, pinX: 37.0, pinY: 16.0, label: 'Fish plate', ar: 'لوح الوصل (البلنكة)', aliases: ['fish plate', 'fiah plate', 'fishplate', 'joint bar', 'فيش بليت', 'لوح وصل', 'بلنكة'] },
        { id: 'fju3', num: 3, pinX: 69.0, pinY: 16.0, label: 'Joint',      ar: 'الوصلة / الفاصل',     aliases: ['joint', 'rail joint', 'gap', 'expansion gap', 'وصلة', 'الوصلة', 'فاصل'] },
        { id: 'fju4', num: 4, pinX: 79.0, pinY: 26.0, label: 'Fish bolt',  ar: 'مسمار الوصل',         aliases: ['fish bolt', 'bolt', 'rail bolt', 'فيش بولت', 'مسمار وصل', 'مسمار'] }
      ]
    },
    {
      id: 'occ-at-rail-joint-bolt',
      subjectId: 'assembly-testing',
      subjectLabel: 'Assembly & Testing',
      title: 'مسمار وصل القضبان ومكوناته (Rail Joint, Bolt, Nut & Spring Washer)',
      badge: 'رسم شيت أصلي • Sheet 01',
      source: 'Sheet 01 — Answers (Assembly Elements)',
      imgSrc: 'assets/academy-diagrams/at_rail_joint_bolt.jpg',
      mode: 'pins',
      hideExistingPins: false,
      note: 'رسم تفصيلي لوصلة القضيب ومسمار التثبيت من الشيت الأول — اكتب اسم كل عنصر.',
      masks: [
        { id: 'rjb1', num: 1, pinX: 43.0, pinY: 66.5, label: 'Rail joint',    ar: 'وصلة القضيب',        aliases: ['rail joint', 'joint', 'fish plate', 'وصلة القضيب', 'وصلة'] },
        { id: 'rjb2', num: 2, pinX: 57.5, pinY: 42.5, label: 'Nut',           ar: 'الصامولة',           aliases: ['nut', 'hex nut', 'صامولة', 'الصامولة'] },
        { id: 'rjb3', num: 3, pinX: 68.5, pinY: 42.5, label: 'Spring washer', ar: 'وردة زنبركية',       aliases: ['spring washer', 'washer', 'lock washer', 'وردة زنبركية', 'وردة', 'واشر'] },
        { id: 'rjb4', num: 4, pinX: 78.5, pinY: 42.5, label: 'Bolt',          ar: 'المسمار',            aliases: ['bolt', 'fish bolt', 'مسمار', 'المسمار', 'بولت'] }
      ]
    },
    {
      id: 'occ-at-insulated-joint',
      subjectId: 'assembly-testing',
      subjectLabel: 'Assembly & Testing',
      title: 'الوصلة المعزولة كهربائياً (Insulated Rail Joint)',
      badge: 'رسم شيت أصلي • Sheet 01',
      source: 'Sheet 01 — Answers (Assembly Elements)',
      imgSrc: 'assets/academy-diagrams/at_insulated_joint.jpg',
      mode: 'pins',
      hideExistingPins: false,
      note: 'الوصلة المعزولة المستخدمة في دوائر الإشارات — اكتب اسم كل مكون.',
      masks: [
        { id: 'ij1', num: 1, pinX: 7.5,  pinY: 24.5, label: 'Rails',     ar: 'القضبان',      aliases: ['rails', 'rail', 'قضبان', 'قضيب', 'القضبان'] },
        { id: 'ij2', num: 2, pinX: 68.5, pinY: 61.5, label: 'Insulator', ar: 'العازل',       aliases: ['insulator', 'insulation', 'end post', 'عازل', 'العازل'] },
        { id: 'ij3', num: 3, pinX: 48.0, pinY: 65.5, label: 'Joint bar', ar: 'قضيب/لوح الوصل', aliases: ['joint bar', 'fish plate', 'insulated bar', 'لوح وصل', 'بار الوصل'] }
      ]
    },
    {
      id: 'occ-at-fastener-types-row',
      subjectId: 'assembly-testing',
      subjectLabel: 'Assembly & Testing',
      title: 'أنواع أنظمة التثبيت المرنة (E-clip, NABLA, SKL, KPO)',
      badge: 'رسم شيت أصلي • Sheet 01',
      source: 'Sheet 01 — Answers (Assembly Elements)',
      imgSrc: 'assets/academy-diagrams/at_fastener_types_row.jpg',
      mode: 'pins',
      hideExistingPins: false,
      note: 'مقارنة 4 أنظمة تثبيت شهيرة في السكك الحديدية — سمِّ كل نظام.',
      masks: [
        { id: 'ft1', num: 1, pinX: 11.5, pinY: 85.0, label: 'E-clip Fastener', ar: 'نظام تثبيت E-clip', aliases: ['e-clip', 'e clip', 'e-clip fastener', 'pandrol', 'pandrol e-clip'] },
        { id: 'ft2', num: 2, pinX: 34.0, pinY: 85.0, label: 'NABLA Fastener',  ar: 'نظام تثبيت NABLA',  aliases: ['nabla', 'nabla fastener', 'nabla clip'] },
        { id: 'ft3', num: 3, pinX: 61.0, pinY: 85.0, label: 'SKL Fastener',    ar: 'نظام تثبيت SKL',    aliases: ['skl', 'skl fastener', 'vossloh', 'skl-14'] },
        { id: 'ft4', num: 4, pinX: 88.0, pinY: 85.0, label: 'KPO Fastener',    ar: 'نظام تثبيت KPO',    aliases: ['kpo', 'kpo fastener', 'k-type'] }
      ]
    },
    {
      id: 'occ-at-track-geometry',
      subjectId: 'assembly-testing',
      subjectLabel: 'Assembly & Testing',
      title: 'محددات وعيوب هندسة السكة (Track Geometry Parameters)',
      badge: 'رسم شيت أصلي • Sheet 01',
      source: 'Sheet 01 — Answers (Assembly Elements)',
      imgSrc: 'assets/academy-diagrams/at_track_geometry.jpg',
      mode: 'pins',
      hideExistingPins: false,
      note: 'أهم 6 محددات لقياس هندسة السكة من الشيت الأول — اكتب اسم كل محدد.',
      masks: [
        { id: 'tg1', num: 1, pinX: 10.5, pinY: 22.0, label: 'Longitudinal level', ar: 'المناسيب الطولية',  aliases: ['longitudinal level', 'vertical alignment', 'top', 'المناسيب الطولية', 'استواء طولي'] },
        { id: 'tg2', num: 2, pinX: 33.5, pinY: 22.0, label: 'Alignment',          ar: 'الاستقامة / المحاذاة', aliases: ['alignment', 'horizontal alignment', 'محاذاة', 'استقامة'] },
        { id: 'tg3', num: 3, pinX: 10.5, pinY: 57.5, label: 'Cross level',        ar: 'المناسيب العرضية',  aliases: ['cross level', 'cross-level', 'cant', 'منسوب عرضي'] },
        { id: 'tg4', num: 4, pinX: 33.5, pinY: 57.5, label: 'Gauge',              ar: 'اتساع السكة',       aliases: ['gauge', 'track gauge', 'اتساع', 'اتساع السكة'] },
        { id: 'tg5', num: 5, pinX: 10.5, pinY: 92.5, label: 'Twist',              ar: 'الالتواء',          aliases: ['twist', 'track twist', 'التواء', 'الالتواء'] },
        { id: 'tg6', num: 6, pinX: 48.5, pinY: 75.5, label: 'Cant',               ar: 'رفع القضيب الخارجي (Cant)', aliases: ['cant', 'superelevation', 'كانت', 'رفع القضيب'] }
      ]
    },
    {
      id: 'occ-at-fastening-system-14',
      subjectId: 'assembly-testing',
      subjectLabel: 'Assembly & Testing',
      title: 'عناصر منظومة تثبيت السكة الكاملة (Rail Fastening System — 14 جزء)',
      badge: 'رسم مراجعة شاملة • Section 11 (E)',
      source: 'Types & Testing Final Revision — Section 11 (E)',
      imgSrc: 'assets/academy-diagrams/at_fastening_system_14.jpg',
      mode: 'pins',
      hideExistingPins: false,
      note: 'اكتب اسم كل عنصر من العناصر الـ 14 المرقّمة في الصورة (أنظمة التثبيت، المسامير، الألواح، المشابك).',
      masks: [
        { id: 'fs1',  num: 1,  pinX: 15.0, pinY: 20.5, label: 'E type',            ar: 'نظام تثبيت E-type',      aliases: ['e type', 'e-type', 'e clip', 'e-clip', 'pandrol'] },
        { id: 'fs2',  num: 2,  pinX: 38.0, pinY: 20.5, label: 'KPO',               ar: 'نظام تثبيت KPO',         aliases: ['kpo', 'kpo type', 'k-type'] },
        { id: 'fs3',  num: 3,  pinX: 62.5, pinY: 20.5, label: 'Nabla',             ar: 'نظام تثبيت Nabla',       aliases: ['nabla', 'nabla type', 'nabla clip'] },
        { id: 'fs4',  num: 4,  pinX: 85.0, pinY: 20.5, label: 'SKL/Vossloh',       ar: 'نظام تثبيت SKL/Vossloh', aliases: ['skl', 'vossloh', 'skl/vossloh', 'skl-14'] },
        { id: 'fs5',  num: 5,  pinX: 14.0, pinY: 48.0, label: 'Screw spike',       ar: 'مسمار قلاووظ',           aliases: ['screw spike', 'screw', 'مسمار قلاووظ', 'مسمار ملولب'] },
        { id: 'fs6',  num: 6,  pinX: 44.5, pinY: 49.0, label: 'Dog/Track spike',   ar: 'مسمار كلابي (Dog spike)', aliases: ['dog spike', 'track spike', 'dog/track spike', 'dog', 'مسمار كلابي', 'دوج سبايك'] },
        { id: 'fs7',  num: 7,  pinX: 69.5, pinY: 36.5, label: 'Bolts',             ar: 'مسامير ربط (Bolts)',     aliases: ['bolts', 'bolt', 'مسامير', 'مسمار'] },
        { id: 'fs8',  num: 8,  pinX: 77.0, pinY: 54.0, label: 'Nuts',              ar: 'صواميل (Nuts)',          aliases: ['nuts', 'nut', 'صواميل', 'صامولة'] },
        { id: 'fs9',  num: 9,  pinX: 11.5, pinY: 67.5, label: 'Brake block',       ar: 'لقمة فرامل',             aliases: ['brake block', 'brake shoe', 'لقمة فرامل', 'فرامل'] },
        { id: 'fs10', num: 10, pinX: 32.0, pinY: 71.0, label: 'Fish plate',        ar: 'لوح وصل (فيش بليت)',     aliases: ['fish plate', 'fishplate', 'joint bar', 'فيش بليت', 'لوح وصل'] },
        { id: 'fs11', num: 11, pinX: 71.5, pinY: 91.5, label: 'Washer',            ar: 'وردة (Washer)',          aliases: ['washer', 'washers', 'spring washer', 'وردة', 'واشر'] },
        { id: 'fs12', num: 12, pinX: 91.0, pinY: 88.5, label: 'Plastic parts',     ar: 'أجزاء بلاستيكية عازلة',  aliases: ['plastic parts', 'plastic', 'insulators', 'dowels', 'أجزاء بلاستيكية'] },
        { id: 'fs13', num: 13, pinX: 36.5, pinY: 88.0, label: 'Rail elastic clip', ar: 'مشبك قضيب مرن',          aliases: ['rail elastic clip', 'elastic clip', 'clip', 'مشبك مرن', 'كليب'] },
        { id: 'fs14', num: 14, pinX: 27.0, pinY: 92.0, label: 'Crane rail',        ar: 'قضيب أوناش (Crane rail)', aliases: ['crane rail', 'crane', 'قضيب أوناش', 'ونش'] }
      ]
    },
    {
      id: 'occ-at-wheel-track',
      subjectId: 'assembly-testing',
      subjectLabel: 'Assembly & Testing',
      title: 'قطاع العجلة والسكة الحديدية (Wheel & Track — 8 أجزاء)',
      badge: 'رسم مراجعة شاملة • Section 11 (I)',
      source: 'Types & Testing Final Revision — Section 11 (I)',
      imgSrc: 'assets/academy-diagrams/at_wheel_track.jpg',
      mode: 'pins',
      hideExistingPins: false,
      note: 'سمِّ جميع الأجزاء الـ 8 الموضّحة في قطاع العجلة والقضيب والفلنكة والزلط والردم.',
      masks: [
        { id: 'wt1', num: 1, pinX: 52.8, pinY: 8.5,  label: 'Flange',   ar: 'شفة العجلة (Flange)', aliases: ['flange', 'wheel flange', 'شفة', 'فلانجة'] },
        { id: 'wt2', num: 2, pinX: 45.2, pinY: 16.5, label: 'Axle',     ar: 'المحور (Axle)',       aliases: ['axle', 'محور', 'أكس'] },
        { id: 'wt3', num: 3, pinX: 11.2, pinY: 36.0, label: 'Wheel',    ar: 'العجلة (Wheel)',      aliases: ['wheel', 'عجلة', 'العجلة'] },
        { id: 'wt4', num: 4, pinX: 12.2, pinY: 59.5, label: 'Rail',     ar: 'القضيب (Rail)',       aliases: ['rail', 'قضيب', 'القضيب'] },
        { id: 'wt5', num: 5, pinX: 45.2, pinY: 59.0, label: 'Sleeper',  ar: 'الفلنكة (Sleeper)',   aliases: ['sleeper', 'tie', 'فلنكة', 'الفلنكة'] },
        { id: 'wt6', num: 6, pinX: 73.2, pinY: 47.0, label: 'Spike',    ar: 'المسمار (Spike)',     aliases: ['spike', 'fastener', 'مسمار', 'سبايك'] },
        { id: 'wt7', num: 7, pinX: 90.0, pinY: 47.0, label: 'Ballast',  ar: 'الزلط (Ballast)',     aliases: ['ballast', 'زلط', 'بلاست'] },
        { id: 'wt8', num: 8, pinX: 92.2, pinY: 67.0, label: 'Subgrade', ar: 'تربة التأسيس (Subgrade)', aliases: ['subgrade', 'formation', 'تربة التأسيس', 'صب جريد'] }
      ]
    },
    {
      id: 'occ-at-rail-joint-types',
      subjectId: 'assembly-testing',
      subjectLabel: 'Assembly & Testing',
      title: 'أنواع وصلات القضبان (Rail Joint Types — 6 أنواع)',
      badge: 'رسم مراجعة شاملة • Section 11 (J)',
      source: 'Types & Testing Final Revision — Section 11 (J)',
      imgSrc: 'assets/academy-diagrams/at_rail_joint_types.jpg',
      mode: 'pins',
      hideExistingPins: false,
      note: 'اتمسحت أسماء الأنواع المطبوعة من الصورة — اكتب نوع كل وصلة مرقّمة من 1 لـ 6.',
      masks: [
        { id: 'rjt1', num: 1, pinX: 18.8, pinY: 43.0, label: 'Supported',                     ar: 'وصلة مرتكزة (Supported)',          aliases: ['supported', 'supported joint', 'supported rail joint', 'مرتكزة'] },
        { id: 'rjt2', num: 2, pinX: 16.5, pinY: 94.5, label: 'Suspended',                     ar: 'وصلة معلقة (Suspended)',           aliases: ['suspended', 'suspended joint', 'suspended rail joint', 'معلقة'] },
        { id: 'rjt3', num: 3, pinX: 51.0, pinY: 41.5, label: 'Bridge joint with metal flat',  ar: 'وصلة كوبرى بعوارض معدنية مسطحة',   aliases: ['bridge joint with metal flat', 'bridge metal flat', 'bridge joint', 'metal flat'] },
        { id: 'rjt4', num: 4, pinX: 51.0, pinY: 77.5, label: 'Bridge joint with bridge plate', ar: 'وصلة كوبرى بلوح كوبرى',           aliases: ['bridge joint with bridge plate', 'bridge plate', 'bridge joint'] },
        { id: 'rjt5', num: 5, pinX: 76.5, pinY: 42.5, label: 'Square',                        ar: 'وصلة متقابلة / مربعة (Square)',    aliases: ['square', 'square joint', 'square rail joint', 'متقابلة', 'مربعة'] },
        { id: 'rjt6', num: 6, pinX: 81.2, pinY: 94.0, label: 'Staggered',                     ar: 'وصلة متبادلة (Staggered)',         aliases: ['staggered', 'staggered joint', 'staggered rail joint', 'متبادلة'] }
      ]
    }
  ],

  // -------- 4. FORMULA TRAINER (Derived strictly from window.STUDY_DATA formulas) --------
  formulaDrills: [
    {
      id: 'fm-am-parallelogram',
      subjectId: 'applied-mechanics',
      title: 'Law of Parallelogram of Forces (Resultant R)',
      formula: 'R = √(P² + Q² + [ ? ])',
      missingHint: 'الحد الثالث داخل الجذر الذي يربط بين P و Q والزاوية θ',
      choices: ['2PQ cos θ', '2PQ sin θ', 'PQ cos θ', '2PQ tan θ'],
      answer: '2PQ cos θ',
      aliases: ['2pqcosθ', '2pqcostheta', '2pqcost', '2pq cos theta', '2pq cos θ'],
      units: 'P, Q = forces (N), θ = included angle between them',
      source: 'Applied Mechanics — Assignment 3'
    },
    {
      id: 'fm-am-moment',
      subjectId: 'applied-mechanics',
      title: 'Moment of a Force About a Point',
      formula: 'M = F × [ ? ]',
      missingHint: 'المسافة العمودية من النقطة إلى خط عمل القوة',
      choices: ['d⊥ (perpendicular distance)', 'v (velocity)', 'A (area)', 't (time)'],
      answer: 'd⊥ (perpendicular distance)',
      aliases: ['d', 'd⊥', 'perpendicular distance', 'arm', 'lever arm'],
      units: 'Unit: N·m or N·cm',
      source: 'Applied Mechanics — Assignment 4'
    },
    {
      id: 'fm-am-centroid-x',
      subjectId: 'applied-mechanics',
      title: 'Composite 2D Area Centroid (x̄)',
      formula: 'x̄ = Σ(Aᵢ·xᵢ) / [ ? ]',
      missingHint: 'المقام: مجموع مساحات الأجزاء المكونة للشكل',
      choices: ['ΣAᵢ', 'ΣVᵢ', 'ΣFᵢ', 'n'],
      answer: 'ΣAᵢ',
      aliases: ['ΣA', 'ΣAi', 'sum A', 'sum Ai', 'A'],
      units: 'Consistent length units (cm or mm)',
      source: 'Applied Mechanics — Assignment 5'
    },
    {
      id: 'fm-mod-reactance',
      subjectId: 'modernization',
      title: 'Inductive Reactance (Why Low Frequency in AC Traction)',
      formula: 'X_L = [ ? ]',
      missingHint: 'تعتمد طردياً على التردد f ومعامل الحث L',
      choices: ['2πfL', '1 / (2πfC)', 'V / I', 'I²R'],
      answer: '2πfL',
      aliases: ['2πfL', '2pifl', '2*pi*f*l', '2πfl'],
      units: 'Unit: Ω (Ohms)',
      source: 'modernization/mod_l4.pdf (p.7)'
    },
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
      formula: 'σ = E · α · [ ? ]',
      answer: 'ΔT',
      choices: ['ΔT', 'Q', 'η', 'g'],
      missingHint: 'σ = الإجهاد الحراري (N/mm²) • E = معامل المرونة • α = معامل التمدد الحراري • ΔT = التغيّر في درجة الحرارة (°C)',
      units: 'N/mm² أو MPa',
      source: 'modern-welded (STUDY_DATA.formulas)'
    },
    {
      id: 'fm-lwr-force',
      subjectId: 'modern-welded',
      title: 'القوة المحورية في القضيب الملحوم',
      formula: 'P = [ ? ] · E · α · ΔT',
      answer: 'A',
      choices: ['A', 'V', 'N', 'ρ'],
      missingHint: 'P = القوة المحورية (N أو kN) • A = مساحة مقطع القضيب • E = معامل المرونة • α = معامل التمدد • ΔT = تغير الحرارة',
      units: 'N أو kN',
      source: 'modern-welded (STUDY_DATA.formulas)'
    },
    {
      id: 'fm-die-dp',
      subjectId: 'diesel-injection',
      title: 'هبوط الضغط عبر الفلتر (تناسب طردي)',
      formula: 'ΔP₂ = ΔP₁ × ( [ ? ] / Q₁ )',
      answer: 'Q₂',
      choices: ['Q₂', 'Vd', 'ηv', 'Pout'],
      missingHint: 'ΔP₁, ΔP₂ = هبوط الضغط (bar) • Q₁, Q₂ = معدل التدفق (L/h)',
      units: 'bar',
      source: 'diesel-injection • Tutorial Sheet 02'
    },
    {
      id: 'fm-die-qth',
      subjectId: 'diesel-injection',
      title: 'التدفق النظري لمضخة التغذية',
      formula: 'Qth = [ ? ] × N',
      answer: 'Vd',
      choices: ['Vd', 'ΔT', 'Cd', 'k'],
      missingHint: 'Qth = التدفق النظري (cm³/min ثم ÷1000 ×60 = L/h) • Vd = الإزاحة لكل لفة (cm³/rev) • N = السرعة (rpm)',
      units: 'L/h (بعد التحويل)',
      source: 'diesel-injection • Tutorial Sheet 02'
    },
    {
      id: 'fm-mod-k',
      subjectId: 'modernization',
      title: 'ثابت منحنى السرعة/الزمن (شبه المنحرف)',
      formula: 'K = (α + β) / ( 2 · [ ? ] )',
      answer: 'αβ',
      choices: ['αβ', 'α−β', 'Vt', 'D'],
      missingHint: 'K = ثابت الزمن • α = التسارع • β = التباطؤ',
      units: 'وحدة زمن لكل سرعة',
      source: 'modernization (STUDY_DATA.formulas)'
    },
    {
      id: 'fm-mod-va',
      subjectId: 'modernization',
      title: 'السرعة المتوسطة بدون التوقف',
      formula: 'Va = [ ? ] / t_run',
      answer: 'D',
      choices: ['D', 'P', 'A', 'σ'],
      missingHint: 'Va = السرعة المتوسطة • D = المسافة بين المحطتين • t_run = زمن الجري الفعلي',
      units: 'km/h أو m/s',
      source: 'modernization (STUDY_DATA.formulas)'
    }
  ]
,
  // -------- 5. EXTRA HIGH-LEVEL TERMS (Modernization & Railway Core) --------
  extraGlossary: [
    { en: 'Regenerative Braking', ar: 'الكبح الاسترجاعي (توليد الكهرباء)', category: 'Modernization of Railways', def: 'تحويل محركات الجر الكهربائية لمولدات أثناء الفرملة لإرجاع الطاقة الكهربائية للشبكة (يوفر حتى 40% من الطاقة).', related: 'mod_l4.pdf' },
    { en: 'Motive Power', ar: 'القدرة الدافعة / قوة الجر', category: 'Modernization of Railways', def: 'مصدر الطاقة المسؤول عن تحريك القطار (ذاتي التوليد Group 1 أو متغذّى من الشبكة Group 2).', related: 'Modernization Bank' },
    { en: 'Self-Contained Traction', ar: 'جر ذاتي التوليد (مستقل)', category: 'Modernization of Railways', def: 'نظام جر يحمل مصدر طاقته داخله مثل قاطرة الديزل أو الديزل-كهرباء (Group 1).', related: 'mod_l4.pdf' },
    { en: 'Adhesion Coefficient', ar: 'معامل الالتصاق بين العجلة والقضيب', category: 'Modernization of Railways', def: 'النسبة بين أقصى قوة جر قبل الانزلاق والوزن المحوري على العجلات الدافعة.', related: 'mod_l5.pdf' },
    { en: 'Tractive Effort', ar: 'قوة الجر عند العجلة', category: 'Modernization of Railways', def: 'القوة الأفقية التي تبذلها القاطرة للتغلب على مقاومة القطار والانحدار والتسارع.', related: 'mod_l5.pdf' },
    { en: 'Coasting', ar: 'السير بالقصور الذاتي (فصل القدرة)', category: 'Modernization of Railways', def: 'فصل الطاقة عن المحركات مع استمرار القطار بالحركة بفضل طاقة الحركة لتقليل استهلاك الكهرباء.', related: 'mod_l5.pdf' },
    { en: 'Crest Speed', ar: 'أقصى سرعة للقطار', category: 'Modernization of Railways', def: 'أعلى سرعة يصل إليها القطار فعلياً خلال رحلته بين محطتين.', related: 'mod_l5.pdf' },
    { en: 'Schedule Speed', ar: 'السرعة الجدولية (شاملة التوقف)', category: 'Modernization of Railways', def: 'المسافة بين المحطات مقسومة على الزمن الكلي شاملاً زمن التوقف بالمحطة.', related: 'mod_l5.pdf' },
    { en: 'Catenary / Overhead Contact Wire', ar: 'سلك التلامس العلوي / الكاتينري', category: 'Modernization of Railways', def: 'منظومة الأسلاك العلوية التي تمد القطارات الكهربائية بالقدرة عبر البانتوجراف.', related: 'mod_l4.pdf' },
    { en: 'On-Load Tap Changer (OLTC)', ar: 'مغير الخطوات تحت الحمل', category: 'Modernization of Railways', def: 'آلية لتغيير نسبة التحويل بالمحول الرئيسي للتحكم بجهد وسرعة القطار دون فصل التيار.', related: 'mod_l4.pdf' },
    { en: 'Smoothing Choke', ar: 'ملف التنعيم (Choke)', category: 'Modernization of Railways', def: 'محث كهربائي يوضع بعد المقوّم لتنعيم التموجات (Ripples) في التيار المستمر الداخل لمحركات الجر.', related: 'mod_l4.pdf' },
    { en: 'Freewheel Diode', ar: 'دايود المسار الحر', category: 'Modernization of Railways', def: 'دايود يوفر مساراً مستمراً لتيار المحرك الحثي عند فصل الثايرستور لحمايته من جهد الارتداد.', related: 'mod_l4.pdf' },
    { en: 'Thyristor Chopper', ar: 'مقطّع الجهد بالثايرستور', category: 'Modernization of Railways', def: 'دائرة إلكترونات قدرة تتحكم بمتوسط الجهد المستمر المغذي لمحركات الجر DC.', related: 'mod_l4.pdf' },
    { en: 'Inductive Reactance', ar: 'المفاعلة الحثية', category: 'Modernization of Railways', def: 'ممانعة الخط الناتجة عن الحث (X = 2πfL) وتنخفض باستخدام تردد منخفض في أنظمة AC.', related: 'mod_l4.pdf' },
    { en: 'Electrolysis / Stray Current Corrosion', ar: 'التآكل بالتيار الشارد', category: 'Modernization of Railways', def: 'تآكل المواسير المعدنية المدفونة تحت الأرض بسبب تسرب تيار الرجوع في أنظمة الجر DC.', related: 'mod_l4.pdf' },
    { en: 'Ruling Gradient', ar: 'الانحدار الحاكم', category: 'Assembly & Testing', def: 'أقصى انحدار مسموح به على خط السكة الحديدية ويحدد أقصى حمل يمكن للقاطرة سحبه.', related: 'Question bank2 p.10' },
    { en: 'Grade Compensation', ar: 'تعويض الانحدار في المنحنيات', category: 'Assembly & Testing', def: 'تقليل الانحدار المسموح على المنحنيات لمواجهة مقاومة المنحنى الإضافية (0.04% لكل درجة في BG).', related: 'Question bank2 p.10' },
    { en: 'Canted Bearing Plate', ar: 'لوح تحميل مائل (1 في 20)', category: 'Assembly & Testing', def: 'لوح تحميل يُميل القضيب للداخل بنسبة 1 في 20 لمواءمة مخروطية العجلة.', related: 'Question bank2 p.3' },
    { en: 'Rail Cutting', ar: 'تآكل الفلنكة بفعل القضيب', category: 'Assembly & Testing', def: 'احتكاك وانغراز قاعدة القضيب داخل سطح الفلنكة عند عدم استخدام ألواح التحميل.', related: 'Question bank2 p.8' },
    { en: 'Clamping Force (Toe Load)', ar: 'قوة التثبيت عند مقدمة المشبك', category: 'Assembly & Testing', def: 'القوة الرأسية التي يضغط بها المشبك المرن على قاعدة القضيب (Ft) لتثبيته بالفلنكة.', related: 'Question bank2 p.12' },
    { en: 'Neutral Temperature (LWR)', ar: 'درجة الحرارة المتعادلة للقضيب الملحوم', category: 'Modern Welded Rail', def: 'درجة حرارة تثبيت القضيب التي تكون عندها الإجهادات الحرارية صفراً.', related: 'mw_l1.pdf' },
    { en: 'Thermal Buckling', ar: 'الانبعاج الحراري للقضبان', category: 'Modern Welded Rail', def: 'التواء السكة جانبياً عند ارتفاع الحرارة بسبب الإجهاد الانضغاطي الزائد داخل LWR.', related: 'mw_l1.pdf' },
    { en: 'Aluminothermic Welding', ar: 'اللحام بالثرميت (الألومينوثيرميك)', category: 'Modern Welded Rail', def: 'طريقة لحام ميدانية تعتمد على تفاعل أكسيد الحديد مع الألومنيوم لإنتاج حديد منصهر يلحم القضيبين.', related: 'mw_bank.pdf' },
    { en: 'Standard Deviation (SD)', ar: 'الانحراف المعياري لهندسة السكة', category: 'Testing of Track', def: 'مقياس إحصائي لجودة وتجانس استقامة ومنسوب السكة خلال كل مقطع 200 متر.', related: 'tt_l1.pdf' },
    { en: 'Atomization', ar: 'تذرية الوقود (تحويله لرذاذ دقيق)', category: 'Diesel Injection', def: 'تكسير تيار الوقود لقطرات ميكرونية داخل الأسطوانة لضمان احتراق كامل وسريع.', related: 'diesel_pumps_deck.pdf' },
    { en: 'Helix Metering', ar: 'معايرة الكمية بالمجرى الحلزوني', category: 'Diesel Injection', def: 'التحكم الدقيق في كمية الوقود المحقون عبر لف المكبس ذي المجرى الحلزوني داخل مضخة In-Line.', related: 'diesel_pumps_deck.pdf' },
    { en: 'Pilot Injection', ar: 'الحقن التمهيدي (الأولي)', category: 'Diesel Injection', def: 'حقن كمية صغيرة جداً من الوقود قبل الحقن الرئيسي لتقليل ضوضاء وطرْق الاحتراق في Common Rail.', related: 'diesel_pumps_deck.pdf' },
    { en: 'Lami\'s Theorem', ar: 'نظرية لامي للاتزان', category: 'Applied Mechanics', def: 'عند اتزان 3 قوى متلاقية في نقطة، تتناسب كل قوة مع جيب الزاوية المحصورة بين القوتين الأخريين.', related: 'Assignment 3' },
    { en: 'Varignon\'s Theorem', ar: 'نظرية فارينيون للعزوم', category: 'Applied Mechanics', def: 'مجموع عزوم عدة قوى حول نقطة يساوي عزم محصلتها حول نفس النقطة.', related: 'Assignment 4' },
    { en: 'Centroid / Center of Gravity', ar: 'مركز الثقل / المركز الهندسي', category: 'Applied Mechanics', def: 'النقطة التي يمر بها محصلة وزن الجسم أو المساحة بالكامل.', related: 'Assignment 5' }
  ],

  // -------- 6. ESSAY QUESTIONS & WORKED PROBLEMS (ALL 11 AM w/ Original Figures + All Subjects) --------
  essayQuestions: [
    {
      id: 'es-at-r2-sa1',
      sheet: 'Revision 2',
      qLabel: 'Short Answer 1',
      subjectId: 'assembly-testing',
      title: 'Define Track Fastenings',
      prompt: 'Define Track Fastenings.',
      modelAnswer: 'Track fastenings are devices used to secure rails to sleepers and maintain track geometry and gauge.',
      rubric: 'Mention securing rails to sleepers and maintaining track geometry/gauge.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-sa2',
      sheet: 'Revision 2',
      qLabel: 'Short Answer 2',
      subjectId: 'assembly-testing',
      title: 'Four Functions of Railway Fastenings',
      prompt: 'State four functions of railway fastenings.',
      modelAnswer: '1. Secure rails.\n2. Maintain gauge.\n3. Transfer loads.\n4. Reduce vibration.',
      rubric: 'State all four key functions: secure rails, maintain gauge, transfer loads, reduce vibration.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-sa3',
      sheet: 'Revision 2',
      qLabel: 'Short Answer 3',
      subjectId: 'assembly-testing',
      title: 'What is a Fish Plate?',
      prompt: 'What is a fish plate?',
      modelAnswer: 'A fish plate is a steel connector used to join two rail ends together.',
      rubric: 'Define as a steel connector joining two rail ends together.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-sa4',
      sheet: 'Revision 2',
      qLabel: 'Short Answer 4',
      subjectId: 'assembly-testing',
      title: 'Purpose of a Base Plate',
      prompt: 'What is the purpose of a base plate?',
      modelAnswer: 'To distribute wheel loads and protect sleepers from rail pressure.',
      rubric: 'Mention load distribution and protecting sleepers from rail pressure.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-sa5',
      sheet: 'Revision 2',
      qLabel: 'Short Answer 5',
      subjectId: 'assembly-testing',
      title: 'What are Pandrol Clips?',
      prompt: 'What are Pandrol clips?',
      modelAnswer: 'Elastic fastening devices used to secure rails to sleepers.',
      rubric: 'Identify as elastic fastening devices securing rails to sleepers.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-sa6',
      sheet: 'Revision 2',
      qLabel: 'Short Answer 6',
      subjectId: 'assembly-testing',
      title: 'Causes of Fastening Failures',
      prompt: 'What causes fastening failures?',
      modelAnswer: '• Corrosion\n• Fatigue\n• Excessive loading\n• Poor installation',
      rubric: 'List corrosion, fatigue, excessive loading, and poor installation.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-sa7',
      sheet: 'Revision 2',
      qLabel: 'Short Answer 7',
      subjectId: 'assembly-testing',
      title: 'What are Rail Joints?',
      prompt: 'What are rail joints?',
      modelAnswer: 'Mechanical or welded connections used to connect railway rails.',
      rubric: 'State mechanical or welded connections joining rails.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-sa8',
      sheet: 'Revision 2',
      qLabel: 'Short Answer 8',
      subjectId: 'assembly-testing',
      title: 'Why are Insulated Rail Joints Used?',
      prompt: 'Why are insulated rail joints used?',
      modelAnswer: 'To electrically isolate rail sections for signalling systems.',
      rubric: 'Explain electrical isolation of rail sections for signalling/track circuits.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-sa9',
      sheet: 'Revision 2',
      qLabel: 'Short Answer 9',
      subjectId: 'assembly-testing',
      title: 'What is CWR?',
      prompt: 'What is CWR?',
      modelAnswer: 'Continuous Welded Rail, where rails are welded together to form long continuous tracks.',
      rubric: 'Define acronym and explain welding rails into long continuous tracks.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-sa10',
      sheet: 'Revision 2',
      qLabel: 'Short Answer 10',
      subjectId: 'assembly-testing',
      title: 'Importance of Fastening Inspections',
      prompt: 'Why are fastening inspections important?',
      modelAnswer: 'To prevent track defects and ensure operational safety.',
      rubric: 'Mention preventing track defects and ensuring operational safety.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-e1',
      sheet: 'Revision 2',
      qLabel: 'Essay Q1',
      subjectId: 'assembly-testing',
      title: 'Purpose of Track Fittings and Fastenings',
      prompt: 'Explain the purpose of track fittings and fastenings.',
      modelAnswer: 'Track fittings and fastenings connect rails to sleepers and rails to rails. Their functions include maintaining track gauge, transmitting train loads safely to sleepers, preventing rail movement, reducing vibration, improving ride quality, and ensuring safe train operation.',
      rubric: 'Cover rail-to-sleeper & rail-to-rail connection, gauge, load transfer, preventing movement, reducing vibration, ride quality, and safety.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-e2',
      sheet: 'Revision 2',
      qLabel: 'Essay Q2',
      subjectId: 'assembly-testing',
      title: 'Types of Rail-to-Rail Fastenings',
      prompt: 'Discuss different types of rail-to-rail fastenings.',
      modelAnswer: 'Rail-to-rail fastenings include:\n• Fish Plate Joints: most common mechanical joint; uses fish plates and fish bolts.\n• Insulated Rail Joints: electrically separate track sections; used in signalling.\n• Welded Rail Joints: Thermit welding and Flash butt welding.\nThese provide continuity and transfer loads between rails.',
      rubric: 'Cover Fish Plate Joints, Insulated Rail Joints, and Welded Rail Joints (Thermit & Flash butt).',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-e3',
      sheet: 'Revision 2',
      qLabel: 'Essay Q3',
      subjectId: 'assembly-testing',
      title: 'Testing Methods for Railway Fastenings',
      prompt: 'Describe testing methods used for railway fastenings.',
      modelAnswer: '• Visual Inspection: detect looseness, corrosion, and wear.\n• Torque Testing: checks bolt tightening force.\n• Ultrasonic Testing: detects internal cracks.\n• Magnetic Particle Inspection: detects surface cracks in steel components.\n• Dimensional Inspection: measures wear and component dimensions.',
      rubric: 'Include visual, torque, ultrasonic, magnetic particle, and dimensional inspections with what each detects.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-qb-sa1',
      sheet: 'Revision 2',
      qLabel: 'QB Short 1',
      subjectId: 'assembly-testing',
      title: 'Purpose of Falling Weight (Tup) Test',
      prompt: 'Define the purpose of the Falling Weight (Tup) Test.',
      modelAnswer: 'To evaluate the dynamic impact toughness of rail steel by dropping a heavy iron mass (tup) onto a rail sample and confirming it shows no visible fractures.',
      rubric: 'Mention dynamic impact toughness, heavy iron mass (tup), and no visible fractures.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-qb-sa2',
      sheet: 'Revision 2',
      qLabel: 'QB Short 2',
      subjectId: 'assembly-testing',
      title: 'Significance of Tensile Test on Rails',
      prompt: 'Explain the significance of the tensile test performed on railway rails.',
      modelAnswer: 'It verifies the mechanical strength and ductility of rail steel (taken from the rail head): minimum Ultimate Tensile Strength (UTS) of 720 N/mm² and minimum elongation of 12%.',
      rubric: 'Mention specimen from rail head, minimum UTS 720 N/mm², and minimum elongation 12%.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-qb-sa3',
      sheet: 'Revision 2',
      qLabel: 'QB Short 3',
      subjectId: 'assembly-testing',
      title: 'Procedure of Hammer / Web Ductility Test',
      prompt: 'Describe the procedure of the Hammer/Web Ductility Test.',
      modelAnswer: 'A hammer of approximately 4.5 kg mass impacts the rail web to evaluate rail web toughness and ductility, ensuring the web does not crack or fracture easily under impact.',
      rubric: 'Mention ~4.5 kg hammer mass and evaluating rail web toughness/ductility.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-qb-sa4',
      sheet: 'Revision 2',
      qLabel: 'QB Short 4',
      subjectId: 'assembly-testing',
      title: 'Phosphorus and Sulfur Limits in Rail Steel',
      prompt: 'Why are phosphorus and sulfur limits important in rail steel?',
      modelAnswer: 'High phosphorus and sulfur make steel brittle and reduce impact toughness, increasing the risk of rail fractures. In second-quality rails, both must be less than 0.05%.',
      rubric: 'Mention preventing brittleness/fractures and the < 0.05% limit.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-qb-sa5',
      sheet: 'Revision 2',
      qLabel: 'QB Short 5',
      subjectId: 'assembly-testing',
      title: 'Two Applications of Second-Quality Rails',
      prompt: 'State two applications of second-quality rails.',
      modelAnswer: '1. Slower yard tracks.\n2. Sidings (and low-speed industrial tracks).',
      rubric: 'Mention slower yard tracks and sidings.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-qb-sa6',
      sheet: 'Revision 2',
      qLabel: 'QB Short 6',
      subjectId: 'assembly-testing',
      title: 'Why Straightness Verification is Necessary',
      prompt: 'Why is straightness verification necessary for rails?',
      modelAnswer: 'To ensure smooth, safe train running, correct track alignment, uniform wheel-rail contact, and reduced dynamic impact forces and wear.',
      rubric: 'Mention alignment, smooth ride, safety, and reduced dynamic impact/wear.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-qb-sa7',
      sheet: 'Revision 2',
      qLabel: 'QB Short 7',
      subjectId: 'assembly-testing',
      title: 'Precautions for Handling and Storing Sleepers',
      prompt: 'List four precautions for handling and storing sleepers.',
      modelAnswer: '1. Do not throw or drop sleepers during transport or unloading.\n2. Use proper lifting equipment/slings.\n3. Stack them evenly on flat, firm ground with timber battens between layers.\n4. Avoid excessive overhang or uneven point loads that cause cracking.',
      rubric: 'List four valid handling/storage precautions (no throwing, proper lifting, flat stacking, battens/support).',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-qb-sa8',
      sheet: 'Revision 2',
      qLabel: 'QB Short 8',
      subjectId: 'assembly-testing',
      title: 'Concrete Sleepers on Steel Bridges',
      prompt: 'Why are standard concrete sleepers prohibited on some steel bridges?',
      modelAnswer: 'Because standard concrete sleepers are heavy and add excessive dead load to steel bridges; they are also less adaptable to bridge deck geometry and vibration damping compared to timber or special bridge sleepers.',
      rubric: 'Mention heavy weight/dead load, deck geometry, and vibration/impact considerations.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-qb-sa9',
      sheet: 'Revision 2',
      qLabel: 'QB Short 9',
      subjectId: 'assembly-testing',
      title: 'Importance of Tamping in Maintenance',
      prompt: 'Explain the importance of tamping in railway maintenance.',
      modelAnswer: 'Tamping compacts ballast tightly beneath the sleepers to restore proper track level, alignment, and cross-level, ensuring uniform load support and passenger comfort.',
      rubric: 'Mention compacting ballast under sleepers to restore level/alignment and load support.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-qb-sa10',
      sheet: 'Revision 2',
      qLabel: 'QB Short 10',
      subjectId: 'assembly-testing',
      title: 'Role of Sleepers in Derailment Prevention',
      prompt: 'Discuss the role of sleepers in derailment prevention.',
      modelAnswer: 'Sleepers hold the rails at the exact design gauge, maintain lateral and longitudinal stability, follow strict spacing, and transfer wheel loads safely to the ballast—preventing gauge widening and track buckling.',
      rubric: 'Mention gauge stability, spacing, lateral/longitudinal restraint, and load transfer.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-qb-e1',
      sheet: 'Revision 2',
      qLabel: 'QB Essay 1',
      subjectId: 'assembly-testing',
      title: 'Major Rail Quality & Performance Testing Methods',
      prompt: 'Discuss the major testing methods used to assess railway rail quality and performance.',
      modelAnswer: '• Falling Weight (Tup) Test: drops a heavy iron mass onto the rail to check dynamic impact toughness (no visible fractures).\n• Tensile Test: specimen from rail head; verifies minimum UTS ≥ 720 N/mm² and elongation ≥ 12%.\n• Hammer/Web Ductility Test: ~4.5 kg hammer impacts evaluate web toughness.\n• Non-destructive tests: Ultrasonic (internal cracks) and Magnetic Particle Inspection (surface cracks).\n• Chemical & Geometric checks: P and S limits (< 0.05%) and straightness/profile tolerances.',
      rubric: 'Cover Tup test, Tensile test (720 N/mm², 12%), Hammer/Web test (4.5 kg), NDT (ultrasonic/MPI), and chemical/geometric checks.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-qb-e2',
      sheet: 'Revision 2',
      qLabel: 'QB Essay 2',
      subjectId: 'assembly-testing',
      title: 'Second-Quality Rails: Requirements & Applications',
      prompt: 'Explain the chemical and geometric requirements for second-quality rails and their applications.',
      modelAnswer: '• Chemical: Phosphorus (P) and Sulfur (S) must each be less than 0.05%.\n• Geometric: Maximum profile variance is ±0.5 mm (plus straightness checks).\n• Applications: Used on slower yard tracks and sidings rather than high-speed main lines.',
      rubric: 'State P & S < 0.05%, profile variance ±0.5 mm, and use on slower yard tracks and sidings.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-qb-e3',
      sheet: 'Revision 2',
      qLabel: 'QB Essay 3',
      subjectId: 'assembly-testing',
      title: 'Sleepers: Testing, Handling, Installation & Maintenance',
      prompt: 'Discuss the structural testing, handling, installation, and maintenance requirements of railway sleepers.',
      modelAnswer: '• Testing: 3-point bending test to verify structural strength.\n• Handling: Never throw during transport; lift properly and stack on flat ground with supports.\n• Installation: Strictly follow design sleeper spacing; avoid standard concrete sleepers on unsuitable turnout/bridge locations.\n• Maintenance: Periodically check fastener torque and perform ballast tamping to maintain level and gauge.',
      rubric: 'Cover 3-point bending, safe handling, design spacing/turnout limits, torque checks, and tamping.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-qb-e4',
      sheet: 'Revision 2',
      qLabel: 'QB Essay 4',
      subjectId: 'assembly-testing',
      title: 'How Sleepers Contribute to Track Stability',
      prompt: 'Explain how sleepers contribute to track stability and derailment prevention.',
      modelAnswer: 'Sleepers preserve exact track gauge, distribute wheel loads uniformly to the ballast bed, resist lateral and longitudinal rail movement, maintain proper spacing under traffic, and prevent gauge widening or buckling that causes derailments.',
      rubric: 'Cover gauge preservation, load distribution, lateral/longitudinal stability, spacing, and derailment prevention.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-qb-e5',
      sheet: 'Revision 2',
      qLabel: 'QB Essay 5',
      subjectId: 'assembly-testing',
      title: 'Concrete Sleepers on Egyptian National Railways (ENR)',
      prompt: 'Describe the characteristics and advantages of concrete sleepers used on Egyptian National Railways (ENR).',
      modelAnswer: 'Concrete sleepers are widely used on ENR because they are more durable than timber sleepers in Egypt\'s hot, dry climate, resist decay and termites, have a longer service life, offer higher weight and stability for modern speeds, maintain gauge accurately, and reduce long-term maintenance costs.',
      rubric: 'Mention widespread ENR use, higher durability than timber in Egypt\'s climate, stability, gauge retention, and lower long-term maintenance.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-p6-fish',
      sheet: 'Revision 2',
      qLabel: 'Extra Q',
      subjectId: 'assembly-testing',
      title: 'Fish Plate Definition & Types',
      prompt: 'What is meant by "Fish plate" and mention its types?',
      modelAnswer: 'A fish plate is a steel joint bar bolted to the sides of two rail ends to hold them in alignment and transfer loads.\nCommon types include:\n• Standard (flat/angle) fish plates\n• Compromise (junction) fish plates (connecting different rail sections)\n• Insulated fish plates (for signalling track circuits).',
      rubric: 'Define fish plate and list at least three types (standard, compromise/junction, insulated).',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-p6-cat',
      sheet: 'Revision 2',
      qLabel: 'Extra Q',
      subjectId: 'assembly-testing',
      title: 'Primary Categories of Fittings and Fastenings',
      prompt: 'What are the primary categories of Fittings and Fastenings used in tracks?',
      modelAnswer: '1. Rail-to-rail fastenings: connect two rail ends (e.g., fish plates, fish bolts, insulated joints, welded joints).\n2. Rail-to-sleeper fastenings: secure rails to sleepers (e.g., spikes, screws, Pandrol/elastic clips, base/bearing plates, pads, clamp plates).\n3. Anti-creep devices (rail anchors) and gauge-tie bars.',
      rubric: 'Distinguish rail-to-rail, rail-to-sleeper, and auxiliary (e.g., anti-creep/tie) fastenings with examples.',
      source: 'revision types and testing 2.pdf'
    },
    {
      id: 'es-at-r2-p6-creep',
      sheet: 'Revision 2',
      qLabel: 'Extra Q',
      subjectId: 'assembly-testing',
      title: 'Causes and Consequences of Rail Creep',
      prompt: 'Explain the causes and consequences of "rail creep".',
      modelAnswer: 'Causes:\n• Braking and acceleration forces of trains\n• Wave motion of rails under moving wheel loads\n• Thermal expansion and contraction\n• Loose fastenings and inadequate ballast resistance.\nConsequences:\n• Widened or closed rail joint gaps\n• Distortion of track alignment and buckling risk\n• Skewed sleepers and disturbed gauge\n• Damage to points/turnouts and signalling.',
      rubric: 'Cover major causes (braking/wave action/thermal/loose fastenings) and consequences (joint gaps, buckling, skewed sleepers, gauge/turnout damage).',
      source: 'revision types and testing 2.pdf'
    },
    // ===== Applied Mechanics — Assignment 3 (All 5 Essay Problems) =====
    {
      id: 'es-am-a3-p1',
      sheet: 'Assignment 3',
      qLabel: 'Problem 1',
      subjectId: 'applied-mechanics',
      title: 'A3 · P1 — Resultant of Two Concurrent Forces (40 N & 60 N, 40°)',
      prompt: 'Find the magnitude and direction of the resultant of two forces 40 N and 60 N acting at a point with an included angle of 40° between them. The force of 60 N being horizontal.',
      modelAnswer: 'Parallelogram Law:\nR = √(P² + Q² + 2PQ cos θ) = √(60² + 40² + 2×60×40×cos 40°) ≈ 94.22 N\nDirection relative to the 60 N horizontal force:\ntan α = (Q sin θ) / (P + Q cos θ) = (40 sin 40°) / (60 + 40 cos 40°) ≈ 0.2836 → α ≈ 15.83°.',
      rubric: 'Use R = sqrt(P^2 + Q^2 + 2PQ cos 40) to get ~94.22 N, and tan(alpha) = (40 sin 40)/(60 + 40 cos 40) to get ~15.83°.',
      source: 'AppliedMechanicsOriginalProblemFigures.pdf — A3·P1 (Text only)'
    },
    {
      id: 'es-am-a3-p2',
      sheet: 'Assignment 3',
      qLabel: 'Problem 2',
      subjectId: 'applied-mechanics',
      title: 'A3 · P2 — Suspended Machine 1500 N (Lami\'s Theorem)',
      prompt: 'A machine weighing 1500 N is supported by two chains attached to some point on the machine. One chain goes to an eye bolt in the wall and is inclined 30° to the horizontal, and the other goes to a hook in the ceiling and is inclined at 45° to the horizontal. Find the tensions in the two chains.',
      imgSrc: 'assets/essay-diagrams/am_a3_p2.jpg',
      modelAnswer: 'Using Lami\'s Theorem:\nAngles between forces: (T1, W) = 120°, (T2, W) = 135°, (T1, T2) = 105°.\nT1 / sin(135°) = T2 / sin(120°) = 1500 / sin(105°)\nT1 ≈ 1098 N, T2 ≈ 1345 N.',
      rubric: 'Identify angles (120°, 135°, 105°), apply Lami\'s theorem, solve T1 ≈ 1098 N and T2 ≈ 1345 N.',
      source: 'AppliedMechanicsOriginalProblemFigures.pdf — A3·P2 (Original Figure)'
    },
    {
      id: 'es-am-a3-p3',
      sheet: 'Assignment 3',
      qLabel: 'Problem 3',
      subjectId: 'applied-mechanics',
      title: 'A3 · P3 — Analytical Resultant of Four Forces (N/S/E/W Bearings)',
      prompt: 'A particle is acted upon by four forces: (i) 10 N pull N 30° E, (ii) 12.5 N push S 45° W, (iii) 5 N push N 60° W, (iv) 15 N push S 60° E. Determine analytically the magnitude and direction of the resultant.',
      modelAnswer: 'Note: convert every "push" force to its opposite direction ("pull" away from origin):\n(i) 10 N pull N 30° E → (+10 sin30°, +10 cos30°)\n(ii) 12.5 N push S 45° W = pull N 45° E → (+12.5 sin45°, +12.5 cos45°)\n(iii) 5 N push N 60° W = pull S 60° E → (+5 sin60°, -5 cos60°)\n(iv) 15 N push S 60° E = pull N 60° W → (-15 sin60°, +15 cos60°)\nSum ΣFx and ΣFy, then R = √(ΣFx² + ΣFy²) and tan θ = ΣFy / ΣFx.',
      rubric: 'Correctly reverse push forces to pull away from particle, resolve into X/Y components, sum ΣFx and ΣFy, compute R and direction angle.',
      source: 'AppliedMechanicsOriginalProblemFigures.pdf — A3·P3 (Text only)'
    },
    {
      id: 'es-am-a3-p4',
      sheet: 'Assignment 3',
      qLabel: 'Problem 4',
      subjectId: 'applied-mechanics',
      title: 'A3 · P4 — Three Coplanar Forces in Equilibrium (5 N East, Q NW, P South)',
      prompt: 'Three forces keep a particle in equilibrium. One acts towards east, another towards north-west and the third towards south. If the first be 5 N, find the other two.',
      imgSrc: 'assets/essay-diagrams/am_a3_p4.jpg',
      modelAnswer: 'By equilibrium (or Lami\'s theorem):\nΣFx = 0 → 5 − Q cos 45° = 0 → Q = 5 / cos 45° = 5√2 ≈ 7.07 N.\nΣFy = 0 → Q sin 45° − P = 0 → P = 7.07 × sin 45° = 5 N.',
      rubric: 'Use ΣFx=0 and ΣFy=0 (or Lami\'s theorem) to get Q ≈ 7.07 N (5√2 N) and P = 5 N.',
      source: 'AppliedMechanicsOriginalProblemFigures.pdf — A3·P4 (Original Figure)'
    },
    {
      id: 'es-am-a3-p5',
      sheet: 'Assignment 3',
      qLabel: 'Problem 5',
      subjectId: 'applied-mechanics',
      title: 'A3 · P5 — Hanging String ABCD Carrying 12 N at B and W at C',
      prompt: 'A string ABCD hangs from fixed points A and D carrying a weight of 12 N at B and W at C. AB is inclined at 60° to the horizontal, CD is inclined at 30° to the horizontal and BC is horizontal. Find W.',
      imgSrc: 'assets/essay-diagrams/am_a3_p5.jpg',
      modelAnswer: 'At joint B (equilibrium): T_BC = 12 / tan 60° = 12 / √3 ≈ 6.93 N.\nAt joint C (equilibrium, same horizontal tension T_BC):\nW = T_BC × tan 30° = (12 / √3) × (1 / √3) = 12 / 3 = 4 N.',
      rubric: 'Equate horizontal tension T_BC between joints B and C: T_BC = 12/tan60°, W = T_BC*tan30° = 4 N.',
      source: 'AppliedMechanicsOriginalProblemFigures.pdf — A3·P5 (Original Figure)'
    },

    // ===== Applied Mechanics — Assignment 4 (All 2 Essay Problems) =====
    {
      id: 'es-am-a4-p1',
      sheet: 'Assignment 4',
      qLabel: 'Problem 1',
      subjectId: 'applied-mechanics',
      title: 'A4 · P1 — Bell-Crank Lever Moments (100 N, 20 cm & 5 cm)',
      prompt: 'The Fig. shows a bell crank lever. Determine the magnitude of the load lifted perpendicular to the weight arm FB, 5 cm long, when a force of 100 N is applied at A perpendicular to the power arm FA, 20 cm long.',
      imgSrc: 'assets/essay-diagrams/am_a4_p1.jpg',
      modelAnswer: 'Taking moments about pivot F (ΣMf = 0):\nW × 5 = 100 × 20 → W = 2000 / 5 = 400 N.',
      rubric: 'Apply ΣMf = 0: W × 5 = 100 × 20 ⇒ W = 400 N.',
      source: 'AppliedMechanicsOriginalProblemFigures.pdf — A4·P1 (Original Figure)'
    },
    {
      id: 'es-am-a4-p2',
      sheet: 'Assignment 4',
      qLabel: 'Problem 2',
      subjectId: 'applied-mechanics',
      title: 'A4 · P2 — Hinged Uniform Rod (250 N at 60° with Vertical String)',
      prompt: 'A uniform rod of weight 250 N is hinged at its bottom end B to a fixed point. The rod rests in a position inclined at 60° to the horizontal, with a string at A in a vertical position. Find the reaction at the hinge and the tension in the string.',
      imgSrc: 'assets/essay-diagrams/am_a4_p2.jpg',
      modelAnswer: 'Let rod length = l. Taking moments about hinge B (ΣMb = 0):\nT × (l cos 60°) = 250 × ((l/2) cos 60°)\nT = 250 / 2 = 125 N (vertically upward).\nVertical equilibrium (ΣFy = 0): R_B + T = 250 → R_B = 125 N (vertically upward). Horizontal force = 0.',
      rubric: 'Take moments about B to cancel l cos 60°, get T = 125 N, then ΣFy = 0 to get hinge reaction R_B = 125 N upward.',
      source: 'AppliedMechanicsOriginalProblemFigures.pdf — A4·P2 (Original Figure)'
    },

    // ===== Applied Mechanics — Assignment 5 (All 4 Essay Problems) =====
    {
      id: 'es-am-a5-p1',
      sheet: 'Assignment 5',
      qLabel: 'Problem 1',
      subjectId: 'applied-mechanics',
      title: 'A5 · P1 — Centroid of Composite Z-Shape Plane Figure',
      prompt: 'Determine the location of the centroid of the plane figure shown in Figure (Z-shape).',
      imgSrc: 'assets/essay-diagrams/am_a5_p1.jpg',
      modelAnswer: 'Split into 3 rectangles (dimensions in cm from figure):\nTop bar: 10×2 = 20 cm², Middle web: 2×16 = 32 cm², Bottom bar: 12×2 = 24 cm² (total A = 76 cm²).\nCompute (x_i, y_i) from the chosen bottom-left reference axes and apply x̄ = Σ(A_i·x_i)/ΣA, ȳ = Σ(A_i·y_i)/ΣA.',
      rubric: 'Divide Z-section into 3 rectangles, find each area and centroid coordinates from consistent reference axes, compute x̄ and ȳ.',
      source: 'AppliedMechanicsOriginalProblemFigures.pdf — A5·P1 (Original Figure)'
    },
    {
      id: 'es-am-a5-p2',
      sheet: 'Assignment 5',
      qLabel: 'Problem 2',
      subjectId: 'applied-mechanics',
      title: 'A5 · P2 — Composite Hemisphere + Cylinder C.G. (Ø 60 mm, h = 75 mm)',
      prompt: 'A hemisphere of diameter 60 mm is placed on the top of a cylinder, whose diameter is also 60 mm. The height of the cylinder is 75 mm. Find the common C.G. of the composite body.',
      imgSrc: 'assets/essay-diagrams/am_a5_p2.jpg',
      modelAnswer: 'r = 30 mm, h = 75 mm.\nCylinder: V1 = π(30)²(75) = 67,500π mm³, y1 = 75/2 = 37.5 mm.\nHemisphere: V2 = (2/3)π(30)³ = 18,000π mm³, y2 = 75 + (3×30)/8 = 86.25 mm.\nȳ = (V1·y1 + V2·y2) / (V1 + V2) ≈ 47.76 mm from base.',
      rubric: 'Use h = 75 mm, r = 30 mm, y1 = 37.5 mm, y2 = 75 + 3r/8 = 86.25 mm, and compute ȳ ≈ 47.76 mm from bottom.',
      source: 'AppliedMechanicsOriginalProblemFigures.pdf — A5·P2 (Original Figure)'
    },
    {
      id: 'es-am-a5-p3',
      sheet: 'Assignment 5',
      qLabel: 'Problem 3',
      subjectId: 'applied-mechanics',
      title: 'A5 · P3 — Solid Cone on Solid Hemisphere C.G. (h = 18 cm, r = 15 cm)',
      prompt: 'A body consists of a right circular solid cone of height 18 cm and radius 15 cm placed on a solid hemisphere of radius 15 cm of the same material. Find the position of c.g.',
      imgSrc: 'assets/essay-diagrams/am_a5_p3.jpg',
      modelAnswer: 'Reference from bottom pole of hemisphere (or interface):\nHemisphere: V1 = (2/3)π(15)³ = 2250π cm³, y1 = 15 − (3×15)/8 = 9.375 cm.\nCone: V2 = (1/3)π(15)²(18) = 1350π cm³, y2 = 15 + 18/4 = 19.5 cm.\nȳ = (2250×9.375 + 1350×19.5) / (2250 + 1350) ≈ 13.17 cm from bottom pole.',
      rubric: 'Compute hemisphere & cone volumes, centroids (3r/8 below base for hemisphere, h/4 above base for cone), and combined ȳ ≈ 13.17 cm from bottom pole.',
      source: 'AppliedMechanicsOriginalProblemFigures.pdf — A5·P3 (Original Figure)'
    },
    {
      id: 'es-am-a5-p4',
      sheet: 'Assignment 5',
      qLabel: 'Problem 4',
      subjectId: 'applied-mechanics',
      title: 'A5 · P4 — Frustum of a Solid Cone C.G. (Ø10 cm, Ø5 cm, h = 7.5 cm)',
      prompt: 'The frustrum of a solid cone has base diameter 10 cm, the top diameter 5 cm and height 7.5 cm. Determine the c.g. of the solid.',
      imgSrc: 'assets/essay-diagrams/am_a5_p4.jpg',
      modelAnswer: 'By similar triangles: top radius 2.5 cm is half of base radius 5 cm, so removed top cone height = 7.5 cm and total cone height H = 15 cm.\nBig cone: V1 = (1/3)π(5)²(15) = 125π, y1 = 15/4 = 3.75 cm.\nRemoved small cone: V2 = (1/3)π(2.5)²(7.5) = 15.625π, y2 = 7.5 + 7.5/4 = 9.375 cm.\nȳ = (V1·y1 − V2·y2) / (V1 − V2) ≈ 2.95 cm from base.',
      rubric: 'Find total height H = 15 cm by similar triangles, subtract removed cone volume/moment, get ȳ ≈ 2.95 cm from base.',
      source: 'AppliedMechanicsOriginalProblemFigures.pdf — A5·P4 (Original Figure)'
    },

    // ===== Assembly & Testing (Doctor's Question bank2 PDF p.10–12) =====
    {
      id: 'es-at-grad',
      sheet: 'Question Bank 2',
      qLabel: 'Problem 1 (p.10)',
      subjectId: 'assembly-testing',
      title: 'Grade Compensation Problem (B.G., Ruling Gradient 1 in 150, Curve 4°)',
      prompt: 'If the ruling gradient is 1 in 150 on a B.G. section with a 4° curve, find the allowable ruling gradient.',
      modelAnswer: 'Grade compensation for B.G. = 0.04% per degree of curve.\nCompensation for 4° = 0.04 × 4 = 0.16%.\nRuling gradient = (1/150) × 100 = 0.67%.\nAllowable gradient = 0.67% − 0.16% = 0.51% (i.e. 1 in 196).',
      rubric: 'State B.G. compensation 0.04%/°, calculate 0.16%, convert 1 in 150 = 0.67%, subtract to get 0.51% (1 in 196).',
      source: 'Question bank2 (20/7/2026) — p.10'
    },
    {
      id: 'es-at-fastenings',
      sheet: 'Question Bank 2',
      qLabel: 'Question 2 & 5',
      subjectId: 'assembly-testing',
      title: 'Main Common Fastenings & Bearing Plate Functions',
      prompt: 'What are the main common fastenings used in railway tracks? And state the main functions of bearing plates.',
      modelAnswer: 'Main fastenings: Fish plates, Bolts, Chairs, Keys, Bearing plates.\nFunctions of bearing plates: (1) Increase the bearing area on sleepers, (2) Decrease the intensity of loading, (3) Prevent rail cutting of sleepers, (4) Maintain gauge better and reduce spike wear.',
      rubric: 'List main fastenings and state increasing bearing area / decreasing loading intensity / preventing rail cutting.',
      source: 'Question bank2 (20/7/2026) — p.11–12'
    },
    {
      id: 'es-at-geom',
      sheet: 'Question Bank 2',
      qLabel: 'Question 3 (p.11)',
      subjectId: 'assembly-testing',
      title: 'Main Parameters in Track Geometric Design',
      prompt: 'Mention the main parameters considered when designing railway tracks.',
      modelAnswer: '1. Vertical Profile: Gradients, Grade compensation, Vertical curves.\n2. Speed on track.',
      rubric: 'Mention vertical profile (gradients, grade compensation, vertical curves) and speed on track.',
      source: 'Question bank2 (20/7/2026) — p.11'
    },
    {
      id: 'es-at-clip-forces',
      sheet: 'Question Bank 2',
      qLabel: 'Question 5a (p.12)',
      subjectId: 'assembly-testing',
      title: 'How Fastening Systems Work & Clip Force Equations',
      prompt: 'Explain with neat sketch idea how a rail fastening system works, and determine the forces applied by the clip (Fh and Fc in terms of Ft, A, B).',
      modelAnswer: 'Components: Clips + Railpad + Insulators + Shoulders.\nMoments about pivot: Fh = Ft × (B / A).\nVertical equilibrium: Fc = Ft + Fh = Ft × (1 + B / A).',
      rubric: 'Name fastening components, explain clamping action, and state Fh = Ft×B/A and Fc = Ft×(1+B/A).',
      source: 'Question bank2 (20/7/2026) — p.12 (Section 2.2 & 2.4)'
    },

    // ===== Modernization of Railways =====
    {
      id: 'es-mod-ac-dc',
      sheet: 'Lecture 4',
      qLabel: 'Question 1',
      subjectId: 'modernization',
      title: 'Why Low Frequency is Used in AC Electric Traction',
      prompt: 'Explain why low frequency (e.g., 16 2/3 Hz or 25 Hz) is preferred over high frequency in AC railway traction systems.',
      modelAnswer: 'Low frequency reduces inductive reactance (X = 2πfL), lowering voltage drop and line losses, reducing interference with communication lines, and improving power factor and overall efficiency.',
      rubric: 'Lower reactance, lower voltage drop, reduced interference, better power factor / efficiency.',
      source: 'modernization/mod_l4.pdf (p.7)'
    },
    {
      id: 'es-mod-regen',
      sheet: 'Lecture 4',
      qLabel: 'Question 2',
      subjectId: 'modernization',
      title: 'Compare Group 1 (Diesel-Electric) vs Group 2 (Electric Traction)',
      prompt: 'Compare Diesel-Electric traction and Network-Fed Electric traction in terms of regenerative braking, maintenance cost, and starting torque/time.',
      modelAnswer: 'Electric traction supports regenerative braking (saving up to 40% energy), ~50% lower maintenance cost than steam, faster starting, and higher starting torque. Diesel-electric is self-contained (no overhead line required) but lacks standard network regenerative braking and is heavier/costlier.',
      rubric: 'Address regenerative braking, maintenance cost, self-contained vs network-fed trade-offs.',
      source: 'modernization/mod_l4.pdf (p.3–4)'
    },

    // ===== Modern Welded Rail =====
    {
      id: 'es-mw-buckling',
      sheet: 'Lecture 1',
      qLabel: 'Question 1',
      subjectId: 'modern-welded',
      title: 'Cause & Prevention of Thermal Buckling in LWR',
      prompt: 'Explain why Long Welded Rails (LWR) can buckle in hot weather and list two key engineering factors that prevent buckling.',
      modelAnswer: 'Restrained thermal expansion produces high compressive axial force above the neutral temperature. If it exceeds lateral ballast resistance, the track buckles. Prevention: correct neutral temperature installation, compacted ballast shoulder, and tight fastenings.',
      rubric: 'Link restrained thermal expansion, neutral temperature, compressive force, and lateral ballast resistance.',
      source: 'modern-welded/mw_l1.pdf'
    },
    {
      id: 'es-mw-fishplate',
      sheet: 'Question Bank',
      qLabel: 'Question 1',
      subjectId: 'modern-welded',
      title: 'Why Welded Rails Replace Conventional Fish-Plated Joints',
      prompt: 'State the engineering advantages of Long Welded Rails (LWR) over traditional jointed tracks with fish plates.',
      modelAnswer: 'Reduces dynamic wheel impact/noise at joints, lowers maintenance cost, improves ride comfort, extends rail/rolling-stock life, and permits higher train speeds.',
      rubric: 'Mention eliminating joint impact, reduced maintenance, smoother/quieter ride, higher speed.',
      source: 'modern-welded/mw_bank.pdf'
    },

    // ===== Testing of Track =====
    {
      id: 'es-tt-tests',
      sheet: 'Lecture 1',
      qLabel: 'Question 1',
      subjectId: 'testing-track',
      title: 'Three Major Structural Quality Tests for Railway Rails',
      prompt: 'Name the three major mechanical/structural quality tests performed on railway rails and explain the goal of testing.',
      modelAnswer: '(1) Falling Weight (Tup) Test, (2) Tensile Test, (3) Hammer Test. Goal: ensure rails withstand sudden dynamic impacts, thermal stresses, and vibration, preventing defective rails from entering service.',
      rubric: 'Name Falling weight/tup, Tensile, Hammer tests and explain safety/defect-prevention objective.',
      source: 'testing-track/tt_l1.pdf (p.7, p.10)'
    },

    // ===== Diesel Injection =====
    {
      id: 'es-di-inline-cr',
      sheet: 'Pumps Deck',
      qLabel: 'Question 1',
      subjectId: 'diesel-injection',
      title: 'Compare In-Line Pump vs Common Rail Injection System',
      prompt: 'Compare the In-Line fuel injection pump and Common Rail system in terms of pressure generation, timing control, and pilot/post injections.',
      modelAnswer: 'In-Line pump uses one pumping element per cylinder, cam-driven timing, and mechanically fixed single injection per cycle. Common Rail separates pressure generation (high-pressure pump feeding shared rail) from ECU-controlled injectors, reaching 2,500+ bar with pilot, main, and post injections.',
      rubric: 'Contrast one-element-per-cylinder vs shared rail, mechanical vs electronic ECU control, and multiple injections.',
      source: 'diesel-injection/diesel_pumps_deck.pdf (p.10)'
    },

    // ===== English 2 =====
    {
      id: 'es-en-essay',
      sheet: 'Writing Practice',
      qLabel: 'Paragraph 1',
      subjectId: 'english-2',
      title: 'Short Technical Paragraph: Importance of Preventive Railway Maintenance',
      prompt: 'Write a clear 4–6 sentence paragraph explaining why preventive maintenance is critical for railway safety and reliability.',
      modelAnswer: 'Preventive railway maintenance keeps trains safe, reliable, and cost-effective. Regular inspections of rails, sleepers, fastenings, and rolling stock detect early defects before they escalate into failures or derailments. By scheduling repairs proactively, operators avoid unexpected delays and reduce long-term replacement costs. Ultimately, strong maintenance ensures smoother passenger comfort and dependable daily service.',
      rubric: 'Coherent English grammar, topic sentence, at least 2 concrete safety/reliability reasons, clear conclusion.',
      source: 'English 2 — Technical Writing Practice'
    },

    // ===== Assembly & Testing — Ruling Gradient & Grade Compensation (4 Notes Images) =====
    {
      id: 'es-at-note-grad-150-4deg',
      sheet: 'Notes — Gradients',
      qLabel: 'Problem 1',
      subjectId: 'assembly-testing',
      title: 'Grade Compensation: Ruling Gradient 1 in 150 (B.G.) + 4° Curve',
      prompt: 'If the ruling gradient is 1 in 150 on a particular section of B.G. track and at the same time a curve of 4 degree is situated on this ruling gradient, what should be the allowable ruling gradient?',
      imgSrc: 'assets/essay-diagrams/at_note_grad_150_4deg.jpg',
      modelAnswer: 'Step 1: Grade compensation for B.G. = 0.04% per degree of curve.\nStep 2: Compensation for 4° curve = 0.04 × 4 = 0.16%.\nStep 3: Ruling gradient (1 in 150) = (1 / 150) × 100 = 0.67%.\nStep 4: Maximum allowable (actual) gradient = 0.67% − 0.16% = 0.51%.\nConvert to ratio: 0.51 / 100 = 1 / 196 → i.e., 1 in 196.',
      rubric: 'Use 0.04%/deg for B.G., get 0.16% compensation, convert 1 in 150 to 0.67%, subtract to get 0.51% (1 in 196).',
      source: 'Types & Testing Notes — Image 1 (9:05:24 AM)'
    },
    {
      id: 'es-at-note-grad-200-3deg',
      sheet: 'Notes — Gradients',
      qLabel: 'Problem 2',
      subjectId: 'assembly-testing',
      title: 'Grade Compensation: Ruling Gradient 1 in 200 (B.G.) + 3° Curve',
      prompt: 'What should be the actual ruling gradient if the ruling gradient is 1 in 200 on a B.G. track and a curve of 3 degree is superimposed on the above track section?',
      imgSrc: 'assets/essay-diagrams/at_note_grad_200_3deg.jpg',
      modelAnswer: 'Step 1: Grade compensation for B.G. = 0.04% per degree of curve.\nStep 2: Compensation for 3° curve = 0.04 × 3 = 0.12%.\nStep 3: Ruling gradient (1 in 200) = (1 / 200) × 100 = 0.50%.\nStep 4: Maximum allowable (actual) gradient = 0.50% − 0.12% = 0.38%.\nConvert to ratio: 0.38 / 100 = 1 / 263 → i.e., 1 in 263.',
      rubric: 'Use 0.04%/deg for B.G., get 0.12% compensation, convert 1 in 200 to 0.50%, subtract to get 0.38% (1 in 263).',
      source: 'Types & Testing Notes — Image 2 (9:05:33 AM)'
    },
    {
      id: 'es-at-note-grade-comp',
      sheet: 'Notes — Gradients',
      qLabel: 'Rule 1',
      subjectId: 'assembly-testing',
      title: 'Explain Grade Compensation on Curves & Standard Rates (B.G., M.G., N.G.)',
      prompt: 'Define grade compensation on railway curves, explain why it is needed, and state the standard compensation rates per degree of curve for B.G., M.G., and N.G.',
      imgSrc: 'assets/essay-diagrams/at_note_grade_comp.jpg',
      modelAnswer: 'Definition: To avoid total resistances (grade + curve) beyond allowable limits, gradients are reduced on curves. This reduction is called grade compensation for curves.\nStandard rates per degree of curve:\n• B.G. (Broad Gauge): 0.04% per degree of curve\n• M.G. (Meter Gauge): 0.03% per degree of curve\n• N.G. (Narrow Gauge): 0.02% per degree of curve.',
      rubric: 'Define reduction of gradient on curves to limit resistance and list B.G. 0.04%, M.G. 0.03%, N.G. 0.02% per degree.',
      source: 'Types & Testing Notes — Image 3 (9:33:32 AM)'
    },
    {
      id: 'es-at-note-ruling-grad',
      sheet: 'Notes — Gradients',
      qLabel: 'Rule 2',
      subjectId: 'assembly-testing',
      title: 'Ruling Gradient: Extra Pull Formula & Typical Terrain Limits',
      prompt: 'Write the formula for the extra pull required on a gradient, and state the typical ruling gradient limits in plain terrain and hilly regions.',
      imgSrc: 'assets/essay-diagrams/at_note_ruling_grad.jpg',
      modelAnswer: 'Extra pull required due to gradient:\nExtra Pull = W × gradient (where W is the weight of the train).\nTypical ruling gradient values:\n• Plain terrain: 1 in 150 to 1 in 200\n• Hilly regions: 1 in 100 to 1 in 150.',
      rubric: 'State Extra pull = W × gradient, plain terrain = 1 in 150 to 1 in 200, hilly regions = 1 in 100 to 1 in 150.',
      source: 'Types & Testing Notes — Image 4 (9:33:47 AM)'
    }
  ],
};