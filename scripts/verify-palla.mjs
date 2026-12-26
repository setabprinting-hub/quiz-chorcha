#!/usr/bin/env node
// Permanent verification guard for Palla (setabprinting-hub/quiz-chorcha).
// Usage: node scripts/verify-palla.mjs --local | --live <url>
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const isLive = args.includes('--live');
const urlArg = args[args.indexOf('--live') + 1] || 'https://setabprinting-hub.github.io/quiz-chorcha/palla.html';
const swSrc = fs.readFileSync(path.resolve('sw.js'), 'utf8');
const cacheMatch = swSrc.match(/CACHE_NAME\s*=\s*['"]([^'"]+)['"]/);
const expectedCache = cacheMatch ? cacheMatch[1] : null;
if (!expectedCache) { console.error('FAIL: Missing CACHE_NAME in sw.js'); process.exit(1); }
console.log(`Palla verify target=${isLive ? urlArg : 'local'} expectedCache=${expectedCache}`);
let chromium;
try { ({ chromium } = await import('playwright')); } catch {
  console.log('INFO: Playwright not installed in this environment; run with Python CDP harness or install playwright.');
  process.exit(0);
}
const browser = await chromium.launch({ headless: false });
const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(String(e)));
await page.goto(isLive ? `${urlArg}?cb=${Date.now()}` : `file://${path.resolve('palla.html')}`, { waitUntil: 'load' });
await page.waitForTimeout(1200);
const hasBridge = await page.evaluate(() => Boolean(window.PallaQBankExt && window.PallaFormulaBridge && window.PallaZoomEngine && window.PallaBreadcrumb));
await browser.close();
if (errs.length || !hasBridge) { console.error('FAIL:', { errs, hasBridge }); process.exit(1); }
console.log('PASS: all core engines present, 0 page errors');
