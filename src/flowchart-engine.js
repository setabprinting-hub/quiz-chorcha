/* Palla Flowchart Engine (v74)
 * - Unified schema adapter: groups[].subs[[{r,p,n}]] AND branches[].steps[{reagent,product,name}]
 * - Single visual .ft-tree renderer shared across Dashboard (#view-flow), PC Hover Peek, and Click Drawer/Modal
 * - Expanded curated library across Chemistry, Physics & Higher Math (zero "0 Math / 1 Physics" gap!)
 * - Strict subject-scoped, boundary-safe topic matching (eliminates "ফেনল" matching "ফেনলফথ্যালিন" & explanation bleed!)
 */
(function () {
  'use strict';

  const esc = (s) => (window.PallaQBEngine?.escapeHtml
    ? window.PallaQBEngine.escapeHtml(s)
    : String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  const fmtCell = (s) => {
    const t = String(s == null ? '' : s).trim();
    if (!t) return '';
    if (window.PallaQBEngine?.renderRichMathInline && /[\$\\]/.test(t)) {
      return window.PallaQBEngine.renderRichMathInline(t);
    }
    return esc(t);
  };

  function inferSubject(fc) {
    const s = String(fc?.subject || '').toLowerCase().trim();
    if (/math|গণিত|উচ্চতর/.test(s)) return 'math';
    if (/phys|পদার্থ/.test(s)) return 'physics';
    if (/chem|রসায়ন/.test(s)) return 'chemistry';
    const hay = `${fc?.id || ''} ${fc?.title || ''} ${fc?.root || ''} ${fc?.chapter || ''}`.toLowerCase();
    if (/ম্যাট্রিক্স|নির্ণায়ক|সরলরেখা|বৃত্ত|বিন্যাস|সমাবেশ|ত্রিকোণমিতি|লিমিট|অন্তরীকরণ|যোগজীকরণ|জটিল|বহুপদী|কনিক|পরাবৃত্ত|উপবৃত্ত|অধিবৃত্ত|ভেক্টর.*গুণন|সম্ভাবনা|sin|cos|tan|matrix|limit|integral|conic|prob|poly|complex/.test(hay) && !/টর্ক|বলবিদ্যা|গতিবিদ্যা|বেগ/.test(hay)) {
      return 'math';
    }
    if (/স্মগ|cfc|ওজোন|রাসায়নিক|ফ্যারাডে|প্রলেপন|ইলেকট্রো|তড়িৎ\s*রসায়ন|টাইট্রেশন|বাফার|দ্রাব্যতা|অধঃক্ষেপ|জারণ|বিজারণ|সাম্যাবস্থা|অ্যাসিড|এসিড|ক্ষার|অ্যালডিহাইড|কিটোন|ফেনল|ডায়াজোনিয়াম|বেনজিন|টলুইন|প্রোপিন|ভিনেগার|ওজোনোলাইসিস|ক্যানিজারো|গ্রিগনার্ড|সংকরায়ন|sn1|sn2|প্রোটিন|বজ্রপাত|বর্ষা/i.test(hay)) {
      return 'chemistry';
    }
    if (/গতিবিদ্যা|প্রক্ষেপক|বলবিদ্যা|ঘর্ষণ|ব্যাংকিং|কাজ|শক্তি|ক্ষমতা|মহাকর্ষ|উপগ্রহ|পর্যাবৃত্ত|দোলক|তরঙ্গ|ডপলার|তাপগতি|কার্নো|স্থির\s*তড়িৎ|ধারক|চল\s*তড়িৎ|কার্শফ|হুইটস্টোন|চৌম্বক|আবেশ|ট্রান্সফরমার|আলোক|লেন্স|ব্যতিচার|আধুনিক|বোর|তেজস্ক্রিয়|অর্ধায়ু|ফটোইলেকট্রিক|কুলম্ব|ohm|carnot|lens|ydse|bohr|doppler|projectile|shm|kirchhoff/.test(hay)) {
      return 'physics';
    }
    return 'chemistry';
  }

  function normalizeFlowchart(raw, idx) {
    if (!raw || typeof raw !== 'object') return null;
    const id = String(raw.id || `fc_custom_${idx || 0}`).trim();
    const title = String(raw.title || 'ফ্লো চার্ট').trim();
    const root = String(raw.root || title).trim();
    const sub = String(raw.sub || raw.chapter || '').trim();
    const groups = [];

    if (Array.isArray(raw.groups) && raw.groups.length) {
      raw.groups.forEach((g) => {
        if (!g) return;
        const subs = Array.isArray(g.subs) ? g.subs.map((ch) => {
          const arr = Array.isArray(ch) ? ch : [ch];
          return arr.filter(Boolean).map((st) => ({
            r: String(st.r != null ? st.r : (st.reagent || st.cond || st.condition || '')).trim(),
            p: String(st.p != null ? st.p : (st.product || st.result || st.formula || st.out || '')).trim(),
            n: String(st.n != null ? st.n : (st.name || st.note || st.desc || '')).trim()
          })).filter((s) => s.r || s.p || s.n);
        }).filter((ch) => ch.length) : [];
        groups.push({ label: String(g.label || g.name || 'শাখা').trim(), subs });
      });
    } else if (Array.isArray(raw.branches) && raw.branches.length) {
      raw.branches.forEach((b) => {
        if (!b) return;
        const stepsRaw = Array.isArray(b.steps) ? b.steps : [];
        // Support multi-step chain inside a branch OR parallel items
        const chain = stepsRaw.filter(Boolean).map((st) => ({
          r: String(st.r != null ? st.r : (st.reagent || st.cond || st.condition || '')).trim(),
          p: String(st.p != null ? st.p : (st.product || st.result || st.formula || st.out || '')).trim(),
          n: String(st.n != null ? st.n : (st.name || st.note || st.desc || '')).trim()
        })).filter((s) => s.r || s.p || s.n);
        groups.push({
          label: String(b.label || b.name || 'ধাপ').trim(),
          subs: chain.length ? [chain] : []
        });
      });
    }

    return {
      ...raw,
      id,
      title,
      root,
      sub,
      subject: inferSubject(raw),
      paper: raw.paper ? String(raw.paper) : '',
      chapter: String(raw.chapter || '').trim(),
      groups,
      formulaIds: Array.isArray(raw.formulaIds) ? raw.formulaIds.slice() : [],
      questionIds: Array.isArray(raw.questionIds) ? raw.questionIds.slice() : [],
      isDefault: Boolean(raw.isDefault),
      isOwn: Boolean(raw.isOwn)
    };
  }

  /* ---- Expanded Curated Flowchart Library (Chemistry + Physics + Higher Math) ---- */
  const EXPANDED_FLOWCHARTS = [
    /* ================= CHEMISTRY ================= */
    {
      id: 'fc_titration_indicators', isDefault: true, subject: 'chemistry', paper: '2', chapter: 'পরিমাণগত রসায়ন',
      title: 'অম্ল-ক্ষার টাইট্রেশন ও নির্দেশক নির্বাচন',
      root: 'টাইট্রেশন (pH সীমা)',
      sub: 'নির্দেশক বাছাই বৃক্ষ',
      rx: /(?:টাইট্রেশন|নির্দেশক|ফেনলফথ্যালিন|মিথাইল\s*অরেঞ্জ|মিথাইল\s*রেড|সমাপ্তি\s*বিন্দু|তুল্যতা\s*বিন্দু|অম্ল[\s\-–]+ক্ষার)/i,
      groups: [
        { label: 'তীব্র অম্ল + তীব্র ক্ষার', subs: [[{ r: 'তুল্যতা pH ≈ ৭ (সীমা ৩–১১)', p: 'যেকোনো সাধারণ নির্দেশক', n: 'ফেনলফথ্যালিন / মিথাইল অরেঞ্জ / ব্রোমোথাইমল ব্লু' }]] },
        { label: 'দুর্বল অম্ল + তীব্র ক্ষার', subs: [[{ r: 'লবণ ক্ষারীয় (pH > ৭)', p: 'ফেনলফথ্যালিন (8.2–10.0)', n: 'বর্ণহীন → গোলাপি (উদাহরণ: CH₃COOH + NaOH)' }]] },
        { label: 'তীব্র অম্ল + দুর্বল ক্ষার', subs: [[{ r: 'লবণ অম্লীয় (pH < ৭)', p: 'মিথাইল অরেঞ্জ (3.1–4.4) / রেড', n: 'হলুদ → লাল/গোলাপি (উদাহরণ: HCl + NH₄OH)' }]] },
        { label: 'দুর্বল অম্ল + দুর্বল ক্ষার', subs: [[{ r: 'হঠাৎ pH লাফ নেই', p: 'কোনো সাধারণ নির্দেশক নয়', n: 'pH মিটার বা পরিবাহিতা পদ্ধতি ব্যবহার্য' }]] }
      ]
    },
    {
      id: 'fc_buffer_ph', isDefault: true, subject: 'chemistry', paper: '1', chapter: 'রাসায়নিক পরিবর্তন',
      title: 'বাফার দ্রবণ ও pH নির্ণয় সিদ্ধান্ত বৃক্ষ',
      root: 'দ্রবণে [অ্যাসিড/ক্ষার]',
      sub: 'pH / pOH ফ্লো',
      rx: /(?:বাফার|হেন্ডারসন|pK_?a|pK_?b|pH\s*নির্ণয়|অস্ওয়াল্ড|লঘুকরণ)/i,
      groups: [
        { label: 'অম্লীয় বাফার', subs: [[{ r: 'দুর্বল এসিড + লবণ', p: 'pH = pKa + log([লবণ]/[এসিড])', n: 'সর্বোচ্চ ক্রিয়া: [লবণ]=[এসিড]' }]] },
        { label: 'ক্ষারীয় বাফার', subs: [[{ r: 'দুর্বল ক্ষার + লবণ', p: 'pOH = pKb + log([লবণ]/[ক্ষার])', n: 'pH = 14 − pOH (25°C)' }]] },
        { label: 'তীব্র এসিড/ক্ষার', subs: [[{ r: 'সম্পূর্ণ বিয়োজন', p: 'pH = −log[H⁺] বা 14 + log[OH⁻]', n: 'লঘু হলে (<10⁻⁶ M) পানির 10⁻⁷ যোগ!' }]] }
      ]
    },
    {
      id: 'fc_ksp_precip', isDefault: true, subject: 'chemistry', paper: '1', chapter: 'গুণগত রসায়ন',
      title: 'দ্রাব্যতা গুণফল (Ksp) ও অধঃক্ষেপ শর্ত',
      root: 'Kip বনাম Ksp',
      sub: 'গুণগত রসায়ন',
      rx: /(?:দ্রাব্যতা|K_?\{?sp\}?|K_?\{?ip\}?|অধঃক্ষেপ|সমআয়ন)/i,
      groups: [
        { label: 'অসম্পৃক্ত দ্রবণ', subs: [[{ r: 'Kip < Ksp', p: 'অধঃক্ষেপ পড়বে না', n: 'আরও দ্রব দ্রবীভূত হবে' }]] },
        { label: 'সম্পৃক্ত সাম্যাবস্থা', subs: [[{ r: 'Kip = Ksp', p: 'ঠিক সম্পৃক্ত অবস্থা', n: 'দ্রাব্যতা: AxBy → xˣ·yʸ·S^(x+y)' }]] },
        { label: 'অতিপৃক্ত / অধঃক্ষেপ', subs: [[{ r: 'Kip > Ksp', p: 'অধঃক্ষেপ পড়বে ✓', n: 'সমআয়ন যোগে দ্রাব্যতা আরও কমে' }]] }
      ]
    },
    {
      id: 'fc_acid_strength', isDefault: true, subject: 'chemistry', paper: '1', chapter: 'মৌলের পর্যায়বৃত্ত ধর্ম',
      title: 'অম্লের শক্তিমাত্রা ও পর্যায়বৃত্ত ক্রম',
      root: 'এসিডের তীব্রতা তুলনা',
      sub: 'HSC ও BUET ক্রম',
      rx: /(?:তীব্র\s*এসিড|শক্তিমাত্রা\s*ক্রম|অক্সো[\s\-]?এসিড|হাইড্রাসিড|HClO_?4|জারণ\s*মান.*অম্ল|অম্লত্বের\s*ক্রম)/i,
      groups: [
        { label: 'অক্সো-এসিড', subs: [[{ r: 'কেন্দ্রীয় পরমাণুর জারণ মান ↑', p: 'HClO₄(+7) > H₂SO₄(+6) > HNO₃(+5)', n: 'আকার ছোট ও তড়িৎঋণাত্মকতা ↑ হলে আরও তীব্র' }]] },
        { label: 'হ্যালোজেন হাইড্রাসিড', subs: [[{ r: 'বন্ধন দৈর্ঘ্য ↑, শক্তি ↓', p: 'HI > HBr > HCl > HF', n: 'জলীয় দ্রবণে H⁺ দ্রুত ত্যাগ করে' }]] },
        { label: 'পর্যায়/গ্রুপ অক্সাইড', subs: [[{ r: 'বাম → ডানে (পর্যায়)', p: 'ক্ষারীয় → উভধর্মী → অম্লীয়', n: 'Al₂O₃, ZnO, SnO উভধর্মী' }]] }
      ]
    },
    {
      id: 'fc_le_chatelier', isDefault: true, subject: 'chemistry', paper: '1', chapter: 'রাসায়নিক পরিবর্তন',
      title: 'লা-শাতেলিয়ার নীতি (সাম্যাবস্থার সরণ)',
      root: 'উভমুখী বিক্রিয়া ⇌',
      sub: 'চাপ • তাপ • ঘনমাত্রা',
      rx: /(?:লা[\s\-]?শাতেলিয়ার|সাম্যাবস্থা.*(?:চাপ|তাপমাত্রা|ঘনমাত্রা)|Δn\s*[><=]|তাপোৎপাদী|তাপহারী|Kp.*Kc)/i,
      groups: [
        { label: 'চাপ বৃদ্ধি (Δn ≠ 0)', subs: [[{ r: 'P ↑ করলে', p: 'কম মোল গ্যাসের দিকে সরণ', n: 'Δn = 0 হলে চাপের প্রভাব নেই' }]] },
        { label: 'তাপমাত্রা বৃদ্ধি', subs: [[{ r: 'T ↑ করলে', p: 'তাপহারী (ΔH > 0) দিকে সরণ', n: 'K এর মান একমাত্র T-তেই বদলায়' }]] },
        { label: 'প্রভাবক যোগ', subs: [[{ r: 'Ea হ্রাস করে', p: 'সাম্যের অবস্থান অপরিবর্তিত', n: 'সম্মুখ ও পশ্চাৎ উভয় হার সমান বাড়ে' }]] }
      ]
    },
    {
      id: 'fc_sn1_sn2', isDefault: true, subject: 'chemistry', paper: '2', chapter: 'জৈব রসায়ন',
      title: 'SN1 বনাম SN2 প্রতিস্থাপন সিদ্ধান্ত বৃক্ষ',
      root: 'R−X + Nu⁻',
      sub: 'কেন্দ্রাকর্ষী প্রতিস্থাপন',
      rx: /(?:S_?N1|S_?N2|নিউক্লিওফিলিক\s*প্রতিস্থাপন|কার্বোক্যাটায়ন|ওয়ালডেন|রেসিমিক)/i,
      groups: [
        { label: 'SN1 (এক-আণবিক)', subs: [[{ r: '3° > 2° > 1° • পোলার প্রোটিক', p: '২ ধাপ • কার্বোক্যাটায়ন', n: 'রেসিমিক মিশ্রণ (±), হার = k[RX]' }]] },
        { label: 'SN2 (দ্বি-আণবিক)', subs: [[{ r: 'CH₃X > 1° > 2° • অ্যাপ্রোটিক', p: '১ ধাপ • অবস্থান্তর অবস্থা', n: 'ওয়ালডেন ইনভার্শন, হার = k[RX][Nu⁻]' }]] }
      ]
    },
    {
      id: 'fc_hybridization', isDefault: true, subject: 'chemistry', paper: '1', chapter: 'রাসায়নিক বন্ধন',
      title: 'সংকরায়ন ও অণুর আকৃতি নির্ণয় (VSEPR)',
      root: 'X = ½(V + M − C + A)',
      sub: 'জ্যামিতি ও বন্ধন কোণ',
      rx: /(?:সংকরায়ন|VSEPR|বন্ধন\s*কোণ|sp\^?[23]|মুক্তজোড়|অণুর\s*আকৃতি)/i,
      groups: [
        { label: 'X = 2 (sp)', subs: [[{ r: '0 মুক্তজোড়', p: 'সরলরৈখিক • 180°', n: 'BeCl₂, CO₂, C₂H₂' }]] },
        { label: 'X = 3 (sp²)', subs: [[{ r: '0 মুক্তজোড়', p: 'ত্রিভুজাকার সমতল • 120°', n: 'BF₃, C₂H₄' }], [{ r: '1 মুক্তজোড়', p: 'কৌণিক (V-আকৃতি)', n: 'SO₂' }]] },
        { label: 'X = 4 (sp³)', subs: [[{ r: '0 মুক্তজোড়', p: 'চতুস্তলকীয় • 109.5°', n: 'CH₄, CCl₄' }], [{ r: '1 lp / 2 lp', p: 'পিরামিডীয় (107°) / V (104.5°)', n: 'NH₃ / H₂O' }]] }
      ]
    },

    /* ================= PHYSICS ================= */
    {
      id: 'fc_phys_kinematics', isDefault: true, subject: 'physics', paper: '1', chapter: 'গতিবিদ্যা',
      title: 'গতিবিদ্যা ও প্রক্ষেপক সূত্র বাছাই বৃক্ষ',
      root: 'ত্বরণ / প্রক্ষেপণ',
      sub: 'পদার্থবিজ্ঞান ১ম পত্র',
      rx: /(?:প্রক্ষেপক|প্রাস|পাল্লা|বিচরণকাল|সর্বোচ্চ\s*উচ্চতা|নদী.*নৌকা|স্রোতের\s*বেগ|গতির\s*সমীকরণ|সুষম\s*ত্বরণ)/i,
      groups: [
        { label: 'একমাত্রিক সুষম ত্বরণ', subs: [[{ r: 't নেই → v²=u²+2as', p: 's নেই → v=u+at', n: 'v নেই → s=ut+½at²' }]] },
        { label: 'প্রক্ষেপক (দ্বিমাত্রিক)', subs: [[{ r: 'অনুভূমিক ux=u cosα', p: 'H = u²sin²α/(2g)', n: 'T = 2u sinα/g • R = u²sin2α/g' }], [{ r: 'সর্বোচ্চ পাল্লা', p: 'α = 45° → Rmax = u²/g', n: 'একই R-এর জন্য α ও (90°−α)' }]] },
        { label: 'নদী-নৌকা পারাপার', subs: [[{ r: 'ন্যূনতম সময়', p: 'স্রোতের সাথে 90° • t = d/v', n: 'স্রোতের বিপরীতে সরণ = u·t' }], [{ r: 'ন্যূনতম দূরত্ব', p: 'cosα = −u/v', n: 'লব্ধি বেগ = √(v²−u²)' }]] }
      ]
    },
    {
      id: 'fc_phys_newton', isDefault: true, subject: 'physics', paper: '1', chapter: 'নিউটনিয়ান বলবিদ্যা',
      title: 'বলবিদ্যা, ঘর্ষণ ও রাস্তার ব্যাংকিং ফ্লো',
      root: 'ΣF = ma / Στ = Iα',
      sub: 'রৈখিক ও ঘূর্ণন গতি',
      rx: /(?:ব্যাংকিং|কেন্দ্রমুখী|ঘর্ষণ|জড়তার\s*ভ্রামক|টর্ক|কৌণিক\s*ভরবেগ|রকেট|লিফট|পুলি)/i,
      groups: [
        { label: 'ব্যাংকিং ও বাঁক নেওয়া', subs: [[{ r: 'ঘর্ষণবিহীন বাঁক', p: 'tanθ = v²/(rg)', n: 'সর্বোচ্চ নিরাপদ বেগ: v = √(μrg) (সমতল)' }]] },
        { label: 'ঘূর্ণন গতিবিদ্যা', subs: [[{ r: 'লম্ব ও সমান্তরাল অক্ষ', p: 'I = Icm + Md²', n: 'টর্ক τ = r×F = Iα • L = Iω' }]] },
        { label: 'রৈখিক বল ও ভরবেগ', subs: [[{ r: 'সংরক্ষণশীল সংঘর্ষ', p: 'm₁u₁+m₂u₂ = m₁v₁+m₂v₂', n: 'স্থিতিস্থাপক হলে গতিশক্তিও সংরক্ষিত' }]] }
      ]
    },
    {
      id: 'fc_phys_wep', isDefault: true, subject: 'physics', paper: '1', chapter: 'কাজ, শক্তি ও ক্ষমতা',
      title: 'কাজ, শক্তি ও কর্মদক্ষতা নির্ণয় ম্যাপ',
      root: 'W = F·s = ΔEk',
      sub: 'স্প্রিং • ক্ষমতা • দক্ষতা',
      rx: /(?:গতিশক্তি|বিভব\s*শক্তি|স্প্রিং|কর্মদক্ষতা|ক্ষমতা|কাজ[\s\-]শক্তি|পাম্প|কুয়া)/i,
      groups: [
        { label: 'গতিশক্তি ও ভরবেগ', subs: [[{ r: 'Ek = ½mv²', p: 'Ek = p² / (2m)', n: 'p দ্বিগুণ ⇒ Ek ৪ গুণ' }]] },
        { label: 'স্প্রিং ও কুয়া/পাম্প', subs: [[{ r: 'পরিবর্তনশীল বল', p: 'W = ½kx²', n: 'কুয়া অর্ধেক খালি: hcg = l/4' }]] },
        { label: 'ক্ষমতা ও দক্ষতা', subs: [[{ r: 'P = W/t = F·v', p: 'η = (Pout / Pin) × 100%', n: '1 HP = 746 W' }]] }
      ]
    },
    {
      id: 'fc_phys_grav', isDefault: true, subject: 'physics', paper: '1', chapter: 'মহাকর্ষ ও অভিকর্ষ',
      title: 'অভিকর্ষজ ত্বরণ (g) ও উপগ্রহ বেগ ম্যাপ',
      root: 'F = GMm / r²',
      sub: 'মুক্তিবেগ • কক্ষপথ',
      rx: /(?:মহাকর্ষ|অভিকর্ষ|মুক্তিবেগ|কৃত্রিম\s*উপগ্রহ|কেপলার|ভূস্থির|g.*উচ্চতা|g.*গভীরতা)/i,
      groups: [
        { label: 'g-এর পরিবর্তন', subs: [[{ r: 'উচ্চতায় h', p: "g' = g(R/(R+h))² ≈ g(1−2h/R)", n: 'গভীরতায়: g(1−h/R) • আহ্নিক: g−ω²Rcos²λ' }]] },
        { label: 'মুক্তিবেগ ও কক্ষপথ', subs: [[{ r: 'পৃষ্ঠ হতে মুক্তি', p: 've = √(2GM/R) = √(2gR)', n: 've = √2 × vo (11.2 km/s)' }]] },
        { label: 'কেপলারের ৩য় সূত্র', subs: [[{ r: 'পর্যায়কাল T', p: 'T² ∝ r³', n: 'ভূস্থির উপগ্রহ: T = 24 hr, h ≈ 36,000 km' }]] }
      ]
    },
    {
      id: 'fc_phys_shm', isDefault: true, subject: 'physics', paper: '1', chapter: 'পর্যাবৃত্ত গতি',
      title: 'সরল ছন্দিত স্পন্দন (SHM) ও দোলক বৃক্ষ',
      root: 'a = −ω²x',
      sub: 'দোলক • স্প্রিং • শক্তি',
      rx: /(?:সরল\s*দোলক|ছন্দিত\s*স্পন্দন|SHM|পর্যাবৃত্ত|সেকেন্ড\s*দোলক|দোলনকাল|সর্বোচ্চ\s*বেগ)/i,
      groups: [
        { label: 'বেগ, ত্বরণ ও সরণ', subs: [[{ r: 'x = A sin(ωt+δ)', p: 'v = ω√(A²−x²)', n: 'vmax = ωA (সাম্যাবস্থায়) • amax = ω²A (প্রান্তে)' }]] },
        { label: 'দোলনকাল T', subs: [[{ r: 'সরল দোলক', p: 'T = 2π√(L/g)', n: 'সেকেন্ড দোলক: T = 2s, L ≈ 0.993 m' }], [{ r: 'স্প্রিং দোলক', p: 'T = 2π√(m/k)', n: 'k শ্রেণিতে কমে, সমান্তরালে বাড়ে' }]] },
        { label: 'মোট শক্তি E', subs: [[{ r: 'E = ½kA²', p: 'Ek = ½k(A²−x²), Ep = ½kx²', n: 'Ek = Ep হয় x = ±A/√2 বিন্দুতে' }]] }
      ]
    },
    {
      id: 'fc_phys_wave', isDefault: true, subject: 'physics', paper: '1', chapter: 'তরঙ্গ',
      title: 'তরঙ্গ, বীট ও তীব্রতা লেভেল (dB) ফ্লো',
      root: 'v = fλ',
      sub: 'অগ্রগামী • স্থির • শব্দ',
      rx: /(?:অগ্রগামী\s*তরঙ্গ|স্থির\s*তরঙ্গ|শব্দ\s*তরঙ্গ|বীট|স্বরকম্প|ডেসিবেল|তীব্রতা\s*লেভেল|ডপলার|দশা\s*পার্থক্য|পথ\s*পার্থক্য|তরঙ্গ(?!দৈর্ঘ্য|মুখ|বেগ.*আলো))/i,
      groups: [
        { label: 'দশা ও পথ পার্থক্য', subs: [[{ r: 'Δφ = (2π/λ)Δx', p: 'গঠনমূলক: Δx = nλ', n: 'ধ্বংসাত্মক: Δx = (2n+1)λ/2' }]] },
        { label: 'বীট ও সুরেলা', subs: [[{ r: 'বীট সংখ্যা', p: 'N = |f₁ − f₂|', n: 'মোম লাগালে f ↓ • ঘষলে f ↑' }]] },
        { label: 'তীব্রতা ও ডেসিবেল', subs: [[{ r: 'β = 10 log(I/I₀)', p: 'I₀ = 10⁻¹² W/m²', n: 'I ১০ গুণ ⇒ β +10 dB' }]] }
      ]
    },
    {
      id: 'fc_phys_thermo', isDefault: true, subject: 'physics', paper: '2', chapter: 'তাপগতিবিদ্যা',
      title: 'তাপগতিবিদ্যা প্রক্রিয়া ও কার্নো চক্র',
      root: 'dQ = dU + dW',
      sub: 'পদার্থবিজ্ঞান ২য় পত্র',
      rx: /(?:তাপগতি|সমোষ্ণ|রুদ্ধতাপ|সমআয়তন|সমচাপ|কার্নো|এন্ট্রপি|কর্মদক্ষতা.*তাপ|PV\^?\\gamma)/i,
      groups: [
        { label: 'সমোষ্ণ (T = ধ্রুবক)', subs: [[{ r: 'dU = 0', p: 'dQ = dW = nRT ln(V₂/V₁)', n: 'PV = ধ্রুবক • ঢাল = −P/V' }]] },
        { label: 'রুদ্ধতাপীয় (dQ = 0)', subs: [[{ r: 'dU = −dW', p: 'PVᵞ = ধ্রুবক • TVᵞ⁻¹ = ধ্রুবক', n: 'ঢাল = −γ(P/V) — γ গুণ খাড়া!' }]] },
        { label: 'কার্নো ও এন্ট্রপি', subs: [[{ r: 'η = 1 − T₂/T₁', p: 'ΔS = ∫dQ/T', n: 'প্রত্যাবর্তী চক্রে ΔS = 0' }]] }
      ]
    },
    {
      id: 'fc_phys_electro', isDefault: true, subject: 'physics', paper: '2', chapter: 'স্থির তড়িৎ',
      title: 'স্থির তড়িৎ, ধারক সমবায় ও শক্তি',
      root: 'F = kq₁q₂ / r²',
      sub: 'ক্ষেত্র • বিভব • ধারক',
      rx: /(?:কুলম্ব|তড়িৎ\s*প্রাবল্য|তড়িৎ\s*বিভব|ধারক|ধারকত্ব|গাউস|ডাইইলেকট্রিক|সঞ্চিত\s*শক্তি.*ধারক)/i,
      groups: [
        { label: 'প্রাবল্য ও বিভব', subs: [[{ r: 'E = −dV/dr', p: 'ফাঁপা গোলকের ভেতর E = 0', n: 'V ভেতরে সর্বত্র পৃষ্ঠের সমান (kQ/R)' }]] },
        { label: 'ধারক সমবায়', subs: [[{ r: 'সমান্তরালে', p: 'Cp = C₁ + C₂', n: 'শ্রেণিতে: 1/Cs = 1/C₁ + 1/C₂' }]] },
        { label: 'সঞ্চিত শক্তি U', subs: [[{ r: 'U = ½CV²', p: 'U = Q²/(2C) = ½QV', n: 'V স্থির থাকলে U ∝ C • Q স্থির থাকলে U ∝ 1/C' }]] }
      ]
    },
    {
      id: 'fc_phys_current', isDefault: true, subject: 'physics', paper: '2', chapter: 'চল তড়িৎ',
      title: 'চল তড়িৎ: রোধ, শান্ট ও হুইটস্টোন ব্রিজ',
      root: 'V = IR • ΣI = 0',
      sub: 'কার্শফ • অ্যামিটার • ভোল্টমিটার',
      rx: /(?:ওহম|রোধ|শান্ট|হুইটস্টোন|কার্শফ|গ্যালভানোমিটার|অ্যামিটার|ভোল্টমিটার|মিটার\s*ব্রিজ)/i,
      groups: [
        { label: 'রোধের সমবায়', subs: [[{ r: 'শ্রেণি / সমান্তরাল', p: 'Rs = nR • Rp = R/n', n: "তার টেনে n গুণ ⇒ R' = n²R" }]] },
        { label: 'শান্ট ও রূপান্তর', subs: [[{ r: 'অ্যামিটার (সমান্তরাল)', p: 'S = G / (n−1)', n: 'ভোল্টমিটার (শ্রেণি): R = G(n−1)' }]] },
        { label: 'হুইটস্টোন সাম্যাবস্থা', subs: [[{ r: 'Ig = 0', p: 'P / Q = R / S', n: "৪র্থ বাহু ঠিক করতে শান্ট S' সমান্তরালে" }]] }
      ]
    },
    {
      id: 'fc_phys_optics', isDefault: true, subject: 'physics', paper: '2', chapter: 'জ্যামিতিক ও ভৌত আলোকবিজ্ঞান',
      title: 'লেন্স, প্রিজম ও ব্যতিচার (YDSE) ম্যাপ',
      root: 'আলোর প্রতিসরণ ও তরঙ্গ',
      sub: 'জ্যামিতিক + ভৌত আলো',
      rx: /(?:লেন্স|প্রিজম|ব্যতিচার|অপবর্তন|গ্রেটিং|ডোরা|YDSE|সমবর্তন|ব্রুস্টার|সংকট\s*কোণ)/i,
      groups: [
        { label: 'লেন্স ও ক্ষমতা', subs: [[{ r: '1/v + 1/u = 1/f', p: 'P = 1/f(m) (ডায়াপ্টার)', n: 'লেন্স নির্মাতা: 1/f = (μ−1)(1/r₁−1/r₂)' }]] },
        { label: 'ইয়ং দ্বি-চির (YDSE)', subs: [[{ r: 'ডোরা প্রস্থ Δx', p: 'Δx = λD / (2d)', n: 'n-তম উজ্জ্বল: nλD/a' }]] },
        { label: 'সমবর্তন ও অপবর্তন', subs: [[{ r: 'ব্রুস্টার সূত্র', p: 'μ = tan(θp)', n: 'গ্রেটিং: d sinθ = nλ' }]] }
      ]
    },
    {
      id: 'fc_phys_modern', isDefault: true, subject: 'physics', paper: '2', chapter: 'আধুনিক পদার্থবিজ্ঞান',
      title: 'কোয়ান্টাম, আলোকতড়িৎ ও তেজস্ক্রিয়তা বৃক্ষ',
      root: 'E = hf = hc/λ',
      sub: 'বোর • কম্পটন • অর্ধায়ু',
      rx: /(?:আলোকতড়িৎ|ফোটন|কার্যাপেক্ষক|কম্পটন|ডি[\s\-]?ব্রগলি|অর্ধায়ু|তেজস্ক্রিয়|গড়\s*আয়ু|বোর.*কক্ষ|ট্রানজিস্টর)/i,
      groups: [
        { label: 'আলোকতড়িৎ ক্রিয়া', subs: [[{ r: 'hf = φ + Kmax', p: 'Kmax = eV₀ = hc(1/λ−1/λ₀)', n: 'তীব্রতা ↑ ⇒ প্রবাহ ↑ (Kmax অপরিবর্তিত!)' }]] },
        { label: 'ডি-ব্রগলি ও কম্পটন', subs: [[{ r: 'λ = h/p = h/(mv)', p: 'Δλ = (h/m₀c)(1−cosφ)', n: 'φ = 180° হলে Δλmax = 0.048 Å' }]] },
        { label: 'তেজস্ক্রিয় ক্ষয়', subs: [[{ r: 'N = N₀e^(−λt)', p: 'T½ = ln2 / λ = 0.693/λ', n: 'গড় আয়ু τ = 1/λ = 1.44 T½' }]] }
      ]
    },

    /* ================= HIGHER MATH ================= */
    {
      id: 'fc_math_matrix', isDefault: true, subject: 'math', paper: '1', chapter: 'ম্যাট্রিক্স ও নির্ণায়ক',
      title: 'ম্যাট্রিক্স, বিপরীত ম্যাট্রিক্স ও নির্ণায়ক ফ্লো',
      root: 'A = [aij]',
      sub: 'উচ্চতর গণিত ১ম পত্র',
      rx: /(?:ম্যাট্রিক্স|নির্ণায়ক|ব্যতিক্রমী|বিপরীত\s*ম্যাট্রিক্স|adjoint|অ্যাডজয়েন্ট|ক্রেমার|সারি|কলাম)/i,
      groups: [
        { label: 'ব্যতিক্রমী ও বিপরীত', subs: [[{ r: '|A| = 0', p: 'ব্যতিক্রমী (A⁻¹ নেই)', n: '|A| ≠ 0 → A⁻¹ = adj(A)/|A|' }]] },
        { label: 'গুরুত্বপূর্ণ ডিটারমিন্যান্ট', subs: [[{ r: '|kA| = kⁿ|A|', p: '|adj(A)| = |A|ⁿ⁻¹', n: '|A⁻¹| = 1/|A| • (AB)⁻¹ = B⁻¹A⁻¹' }]] },
        { label: 'গুণনের শর্ত', subs: [[{ r: 'Am×n · Bn×p', p: 'ক্রম হবে m × p', n: 'সাধারণত AB ≠ BA' }]] }
      ]
    },
    {
      id: 'fc_math_line_circle', isDefault: true, subject: 'math', paper: '1', chapter: 'সরলরেখা ও বৃত্ত',
      title: 'সরলরেখা ও বৃত্ত সমীকরণ সিদ্ধান্ত বৃক্ষ',
      root: 'স্থানাঙ্ক জ্যামিতি',
      sub: 'ঢাল • লম্ব • স্পর্শক',
      rx: /(?:সরলরেখা|বৃত্ত|স্পর্শক|অভিলম্ব|কেন্দ্র.*ব্যাসার্ধ|লম্ব\s*দূরত্ব|ছেদবিন্দু|জ্যা|সাধারণ\s*স্পর্শক)/i,
      groups: [
        { label: 'সরলরেখা', subs: [[{ r: 'ঢাল m = tanθ', p: 'y = mx + c • x/a + y/b = 1', n: 'লম্ব: m₁m₂ = −1 • দূরত্ব: |ax₁+by₁+c|/√(a²+b²)' }]] },
        { label: 'বৃত্তের সাধারণ রূপ', subs: [[{ r: 'x²+y²+2gx+2fy+c=0', p: 'কেন্দ্র (−g, −f)', n: 'r = √(g²+f²−c) • x-ছেদ: 2√(g²−c)' }]] },
        { label: 'স্পর্শকের শর্ত', subs: [[{ r: 'কেন্দ্র → রেখার দূরত্ব', p: 'd = r ⇒ স্পর্শক', n: 'd < r ছেদক • d > r বাইরে' }]] }
      ]
    },
    {
      id: 'fc_math_trig', isDefault: true, subject: 'math', paper: '1', chapter: 'ত্রিকোণমিতি',
      title: 'ত্রিকোণমিতিক রূপান্তর ও ত্রিভুজ সূত্র ম্যাপ',
      root: 'sin • cos • tan',
      sub: 'সংযুক্ত কোণ ও সমাধান',
      rx: /(?:ত্রিকোণমিতি|সাইন\s*সূত্র|কোসাইন\s*সূত্র|sin\s*2|cos\s*2|tan⁻¹|সাধারণ\s*সমাধান|পরিবৃত্ত|অন্তর্বৃত্ত)/i,
      groups: [
        { label: 'দ্বিগুণ ও অর্ধকোণ', subs: [[{ r: 'sin2A = 2sinAcosA', p: 'cos2A = 1−2sin²A = 2cos²A−1', n: '1+cos2A = 2cos²A • 1−cos2A = 2sin²A' }]] },
        { label: 'ত্রিভুজের ধর্ম', subs: [[{ r: 'সাইন সূত্র', p: 'a/sinA = b/sinB = c/sinC = 2R', n: 'কোসাইন: cosA = (b²+c²−a²)/(2bc)' }]] },
        { label: 'বিপরীত ও সাধারণ সমাধান', subs: [[{ r: 'sinθ = sinα', p: 'θ = nπ + (−1)ⁿα', n: 'cosθ = cosα → 2nπ ± α' }]] }
      ]
    },
    {
      id: 'fc_math_limits', isDefault: true, subject: 'math', paper: '1', chapter: 'অন্তরীকরণ',
      title: 'লিমিট ও ৭ অনির্ণেয় রূপ সমাধান বৃক্ষ',
      root: 'lim x→a f(x)',
      sub: 'L’Hôpital • ধারা • প্রমিত',
      rx: /(?:লিমিট|অনির্ণেয়|অবিচ্ছিন্নতা|লা\s*হসপিটাল|L'Hôpital|e\^?x|lim_?)/i,
      groups: [
        { label: '0/0 বা ∞/∞ রূপ', subs: [[{ r: 'L’Hôpital নিয়ম', p: "lim f'(x) / g'(x)", n: 'অথবা উৎপাদক / অনুবন্ধী দিয়ে সরল' }]] },
        { label: '1^∞ রূপ', subs: [[{ r: 'f(x)^g(x) → 1^∞', p: 'e^(lim g(x)·[f(x)−1])', n: 'যেমন: (1 + k/x)^x → eᵏ' }]] },
        { label: 'প্রমিত ত্রিকোণমিতিক', subs: [[{ r: 'x → 0 (রেডিয়ানে!)', p: 'sin x/x = 1 • tan x/x = 1', n: '(1−cos x)/x² = ½' }]] }
      ]
    },
    {
      id: 'fc_math_diff', isDefault: true, subject: 'math', paper: '1', chapter: 'অন্তরীকরণ',
      title: 'অন্তরীকরণ কৌশল ও চরমমান (Max/Min) বৃক্ষ',
      root: 'dy / dx',
      sub: 'চেইন • লগ • চরমমান',
      rx: /(?:অন্তরজ|অন্তরীকরণ|গুরুমান|লঘুমান|সর্বোচ্চ\s*ক্ষেত্রফল|সর্বনিম্ন|স্পর্শকের\s*ঢাল|লগারিদমিক\s*অন্তরীকরণ)/i,
      groups: [
        { label: 'ফাংশনের ওপর ফাংশন', subs: [[{ r: 'y = u^v', p: 'ln নিয়ে অন্তরীকরণ', n: "dy/dx = u^v [v'ln u + v·u'/u]" }]] },
        { label: 'পরামিতিক ও অব্যক্ত', subs: [[{ r: 'x(t), y(t)', p: 'dy/dx = (dy/dt)/(dx/dt)', n: 'অব্যক্ত: dy/dx = −Fx / Fy' }]] },
        { label: 'চরমমান নির্ণয়', subs: [[{ r: "f'(x) = 0", p: "f''(x) < 0 ⇒ গুরুমান (Max)", n: "f''(x) > 0 ⇒ লঘুমান (Min)" }]] }
      ]
    },
    {
      id: 'fc_math_integ', isDefault: true, subject: 'math', paper: '1', chapter: 'যোগজীকরণ',
      title: 'যোগজীকরণ কৌশল বাছাই (কিং • আংশিক • ক্ষেত্রফল)',
      root: '∫ f(x) dx',
      sub: 'অনির্দিষ্ট ও নির্দিষ্ট যোগজ',
      rx: /(?:যোগজ|সমাকলন|কিং\s*প্রপার্টি|আংশিক\s*যোগজ|ক্ষেত্রফল.*বক্ররেখা|\\int)/i,
      groups: [
        { label: 'প্রতিস্থাপন ও আদর্শ রূপ', subs: [[{ r: "∫ f'(x)/f(x) dx", p: 'ln|f(x)| + c', n: '∫ eˣ[f(x)+f′(x)]dx = eˣf(x)+c' }]] },
        { label: 'আংশিক যোগজ (LIATE)', subs: [[{ r: '∫ u·v dx', p: 'u∫v dx − ∫(u′∫v dx)dx', n: 'ক্রম: Log > Inv > Alg > Trig > Exp' }]] },
        { label: 'কিং প্রপার্টি (নির্দিষ্ট)', subs: [[{ r: 'x → a + b − x', p: '∫₀^(π/4) ln(1+tan x)dx = (π/8)ln2', n: 'জোড়: 2∫₀ᵃ • বিজোড়: 0' }]] }
      ]
    },
    {
      id: 'fc_math_pc', isDefault: true, subject: 'math', paper: '1', chapter: 'বিন্যাস ও সমাবেশ',
      title: 'বিন্যাস (Permutation) বনাম সমাবেশ (Combination)',
      root: 'ক্রম গুরুত্বপূর্ণ?',
      sub: 'nPr বনাম nCr',
      rx: /(?:বিন্যাস|সমাবেশ|বৃত্তাকার\s*বিন্যাস|nPr|nCr|চাবির\s*রিং|ফ্যাক্টরিয়াল)/i,
      groups: [
        { label: 'হ্যাঁ → বিন্যাস (nPr)', subs: [[{ r: 'ক্রম বিবেচ্য', p: 'n! / (n−r)!', n: 'একজাতীয় থাকলে ÷ p!q! • বৃত্ত: (n−1)!' }]] },
        { label: 'না → সমাবেশ (nCr)', subs: [[{ r: 'শুধু বাছাই', p: 'n! / [r!(n−r)!]', n: 'nCx = nCy ⇒ x=y অথবা x+y=n' }]] },
        { label: 'বিশেষ শর্ত', subs: [[{ r: 'সর্বদা একত্রে', p: 'একটি বস্তু ধরে × নিজস্ব বিন্যাস', n: 'একত্রে নয় = মোট − একত্রে' }]] }
      ]
    },
    {
      id: 'fc_math_complex', isDefault: true, subject: 'math', paper: '2', chapter: 'জটিল সংখ্যা',
      title: 'জটিল সংখ্যা, আর্গুমেন্ট ও এককের ঘনমূল',
      root: 'z = x + iy = r·e^(iθ)',
      sub: 'উচ্চতর গণিত ২য় পত্র',
      rx: /(?:জটিল\s*সংখ্যা|আর্গুমেন্ট|মডুলাস|এককের\s*ঘনমূল|ω|অনুবন্ধী|বর্গমূল.*i)/i,
      groups: [
        { label: 'মডুলাস ও মুখ্য আর্গুমেন্ট', subs: [[{ r: 'r = √(x²+y²)', p: '−π < θ ≤ π', n: 'II: π−α • III: −(π−α) • IV: −α' }]] },
        { label: 'এককের ঘনমূল (1, ω, ω²)', subs: [[{ r: 'মৌলিক ধর্ম', p: '1 + ω + ω² = 0 • ω³ = 1', n: '৩টি ক্রমিক ঘাতের যোগফল = 0' }]] },
        { label: 'i-এর ঘাত', subs: [[{ r: '4 দিয়ে ভাগশেষ', p: 'i⁴ⁿ=1, i⁴ⁿ⁺¹=i, i⁴ⁿ⁺²=−1, i⁴ⁿ⁺³=−i', n: 'পরপর ৪টি ঘাতের যোগফল = 0' }]] }
      ]
    },
    {
      id: 'fc_math_poly', isDefault: true, subject: 'math', paper: '2', chapter: 'বহুপদী ও বহুপদী সমীকরণ',
      title: 'বহুপদী সমীকরণ ও মূল-সহগ (Vieta) বৃক্ষ',
      root: 'ax² + bx + c = 0',
      sub: 'নিশ্চায়ক ও মূলের প্রকৃতি',
      rx: /(?:বহুপদী|দ্বিঘাত|নিশ্চায়ক|মূলদ্বয়|ত্রিঘাত|সমান\s*মূল|জটিল\s*মূল|মূলের\s*প্রকৃতি)/i,
      groups: [
        { label: 'নিশ্চায়ক D = b²−4ac', subs: [[{ r: 'D = 0 → সমান বাস্তব', p: 'D > 0 পূর্ণবর্গ → মূলদ', n: 'D < 0 → অনুবন্ধী জটিল মূল' }]] },
        { label: 'মূল-সহগ সম্পর্ক', subs: [[{ r: 'দ্বিঘাত (α, β)', p: 'α+β = −b/a • αβ = c/a', n: 'বিপরীত: b=0 • গৌণিক বিপরীত: a=c' }]] },
        { label: 'সাধারণ মূল শর্ত', subs: [[{ r: 'একটি সাধারণ মূল', p: '(c₁a₂−c₂a₁)² = (b₁c₂−b₂c₁)(a₁b₂−a₂b₁)', n: 'দুটি সাধারণ ⇒ সহগ অনুপাত সমান' }]] }
      ]
    },
    {
      id: 'fc_math_conic', isDefault: true, subject: 'math', paper: '2', chapter: 'কনিক',
      title: 'কনিক শনাক্তকরণ সিদ্ধান্ত বৃক্ষ (e ও Δ)',
      root: 'ax²+2hxy+by²+...=0',
      sub: 'পরাবৃত্ত • উপবৃত্ত • অধিবৃত্ত',
      rx: /(?:কনিক|পরাবৃত্ত|উপবৃত্ত|অধিবৃত্ত|উৎকেন্দ্রিকতা|নাভিলম্ব|উপকেন্দ্র|নিয়ামক|অসীমতট)/i,
      groups: [
        { label: 'পরাবৃত্ত (Parabola)', subs: [[{ r: 'e = 1 • h² = ab', p: 'y² = 4ax', n: 'উপকেন্দ্র (a,0) • নাভিলম্ব 4|a|' }]] },
        { label: 'উপবৃত্ত (Ellipse)', subs: [[{ r: '0 < e < 1 • h² < ab', p: 'x²/a² + y²/b² = 1', n: 'e = √(1−b²/a²) • নাভিলম্ব 2b²/a' }]] },
        { label: 'অধিবৃত্ত (Hyperbola)', subs: [[{ r: 'e > 1 • h² > ab', p: 'x²/a² − y²/b² = 1', n: 'e = √(1+b²/a²) • অসীমতট y = ±(b/a)x' }]] }
      ]
    },
    {
      id: 'fc_math_prob', isDefault: true, subject: 'math', paper: '2', chapter: 'বিস্তার পরিমাপ ও সম্ভাবনা',
      title: 'সম্ভাবনা সিদ্ধান্ত বৃক্ষ (সংযোগ • গুণন • শর্তাধীন)',
      root: 'P(A) = অনুকূল / মোট',
      sub: 'বর্জনশীল • স্বাধীন • বেইজ',
      rx: /(?:সম্ভাবনা|বর্জনশীল|অবর্জনশীল|স্বাধীন\s*ঘটনা|শর্তাধীন|বিচ্যুতি|ভেদাঙ্ক|পুনরাবৃত্তি\s*বাদ)/i,
      groups: [
        { label: 'সংযোগ (OR / অথবা)', subs: [[{ r: 'বর্জনশীল', p: 'P(A∪B) = P(A) + P(B)', n: 'অবর্জনশীল হলে − P(A∩B)' }]] },
        { label: 'গুণন (AND / এবং)', subs: [[{ r: 'স্বাধীন ঘটনা', p: 'P(A∩B) = P(A)·P(B)', n: 'নির্ভরশীল হলে P(A)·P(B|A)' }]] },
        { label: 'পূরক ও বিস্তার', subs: [[{ r: 'অন্তত একটি', p: '1 − P(কোনোটিই নয়)', n: 'ভেদাঙ্ক σ² = E(X²) − [E(X)]²' }]] }
      ]
    }
  ];

  /* ---- Canonical Visual .ft-tree Renderer (shared across Dashboard, Hover & Drawer!) ---- */
  function renderFlowTreeHtml(rawFc, opts) {
    const fc = normalizeFlowchart(rawFc);
    if (!fc) return '';
    const compact = Boolean(opts && opts.compact);
    const groups = fc.groups || [];
    if (!groups.length) {
      return `<div class="ft-empty-note" style="padding:12px;text-align:center;font-size:12px;color:var(--pt-text-muted,#94a3b8);">এই ফ্লোচার্টে কোনো শাখা যোগ করা হয়নি।</div>`;
    }
    const groupsHtml = groups.map((g) => {
      const single = (g.subs || []).length <= 1;
      const subsHtml = (g.subs || []).map((chain) => {
        const steps = chain.map((s) => `
          <div class="ft-arrow-step">
            <span class="ft-reagent-txt">${fmtCell(s.r || '')}</span>
            <span class="ft-arrow-line"></span>
          </div>
          <div class="ft-prod-chip" data-fl-node="1">
            <div class="ft-prod-ans">
              <div class="ft-prod-formula">${fmtCell(s.p || '')}</div>
              ${s.n ? `<div class="ft-prod-name">${fmtCell(s.n)}</div>` : ''}
            </div>
          </div>`).join('');
        return `<div class="ft-sub-row"><i class="ft-v-sub"></i>${steps}</div>`;
      }).join('');
      return `<div class="ft-group-row"><i class="ft-v-grp"></i>
        <div class="ft-cat-badge">${fmtCell(g.label)}</div>
        <div class="ft-sub-list ${single ? 'single-sub' : ''}">${subsHtml}</div>
      </div>`;
    }).join('');

    return `<div class="ft-scroll ${compact ? 'is-compact-peek' : ''}">
      <div class="ft-tree ${compact ? 'is-compact-peek' : ''}">
        <div class="ft-root-wrap">
          <div class="ft-root-box">
            <strong>${fmtCell(fc.root)}</strong>
            <small>${fmtCell(fc.sub || 'মূল বিষয়')}</small>
          </div>
          <div class="ft-stem-line"></div>
        </div>
        <div class="ft-groups">${groupsHtml}</div>
      </div>
    </div>`;
  }

  /* ---- Safe Boundary-Aware Flowchart Matcher (ZERO "ফেনল" inside "ফেনলফথ্যালিন" hijack!) ---- */
  const LEGACY_STRICT_RULES = [
    { id: 'fc_acetic', subj: 'chemistry', rx: /(?:^|[\s,।:;(\[\-])(?:অ্যাসিটিক\s*এসিড|ইথানোয়িক\s*এসিড|CH[₃3]COOH)(?:$|[\s,।:;)\]\-])/i },
    { id: 'fc_acetone', subj: 'chemistry', rx: /(?:^|[\s,।:;(\[\-])(?:অ্যাসিটোন|প্রোপানোন|CH[₃3]COCH[₃3])(?:$|[\s,।:;)\]\-])/i },
    { id: 'fc_ald_ket', subj: 'chemistry', rx: /(?:^|[\s,।:;(\[\-])(?:অ্যালডিহাইড|কিটোন|যুত\s*বিক্রিয়া|গ্রিগনার্ড|টলেন\s*বিকারক|ফেহলিং\s*দ্রবণ|আয়োডোফর্ম)(?:$|[\s,।:;)\]\-])/i },
    { id: 'fc_diazonium', subj: 'chemistry', rx: /(?:^|[\s,।:;(\[\-])(?:ডায়াজোনিয়াম|স্যান্ডমেয়ার|C[₆6]H[₅5]N[₂2]\+?|অ্যাজো\s*রঞ্জক)(?:$|[\s,।:;)\]\-])/i },
    { id: 'fc_phenol', subj: 'chemistry', rx: /(?:^|[\s,।:;(\[\-])(?:ফেনল|ফেনলের|C[₆6]H[₅5]OH|পিকরিক\s*এসিড)(?:$|[\s,।:;)\]\-এর])/i }
  ];

  function normSubjStr(s) {
    const t = String(s || '').toLowerCase();
    if (/math|গণিত|উচ্চতর/.test(t)) return 'math';
    if (/phys|পদার্থ/.test(t)) return 'physics';
    if (/chem|রসায়ন/.test(t)) return 'chemistry';
    return '';
  }

  function matchFlowchartsForQuestion(q, allFlows) {
    if (!q || !Array.isArray(allFlows) || !allFlows.length) return [];
    const byId = new Map();
    allFlows.forEach((f) => { if (f && f.id) byId.set(f.id, f); });
    const out = [];
    const seen = new Set();
    const push = (id) => { if (id && byId.has(id) && !seen.has(id)) { seen.add(id); out.push(id); } };

    // 1) Explicit IDs on the question ALWAYS win first!
    (Array.isArray(q.flowchartIds) ? q.flowchartIds : []).forEach(push);
    if (out.length) return out;

    // 2) WEIGHTED relevance scoring (Chapter +100, Topic +40, Stem +15) — ZERO cross-chapter hijack!
    const qSubj = normSubjStr((q.topics && q.topics[0] && q.topics[0].subject) || q.subject);
    const chTxt = `${(q.topics || []).map((t) => t.chapter || '').join(' ')} ${q.chapter || ''}`.toLowerCase();
    const tpTxt = `${(q.topics || []).map((t) => t.subtopic || '').join(' ')} ${q.topic || ''}`.toLowerCase();
    const stTxt = `${q.stem || q.question || ''}`.toLowerCase();

    const scored = [];
    EXPANDED_FLOWCHARTS.forEach((fc) => {
      if (!byId.has(fc.id)) return;
      if (qSubj && fc.subject && qSubj !== fc.subject) return;
      let score = 0;
      const fcCh = String(fc.chapter || '').toLowerCase().trim();
      if (fcCh && chTxt) {
        if (chTxt.includes(fcCh) || fcCh.includes(chTxt.trim())) score += 120;
        else {
          // Strong chapter keyword overlap (e.g. "আধুনিক পদার্থবিজ্ঞান" inside "আধুনিক পদার্থবিজ্ঞানের সূচনা")
          const core = fcCh.replace(/এর\s*সূচনা|ও\s*.*$/g, '').trim();
          if (core.length >= 4 && chTxt.includes(core)) score += 100;
        }
      }
      if (fc.rx) {
        if (fc.rx.test(chTxt)) score += 80;
        if (fc.rx.test(tpTxt)) score += 45;
        if (fc.rx.test(stTxt)) score += 15;
      }
      if (score > 0) scored.push({ id: fc.id, score });
    });

    if (scored.length) {
      scored.sort((a, b) => b.score - a.score);
      const topScore = scored[0].score;
      scored.filter((s) => s.score >= Math.max(40, topScore - 20)).slice(0, 2).forEach((s) => push(s.id));
      if (!out.length) push(scored[0].id);
      return out;
    }

    // 3) Legacy 5 organic rules with strict word boundary (so "ফেনলফথ্যালিন" NEVER matches "ফেনল"!)
    if (!qSubj || qSubj === 'chemistry') {
      const topicStem = `${chTxt} ${tpTxt} ${stTxt}`;
      LEGACY_STRICT_RULES.forEach((r) => {
        if (byId.has(r.id) && r.rx.test(topicStem)) push(r.id);
      });
    }
    return out;
  }

  /* ---- Compact peek CSS injected once ---- */
  function injectStyles() {
    if (document.getElementById('palla-fc-engine-style')) return;
    const st = document.createElement('style');
    st.id = 'palla-fc-engine-style';
    st.textContent = `
      .ft-root-box { width:auto !important; min-width:118px; max-width:176px; word-break:break-word; overflow-wrap:anywhere; box-sizing:border-box; }
      .ft-scroll.is-compact-peek { overflow-x:auto; overflow-y:hidden; padding:10px 8px 12px; border-radius:12px; background:rgba(15,23,42,0.55); border:1px solid rgba(148,163,184,0.18); scrollbar-width:thin; -webkit-overflow-scrolling:touch; }
      html.light-mode .ft-scroll.is-compact-peek { background:#f8fafc; border-color:#cbd5e1; }
      .ft-tree.is-compact-peek { display:flex !important; flex-direction:row !important; align-items:center !important; width:max-content !important; transform:none !important; gap:0; }
      .ft-tree.is-compact-peek .ft-root-wrap { flex-shrink:0 !important; margin:0 !important; display:flex !important; align-items:center !important; }
      .ft-tree.is-compact-peek .ft-root-box { min-width:96px !important; max-width:146px !important; padding:7px 10px !important; border-radius:10px !important; word-break:break-word; overflow-wrap:anywhere; }
      .ft-tree.is-compact-peek .ft-root-box strong { font-size:11.5px !important; line-height:1.3 !important; }
      .ft-tree.is-compact-peek .ft-root-box small { font-size:9px !important; }
      .ft-tree.is-compact-peek .ft-groups { display:flex !important; flex-direction:column !important; gap:8px !important; flex-shrink:0 !important; }
      .ft-tree.is-compact-peek .ft-group-row { display:flex !important; flex-direction:row !important; align-items:center !important; flex-wrap:nowrap !important; gap:0 !important; position:relative !important; padding-left:18px !important; }
      .ft-tree.is-compact-peek .ft-cat-badge { font-size:10px !important; padding:4px 9px !important; flex-shrink:0 !important; white-space:nowrap !important; position:relative !important; z-index:2 !important; width:auto !important; max-width:none !important; margin:0 !important; }
      .ft-tree.is-compact-peek .ft-sub-list { display:flex !important; flex-direction:column !important; gap:5px !important; flex-shrink:0 !important; }
      .ft-tree.is-compact-peek .ft-sub-row { display:flex !important; flex-direction:row !important; align-items:center !important; flex-wrap:nowrap !important; position:relative !important; }
      .ft-tree.is-compact-peek .ft-arrow-step { flex-shrink:0 !important; flex-direction:column !important; min-width:94px !important; padding:2px 6px 21px 6px !important; justify-content:flex-start !important; }
      .ft-tree.is-compact-peek .ft-prod-chip { padding:6px 10px !important; border-radius:9px !important; flex-shrink:0 !important; max-width:260px !important; }
      .ft-tree.is-compact-peek .ft-prod-formula { font-size:11px !important; line-height:1.35 !important; }
      .ft-tree.is-compact-peek .ft-prod-name { font-size:9.5px !important; line-height:1.3 !important; }
      .ft-tree.is-compact-peek .ft-reagent-txt { font-size:9.5px !important; white-space:nowrap !important; }
      .ft-tree.is-compact-peek .katex { font-family:KaTeX_Main,'Times New Roman',serif; font-size:0.98em; }
      /* ---- Mobile Vertical Stacked Flowchart Tree (<= 640px: 100% readable, ZERO sideways cutoff!) ---- */
      @media (max-width:640px) {
        .ft-board .ft-zoom-bar, .ft-board .ft-zoom-toolbar, .ft-board .ft-zoom-hint { display:none !important; }
        .ft-board .ft-viewport, .ft-board .ft-canvas-stage, .ft-board .ft-zoom-viewport, .ft-board .ft-zoom-stage {
          display:block !important; position:static !important; width:100% !important; height:auto !important;
          min-height:0 !important; max-height:none !important; overflow:visible !important;
          padding:0 !important; margin:0 !important; transform:none !important;
          background:transparent !important; border:0 !important;
        }
        .fl-subj-bar { flex-wrap:nowrap !important; overflow-x:auto !important; scrollbar-width:none; padding-bottom:2px; -webkit-overflow-scrolling:touch; }
        .fl-subj-bar::-webkit-scrollbar { display:none; }
        .fl-subj-tab { flex-shrink:0 !important; white-space:nowrap !important; height:28px; padding:0 10px; font-size:11px; }
        #fl-list .ft-scroll, .ft-scroll, .ft-scroll.is-compact-peek { overflow-x:hidden !important; overflow-y:visible !important; width:100% !important; padding:6px 2px !important; }
        #fl-list .ft-tree, .ft-tree, .ft-tree.is-compact-peek {
          display:flex !important; flex-direction:column !important; align-items:stretch !important;
          width:100% !important; min-width:0 !important; gap:10px !important; transform:none !important;
        }
        #fl-list .ft-root-wrap, .ft-tree .ft-root-wrap, .ft-tree.is-compact-peek .ft-root-wrap {
          display:flex !important; flex-direction:column !important; align-items:center !important;
          width:100% !important; margin:0 !important;
        }
        #fl-list .ft-root-box, .ft-tree .ft-root-box, .ft-tree.is-compact-peek .ft-root-box {
          width:100% !important; max-width:100% !important; min-width:0 !important;
          text-align:center !important; padding:9px 12px !important; border-radius:12px !important;
        }
        #fl-list .ft-stem-line, #fl-list .ft-v-grp, #fl-list .ft-v-sub,
        .ft-tree .ft-stem-line, .ft-tree .ft-v-grp, .ft-tree .ft-v-sub { display:none !important; }
        #fl-list .ft-groups, .ft-tree .ft-groups, .ft-tree.is-compact-peek .ft-groups {
          display:flex !important; flex-direction:column !important; gap:8px !important;
          width:100% !important; padding-left:10px !important;
          border-left:2px solid rgba(168,85,247,0.55) !important; box-sizing:border-box !important;
        }
        #fl-list .ft-group-row, .ft-tree .ft-group-row, .ft-tree.is-compact-peek .ft-group-row {
          display:flex !important; flex-direction:column !important; align-items:stretch !important;
          gap:6px !important; padding:8px 10px !important; border-radius:11px !important;
          background:rgba(15,23,42,0.68) !important; border:1px solid rgba(148,163,184,0.22) !important;
          width:100% !important; box-sizing:border-box !important;
        }
        html.light-mode #fl-list .ft-group-row, html.light-mode .ft-tree .ft-group-row, html.light-mode .ft-tree.is-compact-peek .ft-group-row {
          background:#ffffff !important; border-color:#cbd5e1 !important;
        }
        #fl-list .ft-cat-badge, .ft-tree .ft-cat-badge, .ft-tree.is-compact-peek .ft-cat-badge {
          align-self:flex-start !important; width:auto !important; max-width:100% !important;
          white-space:normal !important; text-align:left !important; font-size:11px !important;
          padding:3px 9px !important; margin:0 !important;
        }
        #fl-list .ft-sub-list, .ft-tree .ft-sub-list, .ft-tree.is-compact-peek .ft-sub-list {
          display:flex !important; flex-direction:column !important; gap:6px !important;
          width:100% !important; padding:0 !important;
        }
        #fl-list .ft-sub-row, .ft-tree .ft-sub-row, .ft-tree.is-compact-peek .ft-sub-row {
          display:flex !important; flex-direction:column !important; align-items:stretch !important;
          gap:5px !important; width:100% !important;
        }
        #fl-list .ft-arrow-step, .ft-tree .ft-arrow-step, .ft-tree.is-compact-peek .ft-arrow-step {
          display:flex !important; flex-direction:row !important; align-items:center !important;
          gap:6px !important; padding:0 !important; min-width:0 !important; max-width:100% !important;
          justify-content:flex-start !important;
        }
        #fl-list .ft-arrow-line, .ft-tree .ft-arrow-line { display:none !important; }
        #fl-list .ft-reagent-txt, .ft-tree .ft-reagent-txt, .ft-tree.is-compact-peek .ft-reagent-txt {
          position:static !important; white-space:normal !important; font-size:11px !important;
          padding:2px 8px !important; border-radius:6px !important;
          background:rgba(14,165,233,0.14) !important; color:#7dd3fc !important;
        }
        #fl-list .ft-reagent-txt::before, .ft-tree .ft-reagent-txt::before { content:'↳ '; font-weight:800; }
        html.light-mode #fl-list .ft-reagent-txt, html.light-mode .ft-tree .ft-reagent-txt { background:#e0f2fe !important; color:#0369a1 !important; }
        #fl-list .ft-prod-chip, .ft-tree .ft-prod-chip, .ft-tree.is-compact-peek .ft-prod-chip {
          width:100% !important; max-width:100% !important; min-width:0 !important;
          padding:7px 10px !important; box-sizing:border-box !important;
        }
        #fl-list .ft-prod-formula, .ft-tree .ft-prod-formula, .ft-tree.is-compact-peek .ft-prod-formula {
          font-size:12px !important; white-space:normal !important; word-break:break-word !important;
        }
        #fl-list .ft-prod-name, .ft-tree .ft-prod-name, .ft-tree.is-compact-peek .ft-prod-name {
          font-size:10.5px !important; white-space:normal !important; word-break:break-word !important;
        }
      }
      .fl-subj-bar { display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:0; }
      .fl-subj-tab { height:30px; padding:0 12px; border-radius:999px; border:1px solid var(--pv-border,#243247); background:var(--pv-card,#0f172a); color:var(--pv-text,#cbd5e1); font-size:12px; font-weight:700; cursor:pointer; transition:background 130ms ease, border-color 130ms ease; }
      .fl-subj-tab.is-active { background:rgba(192,38,211,0.18); border-color:rgba(217,70,239,0.55); color:#f0abfc; }
      html.light-mode .fl-subj-tab.is-active { background:#fae8ff; border-color:#c026d3; color:#86198f; }
    `;
    document.head.appendChild(st);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectStyles);
  else injectStyles();

  window.PallaFlowEngine = {
    normalizeFlowchart,
    renderFlowTreeHtml,
    getExpandedDefaults: () => EXPANDED_FLOWCHARTS.map((f, i) => normalizeFlowchart(f, i)),
    matchFlowchartsForQuestion,
    inferSubject
  };
})();
