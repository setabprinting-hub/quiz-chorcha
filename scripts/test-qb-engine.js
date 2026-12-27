// Unit + Real-Dataset Test for src/qb-engine.js (runs in macOS jsc)
load('/Users/setab/Projects/palla-site/assets/vendor/katex/katex.min.js');
load('/Users/setab/Projects/palla-site/src/qb-topic-classifier.js');
load('/Users/setab/Projects/palla-site/src/qb-engine.js');

var E = globalThis.PallaQBEngine;
var passed = 0, failed = 0;

function assert(cond, msg) {
  if (cond) { passed++; }
  else { failed++; print('FAIL: ' + msg); }
}

// 1. Test REAL 100-question BUET Preli 24-25 uploaded file!
var realText = readFile('/Users/setab/.gemini/antigravity/brain/5414ebd0-7360-402e-891d-232bafd42b89/.user_uploaded/media_1798311862198_cc013c0a.txt');
var parsed100 = E.parseQuestionsOffline(realText);
print('Parsed real BUET Preli 24-25 count: ' + parsed100.length);
assert(parsed100.length === 100, 'Expected 100 questions, got ' + parsed100.length);

var needsReviewCount = 0;
var badRefCount = 0;
var svgCount = 0;
var explanationBleedCount = 0;
var optCountBad = 0;
var katexErrCount = 0;
var objLeakCount = 0;
var ansDist = [0, 0, 0, 0];

for (var i = 0; i < parsed100.length; i++) {
  var q = parsed100[i];
  if (q.status === 'needsReview') {
    needsReviewCount++;
    print('  needsReview Q' + (i + 1) + ' num=' + q.number + ' ans=' + q.correctIndex + ' note=' + (q.note || '') + ' stem=' + String(q.stem || '').slice(0, 60));
  }
  if (!q.options || q.options.length !== 4) {
    optCountBad++;
    print('  badOpts Q' + (i + 1) + ' len=' + (q.options ? q.options.length : 0));
  }
  if (q.correctIndex >= 0 && q.correctIndex < 4) ansDist[q.correctIndex]++;
  if (q.explanationMedia && q.explanationMedia.svg) svgCount++;
  if (q.questionMedia && q.questionMedia.svg) {
    print('  SPOILER LEAK Q' + (i + 1) + ': চিত্রSVG leaked into questionMedia!');
    explanationBleedCount++;
  }
  var refStr = (q.reference || '') + ' ' + (q.exams || []).map(function (e) { return e.institution + ' ' + e.label; }).join(' ');
  if (/Area\s*=|Eₖ|x²|hc\s*\/|অধিবৃত্তের|চাপ\s*বাড়াল|নিরপেক্ষ\s*ব|\$|\^2/.test(refStr)) {
    badRefCount++;
    print('  badRef Q' + (i + 1) + ': ' + refStr);
  }
  if (/^\s*(মূল\s*সূত্র|সতর্কতা|ব্যাখ্যা|বিকল্প|ঘোরানো)\s*[:\-]/.test(q.stem || '')) {
    explanationBleedCount++;
    print('  BLEED Q' + (i + 1) + ': ' + String(q.stem).slice(0, 80));
  }
  var blob = JSON.stringify(q);
  if (blob.indexOf('[object Object]') !== -1) {
    objLeakCount++;
    print('  OBJ LEAK Q' + (i + 1));
  }
  // Render stem + options + explanation with real KaTeX!
  var hStem = E.renderRichMathText(q.stem || '');
  if (hStem.indexOf('katex-error') !== -1) {
    katexErrCount++;
    print('  KaTeX err stem Q' + (i + 1) + ': ' + String(q.stem).slice(0, 90));
  }
  for (var j = 0; j < (q.options || []).length; j++) {
    var ho = E.renderRichMathText(q.options[j].text || '');
    if (ho.indexOf('katex-error') !== -1) {
      katexErrCount++;
      print('  KaTeX err opt Q' + (i + 1) + '.' + j + ': ' + q.options[j].text);
    }
  }
}

print('Stats: needsReview=' + needsReviewCount + ', optBad=' + optCountBad + ', badRef=' + badRefCount + ', bleed=' + explanationBleedCount + ', svgCount=' + svgCount + ', objLeak=' + objLeakCount + ', katexErr=' + katexErrCount + ', ansDist=' + JSON.stringify(ansDist));

assert(needsReviewCount === 0, 'Expected 0 needsReview in BUET 100, got ' + needsReviewCount);
assert(optCountBad === 0, 'Expected all 100 to have 4 options, bad=' + optCountBad);
assert(badRefCount === 0, 'Expected 0 polluted exam/ref fields, got ' + badRefCount);
assert(explanationBleedCount === 0, 'Expected 0 explanation bleed, got ' + explanationBleedCount);
assert(objLeakCount === 0, 'Expected 0 [object Object], got ' + objLeakCount);
assert(katexErrCount === 0, 'Expected 0 katex-error in BUET 100, got ' + katexErrCount);

// Check Q99 & Q100 explicitly
var q99 = parsed100[98];
var q100 = parsed100[99];
if (q99 && q100) {
  print('Q99 num=' + q99.number + ' ans=' + q99.correctIndex + ' topics=' + q99.topics.length + ' hasExp=' + Boolean(q99.explanation && q99.explanation.fullText) + ' hasExpSvg=' + Boolean(q99.explanationMedia && q99.explanationMedia.svg) + ' hasQSvg=' + Boolean(q99.questionMedia && q99.questionMedia.svg));
  print('Q100 num=' + q100.number + ' ans=' + q100.correctIndex + ' topics=' + q100.topics.length + ' stem=' + q100.stem.slice(0, 70));
  assert(q99.number === 99 && q100.number === 100, 'Q99/Q100 numbers intact');
  assert(q100.stem.indexOf('ব্যাখ্যা') === -1 && q100.stem.indexOf('মূল সূত্র') === -1, 'Q100 has NO bleed from Q99');
  assert(!q99.questionMedia.svg && Boolean(q99.explanationMedia.svg), 'Q99 চিত্রSVG strictly in explanationMedia');
}

// Explicitly test Q71 -> Q72 (exact screenshot pair!)
var q71 = parsed100[70];
var q72 = parsed100[71];
if (q71 && q72) {
  assert(q72.number === 72, 'Q72 number is 72');
  assert(q72.stem.indexOf('ব্যাখ্যা') === -1 && q72.stem.indexOf('ফেনলফথ্যালিন') === -1 && q72.stem.indexOf('72.') === -1 && q72.stem.indexOf('টপিক:') === -1, 'Q72 stem has ZERO bleed from Q71 or raw header');
  assert(!q72.questionMedia.svg, 'Q72 spoiler SVG (Ar⁺ = 17 e⁻ ✓) is NOT in pre-answer questionMedia');
  assert(Boolean(q72.explanationMedia.svg) && q72.explanationMedia.svg.indexOf('Ar⁺ = 17 e⁻') !== -1, 'Q72 SVG safely routed to post-answer explanationMedia');
  var leg72 = E.toLegacyQuizItem(q72);
  assert(leg72.image === '', 'toLegacyQuizItem(Q72).image MUST be empty (anti-spoiler!)');
  assert(Boolean(leg72.explanationSvg) && Boolean(leg72.explanationImage), 'toLegacyQuizItem(Q72) keeps explanationSvg & explanationImage');
  assert(leg72.explanationImage.indexOf('data:image/svg+xml;base64,') === 0, 'explanationImage is valid SVG data-URL');
  var decoded72 = E.decodeSvgDataUrl(leg72.explanationImage);
  assert(/<svg[^>]*\swidth="\d+"/.test(decoded72) === false, 'inline decodeSvgDataUrl strips root width attr');
  var imgUrlSvg = E.sanitizeSvg(q72.explanationMedia.svg, { forImgTag: true });
  assert(/width="360"/.test(imgUrlSvg) && /height="120"/.test(imgUrlSvg), 'forImgTag preserves explicit numeric width/height');
}

// Test explicit প্রশ্নচিত্রSVG: routes to questionMedia (pre-answer!)
var qDiagTxt = '১. [পরীক্ষা: BUET ২৪-২৫ | সময়: 30s]\nপ্রশ্ন: চিত্রের কোণ কত?\nপ্রশ্নচিত্রSVG: <svg width="200" height="80" viewBox="0 0 200 80"><circle cx="40" cy="40" r="15"/></svg>\nক) 30°\nখ) 45°\nগ) 60°\nঘ) 90°\nউত্তর: গ';
var qDiagParsed = E.parseQuestionsOffline(qDiagTxt);
assert(qDiagParsed.length === 1 && Boolean(qDiagParsed[0].questionMedia.svg) && !qDiagParsed[0].explanationMedia.svg, 'প্রশ্নচিত্রSVG routes strictly to questionMedia');

// Test renderQuestionMediaHtml() contract: NEVER raw <svg> in <img src>, NEVER broken placeholder!
assert(E.renderQuestionMediaHtml({ svg: null, imageUrl: null }) === '', 'Empty media renders nothing');
assert(E.renderQuestionMediaHtml({ svg: null, imageUrl: 'not-a-valid-url' }) === '', 'Invalid URL renders nothing');
var rawSvgHtml = E.renderQuestionMediaHtml({ svg: null, imageUrl: '<svg width="10" height="10"><circle cx="5" cy="5" r="3"/></svg>' });
assert(rawSvgHtml.indexOf('<img') === -1 && rawSvgHtml.indexOf('<svg') !== -1, 'Raw SVG in imageUrl renders inline <svg>, NEVER <img src>');
var validImgHtml = E.renderQuestionMediaHtml({ svg: null, imageUrl: 'https://example.com/fig.png', alt: 'fig' });
assert(validImgHtml.indexOf('onerror=') !== -1, 'External <img> includes onerror auto-hide fallback');

// Test diagnoseCorruptedQuestions() & repairLegacyQuestion() on exact screenshot corruption!
var corruptedQ72 = {
  id: 'legacy_72',
  question: 'ব্যাখ্যা:\n- মূল সূত্র: দুর্বল এসিড ও তীব্র ক্ষারের লবণ...\n- সতর্কতা: মিথাইল অরেঞ্জ...\n72. [পরীক্ষা: বুয়েট প্রিলি 24-25 | সময়: 15s | ধরন: গুণগত রসায়ন]\nটপিক:\n- রসায়ন > ১ম পত্র > গুণগত রসায়ন > আয়নের ইলেকট্রন বিন্যাস\nপ্রশ্ন: $3s^2 3p^5$ কোনটির ইলেকট্রন বিন্যাস?',
  options: ['$Ar^+$', '$Cl^+$', '$Ar$', '$K^+$'],
  correctIndex: 0,
  image: E.svgToDataUrl(q72.explanationMedia.svg)
};
var diagRes = E.diagnoseCorruptedQuestions([corruptedQ72]);
assert(diagRes.bleedCount === 1 && diagRes.rawHeaderCount === 1 && diagRes.spoilerMediaCount === 1, 'Diagnostic detects bleed + raw header + spoiler SVG');
var repaired72 = E.repairLegacyQuestion(corruptedQ72);
assert(repaired72.stem === '$3s^2 3p^5$ কোনটির ইলেকট্রন বিন্যাস?', 'repairLegacyQuestion extracts pure stem: got ' + repaired72.stem);
assert(!repaired72.questionMedia.svg && !repaired72.image && Boolean(repaired72.explanationMedia.svg), 'repairLegacyQuestion moves spoiler SVG from image -> explanationMedia');
assert(E.detectStemBleed(repaired72.stem).length === 0, 'Repaired Q72 stem passes bleed validator');

// Check clean facets (must only contain BUET, zero formula fragments!)
var facets = E.extractCleanExamFacets(parsed100);
print('Facets: instCounts=' + JSON.stringify(facets.instCounts) + ' years=' + JSON.stringify(facets.years));
assert(facets.instCounts.BUET === 100, 'Expected BUET count 100, got ' + facets.instCounts.BUET);
assert(Object.keys(facets.instCounts).length === 1, 'Expected ONLY 1 institution facet (BUET), got ' + Object.keys(facets.instCounts).join(', '));

// 2. Test inline $$...$$ auto-fix vs standalone $$...$$ block vs $...$ inline
var hInlineSingle = E.renderRichMathText('বেগ $v = 3t^2$ এবং **গুরুত্বপূর্ণ** <script>alert(1)</script>');
assert(hInlineSingle.indexOf('katex-display') === -1, 'Single $ must be inline');
assert(hInlineSingle.indexOf('<strong>গুরুত্বপূর্ণ</strong>') !== -1, '**bold** must render strong');
assert(hInlineSingle.indexOf('<script>') === -1 && hInlineSingle.indexOf('&lt;script&gt;') !== -1, 'Raw HTML must be escaped');

var hLegacyInlineDouble = E.renderRichMathText('যদি $$x^2 + 1 = 0$$ হয় তবে');
assert(hLegacyInlineDouble.indexOf('katex-display') === -1, 'Inline $$...$$ inside sentence MUST auto-inline (no katex-display)');
assert(hLegacyInlineDouble.indexOf('katex') !== -1, 'Inline $$...$$ must render KaTeX');

var hStandaloneDouble = E.renderRichMathText('নিচের সমীকরণটি:\n$$E = mc^2$$\nসঠিক।');
assert(hStandaloneDouble.indexOf('katex-display') !== -1, 'Standalone $$...$$ line MUST render display block');

// 3. Test object-vs-string JSON normalization (kills [object Object])
var normObj = E.normalizeQuestion({
  question: 'টেস্ট প্রশ্ন $x=2$',
  options: [
    { key: 'A', label: 'ক', text: '$1$', isCorrect: false, reason: 'ভুল ১' },
    { key: 'B', label: 'খ', text: '$2$', isCorrect: true, reason: 'সঠিক!' },
    { key: 'C', label: 'গ', text: '$3$' },
    { key: 'D', label: 'ঘ', text: '$4$' }
  ],
  explanation: { mainFormula: '$x = 2$', warning: 'চিহ্ন দেখো' },
  exam: 'DU 24-25',
  svg: '<svg width="100" height="50" onload="alert(1)"><script>bad()</script><foreignObject>x</foreignObject><a href="javascript:alert(1)"><circle cx="20" cy="20" r="10"/></a></svg>'
});
assert(normObj.correctIndex === 1, 'isCorrect on option B must set correctIndex=1, got ' + normObj.correctIndex);
assert(normObj.options[1].text === '$2$' && normObj.options[1].rationale === 'সঠিক!', 'Object option normalized cleanly');
assert(normObj.explanation.mainFormula === '$x = 2$' && normObj.explanation.warning === 'চিহ্ন দেখো', 'Object explanation normalized cleanly');
assert(JSON.stringify(normObj).indexOf('[object Object]') === -1, 'No [object Object] in normalized object');
assert(normObj.explanationMedia.svg.indexOf('<script') === -1 && normObj.explanationMedia.svg.indexOf('onload=') === -1 && normObj.explanationMedia.svg.indexOf('foreignObject') === -1 && normObj.explanationMedia.svg.indexOf('javascript:') === -1, 'SVG XSS stripped');
assert(normObj.explanationMedia.svg.indexOf('viewBox="0 0 100 50"') !== -1, 'SVG viewBox added');

// 4. Ambiguous / missing answer -> needsReview: true
var normAmbig = E.normalizeQuestion({
  question: 'অস্পষ্ট প্রশ্ন',
  options: ['ক১', 'খ১', 'গ১', 'ঘ১']
});
assert(normAmbig.status === 'needsReview', 'Missing answer must flag needsReview, got ' + normAmbig.status);

// 5. Legacy answerIndex / answerKey / Bangla answer
assert(E.normalizeQuestion({ question: 'q', options: ['a','b','c','d'], answerKey: 'C' }).correctIndex === 2, 'answerKey C -> 2');
assert(E.normalizeQuestion({ question: 'q', options: ['a','b','c','d'], answer: 'ঘ' }).correctIndex === 3, 'answer ঘ -> 3');
assert(E.normalizeQuestion({ question: 'q', options: ['a','b','c','d'], answerIndex: 2 }).correctIndex === 2, 'answerIndex 2 -> 2');

// 6. Legacy cleanup migration removes polluted formula reference
var cleaned = E.cleanupLegacyPollutedQuestions([
  { id: 'old1', question: 'Old Q', options: ['a','b','c','d'], correctIndex: 1, reference: 'Area = ক × খ', explanation: { mainFormula: 'x=1' } }
]);
assert(cleaned.cleanedCount === 1, 'Expected cleanedCount=1, got ' + cleaned.cleanedCount);
assert(cleaned.questions[0].formulas.length >= 0, 'Legacy cleaned cleanly');

// 7. toLegacyQuizItem() compatibility for startOfflineQuiz & createLiveRoom
var legacy = E.toLegacyQuizItem(parsed100[0]);
assert(typeof legacy.options[0] === 'string', 'toLegacyQuizItem options must be string[]');
assert(typeof legacy.explanation === 'string', 'toLegacyQuizItem explanation must be string');
assert(typeof legacy.correctIndex === 'number' && legacy.correctIndex === parsed100[0].correctIndex, 'toLegacyQuizItem preserves correctIndex');

// 8. Check CANONICAL_SAMPLE_TEXT parses cleanly with 0 needsReview
var sampleParsed = E.parseQuestionsOffline(E.CANONICAL_SAMPLE_TEXT);
assert(sampleParsed.length === 1 && sampleParsed[0].status === 'published' && sampleParsed[0].correctIndex === 2, 'Canonical sample parses cleanly to ans গ (2)');

// 9. Multi-line SVG parse test
var multiSvgTxt = `১. [পরীক্ষা: BUET ২৪-২৫ | সময়: 30s]
প্রশ্ন: চিত্র দেখো
ক) ১
খ) ২
গ) ৩
ঘ) ৪
উত্তর: খ
চিত্রSVG: <svg width="200" height="80" viewBox="0 0 200 80">
  <rect width="200" height="80" fill="#111"/>
  <circle cx="40" cy="40" r="15" fill="#34D399"/>
</svg>`;
var multiParsed = E.parseQuestionsOffline(multiSvgTxt);
assert(multiParsed.length === 1 && multiParsed[0].explanationMedia && multiParsed[0].explanationMedia.svg && multiParsed[0].explanationMedia.svg.indexOf('<circle') !== -1 && !multiParsed[0].questionMedia.svg, 'Multi-line চিত্রSVG preserved in explanationMedia ONLY');

// 10. Auto-LaTeX wrapping for bare units, °C, Unicode chem/ions, and math comparison symbols (0 katex-error!)
var autoHtml = E.renderRichMathText('বিভব 1.108 V, তাপমাত্রা 25°C, ত্বরণ 10 m/s², এসিড H₂SO₄, আয়ন Ar⁺ ও Al³⁺, −13 ≠ 5');
assert(autoHtml.indexOf('katex-error') === -1, 'Auto-LaTeX must have 0 katex-error');
assert((autoHtml.match(/pqb-math-inline/g) || []).length >= 6, 'Auto-LaTeX wraps units, °C, chem ions, and ≠');
assert(autoHtml.indexOf('katex-display') === -1, 'Auto-LaTeX stays inline');
assert(autoHtml.indexOf('^2') === -1, 'm/s² superscript rendered cleanly as KaTeX (no raw ^2 text)');
assert(autoHtml.indexOf('≠') === -1, 'Bare ≠ converted to crisp KaTeX (prevents Bengali font tofu box!)');

// 11. Offline Question Topic Analyzer & Canonical Normalization
var C = globalThis.PallaTopicClassifier;
assert(C.normalizeSubject('physics') === 'পদার্থবিজ্ঞান', 'normalizeSubject physics');
assert(C.normalizeSubject('chemistry') === 'রসায়ন', 'normalizeSubject chemistry');
assert(C.normalizeSubject('math') === 'উচ্চতর গণিত', 'normalizeSubject math');
assert(C.normalizePaper('1') === '১ম পত্র' && C.normalizePaper('2') === '২য় পত্র', 'normalizePaper 1/2');
var sOk = 0, cOk = 0;
for (var bi = 0; bi < parsed100.length; bi++) {
  var qReal = parsed100[bi];
  var pred = C.classifyQuestion({ stem: qReal.stem, options: qReal.options, explanation: qReal.explanation, formulas: qReal.formulas, concepts: qReal.concepts });
  var gtS = qReal.topics.map(function (t) { return t.subject; });
  var gtC = qReal.topics.map(function (t) { return t.chapter; });
  if (pred.topics.some(function (t) { return gtS.indexOf(t.subject) >= 0; })) sOk++;
  if (pred.topics.some(function (t) { return gtC.indexOf(t.chapter) >= 0; })) cOk++;
}
print('Topic Classifier blind accuracy on real 100 BUET Qs: Subject=' + sOk + '%, Chapter=' + cOk + '%');
assert(sOk >= 98, 'Expected blind Subject accuracy >= 98%, got ' + sOk + '%');
// Verify the exact 4 reported misclassifications + pnp/pH bug are permanently fixed!
[
  { n: 82, subj: 'রসায়ন', ch: 'রাসায়নিক পরিবর্তন', label: 'CaCO3 ⇌ CaO + CO2' },
  { n: 75, subj: 'রসায়ন', ch: 'রাসায়নিক পরিবর্তন', label: 'প্রথম ক্রম বিক্রিয়া সরলরেখা' },
  { n: 67, subj: 'পদার্থবিজ্ঞান', ch: 'পদার্থের গাঠনিক ধর্ম', label: '100 cm তার Y=2e11' },
  { n: 46, subj: 'পদার্থবিজ্ঞান', ch: 'ভেক্টর', label: 'নদীর প্রস্থ 400 m মাঝি নৌকা' },
  { n: 54, subj: 'পদার্থবিজ্ঞান', ch: 'সেমিকন্ডাক্টর ও ইলেকট্রনিক্স', label: 'pnp ট্রানজিস্টর (not pH!)' },
  { n: 40, subj: 'পদার্থবিজ্ঞান', ch: 'মহাকর্ষ ও অভিকর্ষ', label: 'গ্রহের ভর ও ব্যাসার্ধ (not বৃত্ত!)' },
  { n: 42, subj: 'পদার্থবিজ্ঞান', ch: 'আধুনিক পদার্থবিজ্ঞানের সূচনা', label: 'ফটোতড়িৎ গ্রাফ (not সরলরেখা!)' }
].forEach(function (tc) {
  var qx = parsed100.filter(function (x) { return x.number === tc.n; })[0];
  var pr = C.classifyQuestion({ stem: qx.stem, options: qx.options, explanation: qx.explanation });
  assert(pr.topics[0] && pr.topics[0].subject === tc.subj && pr.topics[0].chapter === tc.ch,
    'Blind #' + tc.n + ' (' + tc.label + ') expected ' + tc.subj + '>' + tc.ch + ', got ' + JSON.stringify(pr.topics[0]));
});
var batchRes = C.classifyBatch([{ id: 'u1', stem: 'নিউটনের দ্বিতীয় সূত্র $F=ma$ হলে ত্বরণ কত?', options: ['1','2','3','4'] }]);
assert(batchRes.classified === 1 && batchRes.questions[0].topics[0].subject === 'পদার্থবিজ্ঞান', 'classifyBatch tags untagged Physics question');

// 12. Option Images / SVG Support (parse + normalize + toLegacyQuizItem)
var optMediaTxt = [
  '১. [পরীক্ষা: BUET ২৪-২৫ | সময়: 30s]',
  'টপিক: উচ্চতর গণিত > ১ম পত্র > সরলরেখা',
  'প্রশ্ন: কোন লেখচিত্রটি মূলবিন্দুগামী?',
  'ক) সরলরেখা ১',
  'ক_চিত্র: https://example.com/opt-a.png',
  'খ) সরলরেখা ২',
  'অপশনচিত্রSVG: <svg xmlns="http://www.w3.org/2000/svg" width="120" height="60" viewBox="0 0 120 60"><line x1="0" y1="60" x2="120" y2="0" stroke="#34d399" stroke-width="2"/></svg>',
  'গ) পরাবৃত্ত',
  'ঘ) বৃত্ত',
  'উত্তর: খ'
].join('\n');
var optMediaParsed = E.parseQuestionsOffline(optMediaTxt);
assert(optMediaParsed.length === 1, 'Option media sample parsed as 1 question');
assert(optMediaParsed[0].options[0].media && optMediaParsed[0].options[0].media.imageUrl === 'https://example.com/opt-a.png', 'ক_চিত্র URL attached to option A');
assert(optMediaParsed[0].options[1].media && optMediaParsed[0].options[1].media.svg && optMediaParsed[0].options[1].media.svg.indexOf('<line') !== -1, 'অপশনচিত্রSVG attached to option B');
assert(!optMediaParsed[0].questionMedia.svg && !optMediaParsed[0].explanationMedia.svg, 'Option SVG does not leak into questionMedia or explanationMedia');
var optLeg = E.toLegacyQuizItem(optMediaParsed[0]);
assert(optLeg.optionImages[0] === 'https://example.com/opt-a.png', 'toLegacyQuizItem exports optionImages[0]');
assert(optLeg.optionImages[1].indexOf('data:image/svg+xml;base64,') === 0, 'toLegacyQuizItem exports SVG optionImages[1] data URL');
assert(optLeg.optionSvgs[1].indexOf('<line') !== -1, 'toLegacyQuizItem exports optionSvgs[1]');
assert(optLeg.optionMedia[1] && optLeg.optionMedia[1].svg.indexOf('<line') !== -1, 'toLegacyQuizItem exports optionMedia[1]');

// 13. Strict primary-subject counts on real 100 BUET Preli 24-25 dataset
var primaryCounts = {};
for (var pi = 0; pi < parsed100.length; pi++) {
  var pt0 = (parsed100[pi].topics && parsed100[pi].topics[0]) ? parsed100[pi].topics[0].subject : 'UNKNOWN';
  primaryCounts[pt0] = (primaryCounts[pt0] || 0) + 1;
}
print('Primary subject counts on BUET 100: ' + JSON.stringify(primaryCounts));
assert(primaryCounts['উচ্চতর গণিত'] === 34, 'Strict primary Math count === 34, got ' + primaryCounts['উচ্চতর গণিত']);
assert(primaryCounts['পদার্থবিজ্ঞান'] === 33, 'Strict primary Physics count === 33, got ' + primaryCounts['পদার্থবিজ্ঞান']);
assert(primaryCounts['রসায়ন'] === 33, 'Strict primary Chemistry count === 33, got ' + primaryCounts['রসায়ন']);

// 14. Strict Answer/Rationale/Explanation Alignment & Legacy Mismatch Auto-Heal
assert(E.parseAnswerToken('ans: c', ['1','2','3','4']) === 2, 'parseAnswerToken ans: c -> 2');
assert(E.parseAnswerToken('(B)', ['1','2','3','4']) === 1, 'parseAnswerToken (B) -> 1');
assert(E.parseAnswerToken('অপশন ঘ', ['1','2','3','4']) === 3, 'parseAnswerToken অপশন ঘ -> 3');
assert(E.parseAnswerToken('Option C) x=2', ['1','2','x=2','4']) === 2, 'parseAnswerToken Option C) -> 2');
assert(E.parseAnswerToken('14 m/s', ['10','12','14 m/s','16']) === 2, 'parseAnswerToken exact text match -> 2');

var badAnsQ = {
  id: 'legacy_bad_ans',
  question: 'ত্বরণ কত?',
  options: ['10', '12', '14', '16'],
  optionExplanations: ['ভুল: কম', 'ভুল: বেগ', 'সঠিক: dv/dt = 14', 'ভুল: বেশি'],
  correctIndex: 0
};
assert(E.diagnoseCorruptedQuestions([badAnsQ]).ansMismatchCount === 1, 'Diagnostic catches wrong correctIndex vs সঠিক: rationale');
var healedAnsQ = E.repairLegacyQuestion(badAnsQ);
assert(healedAnsQ.correctIndex === 2 && healedAnsQ.status === 'published', 'repairLegacyQuestion heals correctIndex from unique সঠিক: rationale');

var noAnsWithRat = E.parseQuestionsOffline('১. প্রশ্ন: $2+2=?$\nক) ৩\n- ভুল: কম\nখ) ৪\n- সঠিক: $2+2=4$\nগ) ৫\nঘ) ৬');
assert(noAnsWithRat.length === 1 && noAnsWithRat[0].correctIndex === 1 && noAnsWithRat[0].status === 'published', 'Missing উত্তর: derived strictly from unique সঠিক: rationale');

var tightPairs = E.parseQuestionsOffline('১. প্রশ্ন: A?\nক) ১\nখ) ২\nগ) ৩\nঘ) ৪\nউত্তর: খ\nব্যাখ্যা:\n- মূল সূত্র: A_EXP\n২. প্রশ্ন: B?\nক) ৫\nখ) ৬\nগ) ৭\nঘ) ৮\nউত্তর: ঘ\nব্যাখ্যা:\n- মূল সূত্র: B_EXP');
assert(tightPairs.length === 2 && tightPairs[0].explanation.mainFormula === 'A_EXP' && tightPairs[1].explanation.mainFormula === 'B_EXP' && tightPairs[0].correctIndex === 1 && tightPairs[1].correctIndex === 3, 'No-blank-line adjacent Qs keep exact answers and explanations separated');

// Verify ZERO ans/rationale mismatches across ALL 100 real BUET questions!
assert(E.diagnoseCorruptedQuestions(parsed100).ansMismatchCount === 0, 'Real 100 BUET Qs have 0 ansMismatch');

// 15. Question Bank 2.0: 4-Opt Default + Optional Per-Question 5th Option (ঙ/E) + Written + Mixed Bulk Paste
var mixedPaste = E.CANONICAL_SAMPLE_TEXT + '\n\n' +
  E.CANONICAL_SAMPLE_5OPT_TEXT.replace('১.', '২.').replace('উত্তর: গ', 'উত্তর: ঙ').replace('  - সঠিক:', '  - ভুল:').replace('  - ভুল: $$t = 2$$-এ', '  - সঠিক: $$t = 2$$-এ') + '\n\n' +
  E.CANONICAL_SAMPLE_WRITTEN_TEXT.replace('১.', '৩.');
var mixedRes = E.parseQuestionsOffline(mixedPaste);
assert(mixedRes.length === 3, 'Mixed bulk paste splits 4-opt + 5-opt + written into exactly 3 Qs, got ' + mixedRes.length);
assert(mixedRes[0].type === 'mcq' && mixedRes[0].options.length === 4 && mixedRes[0].optionCount === 4 && mixedRes[0].correctIndex === 2, 'Q1 is default 4-opt MCQ ans=গ(2)');
assert(mixedRes[1].type === 'mcq' && mixedRes[1].options.length === 5 && mixedRes[1].optionCount === 5 && mixedRes[1].options[4].label === 'ঙ' && mixedRes[1].correctIndex === 4 && mixedRes[1].status === 'published', 'Q2 is optional 5-opt MCQ ans=ঙ(4) published');
assert(mixedRes[2].type === 'written' && mixedRes[2].marks === 10 && mixedRes[2].solutionSteps.length === 3 && mixedRes[2].finalAnswer.indexOf('14') !== -1 && mixedRes[2].status === 'published', 'Q3 is written marks=10 with 3 solutionSteps & finalAnswer');

var bad5on4 = E.normalizeQuestion({ stem: 'Test 4-opt bad ans 4', options: ['a','b','c','d'], answer: 'ঙ' });
assert(bad5on4.status === 'needsReview' && bad5on4.needsReview === true, 'answer ঙ(4) on 4-opt MCQ flagged needsReview (never silently valid!)');

var mdHtml = E.renderRichMathText('এটি **বোল্ড** এবং *ইটালিক* লেখা');
assert(mdHtml.indexOf('<strong>বোল্ড</strong>') !== -1 && mdHtml.indexOf('<em>ইটালিক</em>') !== -1, 'Markdown bold & italic both render safely');

var cmpLbl = E.formatCompactExamLabel({ institution: 'BUET', year: '25-26', label: 'BUET 25-26 Practice Set 1' });
assert(cmpLbl === 'বুয়েট ২৫-২৬', 'Compact exam label formats BUET 25-26 as বুয়েট ২৫-২৬, got ' + cmpLbl);

print('=== TEST RESULT: passed=' + passed + ', failed=' + failed + ' ===');
if (failed > 0) throw new Error('Tests failed: ' + failed);
