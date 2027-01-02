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
    if (window.PallaQBEngine?.renderRichMathInline) {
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
      root: 'টাইট্রেশন ($\\mathrm{pH}$ সীমা)',
      sub: 'নির্দেশক বাছাই বৃক্ষ',
      rx: /(?:টাইট্রেশন|নির্দেশক|ফেনলফথ্যালিন|মিথাইল\s*অরেঞ্জ|মিথাইল\s*রেড|সমাপ্তি\s*বিন্দু|তুল্যতা\s*বিন্দু|অম্ল[\s\-–]+ক্ষার)/i,
      groups: [
        { label: 'তীব্র অম্ল + তীব্র ক্ষার', subs: [[{ r: 'তুল্যতা $\\mathrm{pH} \\approx 7$ ($3\\text{–}11$)', p: 'যেকোনো সাধারণ নির্দেশক', n: 'ফেনলফথ্যালিন / মিথাইল অরেঞ্জ / ব্রোমোথাইমল ব্লু' }]] },
        { label: 'দুর্বল অম্ল + তীব্র ক্ষার', subs: [[{ r: 'লবণ ক্ষারীয় ($\\mathrm{pH} > 7$)', p: 'ফেনলফথ্যালিন ($8.2\\text{–}10.0$)', n: 'বর্ণহীন $\\to$ গোলাপি ($\\mathrm{CH_3COOH + NaOH}$)' }]] },
        { label: 'তীব্র অম্ল + দুর্বল ক্ষার', subs: [[{ r: 'লবণ অম্লীয় ($\\mathrm{pH} < 7$)', p: 'মিথাইল অরেঞ্জ ($3.1\\text{–}4.4$) / রেড', n: 'হলুদ $\\to$ লাল/গোলাপি ($\\mathrm{HCl + NH_4OH}$)' }]] },
        { label: 'দুর্বল অম্ল + দুর্বল ক্ষার', subs: [[{ r: 'হঠাৎ $\\mathrm{pH}$ লাফ নেই', p: 'কোনো সাধারণ নির্দেশক নয়', n: '$\\mathrm{pH}$ মিটার বা পরিবাহিতা পদ্ধতি ব্যবহার্য' }]] }
      ]
    },
    {
      id: 'fc_buffer_ph', isDefault: true, subject: 'chemistry', paper: '1', chapter: 'রাসায়নিক পরিবর্তন',
      title: 'বাফার দ্রবণ ও $\\mathrm{pH}$ নির্ণয় সিদ্ধান্ত বৃক্ষ',
      root: 'দ্রবণে [অ্যাসিড/ক্ষার]',
      sub: '$\\mathrm{pH}$ / $\\mathrm{pOH}$ ফ্লো',
      rx: /(?:বাফার|হেন্ডারসন|pK_?a|pK_?b|pH\s*নির্ণয়|অস্ওয়াল্ড|লঘুকরণ)/i,
      groups: [
        { label: 'অম্লীয় বাফার', subs: [[{ r: 'দুর্বল এসিড + লবণ', p: '$\\mathrm{pH} = \\mathrm{p}K_a + \\log\\left(\\frac{[\\text{লবণ}]}{[\\text{এসিড}]}\\right)$', n: 'সর্বোচ্চ ক্রিয়া: $[\\text{লবণ}] = [\\text{এসিড}]$' }]] },
        { label: 'ক্ষারীয় বাফার', subs: [[{ r: 'দুর্বল ক্ষার + লবণ', p: '$\\mathrm{pOH} = \\mathrm{p}K_b + \\log\\left(\\frac{[\\text{লবণ}]}{[\\text{ক্ষার}]}\\right)$', n: '$\\mathrm{pH} = 14 - \\mathrm{pOH}$ ($25^\\circ\\mathrm{C}$)' }]] },
        { label: 'তীব্র এসিড/ক্ষার', subs: [[{ r: 'সম্পূর্ণ বিয়োজন', p: '$\\mathrm{pH} = -\\log[\\mathrm{H^+}]$ বা $14 + \\log[\\mathrm{OH^-}]$', n: 'লঘু হলে ($< 10^{-6}\\,\\mathrm{M}$) পানির $10^{-7}$ যোগ!' }]] }
      ]
    },
    {
      id: 'fc_ksp_precip', isDefault: true, subject: 'chemistry', paper: '1', chapter: 'গুণগত রসায়ন',
      title: 'দ্রাব্যতা গুণফল ($K_{sp}$) ও অধঃক্ষেপ শর্ত',
      root: '$K_{ip}$ বনাম $K_{sp}$',
      sub: 'গুণগত রসায়ন',
      rx: /(?:দ্রাব্যতা|K_?\{?sp\}?|K_?\{?ip\}?|অধঃক্ষেপ|সমআয়ন)/i,
      groups: [
        { label: 'অসম্পৃক্ত দ্রবণ', subs: [[{ r: '$K_{ip} < K_{sp}$', p: 'অধঃক্ষেপ পড়বে না', n: 'আরও দ্রব দ্রবীভূত হবে' }]] },
        { label: 'সম্পৃক্ত সাম্যাবস্থা', subs: [[{ r: '$K_{ip} = K_{sp}$', p: 'ঠিক সম্পৃক্ত অবস্থা', n: 'দ্রাব্যতা: $A_x B_y \\to x^x \\cdot y^y \\cdot S^{x+y}$' }]] },
        { label: 'অতিপৃক্ত / অধঃক্ষেপ', subs: [[{ r: '$K_{ip} > K_{sp}$', p: 'অধঃক্ষেপ পড়বে ✓', n: 'সমআয়ন যোগে দ্রাব্যতা আরও কমে' }]] }
      ]
    },
    {
      id: 'fc_acid_strength', isDefault: true, subject: 'chemistry', paper: '1', chapter: 'মৌলের পর্যায়বৃত্ত ধর্ম',
      title: 'অম্লের শক্তিমাত্রা ও পর্যায়বৃত্ত ক্রম',
      root: 'এসিডের তীব্রতা তুলনা',
      sub: 'HSC ও BUET ক্রম',
      rx: /(?:তীব্র\s*এসিড|শক্তিমাত্রা\s*ক্রম|অক্সো[\s\-]?এসিড|হাইড্রাসিড|HClO_?4|জারণ\s*মান.*অম্ল|অম্লত্বের\s*ক্রম)/i,
      groups: [
        { label: 'অক্সো-এসিড', subs: [[{ r: 'কেন্দ্রীয় পরমাণুর জারণ মান $\\uparrow$', p: '$\\mathrm{HClO_4}(+7) > \\mathrm{H_2SO_4}(+6) > \\mathrm{HNO_3}(+5)$', n: 'আকার ছোট ও তড়িৎঋণাত্মকতা $\\uparrow$ হলে আরও তীব্র' }]] },
        { label: 'হ্যালোজেন হাইড্রাসিড', subs: [[{ r: 'বন্ধন দৈর্ঘ্য $\\uparrow$, শক্তি $\\downarrow$', p: '$\\mathrm{HI > HBr > HCl > HF}$', n: 'জলীয় দ্রবণে $\\mathrm{H^+}$ দ্রুত ত্যাগ করে' }]] },
        { label: 'পর্যায়/গ্রুপ অক্সাইড', subs: [[{ r: 'বাম $\\to$ ডানে (পর্যায়)', p: 'ক্ষারীয় $\\to$ উভধর্মী $\\to$ অম্লীয়', n: '$\\mathrm{Al_2O_3, ZnO, SnO}$ উভধর্মী' }]] }
      ]
    },
    {
      id: 'fc_le_chatelier', isDefault: true, subject: 'chemistry', paper: '1', chapter: 'রাসায়নিক পরিবর্তন',
      title: 'লা-শাতেলিয়ার নীতি (সাম্যাবস্থার সরণ)',
      root: 'উভমুখী বিক্রিয়া $\\rightleftharpoons$',
      sub: 'চাপ • তাপ • ঘনমাত্রা',
      rx: /(?:লা[\s\-]?শাতেলিয়ার|সাম্যাবস্থা.*(?:চাপ|তাপমাত্রা|ঘনমাত্রা)|Δn\s*[><=]|তাপোৎপাদী|তাপহারী|Kp.*Kc)/i,
      groups: [
        { label: 'চাপ বৃদ্ধি ($\\Delta n \\neq 0$)', subs: [[{ r: '$P \\uparrow$ করলে', p: 'কম মোল গ্যাসের দিকে সরণ', n: '$\\Delta n = 0$ হলে চাপের প্রভাব নেই' }]] },
        { label: 'তাপমাত্রা বৃদ্ধি', subs: [[{ r: '$T \\uparrow$ করলে', p: 'তাপহারী ($\\Delta H > 0$) দিকে সরণ', n: '$K$ এর মান একমাত্র $T$-তেই বদলায়' }]] },
        { label: 'প্রভাবক যোগ', subs: [[{ r: '$E_a$ হ্রাস করে', p: 'সাম্যের অবস্থান অপরিবর্তিত', n: 'সম্মুখ ও পশ্চাৎ উভয় হার সমান বাড়ে' }]] }
      ]
    },
    {
      id: 'fc_sn1_sn2', isDefault: true, subject: 'chemistry', paper: '2', chapter: 'জৈব রসায়ন',
      title: '$\\mathrm{S_N1}$ বনাম $\\mathrm{S_N2}$ প্রতিস্থাপন সিদ্ধান্ত বৃক্ষ',
      root: '$\\mathrm{R\\text{-}X + Nu^-}$',
      sub: 'কেন্দ্রাকর্ষী প্রতিস্থাপন',
      rx: /(?:S_?N1|S_?N2|নিউক্লিওফিলিক\s*প্রতিস্থাপন|কার্বোক্যাটায়ন|ওয়ালডেন|রেসিমিক)/i,
      groups: [
        { label: '$\\mathrm{S_N1}$ (এক-আণবিক)', subs: [[{ r: '$3^\\circ > 2^\\circ > 1^\\circ$ • পোলার প্রোটিক', p: '২ ধাপ • কার্বোক্যাটায়ন', n: 'রেসিমিক মিশ্রণ ($\\pm$), হার $= k[\\mathrm{RX}]$' }]] },
        { label: '$\\mathrm{S_N2}$ (দ্বি-আণবিক)', subs: [[{ r: '$\\mathrm{CH_3X} > 1^\\circ > 2^\\circ$ • অ্যাপ্রোটিক', p: '১ ধাপ • অবস্থান্তর অবস্থা', n: 'ওয়ালডেন ইনভার্শন, হার $= k[\\mathrm{RX}][\\mathrm{Nu^-}]$' }]] }
      ]
    },
    {
      id: 'fc_hybridization', isDefault: true, subject: 'chemistry', paper: '1', chapter: 'রাসায়নিক বন্ধন',
      title: 'সংকরায়ন ও অণুর আকৃতি নির্ণয় (VSEPR)',
      root: '$X = \\frac{1}{2}(V + M - C + A)$',
      sub: 'জ্যামিতি ও বন্ধন কোণ',
      rx: /(?:সংকরায়ন|VSEPR|বন্ধন\s*কোণ|sp\^?[23]|মুক্তজোড়|অণুর\s*আকৃতি)/i,
      groups: [
        { label: '$X = 2$ ($sp$)', subs: [[{ r: '$0$ মুক্তজোড়', p: 'সরলরৈখিক • $180^\\circ$', n: '$\\mathrm{BeCl_2, CO_2, C_2H_2}$' }]] },
        { label: '$X = 3$ ($sp^2$)', subs: [[{ r: '$0$ মুক্তজোড়', p: 'ত্রিভুজাকার সমতল • $120^\\circ$', n: '$\\mathrm{BF_3, C_2H_4}$' }], [{ r: '$1$ মুক্তজোড়', p: 'কৌণিক ($\\mathrm{V}$-আকৃতি)', n: '$\\mathrm{SO_2}$' }]] },
        { label: '$X = 4$ ($sp^3$)', subs: [[{ r: '$0$ মুক্তজোড়', p: 'চতুস্তলকীয় • $109.5^\\circ$', n: '$\\mathrm{CH_4, CCl_4}$' }], [{ r: '$1\\,\\text{lp} / 2\\,\\text{lp}$', p: 'পিরামিডীয় ($107^\\circ$) / $\\mathrm{V}$ ($104.5^\\circ$)', n: '$\\mathrm{NH_3 / H_2O}$' }]] }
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
        { label: 'একমাত্রিক সুষম ত্বরণ', subs: [[{ r: '$t$ নেই $\\to v^2 = u^2 + 2as$', p: '$s$ নেই $\\to v = u + at$', n: '$v$ নেই $\\to s = ut + \\frac{1}{2}at^2$' }]] },
        { label: 'প্রক্ষেপক (দ্বিমাত্রিক)', subs: [[{ r: 'অনুভূমিক $u_x = u\\cos\\alpha$', p: '$H = \\frac{u^2\\sin^2\\alpha}{2g}$', n: '$T = \\frac{2u\\sin\\alpha}{g}$ • $R = \\frac{u^2\\sin 2\\alpha}{g}$' }], [{ r: 'সর্বোচ্চ পাল্লা', p: '$\\alpha = 45^\\circ \\to R_{\\max} = \\frac{u^2}{g}$', n: 'একই $R$-এর জন্য $\\alpha$ ও $(90^\\circ - \\alpha)$' }]] },
        { label: 'নদী-নৌকা পারাপার', subs: [[{ r: 'ন্যূনতম সময়', p: 'স্রোতের সাথে $90^\\circ$ • $t = \\frac{d}{v}$', n: 'স্রোতের বিপরীতে সরণ $= u \\cdot t$' }], [{ r: 'ন্যূনতম দূরত্ব', p: '$\\cos\\alpha = -\\frac{u}{v}$', n: 'লব্ধি বেগ $= \\sqrt{v^2 - u^2}$' }]] }
      ]
    },
    {
      id: 'fc_phys_newton', isDefault: true, subject: 'physics', paper: '1', chapter: 'নিউটনিয়ান বলবিদ্যা',
      title: 'বলবিদ্যা, ঘর্ষণ ও রাস্তার ব্যাংকিং ফ্লো',
      root: '$\\Sigma F = ma$ / $\\Sigma\\tau = I\\alpha$',
      sub: 'রৈখিক ও ঘূর্ণন গতি',
      rx: /(?:ব্যাংকিং|কেন্দ্রমুখী|ঘর্ষণ|জড়তার\s*ভ্রামক|টর্ক|কৌণিক\s*ভরবেগ|রকেট|লিফট|পুলি)/i,
      groups: [
        { label: 'ব্যাংকিং ও বাঁক নেওয়া', subs: [[{ r: 'ঘর্ষণবিহীন বাঁক', p: '$\\tan\\theta = \\frac{v^2}{rg}$', n: 'সর্বোচ্চ নিরাপদ বেগ: $v = \\sqrt{\\mu rg}$ (সমতল)' }]] },
        { label: 'ঘূর্ণন গতিবিদ্যা', subs: [[{ r: 'লম্ব ও সমান্তরাল অক্ষ', p: '$I = I_{\\mathrm{cm}} + Md^2$', n: 'টর্ক $\\tau = r \\times F = I\\alpha$ • $L = I\\omega$' }]] },
        { label: 'রৈখিক বল ও ভরবেগ', subs: [[{ r: 'সংরক্ষণশীল সংঘর্ষ', p: '$m_1u_1 + m_2u_2 = m_1v_1 + m_2v_2$', n: 'স্থিতিস্থাপক হলে গতিশক্তিও সংরক্ষিত' }]] }
      ]
    },
    {
      id: 'fc_phys_wep', isDefault: true, subject: 'physics', paper: '1', chapter: 'কাজ, শক্তি ও ক্ষমতা',
      title: 'কাজ, শক্তি ও কর্মদক্ষতা নির্ণয় ম্যাপ',
      root: '$W = F\\cdot s = \\Delta E_k$',
      sub: 'স্প্রিং • ক্ষমতা • দক্ষতা',
      rx: /(?:গতিশক্তি|বিভব\s*শক্তি|স্প্রিং|কর্মদক্ষতা|ক্ষমতা|কাজ[\s\-]শক্তি|পাম্প|কুয়া)/i,
      groups: [
        { label: 'গতিশক্তি ও ভরবেগ', subs: [[{ r: '$E_k = \\frac{1}{2}mv^2$', p: '$E_k = \\frac{p^2}{2m}$', n: '$p$ দ্বিগুণ $\\Rightarrow E_k$ ৪ গুণ' }]] },
        { label: 'স্প্রিং ও কুয়া/পাম্প', subs: [[{ r: 'পরিবর্তনশীল বল', p: '$W = \\frac{1}{2}kx^2$', n: 'কুয়া অর্ধেক খালি: $h_{\\mathrm{cg}} = \\frac{l}{4}$' }]] },
        { label: 'ক্ষমতা ও দক্ষতা', subs: [[{ r: '$P = \\frac{W}{t} = F\\cdot v$', p: '$\\eta = \\frac{P_{\\mathrm{out}}}{P_{\\mathrm{in}}} \\times 100\\%$', n: '$1\\,\\mathrm{HP} = 746\\,\\mathrm{W}$' }]] }
      ]
    },
    {
      id: 'fc_phys_grav', isDefault: true, subject: 'physics', paper: '1', chapter: 'মহাকর্ষ ও অভিকর্ষ',
      title: 'অভিকর্ষজ ত্বরণ ($g$) ও উপগ্রহ বেগ ম্যাপ',
      root: '$F = \\frac{GMm}{r^2}$',
      sub: 'মুক্তিবেগ • কক্ষপথ',
      rx: /(?:মহাকর্ষ|অভিকর্ষ|মুক্তিবেগ|কৃত্রিম\s*উপগ্রহ|কেপলার|ভূস্থির|g.*উচ্চতা|g.*গভীরতা)/i,
      groups: [
        { label: '$g$-এর পরিবর্তন', subs: [[{ r: 'উচ্চতায় $h$', p: "$g' = g\\left(\\frac{R}{R+h}\\right)^2 \\approx g\\left(1 - \\frac{2h}{R}\\right)$", n: 'গভীরতায়: $g\\left(1 - \\frac{h}{R}\\right)$ • আহ্নিক: $g - \\omega^2 R\\cos^2\\lambda$' }]] },
        { label: 'মুক্তিবেগ ও কক্ষপথ', subs: [[{ r: 'পৃষ্ঠ হতে মুক্তি', p: '$v_e = \\sqrt{\\frac{2GM}{R}} = \\sqrt{2gR}$', n: '$v_e = \\sqrt{2}\\,v_o$ ($11.2\\,\\mathrm{km/s}$)' }]] },
        { label: 'কেপলারের ৩য় সূত্র', subs: [[{ r: 'পর্যায়কাল $T$', p: '$T^2 \\propto r^3$', n: 'ভূস্থির উপগ্রহ: $T = 24\\,\\mathrm{hr}$, $h \\approx 36,000\\,\\mathrm{km}$' }]] }
      ]
    },
    {
      id: 'fc_phys_shm', isDefault: true, subject: 'physics', paper: '1', chapter: 'পর্যাবৃত্ত গতি',
      title: 'সরল ছন্দিত স্পন্দন (SHM) ও দোলক বৃক্ষ',
      root: '$a = -\\omega^2 x$',
      sub: 'দোলক • স্প্রিং • শক্তি',
      rx: /(?:সরল\s*দোলক|ছন্দিত\s*স্পন্দন|SHM|পর্যাবৃত্ত|সেকেন্ড\s*দোলক|দোলনকাল|সর্বোচ্চ\s*বেগ)/i,
      groups: [
        { label: 'বেগ, ত্বরণ ও সরণ', subs: [[{ r: '$x = A\\sin(\\omega t + \\delta)$', p: '$v = \\omega\\sqrt{A^2 - x^2}$', n: '$v_{\\max} = \\omega A$ (সাম্যাবস্থায়) • $a_{\\max} = \\omega^2 A$ (প্রান্তে)' }]] },
        { label: 'দোলনকাল $T$', subs: [[{ r: 'সরল দোলক', p: '$T = 2\\pi\\sqrt{\\frac{L}{g}}$', n: 'সেকেন্ড দোলক: $T = 2\\,\\mathrm{s}$, $L \\approx 0.993\\,\\mathrm{m}$' }], [{ r: 'স্প্রিং দোলক', p: '$T = 2\\pi\\sqrt{\\frac{m}{k}}$', n: '$k$ শ্রেণিতে কমে, সমান্তরালে বাড়ে' }]] },
        { label: 'মোট শক্তি $E$', subs: [[{ r: '$E = \\frac{1}{2}kA^2$', p: '$E_k = \\frac{1}{2}k(A^2 - x^2),\\; E_p = \\frac{1}{2}kx^2$', n: '$E_k = E_p$ হয় $x = \\pm\\frac{A}{\\sqrt{2}}$ বিন্দুতে' }]] }
      ]
    },
    {
      id: 'fc_phys_wave', isDefault: true, subject: 'physics', paper: '1', chapter: 'তরঙ্গ',
      title: 'তরঙ্গ, বীট ও তীব্রতা লেভেল ($\\mathrm{dB}$) ফ্লো',
      root: '$v = f\\lambda$',
      sub: 'অগ্রগামী • স্থির • শব্দ',
      rx: /(?:অগ্রগামী\s*তরঙ্গ|স্থির\s*তরঙ্গ|শব্দ\s*তরঙ্গ|বীট|স্বরকম্প|ডেসিবেল|তীব্রতা\s*লেভেল|ডপলার|দশা\s*পার্থক্য|পথ\s*পার্থক্য|তরঙ্গ(?!দৈর্ঘ্য|মুখ|বেগ.*আলো))/i,
      groups: [
        { label: 'দশা ও পথ পার্থক্য', subs: [[{ r: '$\\Delta\\phi = \\frac{2\\pi}{\\lambda}\\Delta x$', p: 'গঠনমূলক: $\\Delta x = n\\lambda$', n: 'ধ্বংসাত্মক: $\\Delta x = \\frac{(2n+1)\\lambda}{2}$' }]] },
        { label: 'বীট ও সুরেলা', subs: [[{ r: 'বীট সংখ্যা', p: '$N = |f_1 - f_2|$', n: 'মোম লাগালে $f \\downarrow$ • ঘষলে $f \\uparrow$' }]] },
        { label: 'তীব্রতা ও ডেসিবেল', subs: [[{ r: '$\\beta = 10\\log\\left(\\frac{I}{I_0}\\right)$', p: '$I_0 = 10^{-12}\\,\\mathrm{W/m^2}$', n: '$I$ ১০ গুণ $\\Rightarrow \\beta + 10\\,\\mathrm{dB}$' }]] }
      ]
    },
    {
      id: 'fc_phys_thermo', isDefault: true, subject: 'physics', paper: '2', chapter: 'তাপগতিবিদ্যা',
      title: 'তাপগতিবিদ্যা প্রক্রিয়া ও কার্নো চক্র',
      root: '$dQ = dU + dW$',
      sub: 'পদার্থবিজ্ঞান ২য় পত্র',
      rx: /(?:তাপগতি|সমোষ্ণ|রুদ্ধতাপ|সমআয়তন|সমচাপ|কার্নো|এন্ট্রপি|কর্মদক্ষতা.*তাপ|PV\^?\\gamma)/i,
      groups: [
        { label: 'সমোষ্ণ ($T =$ ধ্রুবক)', subs: [[{ r: '$dU = 0$', p: '$dQ = dW = nRT\\ln\\left(\\frac{V_2}{V_1}\\right)$', n: '$PV =$ ধ্রুবক • ঢাল $= -\\frac{P}{V}$' }]] },
        { label: 'রুদ্ধতাপীয় ($dQ = 0$)', subs: [[{ r: '$dU = -dW$', p: '$PV^\\gamma =$ ধ্রুবক • $TV^{\\gamma-1} =$ ধ্রুবক', n: 'ঢাল $= -\\gamma\\left(\\frac{P}{V}\\right)$ — $\\gamma$ গুণ খাড়া!' }]] },
        { label: 'কার্নো ও এন্ট্রপি', subs: [[{ r: '$\\eta = 1 - \\frac{T_2}{T_1}$', p: '$\\Delta S = \\int \\frac{dQ}{T}$', n: 'প্রত্যাবর্তী চক্রে $\\Delta S = 0$' }]] }
      ]
    },
    {
      id: 'fc_phys_electro', isDefault: true, subject: 'physics', paper: '2', chapter: 'স্থির তড়িৎ',
      title: 'স্থির তড়িৎ, ধারক সমবায় ও শক্তি',
      root: '$F = \\frac{kq_1q_2}{r^2}$',
      sub: 'ক্ষেত্র • বিভব • ধারক',
      rx: /(?:কুলম্ব|তড়িৎ\s*প্রাবল্য|তড়িৎ\s*বিভব|ধারক|ধারকত্ব|গাউস|ডাইইলেকট্রিক|সঞ্চিত\s*শক্তি.*ধারক)/i,
      groups: [
        { label: 'প্রাবল্য ও বিভব', subs: [[{ r: '$E = -\\frac{dV}{dr}$', p: 'ফাঁপা গোলকের ভেতর $E = 0$', n: '$V$ ভেতরে সর্বত্র পৃষ্ঠের সমান $\\left(\\frac{kQ}{R}\\right)$' }]] },
        { label: 'ধারক সমবায়', subs: [[{ r: 'সমান্তরালে', p: '$C_p = C_1 + C_2$', n: 'শ্রেণিতে: $\\frac{1}{C_s} = \\frac{1}{C_1} + \\frac{1}{C_2}$' }]] },
        { label: 'সঞ্চিত শক্তি $U$', subs: [[{ r: '$U = \\frac{1}{2}CV^2$', p: '$U = \\frac{Q^2}{2C} = \\frac{1}{2}QV$', n: '$V$ স্থির থাকলে $U \\propto C$ • $Q$ স্থির থাকলে $U \\propto \\frac{1}{C}$' }]] }
      ]
    },
    {
      id: 'fc_phys_current', isDefault: true, subject: 'physics', paper: '2', chapter: 'চল তড়িৎ',
      title: 'চল তড়িৎ: রোধ, শান্ট ও হুইটস্টোন ব্রিজ',
      root: '$V = IR$ • $\\Sigma I = 0$',
      sub: 'কার্শফ • অ্যামিটার • ভোল্টমিটার',
      rx: /(?:ওহম|রোধ|শান্ট|হুইটস্টোন|কার্শফ|গ্যালভানোমিটার|অ্যামিটার|ভোল্টমিটার|মিটার\s*ব্রিজ)/i,
      groups: [
        { label: 'রোধের সমবায়', subs: [[{ r: 'শ্রেণি / সমান্তরাল', p: '$R_s = nR$ • $R_p = \\frac{R}{n}$', n: "তার টেনে $n$ গুণ $\\Rightarrow R' = n^2 R$" }]] },
        { label: 'শান্ট ও রূপান্তর', subs: [[{ r: 'অ্যামিটার (সমান্তরাল)', p: '$S = \\frac{G}{n-1}$', n: 'ভোল্টমিটার (শ্রেণি): $R = G(n-1)$' }]] },
        { label: 'হুইটস্টোন সাম্যাবস্থা', subs: [[{ r: '$I_g = 0$', p: '$\\frac{P}{Q} = \\frac{R}{S}$', n: "৪র্থ বাহু ঠিক করতে শান্ট $S'$ সমান্তরালে" }]] }
      ]
    },
    {
      id: 'fc_phys_optics', isDefault: true, subject: 'physics', paper: '2', chapter: 'জ্যামিতিক ও ভৌত আলোকবিজ্ঞান',
      title: 'লেন্স, প্রিজম ও ব্যতিচার (YDSE) ম্যাপ',
      root: 'আলোর প্রতিসরণ ও তরঙ্গ',
      sub: 'জ্যামিতিক + ভৌত আলো',
      rx: /(?:লেন্স|প্রিজম|ব্যতিচার|অপবর্তন|গ্রেটিং|ডোরা|YDSE|সমবর্তন|ব্রুস্টার|সংকট\s*কোণ)/i,
      groups: [
        { label: 'লেন্স ও ক্ষমতা', subs: [[{ r: '$\\frac{1}{v} + \\frac{1}{u} = \\frac{1}{f}$', p: '$P = \\frac{1}{f(\\mathrm{m})}$ (ডায়াপ্টার)', n: 'লেন্স নির্মাতা: $\\frac{1}{f} = (\\mu - 1)\\left(\\frac{1}{r_1} - \\frac{1}{r_2}\\right)$' }]] },
        { label: 'ইয়ং দ্বি-চির (YDSE)', subs: [[{ r: 'ডোরা প্রস্থ $\\Delta x$', p: '$\\Delta x = \\frac{\\lambda D}{2d}$', n: '$n$-তম উজ্জ্বল: $\\frac{n\\lambda D}{a}$' }]] },
        { label: 'সমবর্তন ও অপবর্তন', subs: [[{ r: 'ব্রুস্টার সূত্র', p: '$\\mu = \\tan\\theta_p$', n: 'গ্রেটিং: $d\\sin\\theta = n\\lambda$' }]] }
      ]
    },
    {
      id: 'fc_phys_modern', isDefault: true, subject: 'physics', paper: '2', chapter: 'আধুনিক পদার্থবিজ্ঞান',
      title: 'কোয়ান্টাম, আলোকতড়িৎ ও তেজস্ক্রিয়তা বৃক্ষ',
      root: '$E = hf = \\frac{hc}{\\lambda}$',
      sub: 'বোর • কম্পটন • অর্ধায়ু',
      rx: /(?:আলোকতড়িৎ|ফোটন|কার্যাপেক্ষক|কম্পটন|ডি[\s\-]?ব্রগলি|অর্ধায়ু|তেজস্ক্রিয়|গড়\s*আয়ু|বোর.*কক্ষ|ট্রানজিস্টর)/i,
      groups: [
        { label: 'আলোকতড়িৎ ক্রিয়া', subs: [[{ r: '$hf = \\phi + K_{\\max}$', p: '$K_{\\max} = eV_0 = hc\\left(\\frac{1}{\\lambda} - \\frac{1}{\\lambda_0}\\right)$', n: 'তীব্রতা $\\uparrow \\Rightarrow$ প্রবাহ $\\uparrow$ ($K_{\\max}$ অপরিবর্তিত!)' }]] },
        { label: 'ডি-ব্রগলি ও কম্পটন', subs: [[{ r: '$\\lambda = \\frac{h}{p} = \\frac{h}{mv}$', p: '$\\Delta\\lambda = \\frac{h}{m_0 c}(1 - \\cos\\phi)$', n: '$\\phi = 180^\\circ$ হলে $\\Delta\\lambda_{\\max} = 0.048\\,\\text{\\AA}$' }]] },
        { label: 'তেজস্ক্রিয় ক্ষয়', subs: [[{ r: '$N = N_0 e^{-\\lambda t}$', p: '$T_{1/2} = \\frac{\\ln 2}{\\lambda} = \\frac{0.693}{\\lambda}$', n: 'গড় আয়ু $\\tau = \\frac{1}{\\lambda} = 1.44\\,T_{1/2}$' }]] }
      ]
    },

    /* ================= HIGHER MATH ================= */
    {
      id: 'fc_math_matrix', isDefault: true, subject: 'math', paper: '1', chapter: 'ম্যাট্রিক্স ও নির্ণায়ক',
      title: 'ম্যাট্রিক্স, বিপরীত ম্যাট্রিক্স ও নির্ণায়ক ফ্লো',
      root: '$A = [a_{ij}]$',
      sub: 'উচ্চতর গণিত ১ম পত্র',
      rx: /(?:ম্যাট্রিক্স|নির্ণায়ক|ব্যতিক্রমী|বিপরীত\s*ম্যাট্রিক্স|adjoint|অ্যাডজয়েন্ট|ক্রেমার|সারি|কলাম)/i,
      groups: [
        { label: 'ব্যতিক্রমী ও বিপরীত', subs: [[{ r: '$|A| = 0$', p: 'ব্যতিক্রমী ($A^{-1}$ নেই)', n: '$|A| \\neq 0 \\to A^{-1} = \\frac{\\operatorname{adj}(A)}{|A|}$' }]] },
        { label: 'গুরুত্বপূর্ণ ডিটারমিন্যান্ট', subs: [[{ r: '$|kA| = k^n |A|$', p: '$|\\operatorname{adj}(A)| = |A|^{n-1}$', n: '$|A^{-1}| = \\frac{1}{|A|}$ • $(AB)^{-1} = B^{-1}A^{-1}$' }]] },
        { label: 'গুণনের শর্ত', subs: [[{ r: '$A_{m\\times n} \\cdot B_{n\\times p}$', p: 'ক্রম হবে $m \\times p$', n: 'সাধারণত $AB \\neq BA$' }]] }
      ]
    },
    {
      id: 'fc_math_line_circle', isDefault: true, subject: 'math', paper: '1', chapter: 'সরলরেখা ও বৃত্ত',
      title: 'সরলরেখা ও বৃত্ত সমীকরণ সিদ্ধান্ত বৃক্ষ',
      root: 'স্থানাঙ্ক জ্যামিতি',
      sub: 'ঢাল • লম্ব • স্পর্শক',
      rx: /(?:সরলরেখা|বৃত্ত|স্পর্শক|অভিলম্ব|কেন্দ্র.*ব্যাসার্ধ|লম্ব\s*দূরত্ব|ছেদবিন্দু|জ্যা|সাধারণ\s*স্পর্শক)/i,
      groups: [
        { label: 'সরলরেখা', subs: [[{ r: 'ঢাল $m = \\tan\\theta$', p: '$y = mx + c$ • $\\frac{x}{a} + \\frac{y}{b} = 1$', n: 'লম্ব: $m_1 m_2 = -1$ • $d = \\frac{|ax_1+by_1+c|}{\\sqrt{a^2+b^2}}$' }]] },
        { label: 'বৃত্তের সাধারণ রূপ', subs: [[{ r: '$x^2+y^2+2gx+2fy+c=0$', p: 'কেন্দ্র $(-g, -f)$', n: '$r = \\sqrt{g^2+f^2-c}$ • $x$-ছেদ: $2\\sqrt{g^2-c}$' }]] },
        { label: 'স্পর্শকের শর্ত', subs: [[{ r: 'কেন্দ্র $\\to$ রেখার দূরত্ব', p: '$d = r \\Rightarrow$ স্পর্শক', n: '$d < r$ ছেদক • $d > r$ বাইরে' }]] }
      ]
    },
    {
      id: 'fc_math_trig', isDefault: true, subject: 'math', paper: '1', chapter: 'ত্রিকোণমিতি',
      title: 'ত্রিকোণমিতিক রূপান্তর ও ত্রিভুজ সূত্র ম্যাপ',
      root: '$\\sin \\bullet \\cos \\bullet \\tan$',
      sub: 'সংযুক্ত কোণ ও সমাধান',
      rx: /(?:ত্রিকোণমিতি|সাইন\s*সূত্র|কোসাইন\s*সূত্র|sin\s*2|cos\s*2|tan⁻¹|সাধারণ\s*সমাধান|পরিবৃত্ত|অন্তর্বৃত্ত)/i,
      groups: [
        { label: 'দ্বিগুণ ও অর্ধকোণ', subs: [[{ r: '$\\sin 2A = 2\\sin A\\cos A$', p: '$\\cos 2A = 1-2\\sin^2 A = 2\\cos^2 A - 1$', n: '$1+\\cos 2A = 2\\cos^2 A$ • $1-\\cos 2A = 2\\sin^2 A$' }]] },
        { label: 'ত্রিভুজের ধর্ম', subs: [[{ r: 'সাইন সূত্র', p: '$\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C} = 2R$', n: 'কোসাইন: $\\cos A = \\frac{b^2+c^2-a^2}{2bc}$' }]] },
        { label: 'বিপরীত ও সাধারণ সমাধান', subs: [[{ r: '$\\sin\\theta = \\sin\\alpha$', p: '$\\theta = n\\pi + (-1)^n \\alpha$', n: '$\\cos\\theta = \\cos\\alpha \\to 2n\\pi \\pm \\alpha$' }]] }
      ]
    },
    {
      id: 'fc_math_limits', isDefault: true, subject: 'math', paper: '1', chapter: 'অন্তরীকরণ',
      title: 'লিমিট ও ৭ অনির্ণেয় রূপ সমাধান বৃক্ষ',
      root: '$\\lim_{x\\to a} f(x)$',
      sub: 'L’Hôpital • ধারা • প্রমিত',
      rx: /(?:লিমিট|অনির্ণেয়|অবিচ্ছিন্নতা|লা\s*হসপিটাল|L'Hôpital|e\^?x|lim_?)/i,
      groups: [
        { label: '$\\frac{0}{0}$ বা $\\frac{\\infty}{\\infty}$ রূপ', subs: [[{ r: 'L’Hôpital নিয়ম', p: "$\\lim \\frac{f'(x)}{g'(x)}$", n: 'অথবা উৎপাদক / অনুবন্ধী দিয়ে সরল' }]] },
        { label: '$1^{\\infty}$ রূপ', subs: [[{ r: '$f(x)^{g(x)} \\to 1^{\\infty}$', p: '$e^{\\lim g(x)\\,[f(x)-1]}$', n: 'যেমন: $\\left(1 + \\frac{k}{x}\\right)^x \\to e^k$' }]] },
        { label: 'প্রমিত ত্রিকোণমিতিক', subs: [[{ r: '$x \\to 0$ (রেডিয়ানে!)', p: '$\\frac{\\sin x}{x} = 1$ • $\\frac{\\tan x}{x} = 1$', n: '$\\frac{1-\\cos x}{x^2} = \\frac{1}{2}$' }]] }
      ]
    },
    {
      id: 'fc_math_diff', isDefault: true, subject: 'math', paper: '1', chapter: 'অন্তরীকরণ',
      title: 'অন্তরীকরণ কৌশল ও চরমমান (Max/Min) বৃক্ষ',
      root: '$\\frac{dy}{dx}$',
      sub: 'চেইন • লগ • চরমমান',
      rx: /(?:অন্তরজ|অন্তরীকরণ|গুরুমান|লঘুমান|সর্বোচ্চ\s*ক্ষেত্রফল|সর্বনিম্ন|স্পর্শকের\s*ঢাল|লগারিদমিক\s*অন্তরীকরণ)/i,
      groups: [
        { label: 'ফাংশনের ওপর ফাংশন', subs: [[{ r: '$y = u^v$', p: '$\\ln$ নিয়ে অন্তরীকরণ', n: "$\\frac{dy}{dx} = u^v\\left[v'\\ln u + v\\frac{u'}{u}\\right]$" }]] },
        { label: 'পরামিতিক ও অব্যক্ত', subs: [[{ r: '$x(t),\\, y(t)$', p: '$\\frac{dy}{dx} = \\frac{dy/dt}{dx/dt}$', n: 'অব্যক্ত: $\\frac{dy}{dx} = -\\frac{F_x}{F_y}$' }]] },
        { label: 'চরমমান নির্ণয়', subs: [[{ r: "$f'(x) = 0$", p: "$f''(x) < 0 \\Rightarrow$ গুরুমান (Max)", n: "$f''(x) > 0 \\Rightarrow$ লঘুমান (Min)" }]] }
      ]
    },
    {
      id: 'fc_math_integ', isDefault: true, subject: 'math', paper: '1', chapter: 'যোগজীকরণ',
      title: 'যোগজীকরণ কৌশল বাছাই (কিং • আংশিক • ক্ষেত্রফল)',
      root: '$\\int f(x)\\,dx$',
      sub: 'অনির্দিষ্ট ও নির্দিষ্ট যোগজ',
      rx: /(?:যোগজ|সমাকলন|কিং\s*প্রপার্টি|আংশিক\s*যোগজ|ক্ষেত্রফল.*বক্ররেখা|\\int)/i,
      groups: [
        { label: 'প্রতিস্থাপন ও আদর্শ রূপ', subs: [[{ r: "$\\int \\frac{f'(x)}{f(x)}\\,dx$", p: '$\\ln|f(x)| + c$', n: "$\\int e^x[f(x)+f'(x)]\\,dx = e^x f(x) + c$" }]] },
        { label: 'আংশিক যোগজ (LIATE)', subs: [[{ r: '$\\int u\\,v\\,dx$', p: "$u\\int v\\,dx - \\int\\left(u'\\int v\\,dx\\right)dx$", n: 'ক্রম: Log > Inv > Alg > Trig > Exp' }]] },
        { label: 'কিং প্রপার্টি (নির্দিষ্ট)', subs: [[{ r: '$x \\to a + b - x$', p: '$\\int_0^{\\pi/4}\\ln(1+\\tan x)\\,dx = \\frac{\\pi}{8}\\ln 2$', n: 'জোড়: $2\\int_0^a$ • বিজোড়: $0$' }]] }
      ]
    },
    {
      id: 'fc_math_pc', isDefault: true, subject: 'math', paper: '1', chapter: 'বিন্যাস ও সমাবেশ',
      title: 'বিন্যাস (Permutation) বনাম সমাবেশ (Combination)',
      root: 'ক্রম গুরুত্বপূর্ণ?',
      sub: '$^n P_r$ বনাম $^n C_r$',
      rx: /(?:বিন্যাস|সমাবেশ|বৃত্তাকার\s*বিন্যাস|nPr|nCr|চাবির\s*রিং|ফ্যাক্টরিয়াল)/i,
      groups: [
        { label: 'হ্যাঁ $\\to$ বিন্যাস ($^n P_r$)', subs: [[{ r: 'ক্রম বিবেচ্য', p: '$\\frac{n!}{(n-r)!}$', n: 'একজাতীয় থাকলে $\\div p!q!$ • বৃত্ত: $(n-1)!$' }]] },
        { label: 'না $\\to$ সমাবেশ ($^n C_r$)', subs: [[{ r: 'শুধু বাছাই', p: '$\\frac{n!}{r!(n-r)!}$', n: '$^n C_x = {^n C_y} \\Rightarrow x=y$ বা $x+y=n$' }]] },
        { label: 'বিশেষ শর্ত', subs: [[{ r: 'সর্বদা একত্রে', p: 'একটি বস্তু ধরে $\\times$ নিজস্ব বিন্যাস', n: 'একত্রে নয় $=$ মোট $-$ একত্রে' }]] }
      ]
    },
    {
      id: 'fc_math_complex', isDefault: true, subject: 'math', paper: '2', chapter: 'জটিল সংখ্যা',
      title: 'জটিল সংখ্যা, আর্গুমেন্ট ও এককের ঘনমূল',
      root: '$z = x + iy = r e^{i\\theta}$',
      sub: 'উচ্চতর গণিত ২য় পত্র',
      rx: /(?:জটিল\s*সংখ্যা|আর্গুমেন্ট|মডুলাস|এককের\s*ঘনমূল|ω|অনুবন্ধী|বর্গমূল.*i)/i,
      groups: [
        { label: 'মডুলাস ও মুখ্য আর্গুমেন্ট', subs: [[{ r: '$r = \\sqrt{x^2+y^2}$', p: '$-\\pi < \\theta \\le \\pi$', n: 'II: $\\pi-\\alpha$ • III: $-(\\pi-\\alpha)$ • IV: $-\\alpha$' }]] },
        { label: 'এককের ঘনমূল ($1, \\omega, \\omega^2$)', subs: [[{ r: 'মৌলিক ধর্ম', p: '$1 + \\omega + \\omega^2 = 0$ • $\\omega^3 = 1$', n: '৩টি ক্রমিক ঘাতের যোগফল $= 0$' }]] },
        { label: '$i$-এর ঘাত', subs: [[{ r: '$4$ দিয়ে ভাগশেষ', p: '$i^{4n}=1,\\; i^{4n+1}=i,\\; i^{4n+2}=-1,\\; i^{4n+3}=-i$', n: 'পরপর ৪টি ঘাতের যোগফল $= 0$' }]] }
      ]
    },
    {
      id: 'fc_math_poly', isDefault: true, subject: 'math', paper: '2', chapter: 'বহুপদী ও বহুপদী সমীকরণ',
      title: 'বহুপদী সমীকরণ ও মূল-সহগ (Vieta) বৃক্ষ',
      root: '$ax^2 + bx + c = 0$',
      sub: 'নিশ্চায়ক ও মূলের প্রকৃতি',
      rx: /(?:বহুপদী|দ্বিঘাত|নিশ্চায়ক|মূলদ্বয়|ত্রিঘাত|সমান\s*মূল|জটিল\s*মূল|মূলের\s*প্রকৃতি)/i,
      groups: [
        { label: 'নিশ্চায়ক $D = b^2 - 4ac$', subs: [[{ r: '$D = 0 \\to$ সমান বাস্তব', p: '$D > 0$ পূর্ণবর্গ $\\to$ মূলদ', n: '$D < 0 \\to$ অনুবন্ধী জটিল মূল' }]] },
        { label: 'মূল-সহগ সম্পর্ক', subs: [[{ r: 'দ্বিঘাত ($\\alpha, \\beta$)', p: '$\\alpha + \\beta = -\\frac{b}{a}$ • $\\alpha\\beta = \\frac{c}{a}$', n: 'বিপরীত: $b=0$ • গৌণিক বিপরীত: $a=c$' }]] },
        { label: 'সাধারণ মূল শর্ত', subs: [[{ r: 'একটি সাধারণ মূল', p: '$(c_1a_2-c_2a_1)^2 = (b_1c_2-b_2c_1)(a_1b_2-a_2b_1)$', n: 'দুটি সাধারণ $\\Rightarrow$ সহগ অনুপাত সমান' }]] }
      ]
    },
    {
      id: 'fc_math_conic', isDefault: true, subject: 'math', paper: '2', chapter: 'কনিক',
      title: 'কনিক শনাক্তকরণ সিদ্ধান্ত বৃক্ষ ($e$ ও $\\Delta$)',
      root: '$ax^2+2hxy+by^2+\\dots=0$',
      sub: 'পরাবৃত্ত • উপবৃত্ত • অধিবৃত্ত',
      rx: /(?:কনিক|পরাবৃত্ত|উপবৃত্ত|অধিবৃত্ত|উৎকেন্দ্রিকতা|নাভিলম্ব|উপকেন্দ্র|নিয়ামক|অসীমতট)/i,
      groups: [
        { label: 'পরাবৃত্ত (Parabola)', subs: [[{ r: '$e = 1$ • $h^2 = ab$', p: '$y^2 = 4ax$', n: 'উপকেন্দ্র $(a,0)$ • নাভিলম্ব $4|a|$' }]] },
        { label: 'উপবৃত্ত (Ellipse)', subs: [[{ r: '$0 < e < 1$ • $h^2 < ab$', p: '$\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1$', n: '$e = \\sqrt{1 - \\frac{b^2}{a^2}}$ • নাভিলম্ব $\\frac{2b^2}{a}$' }]] },
        { label: 'অধিবৃত্ত (Hyperbola)', subs: [[{ r: '$e > 1$ • $h^2 > ab$', p: '$\\frac{x^2}{a^2} - \\frac{y^2}{b^2} = 1$', n: '$e = \\sqrt{1 + \\frac{b^2}{a^2}}$ • অসীমতট $y = \\pm\\frac{b}{a}x$' }]] }
      ]
    },
    {
      id: 'fc_math_prob', isDefault: true, subject: 'math', paper: '2', chapter: 'বিস্তার পরিমাপ ও সম্ভাবনা',
      title: 'সম্ভাবনা সিদ্ধান্ত বৃক্ষ (সংযোগ • গুণন • শর্তাধীন)',
      root: '$P(A) = \\frac{\\text{অনুকূল}}{\\text{মোট}}$',
      sub: 'বর্জনশীল • স্বাধীন • বেইজ',
      rx: /(?:সম্ভাবনা|বর্জনশীল|অবর্জনশীল|স্বাধীন\s*ঘটনা|শর্তাধীন|বিচ্যুতি|ভেদাঙ্ক|পুনরাবৃত্তি\s*বাদ)/i,
      groups: [
        { label: 'সংযোগ (OR / অথবা)', subs: [[{ r: 'বর্জনশীল', p: '$P(A\\cup B) = P(A) + P(B)$', n: 'অবর্জনশীল হলে $- P(A\\cap B)$' }]] },
        { label: 'গুণন (AND / এবং)', subs: [[{ r: 'স্বাধীন ঘটনা', p: '$P(A\\cap B) = P(A)\\cdot P(B)$', n: 'নির্ভরশীল হলে $P(A)\\cdot P(B|A)$' }]] },
        { label: 'পূরক ও বিস্তার', subs: [[{ r: 'অন্তত একটি', p: '$1 - P(\\text{কোনোটিই নয়})$', n: 'ভেদাঙ্ক $\\sigma^2 = E(X^2) - [E(X)]^2$' }]] }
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
      .ft-scroll.is-compact-peek { overflow-x:auto; overflow-y:hidden; padding:12px 10px 14px; border-radius:14px; background:var(--material-low, rgba(15,23,42,0.55)); border:1px solid var(--rw-line, rgba(148,163,184,0.18)); scrollbar-width:thin; -webkit-overflow-scrolling:touch; }
      html.light-mode .ft-scroll.is-compact-peek { background:var(--material-low, #f8fafc); border-color:var(--rw-line, #cbd5e1); }
      .ft-tree.is-compact-peek { display:flex !important; flex-direction:row !important; align-items:center !important; width:max-content !important; transform:none !important; gap:0; }
      .ft-tree.is-compact-peek .ft-root-wrap { flex-shrink:0 !important; margin:0 !important; display:flex !important; align-items:center !important; }
      .ft-tree.is-compact-peek .ft-root-box { min-width:104px !important; max-width:160px !important; padding:8px 11px !important; border-radius:11px !important; word-break:break-word; overflow-wrap:anywhere; text-align:center !important; }
      .ft-tree.is-compact-peek .ft-root-box strong { font-size:12px !important; line-height:1.45 !important; display:block; }
      .ft-tree.is-compact-peek .ft-root-box small { font-size:9.5px !important; display:block; margin-top:2px; }
      .ft-tree.is-compact-peek .ft-groups { display:flex !important; flex-direction:column !important; gap:0 !important; flex-shrink:0 !important; padding-left:20px !important; }
      .ft-tree.is-compact-peek .ft-group-row { display:flex !important; flex-direction:row !important; align-items:center !important; flex-wrap:nowrap !important; gap:0 !important; position:relative !important; padding:6px 0 !important; margin:0 !important; }
      .ft-tree.is-compact-peek .ft-cat-badge { font-size:10.5px !important; padding:5px 10px !important; flex-shrink:0 !important; white-space:nowrap !important; position:relative !important; z-index:2 !important; width:auto !important; max-width:none !important; margin:0 !important; line-height:1.4 !important; }
      .ft-tree.is-compact-peek .ft-sub-list { display:flex !important; flex-direction:column !important; gap:0 !important; flex-shrink:0 !important; }
      .ft-tree.is-compact-peek .ft-sub-row { display:flex !important; flex-direction:row !important; align-items:center !important; flex-wrap:nowrap !important; position:relative !important; padding:4px 0 !important; margin:0 !important; }
      .ft-tree.is-compact-peek .ft-arrow-step { flex-shrink:0 !important; display:inline-grid !important; grid-template-columns:minmax(0,1fr) !important; grid-template-rows:1fr auto 1fr !important; align-items:center !important; justify-items:stretch !important; min-width:104px !important; max-width:240px !important; padding:0 2px !important; align-self:stretch !important; }
      .ft-tree.is-compact-peek .ft-arrow-line { grid-row:2 !important; justify-self:stretch !important; position:relative !important; width:auto !important; margin:0 -2px 0 -3px !important; height:2px !important; transform:none !important; }
      .ft-tree.is-compact-peek .ft-prod-chip { padding:7px 11px !important; border-radius:10px !important; flex-shrink:0 !important; max-width:290px !important; }
      .ft-tree.is-compact-peek .ft-prod-formula { font-size:11.5px !important; line-height:1.5 !important; }
      .ft-tree.is-compact-peek .ft-prod-name { font-size:10px !important; line-height:1.4 !important; margin-top:2px; }
      .ft-tree.is-compact-peek .ft-reagent-txt { grid-row:1 !important; align-self:end !important; justify-self:center !important; padding:0 10px 4px 10px !important; font-size:10.5px !important; line-height:1.3 !important; white-space:nowrap !important; position:relative !important; }
      .ft-tree .katex { font-size:1.02em; font-weight:400 !important; line-height:1.25; }
      .ft-tree .katex-display { margin:0.15em 0 !important; }
      /* Unified Flowchart Typography Harmony: smooth Hind Siliguri 500–600 paired with native KaTeX (ZERO bold-LaTeX-bold jarring!) */
      .ft-tree { font-family:'Hind Siliguri','Noto Sans Bengali',system-ui,sans-serif; }
      .ft-tree .ft-root-box strong { font-weight:600 !important; letter-spacing:0; }
      .ft-tree .ft-root-box small { font-weight:500 !important; opacity:0.86; }
      .ft-tree .ft-cat-badge { font-weight:600 !important; letter-spacing:0; }
      .ft-tree .ft-reagent-txt { font-weight:500 !important; letter-spacing:0; }
      .ft-tree .ft-prod-formula { font-weight:500 !important; letter-spacing:0; }
      .ft-tree .ft-prod-name { font-weight:400 !important; opacity:0.86; }
      /* ---- Mobile Vertical Stacked Flowchart Tree (<= 640px: 100% readable, ZERO sideways cutoff!) ---- */
      @media (max-width:767px) {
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
      /* Compact trees have their own geometry. Keep branch endpoints independent
         of the fullscreen zoom stage, viewport and KaTeX line height. */
      .ft-scroll.is-compact-peek { flex:none; max-width:100%; }
      @media (min-width:768px) {
        /* Start tall previews at the root, not halfway down a long branch list. */
        .ft-scroll.is-compact-peek .ft-tree.is-compact-peek {
          flex-direction:column !important; align-items:flex-start !important;
          padding-left:4px; width:max-content !important;
        }
        .ft-tree.is-compact-peek .ft-root-wrap { padding-bottom:10px; position:relative; }
        .ft-tree.is-compact-peek .ft-root-box { max-width:340px !important; }
        .ft-tree.is-compact-peek .ft-stem-line { display:none !important; }
        .ft-tree.is-compact-peek .ft-groups { margin-left:12px !important; }
        .ft-tree.is-compact-peek .ft-group-row:first-child > .ft-v-grp {
          display:block !important; top:-10px !important;
        }
        .ft-tree.is-compact-peek { min-width:max-content !important; gap:0 !important; }
        .ft-tree.is-compact-peek :is(.ft-root-wrap,.ft-group-row,.ft-sub-row) {
          gap:0 !important; align-items:center !important; flex-direction:row !important;
        }
        .ft-tree.is-compact-peek .ft-arrow-step {
          grid-template-rows:minmax(max-content,1fr) 2px 1fr !important;
          padding:0 !important;
        }
        .ft-tree.is-compact-peek .ft-arrow-line {
          display:block !important; margin:0 -1px !important; align-self:center !important;
        }
        .ft-tree.is-compact-peek .ft-reagent-txt {
          position:static !important; transform:none !important; white-space:normal !important;
          text-align:center; overflow-wrap:anywhere;
        }
        .ft-tree.is-compact-peek .ft-group-row:only-child::before { width:21px !important; }
      }
      @media (max-width:767px) {
        /* Mobile is a vertical tree. Use a single stem with elbows terminating
           at the last branch, and a downward arrow for every product. */
        :is(#fl-list,.ft-scroll) .ft-tree .ft-groups {
          padding-left:15px !important; border:0 !important; gap:0 !important;
        }
        :is(#fl-list,.ft-scroll) .ft-tree .ft-group-row {
          position:relative; margin:0 0 10px !important;
        }
        :is(#fl-list,.ft-scroll) .ft-tree .ft-group-row::before {
          left:-11px !important; width:11px !important; top:20px !important;
        }
        :is(#fl-list,.ft-scroll) .ft-tree .ft-group-row > .ft-v-grp {
          display:block !important; left:-12px !important; top:-12px !important; bottom:-1px !important;
        }
        :is(#fl-list,.ft-scroll) .ft-tree .ft-group-row:last-child > .ft-v-grp {
          bottom:auto !important; height:33px !important;
        }
        :is(#fl-list,.ft-scroll) .ft-tree .ft-sub-list {
          margin:0 !important; padding:0 !important; min-width:0 !important;
        }
        :is(#fl-list,.ft-scroll) .ft-tree .ft-sub-row {
          margin:0 !important; padding:4px 0 !important; background:none !important; border:0 !important;
        }
        :is(#fl-list,.ft-scroll) .ft-tree .ft-sub-row::before { content:none !important; }
        :is(#fl-list,.ft-scroll) .ft-tree .ft-arrow-step {
          display:flex !important; flex-flow:row-reverse nowrap !important;
          justify-content:flex-end !important; margin:0 !important;
        }
        :is(#fl-list,.ft-scroll) .ft-tree .ft-arrow-line {
          display:block !important; flex:none !important; align-self:stretch !important;
          width:2px !important; min-width:2px !important; height:auto !important;
          min-height:18px; margin:0 6px 0 14px !important; transform:none !important;
        }
        :is(#fl-list,.ft-scroll) .ft-tree .ft-arrow-line::after {
          top:auto !important; bottom:-3px !important; left:-3px !important;
          right:auto !important; transform:none !important;
          border:4px solid transparent !important; border-top:6px solid #22d3ee !important;
          border-bottom:0 !important;
        }
        html.light-mode :is(#fl-list,.ft-scroll) .ft-tree .ft-arrow-line::after { border-top-color:#0891b2 !important; }
        #palla-qp-card .pqp-scroll-hint { display:none; }
      }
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
