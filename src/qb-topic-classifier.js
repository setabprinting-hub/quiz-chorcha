/* Palla Offline Question Topic Analyzer & Canonical Classifier (Zero-DOM, Browser/Worker/JSC Safe)
 * Multi-signal weighted scoring across stem, options, formulas, concepts, explanation, and questionTypes
 * Maps every HSC/Admission question into canonical:
 *   subject ('পদার্থবিজ্ঞান' | 'রসায়ন' | 'উচ্চতর গণিত' | 'জীববিজ্ঞান')
 *   paper   ('১ম পত্র' | '২য় পত্র')
 *   chapter (canonical Bangla chapter name)
 */
(function (root) {
  'use strict';

  const SUBJECT_MAP = [
    { re: /ইংরেজি|english/i, name: 'ইংরেজি' },
    { re: /পদার্থ|physics|\bphy\b/i, name: 'পদার্থবিজ্ঞান' },
    { re: /রসায়ন|রসায়ন|chemistry|\bchem\b/i, name: 'রসায়ন' },
    { re: /গণিত|গনিত|math/i, name: 'উচ্চতর গণিত' },
    { re: /জীব|উদ্ভিদ|প্রাণী|biology|\bbio\b/i, name: 'জীববিজ্ঞান' },
    { re: /তথ্য|যোগাযোগ|\bict\b/i, name: 'আইসিটি' }
  ];

  function normalizeSubject(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    for (let i = 0; i < SUBJECT_MAP.length; i++) {
      if (SUBJECT_MAP[i].re.test(s)) return SUBJECT_MAP[i].name;
    }
    return s;
  }

  function normalizePaper(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^(?:1|১|১ম|1st|first)(?:\s*(?:পত্র|paper))?$/i.test(s) || /১ম\s*পত্র|1st\s*paper/i.test(s)) return '১ম পত্র';
    if (/^(?:2|২|২য়|২য়|2nd|second)(?:\s*(?:পত্র|paper))?$/i.test(s) || /২[য়য়]\s*পত্র|2nd\s*paper/i.test(s)) return '২য় পত্র';
    return s;
  }

  // Canonical HSC & Admission Chapter Rules (Bangla + English + LaTeX formula patterns)
  // Each entry: [subject, paper, chapter, keywordRegexArray, weightBoost]
  const RULES = [
    // ==================== PHYSICS 1st PAPER ====================
    ['পদার্থবিজ্ঞান', '১ম পত্র', 'ভৌত জগৎ ও পরিমাপ', [
      /ভৌত\s*জগৎ|পরিমাপ|ভার্নিয়ার|স্লাইড\s*ক্যালিপার্স|স্ক্রু[\s\-]*গজ|লঘিষ্ঠ\s*গণন|মাত্রা\s*সমীকরণ|শতকরা\s*ত্রুটি|আনুপাতিক\s*ত্রুটি|যান্ত্রিক\s*ত্রুটি/i,
      /vernier|screw\s*gauge|dimensional|relative\s*error|percentage\s*error|pitch|least\s*count/i
    ], 1.15],
    ['পদার্থবিজ্ঞান', '১ম পত্র', 'ভেক্টর', [
      /ভেক্টর|ডট\s*গুণন|ক্রস\s*গুণন|লব্ধি\s*ভেক্টর|একক\s*ভেক্টর|সমান্তরাল\s*ভেক্টর|নাল\s*ভেক্টর|লম্ব\s*ভেক্টর|নদী[\s\-]*নৌকা|নদীর\s*প্রস্থ|স্রোতের\s*বেগ|মাঝি|নৌকা|বৃষ্টি[\s\-]*ছাতা|ডাইভারজেন্স|কার্ল|গ্রেডিয়েন্ট/i,
      /\\hat\{[ijk]\}|\\vec\{|\\nabla|\\cdot|\\times.*\\hat|dot\s*product|cross\s*product|resultant/i
    ], 1.15],
    ['পদার্থবিজ্ঞান', '১ম পত্র', 'গতিবিদ্যা', [
      /প্রাস|প্রক্ষেপক|উড্ডয়ন\s*কাল|সর্বোচ্চ\s*উচ্চতা|আনুভূমিক\s*পাল্লা|ত্বরণ|মন্দন|সরণ|গতিবিদ্যা|তাৎক্ষণিক\s*বেগ|গড়\s*বেগ|পড়ন্ত\s*বস্তু|পতনশীল.*বস্তু|স্থির\s*অবস্থান\s*থেকে\s*পতনশীল|নিক্ষিপ্ত\s*বস্তু|কৌণিক\s*বেগ|কৌণিক\s*ত্বরণ|বৃত্তীয়\s*গতি|অতিক্রান্ত\s*দূরত্ব/i,
      /projectile|range|flight\s*time|kinematic|\\frac\{dv\}\{dt\}|\\frac\{ds\}\{dt\}|v\^2\s*=\s*u\^2|m\/s\^?2|m\s*s\^\{-2\}/i
    ], 1.05],
    ['পদার্থবিজ্ঞান', '১ম পত্র', 'নিউটনীয় বলবিদ্যা', [
      /নিউটন|ঘর্ষণ|জড়তার\s*ভ্রামক|টর্ক|ভরবেগ|বলের\s*ঘাত|সংঘর্ষ|স্থিতিস্থাপক\s*সংঘর্ষ|অভিকেন্দ্র\s*বল|ব্যাংকিং|লিফট|পুলি|দড়ির\s*টান|রকেট|চক্রগতির\s*ব্যাসার্ধ|কৌণিক\s*ভরবেগ|সমান্তরাল\s*অক্ষ/i,
      /newton|friction|torque|moment\s*of\s*inertia|momentum|impulse|collision|tension|pulley|centripetal|\\mu_?[ks]|F\s*=\s*ma|I\s*=\s*mr|L\s*=\s*I\\omega/i
    ], 1.1],
    ['পদার্থবিজ্ঞান', '১ম পত্র', 'কাজ, শক্তি ও ক্ষমতা', [
      /কৃতকাজ|গতিশক্তি|বিভব\s*শক্তি|ক্ষমতা|কর্মদক্ষতা|সংরক্ষণশীল\s*বল|স্প্রিং\s*ধ্রুবক|অশ্বক্ষমতা|হুক|শক্তির\s*সংরক্ষণ|যান্ত্রিক\s*শক্তি/i,
      /work\s*done|kinetic\s*energy|potential\s*energy|efficiency|spring|power|\\frac\{1\}\{2\}mv\^2|\\frac\{1\}\{2\}kx\^2|\bHP\b|watt|joule|\b\d+\s*(?:kJ|J|kW|W)\b/i
    ], 1.05],
    ['পদার্থবিজ্ঞান', '১ম পত্র', 'মহাকর্ষ ও অভিকর্ষ', [
      /মহাকর্ষ|অভিকর্ষজ\s*ত্বরণ|মুক্তিবেগ|কৃত্রিম\s*উপগ্রহ|কেপলার|ভূ[\s\-]*স্থির|মহাকর্ষীয়\s*বিভব|মহাকর্ষীয়\s*প্রাবল্য|পৃথিবীর\s*ব্যাসার্ধ|পৃথিবীর\s*কেন্দ্রে/i,
      /gravitation|escape\s*velocity|satellite|kepler|orbital|GM\/R|\bg_\{?h\}|\bv_e\s*=|\\sqrt\{2gR\}/i
    ], 1.2],
    ['পদার্থবিজ্ঞান', '১ম পত্র', 'পদার্থের গাঠনিক ধর্ম', [
      /ইয়ং|পীড়ন|বিকৃতি|পয়সন|স্থিতিস্থাপক|সান্দ্রতা|স্টোকস|পৃষ্ঠটান|পৃষ্ঠ\s*শক্তি|কৈশিক|বাবল|সাবান\s*ফেনা|দৃঢ়তার\s*গুণাঙ্ক|আয়তন\s*গুণাঙ্ক|পয়সনের\s*অনুপাত|প্রান্তিক\s*বেগ|তারকে\s*ঝুলিয়ে|তারের\s*দৈর্ঘ্য|ব্যাসের\s*একটি\s*তার/i,
      /young|stress|strain|poisson|viscosity|stokes|surface\s*tension|capillary|terminal\s*velocity|modulus|elasticity|FL\/Al|6\\pi\\eta|\bY\s*=\s*\d/
    ], 1.25],
    ['পদার্থবিজ্ঞান', '১ম পত্র', 'পর্যাবৃত্ত গতি', [
      /পর্যাবৃত্ত|সরল\s*ছন্দিত|সরল\s*দোলক|দোলনকাল|কম্পাঙ্ক|কৌণিক\s*কম্পাঙ্ক|বিস্তার|দশা|স্প্রিং\s*দোলক|সেকেন্ড\s*দোলক|অপচয়|SHM/i,
      /\bSHM\b|simple\s*pendulum|time\s*period|amplitude|2\\pi\\sqrt\{\\frac\{[Lm]\}\{[gk]\}\}|\\omega\^2\s*x|A\\sin\(\\omega\s*t/i
    ], 1.15],
    ['পদার্থবিজ্ঞান', '১ম পত্র', 'তরঙ্গ', [
      /তরঙ্গ|অগ্রগামী\s*তরঙ্গ|স্থির\s*তরঙ্গ|বীট|ডপলার|শব্দতরঙ্গ|তীব্রতা|ডেসিবেল|অনুনাদ|সুরশলাকা|নিস্পন্দ|সুস্পন্দ|হারমোনিক|সমবর্তন\s*নয়|টানা\s*তার/i,
      /wave|beat|doppler|decibel|intensity|resonance|tuning\s*fork|stationary|harmonic|v\s*=\s*f\\lambda|10\\log/i
    ], 1.1],
    ['পদার্থবিজ্ঞান', '১ম পত্র', 'আদর্শ গ্যাস ও গতিতত্ত্ব', [
      /আদর্শ\s*গ্যাস|মূল\s*গড়\s*বর্গবেগ|rms\s*বেগ|গড়\s*মুক্ত\s*পথ|স্বাধীনতার\s*মাত্রা|শক্তির\s*সমবিভাজন|বয়েল|চার্লস|শিশিরাঙ্ক|আপেক্ষিক\s*আর্দ্রতা|বাষ্পচাপ|হাইগ্রোমিটার/i,
      /c_\{?rms\}?|v_\{?rms\}?|ideal\s*gas|mean\s*free\s*path|degrees\s*of\s*freedom|dew\s*point|humidity|PV\s*=\s*nRT|wRT\/PV|0\.0821|\\sqrt\{\\frac\{3RT\}\{M\}\}/i
    ], 1.2],

    // ==================== PHYSICS 2nd PAPER ====================
    ['পদার্থবিজ্ঞান', '২য় পত্র', 'তাপগতিবিদ্যা', [
      /তাপগতি|সমোষ্ণ|রুদ্ধতাপীয়|সমচাপ|সমায়তন|এনট্রপি|কার্নো|তাপ\s*ইঞ্জিন|রেফ্রিজারেটর|অভ্যন্তরীণ\s*শক্তি|আপেক্ষিক\s*তাপ|সুপ্ততাপ|ক্যালোরিমিতি|C_p|C_v/i,
      /thermodynamic|isothermal|adiabatic|isobaric|isochoric|entropy|carnot|heat\s*engine|dQ\s*=\s*dU|\\Delta\s*S|PV\^\\gamma|ms\\Delta\s*T|C_p\s*-\s*C_v/i
    ], 1.2],
    ['পদার্থবিজ্ঞান', '২য় পত্র', 'স্থির তড়িৎ', [
      /স্থির\s*তড়িৎ|কুলম্ব|তড়িৎ\s*ক্ষেত্র|তড়িৎ\s*প্রাবল্য|তড়িৎ\s*বিভব|ধারক|ধারকত্ব|ডাইইলেকট্রিক|গাউস|তড়িৎ\s*দ্বিমেরু|ফ্লাক্স|চার্জের\s*ঘনত্ব/i,
      /coulomb|electrostatic|electric\s*field|electric\s*potential|capacitor|capacitance|dielectric|gauss|dipole|\\epsilon_0|\\frac\{1\}\{4\\pi\\epsilon|\\frac\{q_1\s*q_2\}|\\mu F|CV\^2/i
    ], 1.15],
    ['পদার্থবিজ্ঞান', '২য় পত্র', 'চল তড়িৎ', [
      /চল\s*তড়িৎ|ওহম|রোধ|তুল্য\s*রোধ|হুইটস্টোন|কির্শফ|কার্শফ|পটেনশিওমিটার|মিটার\s*ব্রিজ|শান্ট|অ্যামিটার|ভোল্টমিটার|কোষের\s*সমবায়|আপেক্ষিক\s*রোধ|তড়িৎ\s*প্রবাহ|বৈদ্যুতিক\s*ক্ষমতা/i,
      /ohm|resistor|resistance|wheatstone|kirchhoff|potentiometer|shunt|ammeter|voltmeter|current|circuit|V\s*=\s*IR|I\^2R|\\Omega/i
    ], 1.15],
    ['পদার্থবিজ্ঞান', '২য় পত্র', 'তড়িৎ প্রবাহের চৌম্বক ক্রিয়া ও চুম্বকত্ব', [
      /চৌম্বক\s*ক্ষেত্র|বায়ো[\s\-]*স্যাভার্ট|লরেঞ্জ\s*বল|অ্যাম্পিয়ার|সলেনয়েড|টরয়েড|হল\s*ক্রিয়া|চুম্বক\s*মোমেন্ট|ভৌগোলিক\s*মেরু|বিনতি\s*কোণ|বিচ্যুতি\s*কোণ|ফেরোচৌম্বক|প্যারাচৌম্বক|ডায়াচৌম্বক/i,
      /biot[\s\-]*savart|lorentz|magnetic\s*field|solenoid|toroid|hall\s*effect|qvB|ILB|\\mu_0\s*I|tesla/i
    ], 1.2],
    ['পদার্থবিজ্ঞান', '২য় পত্র', 'তড়িৎ চৌম্বক আবেশ ও পরিবর্তী প্রবাহ', [
      /তাড়িতচৌম্বক\s*আবেশ|তড়িৎ\s*চৌম্বক\s*আবেশ|ফ্যারাডের\s*সূত্র|লেন্জ|স্বকীয়\s*আবেশ|পারস্পরিক\s*আবেশ|ট্রান্সফরমার|পরিবর্তী\s*প্রবাহ|ডায়নামো|আকৃতি\s*গুণাঙ্ক|AC\s*প্রবাহ|ইম্পিডেন্স|প্রতিক্রিয়া/i,
      /inductance|induction|lenz|transformer|alternating\s*current|\bAC\b|\bRMS\b|impedance|reactance|L\\frac\{dI\}\{dt\}|N\\frac\{d\\Phi\}/i
    ], 1.15],
    ['পদার্থবিজ্ঞান', '২য় পত্র', 'জ্যামিতিক আলোকবিজ্ঞান', [
      /দর্পণ|লেন্স|প্রতিসরণ|প্রতিফলন|প্রিজম|সংকট\s*কোণ|পূর্ণ\s*অভ্যন্তরীণ|বিবর্ধন|অণুবীক্ষণ|দূরবীক্ষণ|লেন্স\s*নির্মাতার|ন্যূনতম\s*বিচ্যুতি|ডায়োপ্টার|ফোকাস\s*দূরত্ব|বক্রতার\s*ব্যাসার্ধ/i,
      /lens|mirror|refraction|reflection|prism|critical\s*angle|magnification|microscope|telescope|focal\s*length|diopter|\\frac\{1\}\{f\}|\\frac\{\\sin\s*i\}\{\\sin\s*r\}/i
    ], 1.15],
    ['পদার্থবিজ্ঞান', '২য় পত্র', 'ভৌত আলোকবিজ্ঞান', [
      /ব্যতিচার|অপবর্তন|সমবর্তন|ইয়ং[\s\-]*এর\s*দ্বি[\s\-]*চিড়|চিরের\s*প্রস্থ|ঝালর|ডোরার\s*প্রস্থ|হাইগেনস|ব্রুস্টার|ম্যালাস|গ্রেটিং|তরঙ্গমুখ|সুসঙ্গত\s*উৎস/i,
      /interference|diffraction|polarization|young.*slit|fringe|huygens|brewster|malus|grating|coherent|d\\sin\\theta|D\\lambda\/d/i
    ], 1.25],
    ['পদার্থবিজ্ঞান', '২য় পত্র', 'আধুনিক পদার্থবিজ্ঞানের সূচনা', [
      /আপেক্ষিকতা|ফটোতড়িৎ|আলোকতড়িৎ|ডি[\s\-]*ব্রগলি|কম্পটন|প্ল্যাঙ্ক|কার্যাপেক্ষক|সূচন\s*কম্পাঙ্ক|নিবৃত্তি\s*বিভব|কাল\s*দীর্ঘায়ন|দৈর্ঘ্য\s*সংকোচন|ভর\s*বৃদ্ধি|এক্স[\s\-]*রে|ফোটন|বেগ\s*সংযো[গজ].*আপেক্ষিক|লরেঞ্জ/i,
      /relativity|photoelectric|de\s*broglie|compton|planck|work\s*function|threshold|stopping\s*potential|time\s*dilation|length\s*contraction|photon|E\s*=\s*mc\^2|E\s*=\s*hf|hc\/\\lambda|eV_0/i
    ], 1.3],
    ['পদার্থবিজ্ঞান', '২য় পত্র', 'পরমাণুর মডেল এবং নিউক্লিয়ার পদার্থবিজ্ঞান', [
      /নিউক্লিয়ার|তেজস্ক্রিয়|অর্ধায়ু|গড়\s*আয়ু|ক্ষয়\s*ধ্রুবক|ভর\s*ত্রুটি|বন্ধন\s*শক্তি|ফিশন|ফিউশন|রাদারফোর্ড|আলফা\s*কণা|বিটা\s*কণা|গামা\s*রশ্মি|পারমাণবিক\s*ভর|আইসোটোপ|আইসোবার/i,
      /radioactiv|half[\s\-]*life|decay|mass\s*defect|binding\s*energy|fission|fusion|nuclear|T_\{?1\/2\}?|0\.693\/\\lambda|N\s*=\s*N_0\s*e\^\{-\\lambda/i
    ], 1.2],
    ['পদার্থবিজ্ঞান', '২য় পত্র', 'সেমিকন্ডাক্টর ও ইলেকট্রনিক্স', [
      /সেমিকন্ডাক্টর|অর্ধপরিবাহী|ডায়োড|ট্রানজিস্টর|রেকটিফায়ার|লজিক\s*গেট|বুলিয়ান|বাইনারি|হেক্সাডেসিমাল|অক্টাল|n[\s\-]*টাইপ|p[\s\-]*টাইপ|ডিপ্লিশন|জেনার|NAND|NOR|XOR|XNOR|AND\s*গেট|OR\s*গেট|NOT\s*গেট/i,
      /semiconductor|diode|transistor|rectifier|logic\s*gate|boolean|binary|hexadecimal|doping|\\alpha\s*=\s*\\frac\{\\beta\}|\\beta\s*=\s*\\frac\{I_C\}|I_E\s*=\s*I_B/i
    ], 1.25],

    // ==================== CHEMISTRY 1st PAPER ====================
    ['রসায়ন', '১ম পত্র', 'গুণগত রসায়ন', [
      /ইলেকট্রন\s*বিন্যাস|কোয়ান্টাম\s*সংখ্যা|আউফবাউ|হুন্ড|পলি[\s\-]*এর\s*বর্জন|বোরের\s*পরমাণু|হাইড্রোজেন\s*বর্ণালি|রিডবার্গ|লাইম্যান|বামার|প্যাশ্চেন|দ্রাব্যতা|দ্রাব্যতা\s*গুণফল|সমআয়ন|শিখা\s*পরীক্ষা|নেসলার|ক্রোমাটোগ্রাফি|অরবিটাল|নোড|3s\^?2|3p\^?5|আইসোইলেকট্রন|ফেরোসায়ানাইড|শনাক্তকরণ|NH_4OH|তড়িৎচুম্বকীয়\s*বর্ণালি|দৃশ্যমান\s*আলোর|তরঙ্গদৈর্ঘ্যের\s*রং/i,
      /quantum\s*number|aufbau|hund|pauli|bohr|rydberg|lyman|balmer|paschen|solubility|K_\{?sp\}?|common\s*ion|flame\s*test|nessler|chromatograph|orbital|isoelectronic|\[Ne\]|\[Ar\]|\[Kr\]|1s\^?2|2s\^?2|2p\^?6|3s\^?2|3p\^?[1-6]|3d\^|NH_4OH|Fe\^\{2\+\}|Radio.*Gamma|UV.*visible/i
    ], 1.2],
    ['রসায়ন', '১ম পত্র', 'মৌলের পর্যায়বৃত্ত ধর্ম ও রাসায়নিক বন্ধন', [
      /আয়নীকরণ\s*শক্তি|আয়নীকরণ\s*বিভব|ইলেকট্রন\s*আসক্তি|তড়িৎ\s*ঋণাত্মকতা|পর্যায়বৃত্ত|সংকরায়ন|হাইব্রিডাইজেশন|পোলারায়ন|ফাজান|হাইড্রোজেন\s*বন্ধন|আয়নিক\s*বন্ধন|সমযোজী|সন্নিবেশ|বন্ধন\s*কোণ|উভধর্মী\s*অক্সাইড|মুক্তজোড়|VSEPR|sp\^?2|sp\^?3|sp\^?3d|d[\s\-]*ব্লক|অবস্থান্তর\s*মৌল|লিগ্যান্ড/i,
      /ionization|electronegativity|electron\s*affinity|hybridiz|fajan|polariz|amphoteric|vsepr|lone\s*pair|bond\s*angle|d[\s\-]*block|transition\s*metal|ligand|Al_2O_3|BF_3|SF_6|PCl_5|NH_3|H_2O/i
    ], 1.2],
    ['রসায়ন', '১ম পত্র', 'রাসায়নিক পরিবর্তন', [
      /সাম্যধ্রুবক|লা[\s\-]*শাতেলিয়ার|বাফার|হেন্ডারসন|বিয়োজন\s*মাত্রা|বিক্রিয়ার\s*হার|হার\s*ধ্রুবক|প্রথম\s*ক্রম|দ্বিতীয়\s*ক্রম|শূন্য\s*ক্রম|সক্রিয়ণ\s*শক্তি|আরহেনিয়াস|হাসের\s*সূত্র|হেস|প্রশমন\s*তাপ|গঠন\s*তাপ|দহন\s*তাপ|পানির\s*আয়নিক\s*গুণফল|হাইড্রোলিসিস|আর্দ্রবিশ্লেষণ|শক্তিশালী\s*এসিড/i,
      // CASE-SENSITIVE symbols so \alpha NEVER falsely matches /pH/i !
      /\bpH\b|\bpOH\b|\bpK_?[ab]\b|\bK_?[pcw]\b|\\rightleftharpoons|⇌|\\Delta\s*[Hn]_?g?/
    ], 1.25],
    ['রসায়ন', '১ম পত্র', 'কর্মমুখী রসায়ন', [
      /প্রিজারভেটিভ|ভিনেগার|মল্ট|সাসপেনশন|ইমালশন|কলয়েড|ট্যালকম|স্নো|লিপস্টিক|মেহেদী|খাদ্য\s*সংরক্ষণ|কোয়াগুলেশন/i,
      /preservative|vinegar|suspension|emulsion|colloid|coagulation|talcum/i
    ], 1.2],

    // ==================== CHEMISTRY 2nd PAPER ====================
    ['রসায়ন', '২য় পত্র', 'পরিবেশ রসায়ন', [
      /পরিবেশ\s*রসায়ন|গ্রাহামের\s*ব্যাপন|ডাল্টনের\s*আংশিক\s*চাপ|মোল\s*ভগ্নাংশ|ভ্যান\s*ডার\s*ওয়ালস|বাস্তব\s*গ্যাস|সংকোচনশীলতা|লুইস|ব্রনস্টেড|আরহেনিয়াস\s*মতবাদ|অনুবন্ধী\s*অম্ল|অনুবন্ধী\s*ক্ষার|খরতা|BOD|COD|TDS|ডিও|গ্রিনহাউস|ওজোন|এসিড\s*বৃষ্টি/i,
      /graham|dalton|partial\s*pressure|van\s*der\s*waals|compressibility|bronsted|conjugate\s*acid|conjugate\s*base|\bBOD\b|\bCOD\b|\bDO\b|hardness|greenhouse|ozone|acid\s*rain/i
    ], 1.2],
    ['রসায়ন', '২য় পত্র', 'জৈব রসায়ন', [
      /জৈব\s*রসায়ন|সমাণুতা|সমাণু|অ্যালকেন|অ্যালকিন|অ্যালকাইন|অ্যালকোহল|ফেনল|অ্যালডিহাইড|কিটোন|কার্বক্সিলিক|ফ্যাটি\s*এসিড|এস্টার|অ্যামিন|অ্যামাইড|ইথার|বেনজিন|টলুইন|অ্যানিলিন|নাইট্রো|হ্যালোজেন|গ্রিগনার্ড|মার্কোনিকভ|ওজোনোলাইসিস|ক্যানিজারো|অ্যালডল|হ্যালোফর্ম|আয়োডোফর্ম|টলেন|ফেহলিং|লুকাস|SN1|SN2|E1|E2|পলিমার|জ্যামিতিক\s*সমাণু|আলোক\s*সমাণু|কাইরাল|অ্যারোমেটিক|হাকেল|সিস্ট্রান্স|অর্থো|প্যারা|মেটা|IUPAC/i,
      /organic|isomer|alkane|alkene|alkyne|alcohol|propanol|ethanol|methanol|phenol|aldehyde|ketone|carboxylic|ester|amine|amide|ether|benzene|toluene|aniline|grignard|markovnikov|ozonolysis|cannizzaro|aldol|haloform|iodoform|tollens|fehling|lucas|S_?N1|S_?N2|polymer|chiral|aromatic|huckel|KMnO_?4|K_2Cr_2O_7|R-?OH|R-?CHO|R-?CO|\\equiv.*CH_3|CH_3.*\\equiv/i
    ], 1.25],
    ['রসায়ন', '২য় পত্র', 'পরিমাণগত রসায়ন', [
      /মোলারিটি|নরমালিটি|মোলালিটি|পিপিএম|ppm|টাইট্রেশন|প্রশমন|নির্দেশক|ফেনলফথ্যালিন|মিথাইল\s*অরেঞ্জ|মিথাইল\s*রেড|জারণ[\s\-]*বিজারণ|জারণ\s*সংখ্যা|তুল্য\s*সংখ্যা|আয়োডোমিতি|আয়োডিমিতি|স্টয়কিওমেট্রি|লিমিটিং\s*বিক্রিয়ক|শতকরা\s*সংযুতি|সেকেন্ডারি\s*স্ট্যান্ডার্ড|প্রাইমারি\s*স্ট্যান্ডার্ড|কতটি\s*অণু/i,
      /molarity|normality|molality|\bppm\b|titration|indicator|phenolphthalein|methyl\s*orange|oxidation\s*number|redox|iodometr|stoichiometr|limiting\s*reactant|V_1S_1|equivalent|CO_2.*H_2O/i
    ], 1.2],
    ['রসায়ন', '২য় পত্র', 'তড়িৎ রসায়ন', [
      /তড়িৎ\s*রসায়ন|নার্নস্ট|তড়িৎদ্বার|কোষ\s*বিভব|EMF|ফ্যারাডের\s*সূত্র|ফ্যারাডে|বিদ্যুৎ.*জমা|তড়িৎ\s*বিশ্লেষণ|তড়িৎ\s*রাসায়নিক\s*তুল্যাঙ্ক|লবণ\s*সেতু|অ্যানোড|ক্যাথোড|প্রমাণ\s*বিজারণ\s*বিভব|কোষ\s*সংকেত|আপেক্ষিক\s*পরিবাহিতা|মোলার\s*পরিবাহিতা|ব্যাটারি|ফুয়েল\s*সেল/i,
      /nernst|electrode|\bEMF\b|electrolysis|faraday|salt\s*bridge|anode|cathode|E\^\\circ|0\.0591|\|\||W\s*=\s*ZIt|conductivity|galvanic|daniell|\d+\s*(?:\\text\{\s*F\s*\}|F\b)\s*বিদ্যুৎ/i
    ], 1.25],

    // ==================== HIGHER MATH 1st PAPER ====================
    ['উচ্চতর গণিত', '১ম পত্র', 'ম্যাট্রিক্স ও নির্ণায়ক', [
      /ম্যাট্রিক্স|নির্ণায়ক|বিপরীত\s*ম্যাট্রিক্স|অনুবন্ধী|সহগুণক|অনুরাশি|ব্যতিক্রমী|অব্যতিক্রমী|অ্যাডজয়েন্ট|ট্রান্সপোজ|অভেদক\s*ম্যাট্রিক্স|প্রতিসম|বক্র[\s\-]*প্রতিসম|ক্রেমার|সারি|কলাম/i,
      /matrix|determinant|adjoint|adj\(|cofactor|transpose|singular|inverse|\\det\s*\(|\\begin\{[bpv]matrix\}|A\^\{-1\}|I_3/i
    ], 1.3],
    ['উচ্চতর গণিত', '১ম পত্র', 'সরলরেখা', [
      /সরলরেখা|ঢাল|ছেদবিন্দু|লম্ব\s*দূরত্ব|সমান্তরাল\s*রেখা|লম্ব\s*রেখা|সমদ্বিখণ্ডক|ত্রিভুজের\s*ক্ষেত্রফল|ভরকেন্দ্র|পরিকেন্দ্র|অন্তঃকেন্দ্র|লম্বকেন্দ্র|কার্তেসীয়|পোলার\s*স্থানাঙ্ক|সঞ্চারপথ|অক্ষের\s*সমান্তরাল|সমাধান\s*(?:নেই|হীন|অসম্ভব)|কোনো\s*সমাধান\s*নেই/i,
      /straight\s*line|slope|intercept|centroid|orthocenter|incenter|circumcenter|locus|polar|cartesian|y\s*=\s*mx\s*\+\s*c|ax\s*\+\s*by\s*\+\s*c/i
    ], 1.1],
    ['উচ্চতর গণিত', '১ম পত্র', 'বৃত্ত', [
      // Never match ব্যাস inside ব্যাসার্ধ / তারের ব্যাস !
      /বৃত্তের\s*সমীকরণ|বৃত্তের\s*কেন্দ্র|স্পর্শক.*বৃত্ত|সাধারণ\s*জ্যা|পরিধি|বহিঃস্থ\s*বিন্দু\s*থেকে\s*স্পর্শক|অন্তঃস্পর্শ|বহিঃস্পর্শ|x\^2\s*\+\s*y\^2|(?<![অ-ঔক-হ])জ্যা(?![অ-ঔক-হ])|বৃত্তের\s*ব্যাস/i,
      /circle|chord|diameter|radius.*center|x\^2\s*\+\s*y\^2\s*\+\s*2gx|g\^2\s*\+\s*f\^2\s*-\s*c/i
    ], 1.1],
    ['উচ্চতর গণিত', '১ম পত্র', 'বিন্যাস ও সমাবেশ', [
      /বিন্যাস|সমাবেশ|ফ্যাক্টরিয়াল|শব্দ\s*গঠন|বৃত্তাকার\s*বিন্যাস|দল\s*গঠন|কমিটি|কর্ণের\s*সংখ্যা|ত্রিভুজ\s*গঠন|পুনরাবৃত্তি|nPr|nCr/i,
      /permutation|combination|factorial|\bnPr\b|\bnCr\b|\\binom\{|\^n[PC]_r|\b[n\d]+!/i
    ], 1.2],
    ['উচ্চতর গণিত', '১ম পত্র', 'সংযুক্ত ও যৌগিক কোণের ত্রিকোণমিতিক অনুপাত', [
      /ত্রিকোণমিতি|সাইন|কোসাইন|ট্যানজেন্ট|যৌগিক\s*কোণ|গুণিতক\s*কোণ|উপগুণিতক|ত্রিভুজের\s*ধর্ম|পরিব্যাসার্ধ/i,
      /\\sin\b|\\cos\b|\\tan\b|\\cot\b|\\sec\b|\\csc\b/i
    ], 0.5],
    ['উচ্চতর গণিত', '১ম পত্র', 'ফাংশন ও ফাংশনের লেখচিত্র', [
      /ডোমেন|রেঞ্জ|ডোমেইন|এক[\s\-]*এক|সার্বিক\s*ফাংশন|বিপরীত\s*ফাংশন|সংযোজিত\s*ফাংশন|f\^\{-1\}|fog|gof/i,
      /domain|range|one[\s\-]*one|onto|bijective|inverse\s*function|composite|f\(g\(x\)\)|g\(f\(x\)\)/i
    ], 1.1],
    ['উচ্চতর গণিত', '১ম পত্র', 'অন্তরীকরণ', [
      /অন্তরীকরণ|অন্তরজ|লিমিট|সীমা|লা[\s\-]*হসপিটাল|অবিচ্ছিন্নতা|স্পর্শকের\s*ঢাল|অভিলম্ব|চরম\s*মান|লঘিষ্ঠ\s*মান|গরিষ্ঠ\s*মান|অবম\s*মান|বক্রতা|উপবক্রতা|সাপেক্ষে.*অন্তর|dv\/du|dy\/dx/i,
      /differentiat|derivative|limit|l['’]?hospital|tangent|normal|maxima|minima|critical\s*point|\\frac\{d[yv]?\}\{d[xu]\}|\\lim_|f['’]+\(x\)/i
    ], 1.2],
    ['উচ্চতর গণিত', '১ম পত্র', 'যোগজীকরণ', [
      /যোগজীকরণ|সমাকলন|ইন্টিগ্রাল|আবদ্ধ\s*ক্ষেত্রের\s*ক্ষেত্রফল|নির্দিষ্ট\s*যোগজ|অনির্দিষ্ট\s*যোগজ|বাইপাস|আংশিক\s*ভগ্নাংশ/i,
      /integrat|integral|area\s*bounded|definite\s*integral|\\int/i
    ], 1.3],

    // ==================== HIGHER MATH 2nd PAPER ====================
    ['উচ্চতর গণিত', '২য় পত্র', 'জটিল সংখ্যা', [
      /জটিল\s*সংখ্যা|কাল্পনিক|অনুবন্ধী\s*জটিল|মডুলাস|আর্গুমেন্ট|এককের\s*ঘনমূল|ওমেগা|অয়লার|ডি[\s\-]*ময়ভার|প্রধান\s*আর্গুমেন্ট|বর্গমূল.*i/i,
      /complex\s*number|imaginary|conjugate|modulus|argument|cube\s*root.*unity|\\omega\^3|z\s*=\s*x\s*\+\s*iy|\bRe\(z\)|\bIm\(z\)|\\arg\(z\)/i
    ], 1.25],
    ['উচ্চতর গণিত', '২য় পত্র', 'বহুপদী ও বহুপদী সমীকরণ', [
      /বহুপদী|দ্বিঘাত\s*সমীকরণ|ত্রিঘাত\s*সমীকরণ|নিশ্চায়ক|মূলদ্বয়|মূলত্রয়|জটিল\s*মূল|সাধারণ\s*মূল|মূলগুলোর\s*যোগফল|গুণফল|উৎপাদক\s*উপপাদ্য|ভাগশেষ\s*উপপাদ্য/i,
      /polynomial|quadratic|cubic|discriminant|roots.*equation|b\^2\s*-\s*4ac|\\alpha\s*\+\s*\\beta|\\alpha\\beta/i
    ], 1.2],
    ['উচ্চতর গণিত', '২য় পত্র', 'দ্বিপদী বিস্তৃতি', [
      /দ্বিপদী\s*বিস্তৃতি|সাধারণ\s*পদ|মধ্যপদ|বর্জিত\s*পদ|প্যাসকেল|x[\s\-]*মুক্ত\s*পদ|বিস্তৃতিতে.*সহগ/i,
      /binomial|middle\s*term|general\s*term|independent\s*of\s*x|coefficient\s*of\s*x/i
    ], 1.2],
    ['উচ্চতর গণিত', '২য় পত্র', 'কনিক', [
      /কনিক|পরাবৃত্ত|উপবৃত্ত|অধিবৃত্ত|উৎকেন্দ্রিকতা|উপকেন্দ্র|নিয়ামক|দিকাক্ষ|উপকেন্দ্রিক\s*লম্ব|শীর্ষবিন্দু|অক্ষরেখা|অসীমতট|আয়তাকার\s*অধিবৃত্ত/i,
      /conic|parabola|ellipse|hyperbola|eccentricity|focus|directrix|latus\s*rectum|asymptote|\\frac\{x\^2\}\{a\^2\}\s*[-+]\s*\\frac\{y\^2\}\{b\^2\}|y\^2\s*=\s*4ax/i
    ], 1.3],
    ['উচ্চতর গণিত', '২য় পত্র', 'বিপরীত ত্রিকোণমিতিক ফাংশন', [
      /বিপরীত\s*ত্রিকোণমিতিক|মুখ্য\s*মান|আর্কসাইন|আর্ককস|আর্কট্যান|2\\tan\^\{-1\}/i,
      /\\sin\^\{-1\}|\\cos\^\{-1\}|\\tan\^\{-1\}|\\cot\^\{-1\}|\\sec\^\{-1\}|\\csc\^\{-1\}|arcsin|arccos|arctan/i
    ], 1.25],
    ['উচ্চতর গণিত', '২য় পত্র', 'ত্রিকোণমিতিক সমীকরণ', [
      /ত্রিকোণমিতিক\s*সমীকরণ|সাধারণ\s*সমাধান|ব্যবধিতে\s*সমাধান|sin\s*x\s*=|cos\s*x\s*=|tan\s*x\s*=/i,
      /general\s*solution.*trig|n\\pi\s*\+|2n\\pi\s*\\pm/i
    ], 1.15],
    ['উচ্চতর গণিত', '২য় পত্র', 'স্থিতিবিদ্যা', [
      /স্থিতিবিদ্যা|সাম্যাবস্থা|লামির\s*উপপাদ্য|সদৃশ\s*সমান্তরাল\s*বল|সদৃশ\s*বল|অসদৃশ\s*সমান্তরাল|ভ্রামক|বলত্রয়|যুগল\s*বল|ভারসাম্য|আড়াআড়ি\s*সুতোর|কপিকল|দুইটি\s*রশি|রশির\s*টান/i,
      /statics|lami|equilibrium\s*of\s*forces|concurrent|like\s*parallel|couple|\\frac\{P\}\{\\sin\s*\\alpha\}/i
    ], 1.25],
    ['উচ্চতর গণিত', '২য় পত্র', 'সমতলে বস্তুকণার গতি', [
      /সমতলে\s*বস্তুকণার\s*গতি|বৃহত্তম\s*পাল্লা|বিচরণকাল|নিক্ষেপণ\s*কোণ|ভূমি\s*হতে.*নিক্ষেপ|উল্লম্ব\s*নিক্ষেপ|বেগে.*নিক্ষেপ/i,
      /motion\s*in\s*a\s*plane/i
    ], 1.1],
    ['উচ্চতর গণিত', '২য় পত্র', 'বিস্তার পরিমাপ ও সম্ভাবনা', [
      /সম্ভাবনা|ভেদাঙ্ক|পরিমিত\s*ব্যবধান|গড়\s*ব্যবধান|বিভেদাঙ্ক|মুদ্রা|ছক্কা|তাস|নমুনাক্ষেত্র|শর্তাধীন\s*সম্ভাবনা|বর্জনশীল/i,
      /probability|variance|standard\s*deviation|mean\s*deviation|dice|coin|card|conditional\s*probability|P\(A\\cup\s*B\)|P\(A\|B\)/i
    ], 1.25],

    // ==================== BIOLOGY ====================
    ['জীববিজ্ঞান', '১ম পত্র', 'উদ্ভিদবিজ্ঞান', [
      /কোষ|মাইটোকন্ড্রিয়া|রাইবোজোম|ক্লোরোপ্লাস্ট|মাইটোসিস|মিয়োসিস|সালোকসংশ্লেষণ|শ্বসন|এনজাইম|টিস্যু|ব্রায়োফাইটা|টেরিডোফাইটা|নগ্নবীজী|আবৃতবীজী|ডিএনএ|আরএনএ|DNA|RNA/i
    ], 1.2],
    ['জীববিজ্ঞান', '২য় পত্র', 'প্রাণীবিজ্ঞান', [
      /ফুসফুস|টাইডাল\s*ভলিউম|রক্ত|হৃৎপিণ্ড|কিডনি|নেফ্রন|নিউরন|হরমোন|পরিপাক|শ্বাস[\s\-]*প্রশ্বাস|হাইড্রা|ঘাসফড়িং|রুই\s*মাছ|জিনতত্ত্ব|মেন্ডেল|রক্তকণিকা|হিমোগ্লোবিন|ভাইটাল\s*ক্যাপাসিটি/i
    ], 1.25]
  ];

  function scoreRule(text, regexes) {
    let hits = 0;
    for (let i = 0; i < regexes.length; i++) {
      const rx = regexes[i];
      const g = new RegExp(rx.source, rx.flags.includes('g') ? rx.flags : rx.flags + 'g');
      const m = text.match(g);
      if (m && m.length) hits += Math.min(4, m.length);
    }
    return hits;
  }

  function classifyQuestion(rawQ) {
    const q = rawQ && typeof rawQ === 'object' ? rawQ : {};
    const stem = String(q.stem || q.question || '');
    const opts = Array.isArray(q.options) ? q.options.map((o) => (typeof o === 'string' ? o : (o && o.text) || '')).join(' ') : '';
    const formulas = Array.isArray(q.formulas) ? q.formulas.join(' ') : '';
    const concepts = Array.isArray(q.concepts) ? q.concepts.join(' ') : '';
    const qTypes = Array.isArray(q.questionTypes) ? q.questionTypes.join(' ') : '';
    const exp = typeof q.explanation === 'string'
      ? q.explanation
      : (q.explanation ? [q.explanation.mainFormula || '', q.explanation.warning || '', q.explanation.fullText || ''].join(' ') : '');

    const scored = [];
    for (let i = 0; i < RULES.length; i++) {
      const [subject, paper, chapter, rxs, boost] = RULES[i];
      const rawScore =
        scoreRule(stem, rxs) * 3.0 +
        scoreRule(formulas, rxs) * 2.4 +
        scoreRule(concepts, rxs) * 2.2 +
        scoreRule(qTypes, rxs) * 2.0 +
        scoreRule(opts, rxs) * 1.3 +
        scoreRule(exp, rxs) * 0.9;
      if (rawScore > 0) {
        scored.push({ subject, paper, chapter, score: +(rawScore * (boost || 1)).toFixed(2) });
      }
    }

    // ==================== FULL-CONTEXT DISAMBIGUATION LAYER ====================
    // Prevents single-word leaks (e.g. "সাম্যাবস্থা" -> statics, "সরলরেখা" -> coord geo, "ব্যাস" -> circle, "pnp" -> pH)
    const fullCtx = [stem, opts, formulas, concepts, qTypes, exp].join(' ');
    const bump = (subj, paper, ch, add) => {
      let entry = scored.find((x) => x.subject === subj && x.chapter === ch);
      if (entry) entry.score = +(entry.score + add).toFixed(2);
      else scored.push({ subject: subj, paper, chapter: ch, score: +add.toFixed(2) });
    };
    const dampen = (subj, ch, factor) => {
      for (let i = 0; i < scored.length; i++) {
        if (scored[i].subject === subj && (!ch || scored[i].chapter === ch)) {
          scored[i].score = +(scored[i].score * factor).toFixed(2);
        }
      }
    };

    // 1) Chemical Equilibrium / First-Order Kinetics strictly beat Math Statics / Straight Line
    if (/\\rightleftharpoons|⇌|CaCO_?3|লা[\s\-]*শাতেলিয়ার|বিক্রিয়া.*সাম্যাবস্থা|সাম্যাবস্থা.*(?:চাপ|তাপ|মোল|\batm\b)/i.test(fullCtx)) {
      bump('রসায়ন', '১ম পত্র', 'রাসায়নিক পরিবর্তন', 14);
      dampen('উচ্চতর গণিত', 'স্থিতিবিদ্যা', 0.15);
    }
    if (/প্রথম\s*ক্রম|দ্বিতীয়\s*ক্রম|শূন্য\s*ক্রম|বিক্রিয়ার\s*(?:হার|ক্রম)|\\ln\s*\[A\]|\[A\]_?0|আরহেনিয়াস/i.test(fullCtx)) {
      bump('রসায়ন', '১ম পত্র', 'রাসায়নিক পরিবর্তন', 15);
      dampen('উচ্চতর গণিত', 'সরলরেখা', 0.12);
    }
    // 2) Physics Young's modulus / wire diameter strictly beat Math Circle
    if (/ইয়ং|তারকে\s*ঝুলিয়ে|একটি\s*তারের|তারের\s*(?:দৈর্ঘ্য|ব্যাস)|পীড়ন|বিকৃতি|\bY\s*=\s*\d/.test(fullCtx)) {
      bump('পদার্থবিজ্ঞান', '১ম পত্র', 'পদার্থের গাঠনিক ধর্ম', 14);
      dampen('উচ্চতর গণিত', 'বৃত্ত', 0.1);
    }
    // 3) Physics Gravity strictly beats Math Circle ("ব্যাসার্ধ")
    if (/গ্রহের\s*ভর|পৃথিবীর\s*(?:ভর|ব্যাসার্ধ|কেন্দ্রে)|অভিকর্ষজ?\s*ত্বরণ|মহাকর্ষ|কৃত্রিম\s*উপগ্রহ/i.test(fullCtx)) {
      bump('পদার্থবিজ্ঞান', '১ম পত্র', 'মহাকর্ষ ও অভিকর্ষ', 12);
      dampen('উচ্চতর গণিত', 'বৃত্ত', 0.1);
    }
    // 4) Physics River-Boat & 3-force equilibrium strictly beat Math Plane Motion
    if (/নদীর\s*প্রস্থ|স্রোতের\s*বেগ|মাঝি|নৌকা\s*চালিয়ে|আড়াআড়িভাবে\s*নদী/i.test(fullCtx)) {
      bump('পদার্থবিজ্ঞান', '১ম পত্র', 'ভেক্টর', 14);
      dampen('উচ্চতর গণিত', 'সমতলে বস্তুকণার গতি', 0.15);
    }
    if (/ভারী\s*বস্তুকে\s*শূন্যে\s*স্থির|আনুভূমিক.*বস্তু.*স্থির/i.test(fullCtx)) {
      bump('পদার্থবিজ্ঞান', '১ম পত্র', 'ভেক্টর', 10);
      dampen('উচ্চতর গণিত', null, 0.25);
    }
    if (/লব্ধি.*দ্বিগুণ|দ্বিগুণ\s*করলে\s*লব্ধি|বলের\s*সামান্তরিক/.test(fullCtx)) {
      bump('উচ্চতর গণিত', '২য় পত্র', 'স্থিতিবিদ্যা', 10);
    }
    // 5) Physics Photoelectric / Relativistic velocity addition strictly beat Math Straight Line / Plane Motion
    if (/ফটোতড়িৎ|আলোকতড়িৎ|কার্যাপেক্ষক|আপতিত\s*আলোর\s*কম্পাঙ্ক|প্ল্যাঙ্কের/i.test(fullCtx)) {
      bump('পদার্থবিজ্ঞান', '২য় পত্র', 'আধুনিক পদার্থবিজ্ঞানের সূচনা', 15);
      dampen('উচ্চতর গণিত', 'সরলরেখা', 0.12);
    }
    if (/বেগ\s*সংযো[গজ].*আপেক্ষিক|লরেঞ্জ/i.test(fullCtx)) {
      bump('পদার্থবিজ্ঞান', '২য় পত্র', 'আধুনিক পদার্থবিজ্ঞানের সূচনা', 14);
      dampen('উচ্চতর গণিত', 'সমতলে বস্তুকণার গতি', 0.1);
    }
    // 6) Physics Transistor / Diode strictly beat Chemistry
    if (/ট্রানজিস্টর|\bpnp\b|\bnpn\b|ডায়োড|p-n\s*জাংশন|ডিপ্লিশন/i.test(fullCtx)) {
      bump('পদার্থবিজ্ঞান', '২য় পত্র', 'সেমিকন্ডাক্টর ও ইলেকট্রনিক্স', 15);
      dampen('রসায়ন', null, 0.15);
    }
    // 7) Physics Ideal Gas (PV = nRT with atm & L & g)
    if (/\batm\b/i.test(fullCtx) && /\b\d+\s*(?:\\text\{\s*L\s*\}|L\b)/.test(fullCtx) && /PV\s*=|wRT\/PV|0\.0821|মোলার\s*ভর|পাত্রে/i.test(fullCtx) && !/বিক্রিয়|সাম্য|টাইট্রেশন|মোলারিটি/.test(fullCtx)) {
      bump('পদার্থবিজ্ঞান', '১ম পত্র', 'আদর্শ গ্যাস ও গতিতত্ত্ব', 11);
      dampen('রসায়ন', 'গুণগত রসায়ন', 0.2);
    }
    // 8) Chemistry Visible Spectrum color lookup from nm wavelength (NOT Physics photon-energy comparison!)
    if (/\d+\s*(?:\\text\{\s*nm\s*\}|nm\b)/i.test(stem) && /(?:রং|রঙ|বর্ণ)/i.test(stem)) {
      bump('রসায়ন', '১ম পত্র', 'গুণগত রসায়ন', 14);
      dampen('পদার্থবিজ্ঞান', 'পর্যাবৃত্ত গতি', 0.1);
      dampen('পদার্থবিজ্ঞান', 'তরঙ্গ', 0.2);
    }
    if (/কোন\s*বর্ণের\s*তরঙ্গ(?:টির)?\s*শক্তি|তরঙ্গটির\s*শক্তি/.test(stem)) {
      bump('পদার্থবিজ্ঞান', '২য় পত্র', 'আধুনিক পদার্থবিজ্ঞানের সূচনা', 14);
      dampen('রসায়ন', null, 0.2);
    }

    scored.sort((a, b) => b.score - a.score);
    if (!scored.length) {
      return { topics: [], confidence: 0, scores: [] };
    }

    const top = scored[0];
    const topics = [{
      subject: top.subject,
      paper: top.paper,
      chapter: top.chapter,
      subtopic: '',
      canonicalPath: `${top.subject} > ${top.paper} > ${top.chapter}`
    }];

    // Allow secondary topic ONLY if genuinely strong cross-chapter signal
    if (scored.length > 1) {
      const second = scored[1];
      if (second.score >= Math.max(4.5, top.score * 0.62) && (second.chapter !== top.chapter || second.subject !== top.subject)) {
        topics.push({
          subject: second.subject,
          paper: second.paper,
          chapter: second.chapter,
          subtopic: '',
          canonicalPath: `${second.subject} > ${second.paper} > ${second.chapter}`
        });
      }
    }

    const confidence = Math.min(0.99, +(top.score / (top.score + 3.5)).toFixed(2));
    return { topics, confidence, scores: scored.slice(0, 4) };
  }

  function classifyBatch(list, opts) {
    const overwrite = Boolean(opts && opts.overwrite);
    let classified = 0;
    let unchanged = 0;
    let untagged = 0;
    const questions = (list || []).map((raw) => {
      const hasExisting = Array.isArray(raw && raw.topics) && raw.topics.some((t) => t && (t.subject || t.chapter));
      if (hasExisting && !overwrite) {
        // Still normalize existing subject/paper names cleanly!
        const normTopics = raw.topics.map((t) => {
          const s = normalizeSubject(t.subject);
          const p = normalizePaper(t.paper);
          const c = String(t.chapter || '').trim();
          const sub = String(t.subtopic || t.topic || '').trim();
          return { subject: s, paper: p, chapter: c, subtopic: sub, canonicalPath: [s, p, c, sub].filter(Boolean).join(' > ') };
        });
        unchanged++;
        return Object.assign({}, raw, { topics: normTopics });
      }
      const res = classifyQuestion(raw);
      if (res.topics.length) {
        classified++;
        return Object.assign({}, raw, { topics: res.topics, topicConfidence: res.confidence, autoTagged: true });
      }
      untagged++;
      return raw;
    });
    return { questions, classified, unchanged, untagged };
  }

  root.PallaTopicClassifier = {
    normalizeSubject,
    normalizePaper,
    classifyQuestion,
    classifyBatch,
    RULES_COUNT: RULES.length
  };
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
