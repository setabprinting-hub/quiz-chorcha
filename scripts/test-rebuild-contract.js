// Portable test: run from repo root via macOS jsc (no external/private fixtures).
load('assets/vendor/katex/katex.min.js');
load('src/qb-topic-classifier.js');
load('src/qb-engine.js');
var E=globalThis.PallaQBEngine, checks=0;
function check(c,m){if(!c)throw new Error(m);checks++;}
var data=JSON.parse(readFile('src/default-qbank.json'));
check(data.questions.length===1420,'Default QBank count');
check(data.formulas.length===75,'QBank formulas retained');
check(data.graphs.length===313,'QBank graphs retained');
check(data.flowcharts.length===26,'QBank flowcharts retained');
var raw='১. [পরীক্ষা: BUET ২৪-২৫ | সময়: 30s]\nপ্রশ্ন: $2+2=?$\nক) ৩\nখ) ৪\nগ) ৫\nঘ) ৬\nউত্তর: খ\nব্যাখ্যা:\n- মূল সূত্র: $2+2=4$\nচিত্রSVG: <svg width="100" height="50"><circle cx="20" cy="20" r="10"/></svg>\n২. [পরীক্ষা: BUET ২৪-২৫ | সময়: 30s]\nপ্রশ্ন: $3+3=?$\nক) ৪\nখ) ৫\nগ) ৬\nঘ) ৭\nউত্তর: গ';
var qs=E.parseQuestionsOffline(raw);
check(qs.length===2,'Parser segmentation and adjacent questions');
check(qs[0].correctIndex===1&&qs[1].correctIndex===2,'Exact answers');
check(qs[0].options.length===4&&qs[1].options.length===4,'4-option default');
check(!qs[0].questionMedia.svg&&!!qs[0].explanationMedia.svg,'Anti-spoiler media routing');
check(!E.toLegacyQuizItem(qs[0]).image,'No solution diagram in battle stem');
check(!E.detectStemBleed(qs[1].stem).length,'Clean subsequent stem');
var invalid=E.normalizeQuestion({stem:'Test',options:['a','b','c','d'],answer:'ঙ'});
check(invalid.status==='needsReview','Invalid fifth option never auto-corrected');
check(E.renderRichMathText('inline $x^2$').indexOf('katex-display')===-1,'Inline math');
check(E.renderRichMathText('$$x^2$$').indexOf('katex-display')!==-1,'Block math');
check(E.renderRichMathText('<script>alert(1)</script>').indexOf('<script>')===-1,'HTML escaping');
print('PASS '+checks+' portable data and parser contracts');
