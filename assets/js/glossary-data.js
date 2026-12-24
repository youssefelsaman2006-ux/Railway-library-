/* Verified Arabic-English Railway Engineering Glossary
 * Entries extracted strictly from the 3rd-year course PDFs already in this library.
 */
window.RAILWAY_GLOSSARY = [
  {
    en: "Permanent Way",
    ar: "الطريق الدائم (خط السكة الحديدية)",
    category: "Track",
    def: "Another name for the railway track structure comprising rails, sleepers, fastenings, ballast, and formation.",
    related: ["Rails", "Sleepers", "Ballast", "Formation"],
    source: "Verified — Modern Welded Exam Bank"
  },
  {
    en: "Rails",
    ar: "القضبان",
    category: "Track",
    def: "Steel beams that provide a hard, unyielding surface, transmit wheel loads to sleepers, and steer wheels in the desired direction.",
    related: ["Sleepers", "Track Gauge", "Rail Creep"],
    source: "Verified — Modern Welded Sheet 1"
  },
  {
    en: "Sleepers (Ties)",
    ar: "العوارض / الفوارش",
    category: "Track",
    def: "Transverse supports that hold rails to the correct gauge and alignment, distribute loads to ballast, and contribute to track stability.",
    related: ["Rails", "Ballast", "Fastenings"],
    source: "Verified — Modern Welded Sheet 1 & 3"
  },
  {
    en: "Ballast",
    ar: "الزلط (طبقة الصابورة)",
    category: "Track",
    def: "Selected crushed granular material in which sleepers are embedded; resists forces, absorbs energy, reduces formation pressure, and drains water.",
    related: ["Sleepers", "Formation"],
    source: "Verified — Modern Welded Sheet 1"
  },
  {
    en: "Standard Gauge (1435 mm)",
    ar: "المقياس القياسي (1435 مم)",
    category: "Track Geometry",
    def: "Standard clear distance between inner rail heads across global high-speed railway networks.",
    related: ["Cant (Superelevation)", "Rails"],
    source: "Verified — Modernization QB 1"
  },
  {
    en: "Cant (Superelevation)",
    ar: "الرفع الجانبي (الـ Cant)",
    category: "Track Geometry",
    def: "Elevation of the outer rail relative to the inner rail on curves to tilt the train inward and reduce net lateral centrifugal acceleration.",
    related: ["Standard Gauge", "Curves"],
    source: "Verified — Modernization QB 1"
  },
  {
    en: "LWR (Long Welded Rail)",
    ar: "القضيب الملحوم الطويل",
    category: "Welded Track",
    def: "Welded rail whose central part does not undergo thermal movement under temperature changes; prohibited on curves sharper than 500 m radius.",
    related: ["CWR", "Breathing Length", "SEJ"],
    source: "Verified — Modern Welded Sheet 1 & 4"
  },
  {
    en: "CWR (Continuous Welded Rail)",
    ar: "القضيب الملحوم المستمر",
    category: "Welded Track",
    def: "Welded railway track with a rail length greater than 220 m, adjusted to be stress-free at the specified neutral/destressing temperature.",
    related: ["LWR", "Destressing", "Anchor Length"],
    source: "Verified — Modern Welded Sheet 2"
  },
  {
    en: "Breathing Length",
    ar: "طول التنفس",
    category: "Welded Track",
    def: "The end portion of an LWR that actually expands or contracts due to temperature variations.",
    related: ["LWR", "SEJ", "Anchor Length"],
    source: "Verified — Modern Welded Sheet 4"
  },
  {
    en: "Anchor Length",
    ar: "طول التثبيت (الـ Anchor Length)",
    category: "Welded Track",
    def: "Section of welded rail required to resist the longitudinal pull exerted by the rail tensor during adjustment.",
    related: ["Breathing Length", "CWR", "Rail Tensor"],
    source: "Verified — Modern Welded Sheet 4"
  },
  {
    en: "SEJ (Switch Expansion Joint)",
    ar: "وصلة التمدد",
    category: "Welded Track",
    def: "Special expansion joint placed at ends of LWR/CWR to allow safe longitudinal expansion and contraction of adjoining breathing lengths.",
    related: ["Breathing Length", "Buffer Rails"],
    source: "Verified — Modern Welded Sheet 4 & 6"
  },
  {
    en: "Buffer Rails",
    ar: "قضبان التهدئة / قضبان الفصل",
    category: "Welded Track",
    def: "Short rails temporarily laid to facilitate maintenance/renewal operations or allow expansion and contraction of adjoining breathing lengths.",
    related: ["SEJ", "Breathing Length"],
    source: "Verified — Modern Welded Sheet 6"
  },
  {
    en: "Fish Plate",
    ar: "وصالات القضبان (الـ Fish Plate)",
    category: "Assembly & Testing",
    def: "Paired steel plates bolted across rail ends to join them, transmit vertical shear, and maintain horizontal alignment.",
    related: ["Joggled Fish Plate", "Compromise Fish Plate", "Slotted Bolt Holes"],
    source: "Verified — Assembly Elements Sheet 1 & QB 2"
  },
  {
    en: "Compromise Fish Plate",
    ar: "وصلة توفيقية (مختلفة المقاطع)",
    category: "Assembly & Testing",
    def: "Special fish plate designed to join two rails of different weights or cross-sections smoothly.",
    related: ["Fish Plate", "Joggled Fish Plate"],
    source: "Verified — Assembly Elements Sheet 1"
  },
  {
    en: "Joggled Fish Plate",
    ar: "وصلة طوارئ (Joggled Fish Plate)",
    category: "Assembly & Testing",
    def: "Temporary emergency clamp fitted around cracked, damaged, or defective rail joints until permanent repair.",
    related: ["Fish Plate", "Compromise Fish Plate"],
    source: "Verified — Assembly Elements Sheet 1"
  },
  {
    en: "Slotted Bolt Holes",
    ar: "ثقوب المسامير البيضاوية",
    category: "Assembly & Testing",
    def: "Oval holes in fish plates and rail ends that permit controlled longitudinal thermal expansion and contraction.",
    related: ["Fish Plate", "Rail Creep"],
    source: "Verified — Assembly Elements Sheet 1"
  },
  {
    en: "Rail Creep",
    ar: "زحف القضبان",
    category: "Assembly & Testing",
    def: "Longitudinal movement of rails relative to sleepers along the track length under dynamic train traffic.",
    related: ["Elastic Rail Clip", "Rail Pad", "Anchors"],
    source: "Verified — Assembly Elements Sheet 1"
  },
  {
    en: "Elastic Rail Clip",
    ar: "كلبس تثبيت مرن",
    category: "Assembly & Testing",
    def: "Modern elastic fastening that maintains a constant holding force (toe load) on the rail foot even under dynamic vibrations.",
    related: ["Rail Pad", "Rigid Fastenings"],
    source: "Verified — Assembly Elements Sheet 1"
  },
  {
    en: "Rubber Rail Pad",
    ar: "وسادة القضيب المطاطية",
    category: "Assembly & Testing",
    def: "Pad placed between rail foot and concrete sleeper to damp dynamic vibrations, increase friction, and provide electrical insulation.",
    related: ["Elastic Rail Clip", "Track Circuit"],
    source: "Verified — Assembly Elements Sheet 1"
  },
  {
    en: "Track Circuit",
    ar: "دائرة التراك (الإشارات الكهربائية)",
    category: "Assembly & Testing",
    def: "Electrical signaling circuit running through rails that detects train presence; requires electrically insulated fastenings.",
    related: ["Rubber Rail Pad", "Elastic Rail Clip"],
    source: "Verified — Assembly Elements Sheet 1"
  },
  {
    en: "Falling Weight (Tup) Test",
    ar: "اختبار السقوط بالثقل (Tup Test)",
    category: "Track Testing",
    def: "Dynamic acceptance test dropping a heavy weight (tup) onto a rail supported at both ends to evaluate impact resistance and brittleness.",
    related: ["Tensile Test", "Hammer Test"],
    source: "Verified — Testing of Railway Tracks Sheet 1"
  },
  {
    en: "Tensile Test",
    ar: "اختبار الشد",
    category: "Track Testing",
    def: "Mechanical test on a specimen cut from the rail head to measure yield strength, ultimate tensile strength, and ductility (% elongation).",
    related: ["Yield Strength", "Ultimate Tensile Strength", "Elongation"],
    source: "Verified — Testing of Railway Tracks Sheet 1"
  },
  {
    en: "Yield Strength",
    ar: "إجهاد الخضوع",
    category: "Track Testing",
    def: "Stress marking the transition from elastic deformation to permanent plastic deformation in a tensile test.",
    related: ["Tensile Test", "Ultimate Tensile Strength"],
    source: "Verified — Testing of Railway Tracks Sheet 1"
  },
  {
    en: "Ultimate Tensile Strength (UTS)",
    ar: "أقصى مقاومة شد",
    category: "Track Testing",
    def: "Peak stress point on the engineering stress-strain curve during a tensile test (typically ≥700–720 MPa for standard carbon rails).",
    related: ["Tensile Test", "Yield Strength"],
    source: "Verified — Testing of Railway Tracks Sheet 1"
  },
  {
    en: "Hammer Test",
    ar: "اختبار المطرقة",
    category: "Track Testing",
    def: "Destructive test assessing rail integrity by striking and listening to acoustic response (dull dead thud indicates internal flaw/crack).",
    related: ["Ultrasonic Flaw Detection", "Falling Weight Test"],
    source: "Verified — Testing of Railway Tracks Sheet 1"
  },
  {
    en: "Ultrasonic Flaw Detection",
    ar: "الكشف بالموجات فوق الصوتية",
    category: "Track Testing",
    def: "Modern non-destructive testing (NDT) method mapping internal subsurface rail flaws without damaging track assets.",
    related: ["Hammer Test", "NDT"],
    source: "Verified — Testing Sheet 1 & English Midterm"
  },
  {
    en: "Crest Speed (Vm)",
    ar: "أقصى سرعة للقطار",
    category: "Train Movement",
    def: "The maximum speed attained by a train during its run between two stations.",
    related: ["Average Speed", "Schedule Speed"],
    source: "Verified — Modernization QB 2"
  },
  {
    en: "Average Speed (Va)",
    ar: "السرعة المتوسطة (دون التوقف)",
    category: "Train Movement",
    def: "Distance between stops divided by the actual running time, excluding station stop duration.",
    related: ["Crest Speed", "Schedule Speed"],
    source: "Verified — Modernization QB 2"
  },
  {
    en: "Schedule Speed (Vs)",
    ar: "سرعة الجدول (شاملة التوقف)",
    category: "Train Movement",
    def: "Distance between stops divided by total time including station stop duration.",
    related: ["Average Speed", "Crest Speed"],
    source: "Verified — Modernization QB 2"
  },
  {
    en: "S.E.C. (Specific Energy Consumption)",
    ar: "معدل الاستهلاك النوعي للطاقة",
    category: "Modernization",
    def: "Energy consumed per tonne-kilometer (Wh/(tonne·km)), minimized by AC/PMSM traction motors, regenerative braking, and coasting.",
    related: ["Regenerative Braking", "Speed-Time Curve"],
    source: "Verified — Modernization QB 2"
  },
  {
    en: "Possession (Maintenance Window)",
    ar: "فترة إغلاق المسار للصيانة",
    category: "Railway English",
    def: "Scheduled track closure window during which maintenance tasks such as grinding and tamping are safely executed.",
    related: ["Tamping", "Grinding"],
    source: "Verified — English Midterm Exam"
  },
  {
    en: "Disembark",
    ar: "ينزل من القطار",
    category: "Railway English",
    def: "Standard operational term meaning to get off or exit a train (opposite of board/embark).",
    related: ["Bound for", "On time"],
    source: "Verified — English Midterm Exam"
  }
];
