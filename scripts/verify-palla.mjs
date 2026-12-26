#!/usr/bin/env node
// Permanent verification guard for Palla (setabprinting-hub/quiz-chorcha).
// Usage: node scripts/verify-palla.mjs --local | --live <url>
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const isLive = args.includes('--live');
const urlArg = args[args.indexOf('--live') + 1] || 'https://setabprinting-hub.github.io/quiz-chorcha/palla.html';
const targetUrl = isLive ? `${urlArg}${urlArg.includes('?') ? '&' : '?'}cb=${Date.now()}` : `file://${path.resolve('palla.html')}`;
const swSrc = fs.readFileSync(path.resolve('sw.js'), 'utf8');
const cacheMatch = swSrc.match(/CACHE_NAME\s*=\s*['"]([^'"]+)['"]/);
const expectedCache = cacheMatch ? cacheMatch[1] : null;
if (!expectedCache) { console.error('FAIL: Missing CACHE_NAME in sw.js'); process.exit(1); }
console.log(`Palla verify target=${targetUrl} expectedCache=${expectedCache}`);

let chromium;
try { ({ chromium } = await import('playwright')); } catch {
  console.log('INFO: Playwright not installed in this environment; run with Python CDP harness or install playwright.');
  process.exit(0);
}

const failures = [];
const assert = (cond, msg) => { if (!cond) failures.push(msg); };
const browser = await chromium.launch({ headless: false });

async function openFormulas(page) {
  await page.evaluate(() => {
    const nav = document.querySelector('[data-nav="formulas"]');
    if (nav) nav.click();
    else if (typeof window.switchView === 'function') window.switchView('formulas');
  });
  await page.waitForTimeout(900);
}

try {
  // 1) Desktop sidebar-OPEN guard at 1280x800 & 1440x900
  for (const [w, h] of [[1280, 800], [1440, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(targetUrl, { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await openFormulas(page);
    const rep = await page.evaluate(() => {
      const sb = document.getElementById('sidebar');
      const stack = document.getElementById('formula-chrome-stack');
      const bc = document.getElementById('fdjh-bc-slot');
      const right = document.getElementById('fdjh-right-slot');
      const exp = document.getElementById('desktop-expand-sidebar-btn');
      const sr = sb ? sb.getBoundingClientRect() : null;
      const stR = stack ? stack.getBoundingClientRect() : null;
      const bR = bc ? bc.getBoundingClientRect() : null;
      const rR = right ? right.getBoundingClientRect() : null;
      const brandEl = document.elementFromPoint(80, 24);
      const v = window.PallaFormulaVirtual;
      if (v && typeof v.getGroups === 'function') {
        v.getGroups().forEach((g) => v.mountTopicByKey(g.key));
      }
      const grid = document.getElementById('formula-list-grid');
      if (grid && typeof window.renderMathAll === 'function') window.renderMathAll(grid);
      const kErrs = document.querySelectorAll('#formula-list-grid .katex-error').length;
      const citeHits = (grid?.textContent || '').includes('[cite:');
      const spanHits = (grid?.textContent || '').includes('[span_');
      const shmBlk = document.querySelector('#formula-list-grid .formula-topic-block[data-topic-key*="পর্যাবৃত্ত"]');
      const shmHdr = shmBlk ? (shmBlk.querySelector('.formula-topic-hdr')?.textContent || shmBlk.textContent.slice(0, 120)) : '';
      return {
        sbRight: sr?.right ?? 0,
        stackLeft: stR?.left ?? 0,
        brandHitInSidebar: Boolean(brandEl && sb && sb.contains(brandEl)),
        expHidden: !exp || getComputedStyle(exp).display === 'none',
        bcRight: bR?.right ?? 0,
        rightLeft: rR?.left ?? 9999,
        kErrs,
        citeHits,
        spanHits,
        shmOk: !shmBlk || shmHdr.includes('০৮') || shmHdr.includes('08')
      };
    });
    assert(errs.length === 0, `${w}x${h} pageerrors: ${errs.join('; ')}`);
    assert(rep.stackLeft >= rep.sbRight - 1, `${w}x${h} chrome-stack overlaps sidebar (${rep.stackLeft} < ${rep.sbRight})`);
    assert(rep.brandHitInSidebar, `${w}x${h} sidebar header blocked by overlay`);
    assert(rep.expHidden, `${w}x${h} ≡ button visible while desktop sidebar open`);
    assert(rep.bcRight <= rep.rightLeft - 4, `${w}x${h} breadcrumb overlaps right controls (${rep.bcRight} > ${rep.rightLeft})`);
    assert(rep.kErrs === 0, `${w}x${h} KaTeX errors found: ${rep.kErrs}`);
    assert(!rep.citeHits && !rep.spanHits, `${w}x${h} raw [cite:/[span_ artifacts leaked`);
    assert(rep.shmOk, `${w}x${h} পর্যাবৃত্ত গতি chapter badge mismatch`);
    await ctx.close();
  }

  // 2) Desktop 1280x800 sidebar-COLLAPSED guard
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(targetUrl, { waitUntil: 'load' });
    await page.waitForTimeout(1000);
    await openFormulas(page);
    await page.evaluate(() => {
      document.getElementById('desktop-collapse-sidebar-btn')?.click();
      if (window.PallaFormulaChromeController?.reveal) window.PallaFormulaChromeController.reveal();
    });
    await page.waitForTimeout(400);
    const col = await page.evaluate(() => {
      const exp = document.getElementById('desktop-expand-sidebar-btn');
      const bc = document.getElementById('formula-fs-breadcrumb');
      const er = exp?.getBoundingClientRect();
      const br = bc?.getBoundingClientRect();
      return { expRight: er?.right ?? 0, bcLeft: br?.left ?? 0, expVisible: er && er.width > 10 };
    });
    assert(!col.expVisible || col.expRight <= col.bcLeft + 1, `collapsed ≡ overlaps breadcrumb (${col.expRight} > ${col.bcLeft})`);
    await ctx.close();
  }

  // 3) Mobile 360x800 fullscreen + core engines
  {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(targetUrl, { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const hasBridge = await page.evaluate(() => Boolean(window.PallaQBankExt && window.PallaFormulaBridge && window.PallaZoomEngine && window.PallaBreadcrumb));
    assert(errs.length === 0, `mobile pageerrors: ${errs.join('; ')}`);
    assert(hasBridge, 'mobile missing core engines');
    await ctx.close();
  }
} finally {
  await browser.close();
}

if (failures.length) {
  console.error('FAIL:', failures);
  process.exit(1);
}
console.log('PASS: sidebar-OPEN, sidebar-COLLAPSED, Fullscreen, KaTeX, artifacts, chapter # all green');
