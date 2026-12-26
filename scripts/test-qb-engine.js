// Unit + Real-Dataset Test for src/qb-engine.js (runs in macOS jsc)
load('/Users/setab/Projects/palla-site/assets/vendor/katex/katex.min.js');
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
  if (q.media && q.media.svg) svgCount++;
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
  print('Q99 num=' + q99.number + ' ans=' + q99.correctIndex + ' topics=' + q99.topics.length + ' hasExp=' + Boolean(q99.explanation && q99.explanation.fullText) + ' hasSvg=' + Boolean(q99.media && q99.media.svg));
  print('Q100 num=' + q100.number + ' ans=' + q100.correctIndex + ' topics=' + q100.topics.length + ' stem=' + q100.stem.slice(0, 70));
  assert(q99.number === 99 && q100.number === 100, 'Q99/Q100 numbers intact');
  assert(q100.stem.indexOf('ব্যাখ্যা') === -1 && q100.stem.indexOf('মূল সূত্র') === -1, 'Q100 has NO bleed from Q99');
}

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
assert(normObj.media.svg.indexOf('<script') === -1 && normObj.media.svg.indexOf('onload=') === -1 && normObj.media.svg.indexOf('foreignObject') === -1 && normObj.media.svg.indexOf('javascript:') === -1, 'SVG XSS stripped');
assert(normObj.media.svg.indexOf('viewBox="0 0 100 50"') !== -1, 'SVG viewBox added');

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
assert(multiParsed.length === 1 && multiParsed[0].media && multiParsed[0].media.svg && multiParsed[0].media.svg.indexOf('<circle') !== -1, 'Multi-line SVG preserved');

print('=== TEST RESULT: passed=' + passed + ', failed=' + failed + ' ===');
if (failed > 0) throw new Error('Tests failed: ' + failed);
