/* Railway Study Library — Lecture-by-Lecture Bilingual Summaries
 * Grounded strictly in the 6 subjects' real lecture PDFs/slides.
 * Format: Original English key concept + concise Egyptian Arabic explanation underneath.
 */
window.LECTURE_SUMMARIES = {
  'applied-mechanics': [
    {
      num: 'Lecture 1',
      title: 'SI Units and Conversions',
      arTitle: 'الوحدات الدولية والتحويلات الأساسية',
      points: [
        {
          en: 'A physical measurement consists of Magnitude + Unit (e.g., Mass = 60 kg).',
          ar: 'أي قياس فيزيائي بيتكوّن من حاجتين: مقدار (الرقم) + وحدة قياس، زي ما تقول الكتلة = 60 كجم.'
        },
        {
          en: 'Length conversions: 1 foot = 12 inch = 0.3048 m, 1 inch = 2.54 cm, 1 mile = 1760 yd = 1.6093 km, 1 yard = 3 ft = 0.9144 m.',
          ar: 'تحويلات الطول الأساسية اللي بتتكرر في المسائل: القدم = 12 بوصة = 0.3048 متر، البوصة = 2.54 سم، والميل = 1.6093 كم.'
        },
        {
          en: 'Mass conversions: 1 ton = 1000 kg, 1 lb (pound) = 0.453 kg, 1 oz (ounce) = 28.3495 g, 1 g = 10⁻³ kg.',
          ar: 'تحويلات الكتلة: الطن = 1000 كجم، الباوند = 0.453 كجم، والأونصة = 28.35 جرام.'
        },
        {
          en: 'Always convert all given quantities into a consistent SI unit system before substituting into mechanics equations.',
          ar: 'قاعدة مهمة في الامتحان: لازم توحّد كل الوحدات (متر، كجم، ثانية، نيوتن) قبل ما تعوّض في أي قانون عشان الناتج ما يطلعش غلط.'
        }
      ]
    },
    {
      num: 'Lecture 2',
      title: 'Basic Concepts',
      arTitle: 'المفاهيم الأساسية والكميات القياسية والمتجهة',
      points: [
        {
          en: 'Scalar quantities have magnitude only (e.g., mass, time, length, speed). Vector quantities have both magnitude and direction (e.g., force, velocity, acceleration).',
          ar: 'الكمية القياسية (Scalar) ليها مقدار بس زي الكتلة والزمن، أما الكمية المتجهة (Vector) ليها مقدار واتجاه زي القوة والسرعة المتجهة.'
        },
        {
          en: 'A Force is an external action that changes or tends to change the state of rest or uniform motion of a body.',
          ar: 'القوة هي مؤثر خارجي بيغيّر (أو بيحاول يغيّر) حالة الجسم من السكون للحركة أو العكس.'
        },
        {
          en: 'A force is completely defined by three elements: Magnitude, Direction (angle), and Point of application.',
          ar: 'عشان تعرّف أي قوة صح لازم تعرف 3 حاجات: مقدارها، اتجاهها، ونقطة تأثيرها.'
        }
      ]
    },
    {
      num: 'Lecture 3',
      title: 'Laws of Forces',
      arTitle: 'قوانين القوى والمحصّلة والاتزان',
      points: [
        {
          en: 'Principle of Transmissibility: A force P will have the same external effect if applied at any point along its line of action.',
          ar: 'مبدأ نقل القوة: القوة بتدي نفس التأثير الخارجي على الجسم طالما بتأثر على نفس خط عملها (Line of Action).'
        },
        {
          en: 'Resultant of two forces: Found by the Parallelogram Law or by resolving each force into horizontal (Fx) and vertical (Fy) components.',
          ar: 'عشان تجيب المحصلة (Resultant) لقوتين أو أكتر: يا إما تستخدم قانون متوازي الأضلاع، يا إما تحلّل كل قوة لأفقية (Fx = F cos θ) ورأسية (Fy = F sin θ).'
        },
        {
          en: 'Magnitude and direction of resultant: R = √(ΣFx² + ΣFy²), and tan θ = ΣFy / ΣFx.',
          ar: 'قيمة المحصلة هي الجذر التربيعي لمجموع مربّع الأفقية والرأسية، واتجاهها بتجيبه من ظل الزاوية tan θ مع مراعاة الربع (إشارة ΣFx وΣFy).'
        },
        {
          en: 'Equilibrium condition for coplanar concurrent forces: ΣFx = 0 and ΣFy = 0 (or Lami’s Theorem for 3 concurrent forces).',
          ar: 'عشان الجسم يكون متزن تحت قوى متلاقية: لازم مجموع القوى الأفقية = 0 والرأسية = 0 (ولو 3 قوى بس تقدر تستخدم قاعدة لامي).'
        }
      ]
    },
    {
      num: 'Lecture 4',
      title: 'Moments, Couples & Levers',
      arTitle: 'العزوم والازدواج والروافع',
      points: [
        {
          en: 'Moment of a force (M = F × d): Product of the force magnitude and the perpendicular distance from the point to the line of action.',
          ar: 'العزم = القوة × المسافة العمودية من النقطة لخط عمل القوة (مهم جدًا إنها تكون مسافة عمودية!).'
        },
        {
          en: 'A Couple consists of two equal, parallel, opposite forces not acting along the same line. It produces pure rotation (ΣF = 0, M = F × d).',
          ar: 'الازدواج قوتين متساويتين ومتوازيتين وعكس بعض ومش على نفس الخط. مبيعملش حركة انتقالية (المحصّلة صفر)، لكن بيعمل دوران صافي عزمه M = F × d.'
        },
        {
          en: 'Power arm is the perpendicular distance between the fulcrum and the line of action of the force.',
          ar: 'ذراع القوة (Power arm) هو المسافة العمودية بين نقطة الارتكاز وخط عمل القوة.'
        },
        {
          en: 'For a beam/rod resting on two pegs or supports in equilibrium: ΣFy = 0 and ΣM = 0 about one support to find the reactions.',
          ar: 'لو عندك قضيب مرتكز على ركيزتين: خُد العزوم حوالين ركيزة واحدة (= 0) تجيب رد فعل التانية، ومن ΣFy = 0 تجيب الأولى.'
        }
      ]
    },
    {
      num: 'Lecture 5',
      title: 'Centre of Gravity (C.G.)',
      arTitle: 'مركز الثقل والسنترويد للأشكال 2D و3D',
      points: [
        {
          en: 'The centre of gravity (C.G.) of a body is the single point through which its total weight acts; symmetric bodies can be balanced at this point.',
          ar: 'مركز الثقل هو النقطة اللي بيتركّز فيها وزن الجسم كله، ولو ساندت الجسم من عندها هيتزن.'
        },
        {
          en: '2D Areas — Rectangle: ȳ = h/2, A = bh | Circle: ȳ = r, A = πr² | Triangle (from base): ȳ = h/3, A = ½bh.',
          ar: 'للأشكال المسطحة (2D): المستطيل ارتفاعه h/2، الدائرة r، والمثلث من القاعدة h/3.'
        },
        {
          en: '3D Volumes — Cylinder: ȳ = h/2, V = πr²h | Sphere: V = (4/3)πr³ | Hemisphere (from flat base): ȳ = 3r/8, V = (2/3)πr³ | Solid Cone: ȳ = h/4, V = (1/3)πr²h.',
          ar: 'للمجسمات (3D): الأسطوانة h/2، نص الكرة 3r/8 من القاعدة المستوية، والمخروط المصمت h/4 من القاعدة.'
        },
        {
          en: 'Composite bodies: x̄ = Σ(Aᵢxᵢ) / ΣAᵢ and ȳ = Σ(Aᵢyᵢ) / ΣAᵢ (replace Area A with Volume V for 3D shapes, subtract holes).',
          ar: 'للأشكال المركّبة: قسّم الشكل لأجزاء بسيطة، واضرب مساحة (أو حجم) كل جزء في إحداثيات مركزه واقسم على المجموع. ولو فيه فراغ/ثقب اطرحه!'
        }
      ]
    }
  ],

  'modernization': [
    {
      num: 'Lecture 2',
      title: 'HSR Track Structure',
      arTitle: 'تركيب سكة القطارات السريعة وهندسة المسار',
      points: [
        {
          en: 'Core track geometry parameters: gauge (standard 1435 mm), alignment, longitudinal level, and cant (superelevation).',
          ar: 'الـ 4 حاجات الأساسية لهندسة السكة: اتساع السكة (المقياس القياسي 1435 مم)، الاستقامة الأفقية، المنسوب الطولي، والرفع الجانبي (Cant).'
        },
        {
          en: 'High-speed lines require calculating equilibrium cant, minimum curve radius, and transition curve length for passenger comfort and safety.',
          ar: 'في السرعات العالية لازم نحسب الرفع الجانبي (Cant) وأقل نصف قطر للمنحنى وطول المنحنى الانتقالي عشان القطر يلف بأمان وراحة.'
        },
        {
          en: 'Two main track types: Ballasted track (flexible, lower initial cost) and Slab track (ballastless, higher precision & lower maintenance at very high speeds).',
          ar: 'الخطوط السريعة نوعين: سكة بزلط (مرنة وأرخص في البناء)، وسكة خرسانية Slab Track (أغلى بس أدق وصيانتها أقل على السرعات العالية).'
        }
      ]
    },
    {
      num: 'Lecture 3',
      title: 'HSR Rolling Stock, EMU & Bogies',
      arTitle: 'تكوين القطار السريع ووحدات EMU والبوجي',
      points: [
        {
          en: 'High-speed railways mainly use Electric Multiple Units (EMUs) because traction power is distributed along the train rather than concentrated in one locomotive.',
          ar: 'القطارات السريعة بتعتمد على وحدات EMU عشان القدرة موزّعة على أكتر من عربة، فبتديك تسارع أعلى وضغط أقل على القضيب.'
        },
        {
          en: 'Train formation notation such as 4M4T means 4 Motor cars (powered) and 4 Trailer cars (unpowered).',
          ar: 'لما تشوف رمز زي 4M4T: معناه 4 عربات جر (Motor) و4 عربات مقطورة من غير موتور (Trailer).'
        },
        {
          en: 'Power chain: Overhead Catenary → Pantograph → Main Transformer → Rectifier/Inverter (VVVF) → Traction Motors → Gearbox → Wheels.',
          ar: 'مسار الكهرباء في القطر: السلك الهوائي ← البانتوجراف ← المحوّل الرئيسي ← الإنفرتر (VVVF) ← مواتير الجر ← التروس ← العجل.'
        }
      ]
    },
    {
      num: 'Lecture 4',
      title: 'Electric Traction Systems',
      arTitle: 'أنظمة الجر الكهربائي (ذاتي وشبكي)',
      points: [
        {
          en: 'Group 1 — Self-contained traction (e.g., Diesel-Electric: diesel engine drives a generator feeding traction motors).',
          ar: 'المجموعة الأولى: الجر الذاتي زي الديزل-كهرباء (محرك ديزل بيدوّر مولّد يغذّي مواتير الجر بالكهرباء، مش محتاج سلك علوي).'
        },
        {
          en: 'Group 2 — Network-fed electric traction receives power continuously from an external overhead catenary or third rail.',
          ar: 'المجموعة التانية: الجر الكهربائي المتغذّي من الشبكة (سلك علوي أو قضيب تالت)، بيدي كفاءة وقدرة أعلى بكتير للسرعات العالية.'
        },
        {
          en: 'Electric traction offers higher acceleration, zero local exhaust emissions, lower operating noise, and regenerative braking.',
          ar: 'مميزات الجر الكهربائي: تسارع أعلى، مفيش عوادم في المحطات، هدوء، وفرملة استرجاعية (ترجّع الكهرباء للشبكة وقت الفرملة).'
        }
      ]
    },
    {
      num: 'Lecture 5',
      title: 'Train Movement — Speed–Time Curves',
      arTitle: 'حركة القطار ومنحنى السرعة مع الزمن',
      points: [
        {
          en: 'Crest Speed (Vm): Maximum speed reached by the train during a run between two stations.',
          ar: 'أقصى سرعة (Crest Speed - Vm): أعلى سرعة بيوصلها القطر خلال رحلته بين محطتين.'
        },
        {
          en: 'Average Speed (Va) = Distance / Running Time (excluding stop time at stations).',
          ar: 'السرعة المتوسطة (Va): المسافة ÷ زمن الجري بس (من غير ما تحسب وقت الوقوف في المحطة).'
        },
        {
          en: 'Schedule Speed (Vs) = Distance / (Running Time + Stop Time at stations). Always lower than Va.',
          ar: 'سرعة الجدول (Vs): المسافة ÷ (زمن الجري + وقت الوقوف في المحطات)، وعشان كده دايمًا أقل من السرعة المتوسطة.'
        }
      ]
    },
    {
      num: 'Lecture 6',
      title: 'Train Movement — Energy & Braking',
      arTitle: 'حسابات الجر واستهلاك الطاقة النوعي',
      points: [
        {
          en: 'Total train resistance includes rolling resistance, aerodynamic drag, curve resistance, and gradient resistance.',
          ar: 'مقاومة القطار بتشمل: مقاومة التدحرج، مقاومة الهواء، مقاومة المنحنيات، ومقاومة الميل (الصعود/النزول).'
        },
        {
          en: 'Specific Energy Consumption (S.E.C.): Energy consumed per ton-km (Wh / t·km) — used to compare operating efficiency.',
          ar: 'الاستهلاك النوعي للطاقة (S.E.C.): الطاقة المستهلكة لكل طن·كيلومتر، وهو المقياس اللي بنقارن بيه كفاءة تشغيل الخطوط.'
        },
        {
          en: 'Increasing acceleration and braking rates reduces running time and crest speed, which helps save energy on suburban lines with frequent stops.',
          ar: 'كل ما زوّدت التسارع والفرملة في خطوط الضواحي (المتوقفة كتير)، بتوفّر في أقصى سرعة وبتقلّل استهلاك الطاقة.'
        }
      ]
    }
  ],

  'modern-welded': [
    {
      num: 'Lecture 1',
      title: 'Permanent Way & Long Welded Rail (LWR)',
      arTitle: 'الطريق الدائم والقضيب الملحوم الطويل',
      points: [
        {
          en: 'Railway track (Permanent Way): Two parallel rails at a fixed gauge fastened to sleepers embedded in ballast over the formation.',
          ar: 'الطريق الدائم بيتكوّن من قضيبين متوازيين بمسافة ثابتة، متثبتين على فلنكات مدفونة جوه طبقة الزلط فوق التأسيس الترابي.'
        },
        {
          en: 'Long Welded Rail (LWR) eliminates most fish-plated joints to reduce impact, noise, and maintenance costs.',
          ar: 'القضيب الملحوم الطويل (LWR) بيلغي معظم الوصلات الميكانيكية، فبيقلّل الخبط والضوضاء وتكاليف الصيانة.'
        },
        {
          en: 'In an LWR, the central portion remains completely fixed (Anchor/Central zone), while thermal movement occurs only at the ends (Breathing length).',
          ar: 'في الـ LWR الجزء الأوسط بيبقى ثابت ومش بيتحرك، والتمدد والانكماش الحراري بيحصل في الأطراف بس (طول التنفس - Breathing Length).'
        }
      ]
    },
    {
      num: 'Lecture 4',
      title: 'Cast Iron & Types of Sleepers',
      arTitle: 'الفلنكات وأنواعها (حديد الزهر والخرسانة والخشب)',
      points: [
        {
          en: 'Cast iron sleepers come in two varieties: pot sleepers and plate-shaped sleepers (e.g., CST-9 type extensively used in India).',
          ar: 'فلنكات حديد الزهر نوعين: نوع الوعاء (Pot) ونوع اللوح (Plate)، ومن أشهر أنواعها CST-9.'
        },
        {
          en: 'Pot-type cast iron sleepers are NOT ideal for curves sharper than 4 degrees.',
          ar: 'الفلنكات من نوع Pot مش مناسبة للمنحنيات الحادة اللي درجتها أكتر من 4 درجات.'
        },
        {
          en: 'Concrete sleepers weigh around 2.5 to 3 times as much as wooden sleepers, providing high lateral stability ideal for LWR/CWR.',
          ar: 'الفلنكات الخرسانية أثقل حوالي 2.5 إلى 3 مرات من الخشبية، وده بيدّي تماسك جانبي عالي جدًا مناسب للقضبان الملحومة.'
        }
      ]
    },
    {
      num: 'Lecture 5',
      title: 'Sleeper Density and Spacing',
      arTitle: 'كثافة الفلنكات والمسافات بينها',
      points: [
        {
          en: 'Sleeper Density = number of sleepers per rail length, denoted as (M + x), where M is the rail length in meters.',
          ar: 'كثافة الفلنكات هي عدد الفلنكات تحت طول قضيب واحد، وبتتكتب (M + x) حيث M طول القضيب بالمتر.'
        },
        {
          en: 'Example: If sleeper density is (M + 7) and rail length is 13 m, then there are 13 + 7 = 20 sleepers per rail length.',
          ar: 'مثال: لو الكثافة (M + 7) وطول القضيب 13 متر، يبقى عندك 20 فلنكة لكل طول قضيب.'
        },
        {
          en: 'Higher axle loads and higher speeds require higher sleeper density (closer spacing) to distribute wheel loads safely to the ballast.',
          ar: 'كل ما حمل المحور والسرعة زادوا، لازم نزوّد كثافة الفلنكات (نقرّبهم من بعض) لتوزيع الحمل بأمان على الزلط.'
        }
      ]
    },
    {
      num: 'Lecture 6',
      title: 'Rail Adjustment: Temperature Limits & Lengths',
      arTitle: 'ضبط السكة: حدود درجات الحرارة وأطوال التعديل',
      points: [
        {
          en: 'Minimum rail temperature to adjust with rail tensors is 10 °C. Below 15 °C, keep tensors on the adjustment weld longer.',
          ar: 'أقل درجة حرارة لضبط القضيب بالشدّاد (Tensor) هي 10 م°، ولو تحت 15 م° سيب الشدّاد فترة أطول على اللحام.'
        },
        {
          en: 'Maximum rail temperature to START adjusting is 35 °C (may continue up to 37 °C if rising during work).',
          ar: 'أقصى درجة تبدأ عندها الضبط هي 35 م° (ولو الحرارة ارتفعت وأنت شغّال تقدر تكمّل لحد 37 م° بس).'
        },
        {
          en: 'Raising neutral temp up to 40 °C requires concrete sleepers + 60 kg/m rails + new track (NOT allowed on curves R < 260 m).',
          ar: 'رفع درجة الحرارة المتعادلة لـ 40 م° محتاج شروط: فلنكات خرسانية + قضيب 60 كجم/م + سكة جديدة (وممنوع في المنحنيات R < 260 م).'
        },
        {
          en: 'Adjustment length on each side of the weld: 63 m (for R < 600 m) or 125 m (for R ≥ 600 m or straight track).',
          ar: 'طول التعديل على كل جانب من اللحام: 63 م (لو المنحنى R < 600 م) أو 125 م (في المستقيم والمنحنيات الواسعة).'
        }
      ]
    },
    {
      num: 'Lectures 7–9',
      title: 'Dynamic Track Stabilizer, Switches & Records',
      arTitle: 'المثبت الديناميكي والتفريعات وسجلات الضبط',
      points: [
        {
          en: 'Dynamic Track Stabilizer (DTS) is used on curves after adjustment to restore lateral ballast resistance quickly.',
          ar: 'المثبّت الديناميكي (DTS) بيتستخدم بعد الضبط في المنحنيات عشان يرجّع مقاومة الزلط الجانبية بسرعة.'
        },
        {
          en: 'Raising neutral temperature to 40 °C is NOT allowed directly next to switches (crossings are OK).',
          ar: 'ممنوع ضبط حرارة متعادلة 40 م° مباشرة جنب المفاتيح (Switches)، لكن مسموح عند التقاطعات.'
        },
        {
          en: 'All adjustment dates, temperatures, and rail lengths must be recorded by the Civil Maintenance Engineer.',
          ar: 'كل بيانات الضبط (التاريخ، الحرارة، والأطوال) لازم تتسجل رسميًا عن طريق مهندس صيانة السكة المدنية.'
        }
      ]
    }
  ],

  'testing-track': [
    {
      num: 'Lecture 1',
      title: 'Specifications, Gauge & Rail Testing Objectives',
      arTitle: 'مواصفات السكة وأسباب اختبار القضبان',
      points: [
        {
          en: 'Course code RAL 501 covers three major rail tests: Falling Weight (Tup) Test, Tensile Test, and Hammer Test.',
          ar: 'الاختبارات التلاتة الرئيسية للقضبان في المنهج: اختبار السقوط بالثقل (Tup)، اختبار الشد (Tensile)، واختبار المطرقة (Hammer).'
        },
        {
          en: 'Track components from top to bottom: Wheel/Flange → Rail → Sleeper & Spike/Fastenings → Ballast → Subgrade.',
          ar: 'تتابع المكونات من فوق لتحت: العجلة والفلانشة ← القضيب ← الفلنكة والمثبّتات ← الزلط ← التأسيس الترابي.'
        },
        {
          en: 'Track gauge (G) is measured between inner running faces of the two rails and changes slightly between new and worn rails.',
          ar: 'اتساع السكة بيتقاس بين الوجهين الداخليين للقضيبين، وبيفرق شوية بين القضيب الجديد والمتآكل.'
        }
      ]
    },
    {
      num: 'Lecture 2',
      title: 'Falling Weight (Tup) & Hammer Tests',
      arTitle: 'اختبار السقوط بالثقل (Tup) واختبار المطرقة',
      points: [
        {
          en: 'Falling Weight (Tup) Test drops a heavy standardized weight from a specified height onto a rail specimen to check toughness and impact resistance.',
          ar: 'اختبار السقوط (Tup Test) بيسقّط ثقل قياسي من ارتفاع محدد على عينة القضيب عشان يقيس متانته ومقاومته للصدمات المفاجئة.'
        },
        {
          en: 'Hammer Test checks rails and fastenings in the field using acoustic sound to detect loose bolts or hidden cracks.',
          ar: 'اختبار المطرقة بيتعمل في الموقع بالخبط على القضيب أو المسامير وسماع الصوت عشان نكشف أي شرخ أو مسمار مفكوك.'
        },
        {
          en: 'Ultrasonic Flaw Detection (NDT) sends high-frequency sound waves through the rail to find internal invisible cracks without damaging it.',
          ar: 'الفحص بالموجات فوق الصوتية (غير إتلافي) بيكشف الشروخ الداخلية المستخبية جوّه القضيب من غير ما يكسره.'
        }
      ]
    },
    {
      num: 'Lecture 3',
      title: 'Tensile Test & Mechanical Properties',
      arTitle: 'اختبار الشد والخواص الميكانيكية للصلب',
      points: [
        {
          en: 'The tensile test measures Young’s modulus (E), proportional limit, elastic limit, yield strength, ultimate tensile strength (UTS), fracture stress, and ductility.',
          ar: 'اختبار الشد بيطلّعلنا أهم خواص المعدن: معامل يونج، حد المرونة، إجهاد الخضوع، أقصى مقاومة شد (UTS)، إجهاد الكسر، واللدونة.'
        },
        {
          en: 'Yield Strength is the stress at which permanent (plastic) deformation begins; UTS is the maximum stress the material can withstand before necking.',
          ar: 'إجهاد الخضوع هو النقطة اللي بعدها المعدن ميرجعش لشكله الأصلي، وأقصى مقاومة شد (UTS) هي أعلى حمل يتحمله قبل ما يتقطع.'
        },
        {
          en: 'Stress–strain curve helps compare steel grades used in railway rails and verify safety against high axle loads.',
          ar: 'منحنى الإجهاد والانفعال بيساعدنا نقارن أنواع صلب القضبان ونتأكد إنها آمنة تحت أحمال القطارات العالية.'
        }
      ]
    }
  ],

  'assembly-testing': [
    {
      num: 'Lecture 1',
      title: 'Track Fittings & Rail-to-Rail Fastenings',
      arTitle: 'مستلزمات التجميع ووصلات القضبان (Fish Plates)',
      points: [
        {
          en: 'Course RAL 502 covers track fittings and fastenings that hold rails together (rail-to-rail) and secure them to sleepers (rail-to-sleeper).',
          ar: 'المادة بتغطّي كل أدوات التثبيت اللي بتربط القضبان ببعض (Rail-to-Rail) واللي بتربط القضيب بالفلنكة (Rail-to-Sleeper).'
        },
        {
          en: 'Fish plates maintain proper alignment and continuity between consecutive rail ends; slotted bolt holes allow thermal expansion and contraction.',
          ar: 'وصالات القضبان (Fish Plates) بتحافظ على استقامة القضيبين، والثقوب البيضاوية للمسامير بتسمح بالتمدد والانكماش الحراري.'
        },
        {
          en: 'Special fish plates: Compromise fish plate (joins two different rail sections) and Joggled fish plate (emergency support for cracked/welded rails).',
          ar: 'أنواع خاصة: الوصلة التوفيقية (Compromise) لربط مقطعين مختلفين، ووصلة الطوارئ (Joggled) لدعم شرخ أو لحام مؤقتًا.'
        }
      ]
    },
    {
      num: 'Lectures 2–3',
      title: 'Rail-to-Sleeper Fastenings, Bearing Plates & Insulated Joints',
      arTitle: 'تثبيت القضيب بالفلنكة والوصلات العازلة والميل الحاكم',
      points: [
        {
          en: 'Elastic rail clips and rubber rail pads keep constant clamping force, absorb vibration/impact, and provide electrical insulation.',
          ar: 'الكلبسات المرنة والوسائد المطاطية (Pads) بتثبّت القضيب بقوة مستمرة، وتمتص الصدمات، وتعمل عزل كهربائي للإشارات.'
        },
        {
          en: 'Bearing plates distribute the heavy rail load over a wider sleeper area to prevent crushing of wooden sleepers.',
          ar: 'ألواح الارتكاز (Bearing Plates) بتوزّع حمل القضيب على مساحة أكبر فوق الفلنكة عشان متتكسرش أو تتغرز.'
        },
        {
          en: 'Insulated rail joints isolate track-circuit sections electrically for safe railway signaling and train detection.',
          ar: 'الوصلات العازلة بتفصل دوائر التراك كهربائيًا عشان نظام الإشارات يعرف بالظبط القطر موجود في أنهي قطاع.'
        }
      ]
    }
  ],

  'english-2': [
    {
      num: 'Chapter 2',
      title: 'Railway Enterprise Management',
      arTitle: 'إدارة مؤسسات السكك الحديدية وسلسلة المسؤولية',
      points: [
        {
          en: 'Running a large railway system depends on combining devolution (delegating authority) with watchful supervision.',
          ar: 'إدارة شبكة سكة حديد كبيرة بتعتمد على الجمع بين تفويض الصلاحيات (Devolution) والإشراف والمتابعة المستمرة.'
        },
        {
          en: 'Top-level administration is led by a Chairman and a Board of Directors divided into specialized committees (e.g., Permanent Way Committee).',
          ar: 'الإدارة العليا بتتكوّن من رئيس مجلس الإدارة والمجلس نفسه، ومتقسمة للجان متخصصة زي لجنة الطريق الدائم.'
        },
        {
          en: 'Key railway vocabulary: disembark (get off a train), possession (track maintenance window), permanent way, and rolling stock.',
          ar: 'أهم مصطلحات المنهج: disembark يعني ينزل من القطر، وpossession فترة إغلاق الخط للصيانة.'
        }
      ]
    },
    {
      num: 'Week 6',
      title: 'Listening — Reporting Lost Luggage',
      arTitle: 'الاستماع: الإبلاغ عن أمتعة مفقودة',
      points: [
        {
          en: 'Practice catching exact details in travel dialogues: flight numbers (e.g., RT-163), exact surname spelling, and stay duration.',
          ar: 'التدريب هنا على التقاط التفاصيل الدقيقة في حوارات السفر: رقم الرحلة، حروف اسم العيلة بالظبط، ومدة الإقامة.'
        },
        {
          en: 'Always listen carefully to similar-sounding letters and numbers (e.g., 136 vs. 163, y vs. i).',
          ar: 'ركز جدًا في الحروف والأرقام المتشابهة في النطق زي 136 و163 أو حرف y و i.'
        }
      ]
    },
    {
      num: 'Speaking',
      title: 'PREP Framework — Importance of Railways',
      arTitle: 'المحادثة: إطار PREP للحديث عن أهمية السكك الحديدية',
      points: [
        {
          en: 'PREP stands for: Point → Reason → Example → Point (repeat conclusion).',
          ar: 'طريقة PREP بترتّب كلامك في 4 خطوات: قول فكرتك (Point) ← السبب (Reason) ← مثال عملي (Example) ← ختام الفكرة تاني.'
        },
        {
          en: 'Example point: "Railways remain the backbone of sustainable modern infrastructure" because of high capacity and energy efficiency.',
          ar: 'مثال: تقدر تبدأ بأن السكة الحديد هي عمود البنية التحتية الحديثة لأنها بتشيل أعداد كبيرة وبكفاءة طاقة عالية.'
        }
      ]
    },
    {
      num: 'Writing',
      title: 'Describing Graphs & Charts (Intro & Overview)',
      arTitle: 'الكتابة: وصف الرسوم البيانية (المقدمة والنظرة العامة)',
      points: [
        {
          en: 'Introduction: Paraphrase the prompt using synonyms and a different sentence structure to state what the chart/graph shows.',
          ar: 'المقدمة: أعد صياغة السؤال بكلمات مرادفة وجملة مختلفة عشان توضّح الرسم البياني بيتكلم عن إيه.'
        },
        {
          en: 'Example: "The line graph illustrates the development of rail infrastructure across North America, Continental Europe, and Great Britain from 1840 to 1900."',
          ar: 'استخدم أفعال قوية زي illustrates / shows / compares مع ذكر المكان والفترة الزمنية.'
        }
      ]
    }
  ],

  'diesel-injection': [
    {
      "num": "Lecture 1",
      "title": "Introduction to Diesel Fuel Injection Systems",
      "arTitle": "مقدمة أنظمة حقن وقود الديزل ودورة الأشواط الأربعة",
      "points": [
        {
          "en": "Four-stroke diesel cycle (720° CA total): Intake (fresh air ONLY, TDC→BDC), Compression (30–50 bar, 700–900 °C), Power (fuel injected & self-ignites), Exhaust (BDC→TDC).",
          "ar": "دورة الديزل الرباعية (720° للكرنك): سحب هوا بس، انضغاط يوصل 30–50 بار وحرارة 700–900 م°، قدرة (حقن واشتعال ذاتي من غير بوجيهات)، وعادم."
        },
        {
          "en": "Diesel vs Gasoline: Compression ignition (14:1–22:1, air only, 200–2500 bar, 35–46% efficiency) vs Spark ignition (8:1–12:1, air+fuel, 3–10 bar, 25–35% efficiency).",
          "ar": "الديزل أعلى كفاءة وعزم لأن نسبة انضغاطه أكبر بكتير وبيشتعل بالضغط مش بالشرارة."
        },
        {
          "en": "Four core functions of injection system: Fuel Metering, Pressurization, Atomization, and Injection Timing (typical SOI: 10°–30° BTDC).",
          "ar": "الوظائف الأربعة: تحديد الكمية، رفع الضغط، التذرية لرذاذ ناعم، والتوقيت الصح (غالبًا 10°–30° قبل TDC)."
        },
        {
          "en": "Advanced timing (too early) → higher NOx & knocking. Retarded timing (too late) → black smoke, lower efficiency, higher fuel consumption.",
          "ar": "التقديم الزيادة يسبب طرق (Knocking) وNOx، والتأخير الزيادة يطلع دخان أسود ويقلل الكفاءة."
        }
      ]
    },
    {
      "num": "Lecture 2",
      "title": "Fuel Supply & Filtration Systems",
      "arTitle": "دائرة إمداد الوقود والفلاتر ومضخة التغذية",
      "points": [
        {
          "en": "Low-pressure path: Fuel Tank → Primary Filter (Water Separator, 50–150 μm) → Secondary Fine Filter (2–10 μm, >98% efficiency) → Feed Pump (0.1–0.5 bar) → Injection Pump.",
          "ar": "مسار الضغط المنخفض: التانك ← فلتر ابتدائي يفصل المية والشوائب الكبيرة ← فلتر ثانوي دقيق (2–10 ميكرون) ← مضخة التغذية ← مضخة الحقن."
        },
        {
          "en": "The feed pump must deliver 2–4 times the engine’s fuel consumption to ensure continuous flow, cooling, and lubrication (excess returns via the return line).",
          "ar": "مضخة التغذية لازم تضخ من 2 لـ 4 أضعاف استهلاك المحرك للتبريد والتزييت المستمر، والزيادة بترجع للتانك."
        },
        {
          "en": "Poor filtration causes wear of injection pump plungers, nozzle blockage, poor spray pattern, smoke, and loss of power.",
          "ar": "الفلاتر الوحشة بتأكّل مكابس المضخة وتسد الرشاشات وتضعف عزم المحرك."
        }
      ]
    },
    {
      "num": "Core ★",
      "title": "In-Line & Distributor (Rotary) Pumps",
      "arTitle": "مضخة الصف (In-line) والمضخة الدوّارة (Rotary)",
      "points": [
        {
          "en": "In-line (Jerk) pump: One matched plunger-and-barrel element per cylinder. Quantity is metered by a helical groove rotated via a control rack and centrifugal governor.",
          "ar": "مضخة الصف (In-line): فيها عنصر ضخ مستقل لكل سلندر، والمجرى الحلزوني (Helix) بيحدد كمية الوقود. قوية وتتحمل الشغل الثقيل والقطارات بس تقيلة."
        },
        {
          "en": "Barrel and plunger are lapped to micrometres and matched; they cannot be exchanged singly.",
          "ar": "المكبس والأسطوانة متطابقين بدقة عالية جدًا، فلو واحد باظ لازم يتغيروا طقم مع بعض."
        },
        {
          "en": "Distributor (Rotary) pump: One rotating & reciprocating plunger supplies all cylinders sequentially in firing order via a distributor head.",
          "ar": "المضخة الدوّارة (Rotary): مكبس واحد بيلف ويطلع وينزل عشان يوزّع لكل السلندرات بالترتيب. صغيرة وخفيفة بس حسّاسة جدًا لتلوث الوقود."
        }
      ]
    },
    {
      "num": "Core ★",
      "title": "Common Rail (CRDI), UIS & UPS Systems",
      "arTitle": "الكومن ريل (CRDI) ووحدة الحقن (UIS) ووحدة الضخ (UPS)",
      "points": [
        {
          "en": "Common Rail (CRDI): Pressure generation (1500–2500 bar) and injection timing are separated; a shared rail stores fuel and the ECU fires solenoid/piezo injectors.",
          "ar": "الكومن ريل (CRDI): بيفصل توليد الضغط عن توقيت الحقن، فبيدي دقة عالية جدًا وحقن متعدد في الشوط الواحد وصوت وسموم أقل."
        },
        {
          "en": "Unit Injector System (UIS): Combines pump and injector nozzle in one housing per cylinder — eliminates high-pressure pipes and pressure losses.",
          "ar": "نظام UIS بيدمج المضخة والرشاش في قطعة واحدة لكل سلندر، فبيلغي مواسير الضغط العالي وفقدان الضغط."
        },
        {
          "en": "Unit Pump System (UPS): Individual high-pressure pump per cylinder connected to its injector by a short high-pressure pipe.",
          "ar": "نظام UPS فيه مضخة منفصلة لكل سلندر، ومتصلة بالرشاش بتاعها بماسورة قصيرة عالية الضغط."
        }
      ]
    },
    {
      "num": "Sheets 02–03",
      "title": "Key Calculations: Filters, Feed Pump & Injectors",
      "arTitle": "ملخص أفكار مسائل شيت 2 وشيت 3",
      "points": [
        {
          "en": "Filter ΔP scales linearly with flow: ΔP₂ = ΔP₁ × (Q₂ / Q₁). Inlet pressure to injection pump = Feed outlet − Total ΔP.",
          "ar": "هبوط الضغط في الفلاتر بيتناسب طرديًا مع التدفق، والضغط اللي بيوصل لمضخة الحقن = ضغط خروج التغذية ناقص مجموع هبوط الضغط في الفلترين."
        },
        {
          "en": "Feed pump: Qth = Vd × N, Qactual = ηv × Qth, Ph = ΔP × Qactual (SI units: Pa and m³/s), Pshaft = Ph / ηo.",
          "ar": "متنساش تحويل الوحدات في قانون القدرة: الضغط بالـ Pa (البار × 100,000) والتدفق بالـ m³/s."
        },
        {
          "en": "Injector opening pressure: Fpreload = k × x₀, then Popening = Fpreload / Aneedle. Increasing shim thickness raises preload and opening pressure.",
          "ar": "ضغط فتح الرشاش = قوة السوستة المبدئية ÷ مساحة الإبرة الفعّالة. أي شريحة زيادة (Shim) بترفع ضغط الفتح."
        }
      ]
    }
  ]
};
